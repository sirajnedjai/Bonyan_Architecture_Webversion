<?php

namespace App\Http\Controllers\Api;

use App\Enums\ContractStatus;
use App\Enums\PaymentStatus;
use App\Enums\ProjectStatus;
use App\Enums\QuotationStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\AccountSecurityEventResource;
use App\Http\Resources\ConversationDetailResource;
use App\Http\Resources\ConversationListResource;
use App\Http\Resources\ConversationMessageResource;
use App\Http\Resources\IndependentEngineerCalendarEventResource;
use App\Http\Resources\IndependentEngineerClientResource;
use App\Http\Resources\IndependentEngineerDocumentResource;
use App\Http\Resources\IndependentEngineerProfileResource;
use App\Http\Resources\IndependentEngineerProjectDetailResource;
use App\Http\Resources\IndependentEngineerProjectListResource;
use App\Http\Resources\IndependentEngineerProjectRequestResource;
use App\Http\Resources\IndependentEngineerProposalResource;
use App\Http\Resources\IndependentEngineerRatingResource;
use App\Http\Resources\IndependentEngineerSettingResource;
use App\Models\AccountSecurityEvent;
use App\Models\Attachment;
use App\Models\Category;
use App\Models\Client;
use App\Models\Contract;
use App\Models\Conversation;
use App\Models\IndependentCalendarEvent;
use App\Models\IndependentEngineer;
use App\Models\IndependentEngineerSetting;
use App\Models\IndependentPortfolio;
use App\Models\Invoice;
use App\Models\Notification;
use App\Models\Payment;
use App\Models\Project;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use App\Models\Rating;
use App\Rules\StrongPassword;
use App\Services\AccountSessionService;
use App\Services\IndependentEngineerAccess;
use App\Services\IndependentEngineerAnalyticsService;
use App\Services\IndependentEngineerClientService;
use App\Services\IndependentEngineerDashboardService;
use App\Services\IndependentEngineerDocumentService;
use App\Services\IndependentEngineerFinancialService;
use App\Services\IndependentEngineerSettingsService;
use App\Services\IndependentEngineerProjectRequestAccess;
use App\Services\OfficeFinancialService;
use App\Services\ProjectLifecycleService;
use App\Services\RatingSummaryService;
use App\Support\CalendarTimestamps;
use App\Support\DocumentFilename;
use Illuminate\Database\QueryException;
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

class IndependentEngineerWorkspaceController extends Controller
{
    public function __construct(
        private IndependentEngineerAccess $access,
        private IndependentEngineerClientService $clients,
        private IndependentEngineerDashboardService $dashboard,
        private IndependentEngineerDocumentService $documents,
        private IndependentEngineerProjectRequestAccess $requestAccess,
        private ProjectLifecycleService $lifecycle,
        private IndependentEngineerFinancialService $financial,
        private IndependentEngineerAnalyticsService $analytics,
        private RatingSummaryService $ratings,
        private AccountSessionService $accountSessions,
        private IndependentEngineerSettingsService $settings,
    ) {}

    private function e(Request $r)
    {
        return $this->access->engineer($r->user());
    }

    public function dashboard(Request $r): JsonResponse
    {
        return response()->json($this->dashboard->overview($this->e($r)));
    }

    public function profile(Request $r): JsonResponse
    {
        $e = $this->profileFor($r);

        return response()->json((new IndependentEngineerProfileResource($e))->resolve($r));
    }

    public function updateProfile(Request $r): JsonResponse
    {
        $e = $this->e($r);
        $d = $r->validate([
            'name' => ['sometimes', 'string', 'max:255', 'not_regex:/^\s*$/u'],
            'headline' => ['nullable', 'string', 'max:255'],
            'bio' => ['nullable', 'string', 'max:5000'],
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'location' => ['nullable', 'string', 'max:255'],
            'years_of_experience' => ['nullable', 'integer', 'min:0', 'max:80'],
            'availability' => ['sometimes', Rule::in(['available', 'limited', 'busy', 'unavailable'])],
        ]);

        if (array_key_exists('name', $d)) {
            $r->user()->update(['name' => $this->normalizeSingleLine($d['name'])]);
        }

        foreach (['headline', 'location'] as $field) {
            if (array_key_exists($field, $d)) {
                $d[$field] = $this->normalizeSingleLine($d[$field]);
            }
        }
        if (array_key_exists('bio', $d)) {
            $d['bio'] = $this->normalizeBio($d['bio']);
        }
        $e->update(collect($d)->except(['name'])->all());

        return response()->json((new IndependentEngineerProfileResource($this->profileFor($r)))->resolve($r));
    }

    public function profileOptions(Request $r): JsonResponse
    {
        $this->e($r);

        return response()->json([
            'categories' => Category::query()->orderBy('name')->get(['id', 'name']),
            'availability' => ['available', 'limited', 'busy', 'unavailable'],
        ]);
    }

    public function verification(Request $r): JsonResponse
    {
        $e = $this->e($r);

        // This is deliberately an engineer-facing DTO, not the model. Do not add reviewer or storage metadata here.
        return response()->json(['status' => $e->verification_status, 'note' => $e->verification_note, 'approved' => $e->is_verified]);
    }

    public function submitVerification(Request $r): JsonResponse
    {
        $e = $this->e($r);
        abort_if(in_array($e->verification_status, ['submitted', 'under_review', 'approved'], true), 422);
        $d = $r->validate(['note' => ['required', 'string', 'max:3000']]);
        $e->update(['verification_status' => 'submitted', 'verification_note' => $d['note']]);

        return $this->verification($r);
    }

    public function portfolios(Request $r): JsonResponse
    {
        return response()->json(['portfolios' => $this->e($r)->portfolios()->latest()->paginate(20)->through(fn (IndependentPortfolio $portfolio) => $this->portfolioDto($portfolio))]);
    }

    public function storePortfolio(Request $r): JsonResponse
    {
        $d = $r->validate(['title' => ['required', 'string', 'max:255'], 'description' => ['nullable', 'string', 'max:5000'], 'project_type' => ['nullable', 'string', 'max:100'], 'location' => ['nullable', 'string', 'max:255'], 'completed_at' => ['nullable', 'date'], 'is_public' => ['boolean']]);

        return response()->json(['portfolio' => $this->portfolioDto($this->e($r)->portfolios()->create($d))], 201);
    }

    public function portfolio(Request $r, IndependentPortfolio $portfolio): JsonResponse
    {
        $e = $this->e($r);
        abort_unless($portfolio->independent_engineer_id === $e->id, 404);

        return response()->json(['portfolio' => $this->portfolioDto($portfolio)]);
    }

    public function updatePortfolio(Request $r, IndependentPortfolio $portfolio): JsonResponse
    {
        $e = $this->e($r);
        abort_unless($portfolio->independent_engineer_id === $e->id, 404);
        $portfolio->update($r->validate(['title' => ['sometimes', 'string', 'max:255'], 'description' => ['nullable', 'string', 'max:5000'], 'project_type' => ['nullable', 'string', 'max:100'], 'location' => ['nullable', 'string', 'max:255'], 'completed_at' => ['nullable', 'date'], 'is_public' => ['boolean']]));

        return response()->json(['portfolio' => $this->portfolioDto($portfolio)]);
    }

    public function destroyPortfolio(Request $r, IndependentPortfolio $portfolio): JsonResponse
    {
        $e = $this->e($r);
        abort_unless($portfolio->independent_engineer_id === $e->id, 404);
        $portfolio->delete();

        return response()->json(['message' => 'Portfolio entry removed.']);
    }

    /** @return array{id: int, title: string, description: ?string, project_type: ?string, location: ?string, completed_at: ?string, is_public: bool} */
    private function portfolioDto(IndependentPortfolio $portfolio): array
    {
        return ['id' => $portfolio->id, 'title' => $portfolio->title, 'description' => $portfolio->description, 'project_type' => $portfolio->project_type, 'location' => $portfolio->location, 'completed_at' => $portfolio->completed_at?->toDateString(), 'is_public' => (bool) $portfolio->is_public];
    }

    public function requests(Request $r): JsonResponse
    {
        $e = $this->e($r);
        $data = $r->validate([
            'search' => ['nullable', 'string', 'max:255'],
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
        ]);
        $requests = ($this->access->affiliated($e)
            ? ProjectRequest::query()->whereNull('target_office_id')->whereHas('quotations', fn ($q) => $this->requestAccess->forEngineer($q, $e))
            : $this->requestAccess->availableRequests())
            ->with([
                'client.user:id,name',
                'category:id,name',
                'quotations' => fn ($quotations) => $this->requestAccess->forEngineer($quotations, $e)
                    ->select(['id', 'project_request_id', 'proposer_type', 'proposer_id', 'status', 'valid_until']),
            ])
            ->withCount('quotations');

        if (! empty($data['search'])) {
            $term = $data['search'];
            $requests->where(fn ($query) => $query->where('title', 'like', "%{$term}%")
                ->orWhereHas('category', fn ($categories) => $categories->where('name', 'like', "%{$term}%")));
        }
        if (! empty($data['category_id'])) {
            $requests->where('category_id', $data['category_id']);
        }

        $requests = $requests->orderByDesc('created_at')->orderByDesc('id')->paginate(20)->through(
            fn (ProjectRequest $projectRequest) => (new IndependentEngineerProjectRequestResource($projectRequest))->resolve($r),
        );

        return response()->json([
            'currency' => 'DZD',
            'can_submit_proposal' => $this->access->canSubmitProposals($e),
            'requests' => $requests,
        ]);
    }

    public function request(Request $r, ProjectRequest $projectRequest): JsonResponse
    {
        $e = $this->e($r);
        if ($this->access->affiliated($e)) {
            abort_unless($this->access->proposals($e)->where('project_request_id', $projectRequest->id)->exists(), 404);
        }
        $projectRequest = $this->requestAccess->visibleRequest($projectRequest, $e)
            ->with([
                'client.user:id,name',
                'category:id,name',
                'project:id,project_request_id,title',
                'quotations' => fn ($quotations) => $this->requestAccess->forEngineer($quotations, $e)
                    ->select(['id', 'project_request_id', 'proposer_type', 'proposer_id', 'status', 'valid_until']),
            ])
            ->withCount('quotations')
            ->firstOrFail();
        $resource = new IndependentEngineerProjectRequestResource($projectRequest);
        $payload = $resource->resolve($r);

        return response()->json([
            'currency' => 'DZD',
            'request' => $payload,
            'your_proposal' => $payload['your_proposal'],
            'can_submit_proposal' => $this->access->canSubmitProposals($e),
        ]);
    }

    public function proposals(Request $r): JsonResponse
    {
        $e = $this->e($r);
        $proposals = $this->access->proposals($e)
            ->with(['projectRequest' => fn ($requests) => $requests
                ->with('project:id,project_request_id,title')
                ->withCount('quotations')])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(20)
            ->through(fn (Quotation $quotation) => (new IndependentEngineerProposalResource($quotation))->resolve($r));

        return response()->json(['currency' => 'DZD', 'proposals' => $proposals]);
    }

    public function storeProposal(Request $r): JsonResponse
    {
        $e = $this->e($r);
        abort_if($this->access->affiliated($e), 403, 'Office-affiliated engineers cannot submit independent proposals.');
        $this->access->verified($e);
        $d = $r->validate(['project_request_id' => ['required', 'exists:project_requests,id'], 'amount' => ['required', 'numeric', 'min:0'], 'timeline_days' => ['required', 'integer', 'min:1', 'max:3650'], 'summary' => ['nullable', 'string', 'max:10000'], 'methodology' => ['nullable', 'string', 'max:10000'], 'valid_until' => ['required', 'date', 'after_or_equal:today'], 'submit' => ['boolean']]);
        try {
            $proposal = DB::transaction(function () use ($e, $d): Quotation {
                \App\Models\User::query()->whereKey($e->user_id)->lockForUpdate()->firstOrFail();
                abort_if($this->access->affiliated($e), 403, 'Office-affiliated engineers cannot submit independent proposals.');
                $projectRequest = ProjectRequest::query()->whereNull('target_office_id')->whereKey($d['project_request_id'])->lockForUpdate()->firstOrFail();
                abort_if($projectRequest->project()->exists(), 422, 'This request is no longer available.');
                $proposal = $this->access->proposals($e)->where('project_request_id', $projectRequest->id)->lockForUpdate()->first();
                $created = $proposal === null;
                $proposal ??= new Quotation(['project_request_id' => $projectRequest->id]);
                $proposal->proposer_type = IndependentEngineer::class;
                $proposal->proposer_id = $e->id;
                abort_if($this->requestAccess->isExpired($proposal), 422, 'This proposal has expired and can no longer be changed.');
                abort_if(in_array($proposal->status, [QuotationStatus::Accepted, QuotationStatus::Rejected, QuotationStatus::Expired, QuotationStatus::Withdrawn], true), 422, 'This proposal can no longer be changed.');
                $proposal->fill(collect($d)->only(['amount', 'timeline_days', 'summary', 'methodology', 'valid_until'])->all());
                if ($proposal->status === QuotationStatus::Submitted) {
                    $proposal->status = QuotationStatus::Submitted;
                } elseif ($d['submit'] ?? false) {
                    $proposal->status = QuotationStatus::Submitted;
                    $proposal->submitted_at ??= now();
                } elseif ($created) {
                    $proposal->status = QuotationStatus::Draft;
                }
                $proposal->save();

                return $proposal;
            });
        } catch (QueryException $exception) {
            if ((string) $exception->getCode() === '23000') {
                abort(409, 'A proposal already exists for this request.');
            }
            throw $exception;
        }

        $proposal->load(['projectRequest' => fn ($requests) => $requests
            ->with('project:id,project_request_id,title')
            ->withCount('quotations')]);

        return response()->json(['currency' => 'DZD', 'proposal' => (new IndependentEngineerProposalResource($proposal))->resolve($r)], $proposal->wasRecentlyCreated ? 201 : 200);
    }

    public function proposal(Request $r, Quotation $quotation): JsonResponse
    {
        $e = $this->e($r);
        abort_unless($this->access->proposals($e)->whereKey($quotation->id)->exists(), 404);

        $quotation->load(['projectRequest' => fn ($requests) => $requests
            ->with('project:id,project_request_id,title')
            ->withCount('quotations')]);

        return response()->json(['currency' => 'DZD', 'proposal' => (new IndependentEngineerProposalResource($quotation))->resolve($r)]);
    }

    public function withdrawProposal(Request $r, Quotation $quotation): JsonResponse
    {
        $e = $this->e($r);
        DB::transaction(function () use ($e, $quotation): void {
            \App\Models\User::query()->whereKey($e->user_id)->lockForUpdate()->firstOrFail();
            $request = ProjectRequest::query()->whereKey($quotation->project_request_id)->lockForUpdate()->firstOrFail();
            $proposal = $this->access->proposals($e)->whereKey($quotation->id)->lockForUpdate()->firstOrFail();
            abort_if($request->project()->exists() || $proposal->status !== QuotationStatus::Submitted || $this->requestAccess->isExpired($proposal), 409, 'This proposal cannot be withdrawn.');
            $proposal->update(['status' => QuotationStatus::Withdrawn]);
        });
        return response()->json(['message' => 'Proposal withdrawn.']);
    }

    public function projects(Request $r): JsonResponse
    {
        $e = $this->e($r);
        $data = $r->validate([
            'search' => ['nullable', 'string', 'max:255'],
            'status' => ['nullable', Rule::enum(ProjectStatus::class)],
        ]);
        $projects = $this->access->projects($e)
            ->select(['id', 'project_request_id', 'client_id', 'category_id', 'title', 'status', 'progress', 'starts_at', 'ends_at', 'updated_at'])
            ->with(['client:id,user_id', 'client.user:id,name', 'category:id,name']);

        if (! empty($data['status'])) {
            $projects->where('status', $data['status']);
        }
        if (! empty($data['search'])) {
            $term = $data['search'];
            $projects->where(fn ($query) => $query
                ->where('title', 'like', "%{$term}%")
                ->orWhereHas('client.user', fn ($users) => $users->where('name', 'like', "%{$term}%")));
        }

        $projects
            ->orderByRaw("CASE status WHEN 'pending' THEN 0 WHEN 'active' THEN 1 WHEN 'on_hold' THEN 2 WHEN 'completed' THEN 3 WHEN 'cancelled' THEN 4 ELSE 5 END")
            ->orderByRaw('CASE WHEN ends_at IS NULL THEN 1 ELSE 0 END')
            ->orderBy('ends_at')
            ->orderByDesc('updated_at')
            ->orderByDesc('id');

        return response()->json([
            'currency' => 'DZD',
            'projects' => $projects->paginate(20)->through(
                fn (Project $project) => (new IndependentEngineerProjectListResource($project))->resolve($r),
            ),
        ]);
    }

    public function project(Request $r, Project $project): JsonResponse
    {
        return response()->json($this->projectDetailPayload($this->e($r), $project, $r));
    }

    public function updateProgress(Request $r, Project $project): JsonResponse
    {
        $e = $this->e($r);
        $this->access->verified($e);
        $d = $r->validate(['progress' => ['required', 'integer', 'between:0,100'], 'note' => ['nullable', 'string', 'max:2000']]);
        $this->access->project($e, $project);
        abort_unless(in_array($project->status, [ProjectStatus::Active, ProjectStatus::OnHold], true), 422, 'Progress can only be updated while a project is active or on hold.');
        DB::transaction(function () use ($project, $e, $r, $d): void {
            $locked = Project::query()->whereKey($project->id)->lockForUpdate()->firstOrFail();
            $this->access->project($e, $locked);
            abort_unless(in_array($locked->status, [ProjectStatus::Active, ProjectStatus::OnHold], true), 422, 'Progress can only be updated while a project is active or on hold.');
            $old = $locked->progress;
            $locked->update(['progress' => $d['progress']]);
            $locked->activities()->create(['actor_id' => $r->user()->id, 'type' => 'progress_update', 'metadata' => ['previous' => $old, 'progress' => $d['progress']], 'note' => $d['note'] ?? null]);
        });

        return response()->json($this->projectDetailPayload($e, $project, $r));
    }

    public function transitionProjectStatus(Request $r, Project $project): JsonResponse
    {
        $e = $this->e($r);
        $this->access->verified($e);
        $data = $r->validate(['status' => ['required', Rule::enum(ProjectStatus::class)]]);
        $this->lifecycle->transitionOwned(
            $project,
            ProjectStatus::from($data['status']),
            $r->user(),
            fn (Project $locked) => $this->access->projects($e)->whereKey($locked->id)->exists(),
        );

        return response()->json([
            'message' => 'Project status updated successfully.',
            ...$this->projectDetailPayload($e, $project, $r),
        ]);
    }

    public function documents(Request $r): JsonResponse
    {
        $e = $this->e($r);
        $data = $r->validate([
            'search' => ['nullable', 'string', 'max:255'],
            'category' => ['nullable', Rule::in($this->documentCategories())],
            'project_id' => ['nullable', 'integer'],
            'archive_state' => ['nullable', Rule::in(['active', 'archived', 'all'])],
        ]);
        $project = $this->documents->project($e, $data['project_id'] ?? null);
        $documents = $this->documents->query($e)->orderByDesc('created_at')->orderByDesc('id');

        match ($data['archive_state'] ?? 'active') {
            'archived' => $documents->whereNotNull('archived_at'),
            'all' => null,
            default => $documents->whereNull('archived_at'),
        };
        if (isset($data['category'])) {
            $documents->where('category', $data['category']);
        }
        if ($project !== null) {
            $documents->where('project_id', $project->id);
        }
        if (isset($data['search']) && trim($data['search']) !== '') {
            $term = trim($data['search']);
            $documents->where(fn ($query) => $query
                ->where('original_name', 'like', "%{$term}%")
                ->orWhereHas('project', fn ($projects) => $projects->where('title', 'like', "%{$term}%")));
        }

        return response()->json(['documents' => $documents->paginate(20)->through(
            fn (Attachment $document) => (new IndependentEngineerDocumentResource($document))->resolve($r),
        )]);
    }

    public function document(Request $r, Attachment $attachment): JsonResponse
    {
        $document = $this->documents->document($this->e($r), $attachment);

        return response()->json(['document' => (new IndependentEngineerDocumentResource($document))->resolve($r)]);
    }

    public function storeDocument(Request $r): JsonResponse
    {
        $e = $this->e($r);
        $data = $r->validate([
            'file' => ['required', 'file', 'max:20480', 'mimes:pdf,dwg,doc,docx,xls,xlsx,png,jpg,jpeg'],
            'category' => ['nullable', Rule::in($this->documentCategories())],
            'project_id' => ['nullable', 'integer'],
        ]);
        $project = $this->documents->project($e, $data['project_id'] ?? null);
        $file = $data['file'];
        $disk = Storage::disk('local');
        $path = null;

        try {
            $path = $file->store("independent-documents/{$e->id}", 'local');
            $document = $e->attachments()->create([
                'project_id' => $project?->id,
                'uploaded_by' => $r->user()->id,
                'category' => $data['category'] ?? 'technical',
                'disk' => 'local',
                'path' => $path,
                'original_name' => DocumentFilename::normalize($file->getClientOriginalName()),
                'mime_type' => $file->getMimeType() ?? 'application/octet-stream',
                'size' => $file->getSize(),
            ]);
        } catch (\Throwable $exception) {
            if ($path !== null) {
                $disk->delete($path);
            }

            throw $exception;
        }

        return response()->json([
            'document' => (new IndependentEngineerDocumentResource($document->load('project:id,title')))->resolve($r),
        ], 201);
    }

    public function downloadDocument(Request $r, Attachment $attachment): StreamedResponse
    {
        $document = $this->documents->document($this->e($r), $attachment);
        abort_unless(Storage::disk($document->disk)->exists($document->path), 404);

        return Storage::disk($document->disk)->download(
            $document->path,
            $document->original_name,
            ['Content-Type' => $document->mime_type ?? 'application/octet-stream'],
        );
    }

    public function archiveDocument(Request $r, Attachment $attachment): JsonResponse
    {
        $document = $this->documents->document($this->e($r), $attachment);
        if ($document->archived_at === null) {
            $document->update(['archived_at' => now()]);
        }

        return response()->json([
            'document' => (new IndependentEngineerDocumentResource($document->fresh()->load('project:id,title')))->resolve($r),
        ]);
    }

    public function unarchiveDocument(Request $r, Attachment $attachment): JsonResponse
    {
        $document = $this->documents->document($this->e($r), $attachment);
        abort_unless(Storage::disk($document->disk)->exists($document->path), 409, 'The document file is no longer available.');
        if ($document->archived_at !== null) {
            $document->update(['archived_at' => null]);
        }

        return response()->json([
            'document' => (new IndependentEngineerDocumentResource($document->fresh()->load('project:id,title')))->resolve($r),
        ]);
    }

    public function destroyDocument(Request $r, Attachment $attachment): JsonResponse
    {
        $document = $this->documents->document($this->e($r), $attachment);
        $disk = Storage::disk($document->disk);
        if ($disk->exists($document->path) && ! $disk->delete($document->path)) {
            abort(409, 'The document file could not be deleted.');
        }
        $document->delete();

        return response()->json(['message' => 'Document deleted.']);
    }

    public function clients(Request $r): JsonResponse
    {
        $e = $this->e($r);
        $data = $r->validate(['search' => ['nullable', 'string', 'max:255']]);
        $clients = $this->clients->listQuery($e);

        if (! empty($data['search'])) {
            $term = $data['search'];
            $clients->where(fn ($query) => $query
                ->where('company_name', 'like', "%{$term}%")
                ->orWhereHas('user', fn ($users) => $users->where('name', 'like', "%{$term}%")));
        }

        return response()->json(['clients' => $clients->paginate(20)->through(
            fn (Client $client) => (new IndependentEngineerClientResource($client))->resolve($r),
        )]);
    }

    public function client(Request $r, Client $client): JsonResponse
    {
        $e = $this->e($r);
        $client = $this->clients->listQuery($e)->whereKey($client->id)->firstOrFail();
        $projects = $this->clients->projectHistory($e, $client)->paginate(12);
        $projects->through(fn (Project $project) => (new IndependentEngineerProjectListResource($project))->resolve($r));

        return response()->json([
            'client' => (new IndependentEngineerClientResource($client, false))->resolve($r),
            'summary' => [
                'projects_count' => (int) $client->projects_count,
                'active_projects_count' => (int) $client->active_projects_count,
                'completed_projects_count' => (int) $client->completed_projects_count,
                'last_project_activity_at' => $client->last_project_activity_at ? Carbon::parse($client->last_project_activity_at)->toIso8601String() : null,
            ],
            'projects' => $projects,
        ]);
    }

    public function calendar(Request $r): JsonResponse
    {
        $e = $this->e($r);
        $data = $r->validate([
            'from' => ['nullable', 'date', CalendarTimestamps::offsetAwareRule()],
            'to' => ['nullable', 'date', CalendarTimestamps::offsetAwareRule()],
            'project_id' => ['nullable', 'integer'],
            'type' => ['nullable', Rule::in($this->calendarTypes())],
        ]);
        $from = isset($data['from']) ? CalendarTimestamps::utc($data['from']) : null;
        $to = isset($data['to']) ? CalendarTimestamps::utc($data['to']) : null;
        if ($from && $to && $from->gt($to)) {
            throw ValidationException::withMessages(['to' => ['The to timestamp must be on or after from.']]);
        }
        $this->assertCalendarProject($e, $data['project_id'] ?? null);

        $events = $e->calendarEvents()->with('project:id,title');
        CalendarTimestamps::applyRange($events, $from, $to);
        if (isset($data['project_id'])) {
            $events->where('project_id', $data['project_id']);
        }
        if (isset($data['type'])) {
            $events->where('type', $data['type']);
        }
        $events = $events->orderBy('starts_at')->orderBy('id')->paginate(100);
        $events->through(fn (IndependentCalendarEvent $event) => (new IndependentEngineerCalendarEventResource($event))->resolve($r));

        return response()->json(['timezone' => $this->calendarTimezone($r), 'events' => $events]);
    }

    public function storeCalendar(Request $r): JsonResponse
    {
        $e = $this->e($r);
        $d = $this->validatedCalendarPayload($r, true);
        $this->assertCalendarProject($e, $d['project_id'] ?? null);
        $d = CalendarTimestamps::normalize($d);
        CalendarTimestamps::assertInterval($d['starts_at'], $d['ends_at'] ?? null);
        $event = $e->calendarEvents()->create($d);

        return response()->json(['event' => (new IndependentEngineerCalendarEventResource($event->load('project:id,title')))->resolve($r)], 201);
    }

    public function updateCalendar(Request $r, IndependentCalendarEvent $event): JsonResponse
    {
        $e = $this->e($r);
        abort_unless($event->independent_engineer_id === $e->id, 404);
        $d = $this->validatedCalendarPayload($r, false);
        $projectId = array_key_exists('project_id', $d) ? $d['project_id'] : $event->project_id;
        $this->assertCalendarProject($e, $projectId);
        $d = CalendarTimestamps::normalize($d);
        $startsAt = $d['starts_at'] ?? $event->starts_at?->utc();
        $endsAt = array_key_exists('ends_at', $d) ? $d['ends_at'] : $event->ends_at?->utc();
        CalendarTimestamps::assertInterval($startsAt, $endsAt);
        $event->update($d);

        return response()->json(['event' => (new IndependentEngineerCalendarEventResource($event->fresh()->load('project:id,title')))->resolve($r)]);
    }

    public function deleteCalendar(Request $r, IndependentCalendarEvent $event): JsonResponse
    {
        $e = $this->e($r);
        abort_unless($event->independent_engineer_id === $e->id, 404);
        $event->delete();

        return response()->json(['message' => 'Event deleted.']);
    }

    public function messages(Request $r): JsonResponse
    {
        $this->e($r);

        $conversations = Conversation::query()
            ->whereHas('participants', fn ($q) => $q->whereKey($r->user()->id))
            ->with(['participants:id,name', 'latestMessage'])
            ->withMax('messages', 'created_at')
            ->orderByRaw('COALESCE(messages_max_created_at, conversations.created_at) DESC')
            ->paginate(30);
        $conversations->through(fn (Conversation $conversation) => (new ConversationListResource($conversation))->toArray($r));

        return response()->json(['conversations' => $conversations]);
    }

    public function conversation(Request $r, Conversation $conversation): JsonResponse
    {
        $this->e($r);
        abort_unless($conversation->participants()->whereKey($r->user()->id)->exists(), 404);
        $conversation->load('participants:id,name');
        $messages = $conversation->messages()->with('sender:id,name')->latest()->paginate(50);
        $messages->through(fn ($message) => (new ConversationMessageResource($message))->toArray($r));

        return response()->json([
            'conversation' => (new ConversationDetailResource($conversation))->toArray($r),
            'messages' => $messages,
        ]);
    }

    public function sendMessage(Request $r, Conversation $conversation): JsonResponse
    {
        $this->conversation($r, $conversation);
        $d = $r->validate(['body' => ['required', 'string', 'max:10000', 'regex:/\\S/u']]);
        $message = $conversation->messages()->create(['body' => trim($d['body']), 'sender_id' => $r->user()->id]);
        $conversation->touch();

        return response()->json(['message' => (new ConversationMessageResource($message->load('sender:id,name')))->toArray($r)], 201);
    }

    public function contracts(Request $r): JsonResponse
    {
        $contracts = $this->financial->paginatedContracts($this->e($r), null, null)
            ->through(fn (Contract $contract) => $this->contractDto($contract));

        return response()->json(['currency' => 'DZD', 'contracts' => $contracts]);
    }

    public function contract(Request $r, Contract $contract): JsonResponse
    {
        $this->access->contract($this->e($r), $contract);
        $contract->load('project.client.user:id,name', 'invoice');
        $contract->loadSum(['payments as recorded_payments' => fn ($query) => $query->where('status', PaymentStatus::Paid->value)], 'amount');

        return response()->json(['currency' => 'DZD', 'contract' => $this->contractDto($contract, true)]);
    }

    /** @return array<string, mixed> */
    private function contractDto(Contract $contract, bool $detail = false): array
    {
        $item = $this->financial->contractItem($contract);
        $data = [
            'id' => $item['id'], 'project' => $item['project'], 'client' => $item['client'],
            'status' => $item['contract_status'], 'total_amount' => $item['total_amount'],
            'recorded_payments' => $item['recorded_payments'], 'outstanding_amount' => $item['outstanding_amount'],
            'signed_at' => $contract->signed_at?->toDateString(), 'updated_at' => $item['updated_at'],
            'invoice_created' => $item['invoice_created'],
        ];
        if ($detail) {
            $data['terms'] = $contract->terms;
            $data['invoice'] = $contract->invoice ? [
                'number' => $contract->invoice->number, 'total' => $contract->invoice->total,
                'due_at' => $contract->invoice->due_at?->toDateString(),
            ] : null;
        }

        return $data;
    }

    public function financial(Request $r): JsonResponse
    {
        $engineer = $this->e($r);
        $data = $r->validate([
            'status' => ['nullable', Rule::in(array_map(fn ($status) => $status->value, ContractStatus::cases()))],
            'search' => ['nullable', 'string', 'max:100'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);
        $contracts = $this->financial->paginatedContracts($engineer, $data['status'] ?? null, $data['search'] ?? null, $data['per_page'] ?? 20)
            ->through(fn (Contract $contract) => $this->financial->contractItem($contract));

        return response()->json(['summary' => $this->financial->summary($engineer), 'currency' => 'DZD', 'contracts' => $contracts]);
    }

    public function financialContract(Request $r, Contract $contract): JsonResponse
    {
        $contract = $this->financial->ownedContract($this->e($r), $contract)->load('project.client.user');
        $contract->loadSum(['payments as recorded_payments' => fn ($query) => $query->where('status', PaymentStatus::Paid->value)], 'amount');
        $payments = $contract->payments()->where('status', PaymentStatus::Paid->value)->latest('paid_at')->latest()->paginate(20)
            ->through(fn (Payment $payment) => [
                'id' => $payment->id,
                'amount' => app(OfficeFinancialService::class)->decimal($payment->amount),
                'paid_at' => $payment->paid_at?->toIso8601String(),
                'recorded_at' => $payment->created_at?->toIso8601String(),
                'method' => 'manual',
                'note' => $payment->notes,
            ]);

        return response()->json(['contract' => $this->financial->contractItem($contract), 'payments' => $payments]);
    }

    public function invoice(Request $r, Invoice $invoice): JsonResponse
    {
        $this->access->invoice($this->e($r), $invoice);

        $invoice->load('contract.project.client.user:id,name');
        $financials = app(OfficeFinancialService::class);
        $paid = $invoice->payments()->where('status', PaymentStatus::Paid->value)->sum('amount');
        $payments = $invoice->payments()
            ->where('status', PaymentStatus::Paid->value)
            ->latest('paid_at')
            ->latest()
            ->paginate(20)
            ->through(fn (Payment $payment) => [
                'id' => $payment->id,
                'amount' => $financials->decimal($payment->amount),
                'paid_at' => $payment->paid_at?->toIso8601String(),
                'recorded_at' => $payment->created_at?->toIso8601String(),
                'method' => 'manual',
                'note' => $payment->notes,
            ]);

        return response()->json([
            'currency' => 'DZD',
            'invoice' => [
                'id' => $invoice->id,
                'number' => $invoice->number,
                'subtotal' => $financials->decimal($invoice->subtotal),
                'tax' => $financials->decimal($invoice->tax),
                'total' => $financials->decimal($invoice->total),
                'issued_at' => $invoice->issued_at?->toDateString(),
                'due_at' => $invoice->due_at?->toDateString(),
                'paid_amount' => $financials->decimal($paid),
                'outstanding_amount' => $financials->summaryForAmounts($invoice->total, $paid)['outstanding_amount'],
                'contract' => [
                    'id' => $invoice->contract->id,
                    'status' => $invoice->contract->status->value,
                ],
                'project' => $invoice->contract->project ? [
                    'id' => $invoice->contract->project->id,
                    'title' => $invoice->contract->project->title,
                ] : null,
                'client' => $invoice->contract->project?->client ? [
                    'name' => $invoice->contract->project->client->user?->name ?? 'Client',
                ] : null,
            ],
            'payments' => $payments,
        ]);
    }

    public function notifications(Request $r): JsonResponse
    {
        $this->e($r);

        $userId = $r->user()->id;
        $page = Notification::where('user_id', $userId)->latest()->paginate(30);
        $service = app(\App\Services\EngineerInvitationNotifications::class);
        $pending = Notification::where('user_id', $userId)->where('type', \App\Enums\NotificationType::EngineerInvitationReceived->value)->latest()->get()
            ->filter(fn (Notification $notification) => ($service->invitation($notification)['status'] ?? null) === 'pending');
        $page->setCollection($pending->concat($page->getCollection())->unique('id')->values()->map(fn (Notification $notification) => $this->notificationDto($notification)));
        return response()->json(['notifications' => $page, 'unread_count' => Notification::where('user_id', $userId)->whereNull('read_at')->count()]);
    }

    public function readNotification(Request $r, Notification $notification): JsonResponse
    {
        $this->e($r);
        abort_unless($notification->user_id === $r->user()->id, 404);
        $notification->update(['read_at' => now()]);

        return response()->json(['notification' => $this->notificationDto($notification)]);
    }

    /** @return array{id: int, type: string, title: string, body: ?string, read_at: ?string, created_at: ?string} */
    private function notificationDto(Notification $notification): array
    {
        return ['id' => $notification->id, 'type' => $notification->type->value, 'title' => $notification->title, 'body' => $notification->body, 'read_at' => $notification->read_at?->toIso8601String(), 'created_at' => $notification->created_at?->toIso8601String(), 'invitation' => app(\App\Services\EngineerInvitationNotifications::class)->invitation($notification)];
    }

    public function settings(Request $r): JsonResponse
    {
        $this->e($r);
        return response()->json(['settings' => new IndependentEngineerSettingResource($this->settings->resolve($r->user()->id))]);
    }

    public function settingOptions(Request $r): JsonResponse
    {
        $this->e($r);
        return response()->json(['timezones' => $this->settings->timezones(), 'currency' => ['value' => 'DZD', 'label' => 'Algerian Dinar', 'symbol' => 'DZD']]);
    }

    public function updateSettings(Request $r): JsonResponse
    {
        $this->e($r);
        $unsupported = array_diff(array_keys($r->all()), ['timezone']);
        if ($unsupported !== []) {
            throw ValidationException::withMessages(collect($unsupported)->mapWithKeys(fn (string $field) => [$field => ['This setting is not available in Independent Engineer Settings V1.']])->all());
        }
        $d = $r->validate(['timezone' => ['sometimes', 'timezone']]);
        $settings = $this->settings->resolve($r->user()->id);
        $settings->update($d);
        return response()->json(['settings' => new IndependentEngineerSettingResource($settings->fresh())]);
    }

    public function security(Request $r): JsonResponse
    {
        $this->e($r);
        $events = $r->user()->securityEvents()
            ->with('user:id,name')
            ->latest('created_at')
            ->latest('id')
            ->paginate(30);

        $sessions = array_map(fn (array $session) => [
            'id' => $session['id'],
            'current' => $session['current'],
            'ip_address' => $session['ip_address'],
            'last_activity_at' => $session['last_activity_at'],
            'device' => $session['device'],
        ], $this->accountSessions->sessionsFor($r));

        return response()->json([
            'sessions' => $sessions,
            'security_events' => [
                'data' => AccountSecurityEventResource::collection($events->items())->resolve($r),
                'pagination' => [
                    'current_page' => $events->currentPage(),
                    'last_page' => $events->lastPage(),
                    'per_page' => $events->perPage(),
                    'total' => $events->total(),
                ],
            ],
            'timezone' => $this->calendarTimezone($r),
        ]);
    }

    public function password(Request $r): JsonResponse
    {
        $this->e($r);
        $data = $r->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', 'confirmed', new StrongPassword],
        ]);
        $user = $r->user();
        $revoked = DB::transaction(function () use ($r, $user, $data): int {
            $user->forceFill([
                'password' => Hash::make($data['password']),
                'remember_token' => Str::random(60),
            ])->save();
            $this->accountSessions->regenerateCurrent($r);
            $count = $this->accountSessions->revokeAllOther($user, $r->session()->getId());
            $this->securityEvent($r, 'password_changed');

            return $count;
        });

        return response()->json(['message' => 'Password updated.', 'other_sessions_revoked' => $revoked]);
    }

    public function revokeSecuritySession(Request $r, string $session): JsonResponse
    {
        $this->e($r);
        $deleted = $this->accountSessions->revokeOther($r->user(), $session, $r->session()->getId());
        abort_unless($deleted, 404);
        $this->securityEvent($r, 'session_revoked');

        return response()->json(['message' => 'Session signed out.']);
    }

    public function revokeAllOtherSecuritySessions(Request $r): JsonResponse
    {
        $this->e($r);
        $user = $r->user();
        $user->forceFill(['remember_token' => Str::random(60)])->save();
        $count = $this->accountSessions->revokeAllOther($user, $r->session()->getId());
        $this->securityEvent($r, 'other_sessions_revoked', ['revoked_count' => $count]);

        return response()->json(['message' => 'Other sessions signed out.', 'sessions_revoked' => $count]);
    }

    public function analytics(Request $r): JsonResponse
    {
        return response()->json($this->analytics->payload($this->e($r)));
    }

    public function ratings(Request $r): JsonResponse
    {
        $engineer = $this->e($r);
        $ratings = $engineer->ratings()->whereNotNull('project_id')->with(['user:id,name', 'project:id,title'])->latest('created_at')->latest('id')->paginate(20);
        $ratings->through(fn (Rating $rating) => (new IndependentEngineerRatingResource($rating))->resolve($r));

        return response()->json(['summary' => $this->ratings->forEngineer($engineer), 'ratings' => $ratings]);
    }

    /** @return array<string, mixed> */
    private function projectDetailPayload(IndependentEngineer $engineer, Project $project, Request $request): array
    {
        $project = $this->access->projects($engineer)
            ->whereKey($project->id)
            ->with([
                'client:id,user_id',
                'client.user:id,name',
                'category:id,name',
                'projectRequest:id,title',
                'contract' => fn ($contracts) => $contracts
                    ->select(['id', 'project_id', 'quotation_id', 'status', 'total_amount'])
                    ->with('quotation:id,project_request_id,amount,timeline_days,status,valid_until'),
                'activities' => fn ($activities) => $activities
                    ->select(['id', 'project_id', 'actor_id', 'type', 'metadata', 'note', 'created_at'])
                    ->with('actor:id,name')
                    ->latest('created_at')
                    ->limit(10),
            ])
            ->firstOrFail();

        return [
            'currency' => 'DZD',
            'project' => (new IndependentEngineerProjectDetailResource($project))->resolve($request),
            'recent_activity' => $project->activities->map(fn ($activity) => [
                'id' => $activity->id,
                'type' => $activity->type,
                'occurred_at' => $activity->created_at?->toIso8601String(),
                'actor' => $activity->actor ? ['name' => $activity->actor->name] : null,
                'note' => $activity->note,
                'metadata' => collect($activity->metadata ?? [])->only(['from_status', 'to_status', 'previous', 'progress'])->all(),
            ])->values(),
        ];
    }

    /** @return array<int, string> */
    private function calendarTypes(): array
    {
        return array_keys(config('calendar.types', []));
    }

    /** @return array<int, string> */
    private function documentCategories(): array
    {
        return array_keys(config('independent_documents.categories', []));
    }

    /** @return array<string, mixed> */
    private function validatedCalendarPayload(Request $request, bool $creating): array
    {
        $timestampRules = ['date', CalendarTimestamps::offsetAwareRule()];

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

    private function assertCalendarProject(IndependentEngineer $engineer, ?int $projectId): void
    {
        if ($projectId !== null) {
            $this->access->project($engineer, Project::findOrFail($projectId));
        }
    }

    /** @param array<string, mixed>|null $metadata */
    private function securityEvent(Request $request, string $type, ?array $metadata = null): void
    {
        AccountSecurityEvent::query()->create([
            'user_id' => $request->user()->id,
            'type' => $type,
            'metadata' => $metadata,
            'ip_address' => $request->ip(),
            'user_agent' => substr((string) $request->userAgent(), 0, 1000),
        ]);
    }

    private function calendarTimezone(Request $request): string
    {
        return IndependentEngineerSetting::firstOrCreate(['user_id' => $request->user()->id])->timezone ?: 'UTC';
    }

    private function profileFor(Request $r): IndependentEngineer
    {
        return $this->e($r)->load([
            'user:id,name,location,avatar_path,is_active',
            'user.engineerProfile:id,user_id,engineering_office_id',
            'category:id,name',
        ])->loadCount('ratings')->loadAvg('ratings', 'score');
    }

    private function normalizeSingleLine(?string $value): ?string
    {
        if ($value === null) {
            return null;
        }

        $value = preg_replace('/\s+/u', ' ', trim($value)) ?? '';

        return $value === '' ? null : $value;
    }

    private function normalizeBio(?string $value): ?string
    {
        if ($value === null) {
            return null;
        }

        $value = trim(str_replace(["\r\n", "\r"], "\n", $value));

        return $value === '' ? null : $value;
    }
}
