<?php

namespace App\Http\Controllers\Api;

use App\Enums\QuotationStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Resources\ConversationDetailResource;
use App\Http\Resources\ConversationListResource;
use App\Http\Resources\ConversationMessageResource;
use App\Http\Resources\OfficeCalendarEventResource;
use App\Http\Resources\OfficeDocumentResource;
use App\Http\Resources\OfficeSecurityEventResource;
use App\Http\Resources\OfficeSettingResource;
use App\Models\Conversation;
use App\Models\EngineeringOffice;
use App\Models\OfficeCalendarEvent;
use App\Models\OfficeDocument;
use App\Models\OfficeSecurityEvent;
use App\Models\OfficeSetting;
use App\Models\OfficeTeamRole;
use App\Models\Notification;
use App\Models\Project;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use App\Models\User;
use App\Rules\StrongPassword;
use App\Services\AccountSessionService;
use App\Services\OfficeAnalyticsService;
use App\Services\OfficeProjectRequestAccess;
use App\Services\OfficeSettingsService;
use App\Support\CalendarTimestamps;
use App\Support\DocumentFilename;
use App\Support\OfficePermissions;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\StreamedResponse;

class OfficeAdvancedWorkspaceController extends Controller
{
    public function __construct(
        private readonly OfficeAnalyticsService $analytics,
        private readonly OfficeProjectRequestAccess $requestAccess,
        private readonly AccountSessionService $accountSessions,
        private readonly OfficeSettingsService $settings,
    ) {}

    public function calendar(Request $request): JsonResponse
    {
        $office = $this->office($request);
        $data = $request->validate([
            'from' => ['nullable', 'date', $this->offsetAwareTimestampRule()],
            'to' => ['nullable', 'date', $this->offsetAwareTimestampRule()],
            'project_id' => ['nullable', 'integer'],
            'type' => ['nullable', Rule::in($this->calendarTypes())],
        ]);
        $from = isset($data['from']) ? $this->utcTimestamp($data['from']) : null;
        $to = isset($data['to']) ? $this->utcTimestamp($data['to']) : null;
        if ($from && $to && $from->gt($to)) {
            throw ValidationException::withMessages(['to' => ['The to timestamp must be on or after from.']]);
        }
        $this->assertProject($office, $data['project_id'] ?? null);

        $events = $office->calendarEvents()->with('project:id,title');
        if ($from || $to) {
            $events->where(function ($query) use ($from, $to): void {
                if ($from && $to) {
                    $query->where(function ($overlap) use ($from, $to): void {
                        $overlap->where(function ($points) use ($from, $to): void {
                            $points->whereNull('ends_at')->whereBetween('starts_at', [$from, $to]);
                        })->orWhere(function ($ranges) use ($from, $to): void {
                            $ranges->whereNotNull('ends_at')->where('starts_at', '<=', $to)->where('ends_at', '>=', $from);
                        });
                    });

                    return;
                }
                if ($from) {
                    $query->where(function ($after) use ($from): void {
                        $after->where(function ($points) use ($from): void {
                            $points->whereNull('ends_at')->where('starts_at', '>=', $from);
                        })->orWhere(function ($ranges) use ($from): void {
                            $ranges->whereNotNull('ends_at')->where('ends_at', '>=', $from);
                        });
                    });

                    return;
                }

                $query->where('starts_at', '<=', $to);
            });
        }
        if (isset($data['project_id'])) {
            $events->where('project_id', $data['project_id']);
        }
        if (isset($data['type'])) {
            $events->where('type', $data['type']);
        }

        $paginated = $events->orderBy('starts_at')->orderBy('id')->paginate(100);
        $paginated->through(fn (OfficeCalendarEvent $event) => (new OfficeCalendarEventResource($event))->resolve());

        return response()->json([
            'timezone' => $this->calendarTimezone($office),
            // Default pagination remains at 100 for compatibility. Calendar PASS 2
            // should always request a bounded, visible from/to range.
            'events' => $paginated,
        ]);
    }

    public function storeCalendar(Request $request): JsonResponse
    {
        $office = $this->office($request);
        $data = $this->validatedCalendarPayload($request, true);
        $this->assertProject($office, $data['project_id'] ?? null);
        $data = $this->normalizeCalendarTimestamps($data);
        $this->assertValidCalendarInterval($data['starts_at'], $data['ends_at'] ?? null);
        $event = $office->calendarEvents()->create($data + ['created_by' => $request->user()->id]);

        return response()->json(['event' => (new OfficeCalendarEventResource($event->load('project:id,title')))->resolve()], 201);
    }

    public function updateCalendar(Request $request, OfficeCalendarEvent $event): JsonResponse
    {
        $office = $this->office($request);
        abort_unless($event->engineering_office_id === $office->id, 404);
        $data = $this->validatedCalendarPayload($request, false);
        $projectId = array_key_exists('project_id', $data) ? $data['project_id'] : $event->project_id;
        $this->assertProject($office, $projectId);
        $data = $this->normalizeCalendarTimestamps($data);
        $startsAt = $data['starts_at'] ?? $event->starts_at?->utc();
        $endsAt = array_key_exists('ends_at', $data) ? $data['ends_at'] : $event->ends_at?->utc();
        $this->assertValidCalendarInterval($startsAt, $endsAt);
        $event->update($data);

        return response()->json(['event' => (new OfficeCalendarEventResource($event->fresh()->load('project:id,title')))->resolve()]);
    }

    public function destroyCalendar(Request $request, OfficeCalendarEvent $event): JsonResponse
    {
        abort_unless($event->engineering_office_id === $this->office($request)->id, 404);
        $event->delete();

        return response()->json(['message' => 'Event deleted.']);
    }

    public function documents(Request $request): JsonResponse
    {
        $office = $this->office($request);
        $data = $request->validate([
            'search' => ['nullable', 'string', 'max:255'],
            'category' => ['nullable', Rule::in($this->documentCategories())],
            'project_id' => ['nullable', 'integer'],
            'archive_state' => ['nullable', Rule::in(['active', 'archived', 'all'])],
        ]);
        $this->assertProject($office, $data['project_id'] ?? null);

        $query = $office->documents()->with(['project:id,title', 'uploader:id,name'])->latest();
        match ($data['archive_state'] ?? 'active') {
            'archived' => $query->whereNotNull('archived_at'),
            'all' => null,
            default => $query->whereNull('archived_at'),
        };
        if (isset($data['category'])) {
            $query->where('category', $data['category']);
        }
        if (isset($data['project_id'])) {
            $query->where('project_id', $data['project_id']);
        }
        if (isset($data['search']) && trim($data['search']) !== '') {
            $term = trim($data['search']);
            $query->where(fn ($documents) => $documents
                ->where('original_name', 'like', "%{$term}%")
                ->orWhereHas('project', fn ($projects) => $projects->where('title', 'like', "%{$term}%")));
        }

        return response()->json([
            'documents' => $query->paginate(20)->through(
                fn (OfficeDocument $document) => (new OfficeDocumentResource($document))->resolve(),
            ),
        ]);
    }

    public function storeDocument(Request $request): JsonResponse
    {
        $office = $this->office($request);
        $data = $request->validate(['file' => ['required', 'file', 'max:20480', 'mimes:pdf,dwg,doc,docx,xls,xlsx,png,jpg,jpeg'], 'category' => ['nullable', Rule::in($this->documentCategories())], 'project_id' => ['nullable', 'integer']]);
        $this->assertProject($office, $data['project_id'] ?? null);
        $file = $data['file'];
        $disk = Storage::disk('local');
        $path = null;
        try {
            $path = $file->store("office-documents/{$office->id}", 'local');
            $document = $office->documents()->create(['project_id' => $data['project_id'] ?? null, 'uploaded_by' => $request->user()->id, 'category' => $data['category'] ?? 'technical', 'disk' => 'local', 'path' => $path, 'original_name' => DocumentFilename::normalize($file->getClientOriginalName()), 'mime_type' => $file->getMimeType() ?? 'application/octet-stream', 'size' => $file->getSize()]);
        } catch (\Throwable $exception) {
            if ($path !== null) {
                $disk->delete($path);
            }

            throw $exception;
        }

        return response()->json(['document' => (new OfficeDocumentResource($document->load(['project:id,title', 'uploader:id,name'])))->resolve()], 201);
    }

    public function document(Request $request, OfficeDocument $document): JsonResponse
    {
        abort_unless($document->engineering_office_id === $this->office($request)->id, 404);

        return response()->json(['document' => (new OfficeDocumentResource($document->load(['project:id,title', 'uploader:id,name'])))->resolve()]);
    }

    public function downloadDocument(Request $request, OfficeDocument $document): StreamedResponse
    {
        abort_unless($document->engineering_office_id === $this->office($request)->id, 404);
        abort_unless(Storage::disk($document->disk)->exists($document->path), 404);

        return Storage::disk($document->disk)->download($document->path, $document->original_name, ['Content-Type' => $document->mime_type]);
    }

    public function archiveDocument(Request $request, OfficeDocument $document): JsonResponse
    {
        abort_unless($document->engineering_office_id === $this->office($request)->id, 404);
        if ($document->archived_at === null) {
            $document->update(['archived_at' => now()]);
        }

        return response()->json(['document' => (new OfficeDocumentResource($document->fresh()->load(['project:id,title', 'uploader:id,name'])))->resolve()]);
    }

    public function unarchiveDocument(Request $request, OfficeDocument $document): JsonResponse
    {
        abort_unless($document->engineering_office_id === $this->office($request)->id, 404);
        abort_unless(Storage::disk($document->disk)->exists($document->path), 409, 'The document file is no longer available.');
        if ($document->archived_at !== null) {
            $document->update(['archived_at' => null]);
        }

        return response()->json(['document' => (new OfficeDocumentResource($document->fresh()->load(['project:id,title', 'uploader:id,name'])))->resolve()]);
    }

    public function destroyDocument(Request $request, OfficeDocument $document): JsonResponse
    {
        abort_unless($document->engineering_office_id === $this->office($request)->id, 404);
        $disk = Storage::disk($document->disk);
        if ($disk->exists($document->path) && ! $disk->delete($document->path)) {
            abort(409, 'The document file could not be deleted.');
        }
        $document->delete();

        return response()->json(['message' => 'Document deleted.']);
    }

    public function proposal(Request $request, ProjectRequest $projectRequest): JsonResponse
    {
        $office = $this->office($request);
        $projectRequest = $this->requestAccess->visibleRequests($office)
            ->whereKey($projectRequest->id)
            ->with(['client.user:id,name', 'category:id,name', 'project.contract:id,project_id,quotation_id,status,total_amount', 'attachments'])
            ->withCount('quotations')
            ->firstOrFail();
        $quotation = $this->requestAccess->forOffice(Quotation::query(), $office)
            ->where('project_request_id', $projectRequest->id)
            ->with('engineers:id,full_name,specialization,is_available')
            ->first();

        $outcome = $this->requestAccess->outcome($projectRequest, $quotation);

        return response()->json([
            'currency' => $this->settings->resolve($office)->currency,
            'request' => [
                'id' => $projectRequest->id,
                'title' => $projectRequest->title,
                'description' => $projectRequest->description,
                'budget' => $projectRequest->budget === null ? null : (string) $projectRequest->budget,
                'target_execution_date' => $projectRequest->target_execution_date?->toDateString(),
                'request_state' => $this->requestAccess->requestState($projectRequest),
                'client' => $projectRequest->client?->user ? ['name' => $projectRequest->client->user->name] : null,
                'outcome' => $outcome,
                'project' => $outcome === 'won' ? ['id' => $projectRequest->project->id, 'title' => $projectRequest->project->title, 'status' => $projectRequest->project->status->value] : null,
                'contract' => $outcome === 'won' && $projectRequest->project->contract ? ['id' => $projectRequest->project->contract->id, 'status' => $projectRequest->project->contract->status->value, 'total_amount' => (string) $projectRequest->project->contract->total_amount] : null,
            ],
            'proposal' => $quotation ? $this->proposalPayload($quotation) : null,
            'can_edit' => $this->requestAccess->canEdit($projectRequest, $quotation),
            'engineers' => $office->engineers()
                ->where('is_available', true)
                ->where('status', 'active')
                ->whereHas('user', fn ($users) => $users->where('role', UserRole::Engineer->value))
                ->get(['id', 'full_name', 'specialization', 'is_available'])
                ->map(fn ($engineer) => ['engineer_id' => $engineer->id, 'name' => $engineer->full_name, 'specialization' => $engineer->specialization, 'availability' => (bool) $engineer->is_available])
                ->values(),
        ]);
    }

    public function saveProposal(Request $request, ProjectRequest $projectRequest): JsonResponse
    {
        $office = $this->office($request);
        $data = $request->validate(['amount' => ['required', 'numeric', 'min:0'], 'timeline_days' => ['required', 'integer', 'min:1', 'max:3650'], 'summary' => ['nullable', 'string', 'max:10000'], 'methodology' => ['nullable', 'string', 'max:10000'], 'valid_until' => ['nullable', 'date', 'after_or_equal:today'], 'engineer_ids' => ['array'], 'engineer_ids.*' => ['integer'], 'submit' => ['boolean']]);
        $engineerIds = $data['engineer_ids'] ?? [];
        abort_unless(count($engineerIds) === $office->engineers()->whereIn('id', $engineerIds)->where('status', 'active')->whereHas('user', fn ($users) => $users->where('role', UserRole::Engineer->value))->count(), 422, 'An assigned engineer does not belong to this office.');
        $proposal = DB::transaction(function () use ($office, $projectRequest, $data, $engineerIds): Quotation {
            $lockedRequest = ProjectRequest::query()->whereKey($projectRequest->id)->lockForUpdate()->firstOrFail();
            abort_if($lockedRequest->target_office_id !== null && $lockedRequest->target_office_id !== $office->id, 404);
            abort_if($lockedRequest->project()->exists(), 409, 'This request has already been awarded.');
            $proposal = $this->requestAccess->forOffice(Quotation::query(), $office)
                ->where('project_request_id', $lockedRequest->id)
                ->lockForUpdate()
                ->firstOrNew();
            $proposal->project_request_id = $lockedRequest->id;
            $proposal->proposer_type = EngineeringOffice::class;
            $proposal->proposer_id = $office->id;
            abort_if($this->requestAccess->isExpired($proposal) || in_array($proposal->status, [QuotationStatus::Accepted, QuotationStatus::Rejected, QuotationStatus::Expired], true), 422, 'This proposal can no longer be changed.');
            $proposal->fill(collect($data)->except(['engineer_ids', 'submit'])->all());
            if ($data['submit'] ?? false) {
                $proposal->status = QuotationStatus::Submitted;
                $proposal->submitted_at ??= now();
            } elseif (! $proposal->exists) {
                $proposal->status = QuotationStatus::Draft;
            }
            $proposal->save();
            $proposal->engineers()->sync($engineerIds);

            return $proposal;
        });

        return response()->json(['proposal' => $this->proposalPayload($proposal->load('engineers:id,full_name,specialization'))], $proposal->wasRecentlyCreated ? 201 : 200);
    }

    private function proposalPayload(Quotation $proposal): array
    {
        return [
            'id' => $proposal->id,
            'status' => $this->requestAccess->proposalStatus($proposal),
            'amount' => (string) $proposal->amount,
            'timeline_days' => $proposal->timeline_days,
            'summary' => $proposal->summary,
            'methodology' => $proposal->methodology,
            'valid_until' => $proposal->valid_until?->toDateString(),
            'submitted_at' => $proposal->submitted_at?->toIso8601String(),
            'engineers' => $proposal->engineers->map(fn ($engineer) => ['engineer_id' => $engineer->id, 'name' => $engineer->full_name, 'specialization' => $engineer->specialization])->values(),
        ];
    }

    public function roles(Request $request): JsonResponse
    {
        return response()->json(['roles' => $this->office($request)->teamRoles()->with('users:id,name,email')->get()]);
    }

    public function teamPermissions(): JsonResponse
    {
        return response()->json(['permissions' => OfficePermissions::groups()]);
    }

    public function storeRole(Request $request): JsonResponse
    {
        $office = $this->office($request);
        $role = $office->teamRoles()->create($this->validatedRoleData($request, $office));

        return response()->json(['role' => $role], 201);
    }

    public function updateRole(Request $request, OfficeTeamRole $role): JsonResponse
    {
        $office = $this->office($request);
        abort_unless($role->engineering_office_id === $office->id, 404);
        $role->update($this->validatedRoleData($request, $office, $role));

        return response()->json(['role' => $role->fresh()]);
    }

    public function assignRole(Request $request, OfficeTeamRole $role): JsonResponse
    {
        $office = $this->office($request);
        abort_unless($role->engineering_office_id === $office->id, 404);
        $data = $request->validate(['user_id' => ['required', 'integer']]);
        $engineer = User::query()
            ->whereKey($data['user_id'])
            ->where('role', UserRole::Engineer->value)
            ->whereHas('engineerProfile', fn ($engineers) => $engineers->where('engineering_office_id', $office->id))
            ->exists();
        abort_unless($engineer, 422, 'This user is not an engineer in this office.');
        $role->users()->syncWithoutDetaching([$data['user_id']]);

        return response()->json(['role' => $role->load('users:id,name,email')]);
    }

    public function detachRoleUser(Request $request, OfficeTeamRole $role, User $user): JsonResponse
    {
        $office = $this->office($request);
        abort_unless($role->engineering_office_id === $office->id, 404);
        $engineer = $user->role === UserRole::Engineer
            && $user->engineerProfile()->where('engineering_office_id', $office->id)->exists();
        abort_unless($engineer, 422, 'This user is not an engineer in this office.');
        abort_unless($role->users()->whereKey($user->id)->exists(), 404);

        $role->users()->detach($user->id);

        return response()->json(['message' => 'Role removed from engineer.']);
    }

    /** @return array{name?: string, permissions?: array<int, string>, is_active?: bool} */
    private function validatedRoleData(Request $request, EngineeringOffice $office, ?OfficeTeamRole $role = null): array
    {
        if ($request->has('name')) {
            $request->merge(['name' => preg_replace('/\s+/', ' ', trim((string) $request->input('name')))]);
        }

        $nameRule = Rule::unique('office_team_roles', 'name')->where('engineering_office_id', $office->id);
        if ($role) {
            $nameRule->ignore($role->id);
        }

        $data = $request->validate([
            'name' => [$role ? 'sometimes' : 'required', 'string', 'max:100', 'not_regex:/^\s*$/', $nameRule],
            'permissions' => [$role ? 'sometimes' : 'required', 'array'],
            'permissions.*' => [Rule::in(OfficePermissions::keys())],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        if (array_key_exists('permissions', $data)) {
            $data['permissions'] = OfficePermissions::normalize($data['permissions']);
        }

        return $data;
    }

    public function settings(Request $request): JsonResponse
    {
        $office = $this->office($request);

        return response()->json(['settings' => $this->settingsResource($office)]);
    }

    public function settingOptions(): JsonResponse
    {
        return response()->json([
            'timezones' => $this->settings->timezones(),
            'currencies' => $this->settings->currencies(),
        ]);
    }

    public function updateSettings(Request $request): JsonResponse
    {
        $unsupported = array_diff(array_keys($request->all()), ['timezone', 'currency']);
        if ($unsupported !== []) {
            throw ValidationException::withMessages(
                collect($unsupported)->mapWithKeys(fn (string $field) => [$field => ['This setting is not available in Office Settings V1.']])->all(),
            );
        }

        $office = $this->office($request);
        $settings = $this->settings->resolve($office);
        $lockReason = $this->settings->currencyLockReason($office);

        if ($request->has('currency') && $request->input('currency') !== $settings->currency && $lockReason !== null) {
            return response()->json([
                'message' => 'Currency cannot be changed after financial activity has been recorded.',
                'currency_locked' => true,
                'currency_lock_reason' => $lockReason,
            ], 409);
        }

        $data = $request->validate([
            'timezone' => ['sometimes', 'timezone'],
            'currency' => ['sometimes', 'string', Rule::in($this->settings->supportedCurrencyCodes())],
        ]);

        $settings->update($data);

        return response()->json(['settings' => $this->settingsResource($settings->fresh(), $lockReason)]);
    }

    public function security(Request $request): JsonResponse
    {
        $office = $this->office($request);
        $events = $office->securityEvents()
            ->where('user_id', $request->user()->id)
            ->with('user:id,name')
            ->latest()
            ->paginate(30);

        return response()->json([
            'sessions' => $this->accountSessions->sessionsFor($request),
            'security_events' => [
                'data' => OfficeSecurityEventResource::collection($events->items())->resolve(),
                'pagination' => [
                    'current_page' => $events->currentPage(),
                    'last_page' => $events->lastPage(),
                    'per_page' => $events->perPage(),
                    'total' => $events->total(),
                ],
            ],
            'timezone' => $this->calendarTimezone($office),
        ]);
    }

    public function changePassword(Request $request): JsonResponse
    {
        $data = $request->validate(['current_password' => ['required', 'current_password'], 'password' => ['required', 'confirmed', new StrongPassword]]);
        $user = $request->user();
        $revoked = DB::transaction(function () use ($request, $user, $data): int {
            $user->forceFill([
                'password' => Hash::make($data['password']),
                'remember_token' => Str::random(60),
            ])->save();
            $this->accountSessions->regenerateCurrent($request);
            $revoked = $this->accountSessions->revokeAllOther($user, $request->session()->getId());
            $this->securityEvent($request, 'password_changed', ['other_sessions_revoked' => $revoked]);

            return $revoked;
        });

        return response()->json(['message' => 'Password updated.', 'other_sessions_revoked' => $revoked]);
    }

    public function revokeSession(Request $request, string $session): JsonResponse
    {
        $deleted = $this->accountSessions->revokeOther($request->user(), $session, $request->session()->getId());
        abort_unless($deleted, 404);
        $this->securityEvent($request, 'session_revoked');

        return response()->json(['message' => 'Session revoked.']);
    }

    public function revokeAllOtherSessions(Request $request): JsonResponse
    {
        $user = $request->user();
        $user->forceFill(['remember_token' => Str::random(60)])->save();
        $count = $this->accountSessions->revokeAllOther($user, $request->session()->getId());
        $this->securityEvent($request, 'other_sessions_revoked', ['sessions_revoked' => $count]);

        return response()->json(['message' => 'Other sessions revoked.', 'sessions_revoked' => $count]);
    }

    public function analytics(Request $request): JsonResponse
    {
        $office = $this->office($request);

        return response()->json([
            ...$this->analytics->payload($office),
            'currency' => $this->settings->resolve($office)->currency,
        ]);
    }

    public function messages(Request $request): JsonResponse
    {
        $userId = $request->user()->id;
        $conversations = Conversation::query()
            ->whereHas('participants', fn ($query) => $query->whereKey($userId))
            ->with(['participants:id,name', 'latestMessage'])
            ->withMax('messages', 'created_at')
            ->orderByRaw('COALESCE(messages_max_created_at, conversations.created_at) DESC')
            ->paginate(30);
        $conversations->through(fn (Conversation $conversation) => (new ConversationListResource($conversation))->toArray($request));

        return response()->json(['conversations' => $conversations]);
    }

    public function notifications(Request $request): JsonResponse
    {
        $this->office($request);

        return response()->json([
            'notifications' => Notification::query()
                ->where('user_id', $request->user()->id)
                ->latest()
                ->paginate(30)
                ->through(fn (Notification $notification) => $this->notificationDto($notification)),
        ]);
    }

    public function readNotification(Request $request, Notification $notification): JsonResponse
    {
        $this->office($request);
        abort_unless($notification->user_id === $request->user()->id, 404);
        $notification->update(['read_at' => $notification->read_at ?? now()]);

        return response()->json(['notification' => $this->notificationDto($notification->fresh())]);
    }

    public function conversation(Request $request, Conversation $conversation): JsonResponse
    {
        abort_unless($conversation->participants()->whereKey($request->user()->id)->exists(), 404);
        $conversation->messages()->whereNull('read_at')->where('sender_id', '!=', $request->user()->id)->update(['read_at' => now()]);
        $conversation->load('participants:id,name');
        $messages = $conversation->messages()->with('sender:id,name')->latest()->paginate(50);
        $messages->through(fn ($message) => (new ConversationMessageResource($message))->toArray($request));

        return response()->json([
            'conversation' => (new ConversationDetailResource($conversation))->toArray($request),
            'messages' => $messages,
        ]);
    }

    public function sendMessage(Request $request, Conversation $conversation): JsonResponse
    {
        abort_unless($conversation->participants()->whereKey($request->user()->id)->exists(), 404);
        $data = $request->validate(['body' => ['required', 'string', 'max:10000', 'regex:/\\S/u']]);
        $message = $conversation->messages()->create(['body' => trim($data['body']), 'sender_id' => $request->user()->id]);
        $conversation->touch();

        return response()->json(['message' => (new ConversationMessageResource($message->load('sender:id,name')))->toArray($request)], 201);
    }

    /** @return array<int, string> */
    private function calendarTypes(): array
    {
        return array_keys(config('calendar.types', []));
    }

    private function validatedCalendarPayload(Request $request, bool $creating): array
    {
        $timestampRules = ['date', $this->offsetAwareTimestampRule()];

        return $request->validate([
            'title' => [
                $creating ? 'required' : 'sometimes',
                'string',
                'max:255',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    if (trim((string) $value) === '') {
                        $fail('The title field must not be blank.');
                    }
                },
            ],
            'description' => ['nullable', 'string', 'max:5000'],
            'type' => [$creating ? 'required' : 'sometimes', Rule::in($this->calendarTypes())],
            'starts_at' => [$creating ? 'required' : 'sometimes', ...$timestampRules],
            'ends_at' => ['nullable', ...$timestampRules],
            'project_id' => ['nullable', 'integer'],
        ]);
    }

    private function offsetAwareTimestampRule(): \Closure
    {
        return CalendarTimestamps::offsetAwareRule();
    }

    private function utcTimestamp(string $value): Carbon
    {
        return CalendarTimestamps::utc($value);
    }

    /** @param array<string, mixed> $data */
    private function normalizeCalendarTimestamps(array $data): array
    {
        return CalendarTimestamps::normalize($data);
    }

    private function assertValidCalendarInterval(?Carbon $startsAt, ?Carbon $endsAt): void
    {
        CalendarTimestamps::assertInterval($startsAt, $endsAt);
    }

    private function calendarTimezone(EngineeringOffice $office): string
    {
        return $this->settings->resolve($office)->timezone ?: OfficeSettingsService::DEFAULT_TIMEZONE;
    }

    /** @return array<string, mixed> */
    private function settingsResource(EngineeringOffice|OfficeSetting $settingOrOffice, ?string $lockReason = null): array
    {
        $setting = $settingOrOffice instanceof EngineeringOffice
            ? $this->settings->resolve($settingOrOffice)
            : $settingOrOffice;
        $lockReason ??= $this->settings->currencyLockReason($setting->office);

        return (new OfficeSettingResource($setting, $lockReason))->resolve();
    }

    private function office(Request $request): EngineeringOffice
    {
        return $request->user()->engineeringOffice()->firstOrFail();
    }

    /** @return array{id: int, type: string, title: string, body: ?string, read_at: ?string, created_at: ?string} */
    private function notificationDto(Notification $notification): array
    {
        return [
            'id' => $notification->id,
            'type' => $notification->type->value,
            'invitation' => app(\App\Services\EngineerInvitationNotifications::class)->invitation($notification),
            'project_request_id' => $notification->type === \App\Enums\NotificationType::Project && isset($notification->data['project_request_id']) && $this->requestAccess->visibleRequests($notification->user->engineeringOffice)->whereKey($notification->data['project_request_id'])->exists() ? (int) $notification->data['project_request_id'] : null,
            'title' => $notification->title,
            'body' => $notification->body,
            'read_at' => $notification->read_at?->toIso8601String(),
            'created_at' => $notification->created_at?->toIso8601String(),
        ];
    }

    private function assertProject(EngineeringOffice $office, ?int $projectId): void
    {
        if ($projectId === null) {
            return;
        } abort_unless(Project::query()->whereKey($projectId)->whereHas('contract.quotation', fn ($query) => $query->where('proposer_type', EngineeringOffice::class)->where('proposer_id', $office->id))->exists(), 422, 'The project is not available to this office.');
    }

    /** @return array<int, string> */
    private function documentCategories(): array
    {
        return array_keys(config('office_documents.categories', []));
    }

    /** @param array<string, mixed>|null $metadata */
    private function securityEvent(Request $request, string $event, ?array $metadata = null): void
    {
        $office = $this->office($request);
        OfficeSecurityEvent::create(['engineering_office_id' => $office->id, 'user_id' => $request->user()->id, 'event_type' => $event, 'metadata' => $metadata, 'ip_address' => $request->ip(), 'user_agent' => substr((string) $request->userAgent(), 0, 1000)]);
    }
}
