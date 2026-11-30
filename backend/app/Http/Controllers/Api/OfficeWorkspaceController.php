<?php

namespace App\Http\Controllers\Api;

use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Enums\ProjectStatus;
use App\Enums\QuotationStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\OfficeClientResource;
use App\Http\Resources\OfficeProjectDetailResource;
use App\Http\Resources\OfficeProjectListResource;
use App\Http\Resources\OfficeProjectRequestResource;
use App\Models\Client;
use App\Models\Contract;
use App\Models\Engineer;
use App\Models\EngineeringOffice;
use App\Models\EngineerInvitation;
use App\Models\Payment;
use App\Models\Project;
use App\Models\ProjectRequest;
use App\Models\User;
use App\Mail\EngineerInvitationMail;
use App\Services\OfficeClientService;
use App\Services\OfficeFinancialService;
use App\Services\OfficeProjectRequestAccess;
use App\Services\OfficeSettingsService;
use App\Services\ProjectLifecycleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Throwable;

class OfficeWorkspaceController extends Controller
{
    public function __construct(
        private readonly OfficeFinancialService $financial,
        private readonly OfficeClientService $clients,
        private readonly ProjectLifecycleService $lifecycle,
        private readonly OfficeProjectRequestAccess $requestAccess,
        private readonly OfficeSettingsService $settings,
    ) {}

    public function invitations(Request $request): JsonResponse
    {
        $query = EngineerInvitation::where('engineering_office_id', $this->office($request)->id)->latest();

        if ($request->filled('status')) {
            $query->where('status', $request->string('status'));
        }

        return response()->json(['invitations' => $query->paginate(20)]);
    }

    public function checkInvitationEmail(Request $request): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'email', 'max:255']]);
        $email = strtolower(trim($data['email']));
        $office = $this->office($request);
        $active = EngineerInvitation::where('engineering_office_id', $office->id)->where('email', $email)->where('status', 'pending')->where('expires_at', '>', now())->exists();
        if ($active) return response()->json(['status' => 'active_invitation_exists']);
        $user = User::where('email', $email)->with(['engineerProfile', 'independentEngineer'])->first();
        if (!$user) return response()->json(['status' => 'new_email']);
        if ($user->role !== \App\Enums\UserRole::Engineer || !$user->is_active || (!$user->engineerProfile && !$user->independentEngineer)) return response()->json(['status' => 'incompatible_account_role', 'message' => 'This BONYAN account cannot be invited as an engineer.']);
        if ($user->engineerProfile?->engineering_office_id === $office->id) return response()->json(['status' => 'already_in_same_office', 'message' => 'This engineer is already a member of your office.']);
        if ($user->engineerProfile?->engineering_office_id !== null) return response()->json(['status' => 'affiliated_with_another_office', 'message' => 'This engineer is already affiliated with another engineering office.']);
        return response()->json(['status' => 'existing_independent_engineer', 'engineer' => ['name' => $user->engineerProfile?->full_name ?? $user->name, 'specialization' => $user->engineerProfile?->specialization]]);
    }

    public function createInvitation(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:255', 'not_regex:/^\s*$/'],
            'email' => ['required', 'email', 'max:255'],
            'specialization' => ['nullable', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
        ]);
        $data['email'] = strtolower(trim($data['email']));
        $office = $this->office($request);

        $existing = User::where('email', $data['email'])->with(['engineerProfile', 'independentEngineer'])->first();
        if ($existing) {
            if ($existing->role !== \App\Enums\UserRole::Engineer) return response()->json(['message' => 'This BONYAN account cannot be invited as an engineer.'], 409);
            if (!$existing->is_active) return response()->json(['message' => 'This engineer account is inactive.'], 409);
            if (!$existing->engineerProfile && !$existing->independentEngineer) return response()->json(['message' => 'This engineer account does not have a valid engineer profile.'], 409);
            if ($existing->engineerProfile?->engineering_office_id === $office->id) return response()->json(['message' => 'This engineer is already a member of your office.'], 409);
            if ($existing->engineerProfile?->engineering_office_id !== null) return response()->json(['message' => 'This engineer is already affiliated with another engineering office.'], 409);
            $data['name'] = $existing->engineerProfile?->full_name ?? $existing->name;
        }

        $rawToken = Str::random(64);
        try {
        $invitation = DB::transaction(function () use ($office, $request, $data, $rawToken, $existing) {
            // Serialize invitation creation for an office, including when no invitation row exists.
            EngineeringOffice::query()->whereKey($office->id)->lockForUpdate()->firstOrFail();
            $pendingInvitationExists = EngineerInvitation::query()
                ->where('engineering_office_id', $office->id)
                ->where('email', $data['email'])
                ->where('status', 'pending')
                ->where('expires_at', '>', now())
                ->lockForUpdate()
                ->exists();

            if ($pendingInvitationExists) {
                abort(409, 'A pending invitation already exists for this email.');
            }

            $invitation = new EngineerInvitation($data);
            $invitation->forceFill([
                'engineering_office_id' => $office->id,
                'invited_user_id' => $existing?->id,
                'invited_by' => $request->user()->id,
                'token_hash' => hash('sha256', $rawToken),
                'status' => 'pending',
                'expires_at' => now()->addHours(72),
            ])->save();

            try {
                Mail::to($invitation->email)->send(new EngineerInvitationMail(
                    invitation: $invitation,
                    officeName: $office->name,
                    setupUrl: rtrim((string) config('bonyan.frontend_url'), '/').'/engineer-invitations/'.$rawToken,
                ));
            } catch (Throwable $exception) {
                throw new \App\Exceptions\EngineerInvitationDeliveryException(previous: $exception);
            }
            if ($existing && $existing->role === \App\Enums\UserRole::Engineer && $existing->independentEngineer) {
                app(\App\Services\EngineerInvitationNotifications::class)->received($invitation, $existing);
            }
            return $invitation;
        });
        } catch (\App\Exceptions\EngineerInvitationDeliveryException) {
            return response()->json(['message' => 'We could not send the invitation email. Please try again.'], 503);
        }

        $response = ['invitation' => $invitation];
        if (app()->environment(['local', 'testing'])) {
            $response['setup_token'] = $rawToken;
        }

        return response()->json($response, 201);
    }

    public function cancelInvitation(Request $request, EngineerInvitation $invitation): JsonResponse
    {
        $office = $this->office($request);

        return DB::transaction(function () use ($office, $invitation): JsonResponse {
            $locked = EngineerInvitation::query()->whereKey($invitation->id)
                ->where('engineering_office_id', $office->id)->lockForUpdate()->firstOrFail();
            abort_if($locked->status !== 'pending', 422, 'Only pending invitations can be cancelled.');
            $locked->forceFill(['status' => 'cancelled', 'cancelled_at' => now()])->save();

            return response()->json(['invitation' => $locked]);
        });
    }

    public function dashboard(Request $request): JsonResponse
    {
        $office = $this->office($request);
        $projects = $this->projectsQuery($office);

        return response()->json([
            'currency' => $this->officeCurrency($office),
            'office' => $office->only(['id', 'name', 'rating']),
            'metrics' => [
                'active_projects' => (clone $projects)->where('status', 'active')->count(),
                'pending_requests' => $this->requestAccess->visibleRequests($office)->whereDoesntHave('quotations', fn ($query) => $query->where('proposer_type', EngineeringOffice::class)->where('proposer_id', $office->id))->count(),
                'total_revenue' => $this->financial->summary($office)['recorded_payments'],
                'office_rating' => $office->rating,
            ],
            'projects' => $projects->latest()->limit(5)->get(['id', 'title', 'status', 'ends_at']),
            'engineers' => $office->engineers()->latest()->limit(5)->get(['id', 'full_name', 'specialization', 'status']),
        ]);
    }

    public function profile(Request $request): JsonResponse
    {
        $office = $this->office($request);
        $projects = $this->projectsQuery($office);

        return response()->json(['media' => ['photo' => $this->profileMediaUrl($office, $office->logo_path, 'photo'), 'cover' => $this->profileMediaUrl($office, $office->cover_image_path, 'cover')], 'completeness' => app(\App\Services\ProfessionalProfileCompleteness::class)->office($office), 'public_profile_url' => $office->is_verified && $office->user?->is_active ? '/engineering-offices/'.$office->id : null, 'office' => $office->load('specializations', 'user:id,email,created_at'), 'statistics' => ['engineers' => $office->engineers()->count(), 'active_projects' => (clone $projects)->where('status', 'active')->count(), 'completed_projects' => (clone $projects)->where('status', 'completed')->count(), 'average_rating' => round((float) $office->ratings()->avg('score'), 2), 'reviews_count' => $office->ratings()->count()]]);
    }

    public function verification(Request $request): JsonResponse
    {
        $office = $this->office($request);

        return response()->json(['verification' => ['status' => $office->verification_status, 'note' => $office->verification_note, 'approved' => $office->is_verified]]);
    }

    public function submitVerification(Request $request): JsonResponse
    {
        $office = $this->office($request);
        abort_if(in_array($office->verification_status, ['submitted', 'approved'], true), 422, 'This verification request cannot be submitted again yet.');
        $data = $request->validate(['note' => ['required', 'string', 'min:1', 'max:3000', 'not_regex:/^\s*$/']]);
        $office->update(['verification_status' => 'submitted', 'verification_note' => $data['note'], 'is_verified' => false]);

        return $this->verification($request);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $office = $this->office($request);
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'min:2', 'max:255', 'not_regex:/^\s*$/'],
            'headline' => ['nullable', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
            'website' => ['nullable', 'url', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'city' => ['nullable', 'string', 'max:100'],
            'hq_city' => ['nullable', 'string', 'max:100'],
            'hq_country' => ['nullable', 'string', 'max:100'],
        ]);
        $office->update($data);

        return response()->json(['success' => true, 'office' => $office->fresh()->load('specializations'), 'completeness' => app(\App\Services\ProfessionalProfileCompleteness::class)->office($office->fresh())]);
    }

    public function engineers(Request $request): JsonResponse
    {
        $office = $this->office($request);
        $query = $office->engineers()->with('user:id,name,email')->whereHas('user', fn ($users) => $users->where('role', 'engineer'))->withCount(['projects as active_projects_count' => fn ($projects) => $projects->where('status', ProjectStatus::Active->value)])->latest();

        if ($request->filled('status')) {
            $query->where('status', $request->string('status'));
        }
        if ($request->filled('search')) {
            $term = $request->string('search');
            $query->where(fn ($engineers) => $engineers->where('full_name', 'like', "%{$term}%")->orWhere('specialization', 'like', "%{$term}%"));
        }

        return response()->json(['engineers' => $query->paginate(12)]);
    }

    public function engineer(Request $request, Engineer $engineer): JsonResponse
    {
        $office = $this->office($request);
        abort_unless($engineer->engineering_office_id === $office->id && $engineer->user?->role?->value === 'engineer', 404);

        $engineer->load('user:id,name,email');
        $activeProjects = $engineer->projects()->where('status', ProjectStatus::Active->value);
        $completedProjects = $engineer->projects()->where('status', ProjectStatus::Completed->value);
        $assignments = $engineer->projects()
            ->whereIn('status', [ProjectStatus::Draft->value, ProjectStatus::Pending->value, ProjectStatus::Active->value, ProjectStatus::OnHold->value])
            ->whereIn('projects.id', $this->projectsQuery($office)->select('id'))
            ->get(['projects.id', 'title', 'status', 'progress', 'ends_at']);

        return response()->json(['engineer' => [
            'id' => $engineer->id,
            'name' => $engineer->full_name,
            'email' => $engineer->user?->email,
            'phone' => $engineer->phone,
            'specialization' => $engineer->specialization,
            'status' => $engineer->status,
            'is_available' => $engineer->is_available,
            'member_since' => $engineer->created_at,
            'active_projects_count' => $activeProjects->count(),
            'completed_projects_count' => $completedProjects->count(),
            'current_assignments_count' => $assignments->count(),
            'assigned_projects' => $assignments->map(fn (Project $project) => [
                'id' => $project->id,
                'title' => $project->title,
                'status' => $project->status->value,
                'progress' => $project->progress,
                'deadline' => $project->ends_at,
                'assignment_role' => $project->pivot->assignment_role,
                'assigned_at' => $project->pivot->created_at,
            ])->values(),
        ]]);
    }

    public function assignEngineer(Request $request, Project $project): JsonResponse
    {
        $office = $this->office($request);
        $this->ensureOfficeProject($office, $project);
        abort_if(in_array($project->status, [ProjectStatus::Completed, ProjectStatus::Cancelled], true), 422, 'Engineers cannot be assigned to a completed or cancelled project.');
        $data = $request->validate(['engineer_id' => ['required', 'integer', 'exists:engineers,id'], 'assignment_role' => ['nullable', 'string', 'max:100', 'not_regex:/^\s*$/']]);

        return DB::transaction(function () use ($office, $project, $data): JsonResponse {
            // Share the Engineer row lock with membership removal so an assignment cannot be
            // attached after an Office Admin has ended that Engineer's office membership.
            $engineer = Engineer::query()->with('user')
                ->where('engineering_office_id', $office->id)
                ->whereKey($data['engineer_id'])
                ->lockForUpdate()
                ->first();
            abort_unless($engineer && $engineer->user?->role?->value === 'engineer', 404);

            if ($project->engineers()->whereKey($engineer->id)->exists()) {
                return response()->json(['message' => 'This engineer is already assigned to the project.'], 409);
            }

            $project->engineers()->attach($engineer->id, ['assignment_role' => isset($data['assignment_role']) ? trim($data['assignment_role']) : null]);

            return response()->json(['message' => 'Engineer assigned to project successfully.'], 201);
        });
    }

    public function unassignEngineer(Request $request, Project $project, Engineer $engineer): JsonResponse
    {
        $office = $this->office($request);
        $this->ensureOfficeProject($office, $project);
        abort_unless($engineer->engineering_office_id === $office->id && $engineer->user?->role?->value === 'engineer', 404);
        abort_if(in_array($project->status, [ProjectStatus::Completed, ProjectStatus::Cancelled], true), 422, 'Historical assignments cannot be removed from a completed or cancelled project.');
        abort_unless($project->engineers()->whereKey($engineer->id)->exists(), 404);
        $project->engineers()->detach($engineer->id);

        return response()->json(['message' => 'Engineer unassigned from project.']);
    }

    public function removeEngineerMembership(Request $request, Engineer $engineer): JsonResponse
    {
        $office = $this->office($request);

        return DB::transaction(function () use ($office, $engineer): JsonResponse {
            User::query()->whereKey($engineer->user_id)->lockForUpdate()->firstOrFail();
            $engineer = Engineer::query()->with('user')
                ->whereKey($engineer->id)
                ->lockForUpdate()
                ->firstOrFail();
            abort_unless($engineer->engineering_office_id === $office->id && $engineer->user?->role?->value === 'engineer', 404);

            $activeAssignmentsCount = $engineer->projects()
                ->whereIn('projects.status', [
                    ProjectStatus::Draft->value,
                    ProjectStatus::Pending->value,
                    ProjectStatus::Active->value,
                    ProjectStatus::OnHold->value,
                ])
                ->whereIn('projects.id', $this->projectsQuery($office)->select('id'))
                ->count();

            if ($activeAssignmentsCount > 0) {
                return response()->json([
                    'message' => 'This engineer cannot be removed while they have active project assignments.',
                    'active_assignments_count' => $activeAssignmentsCount,
                ], 409);
            }

            // Membership is represented only by this nullable foreign key. User/Engineer
            // accounts and historical completed/cancelled project assignments remain intact.
            $engineer->forceFill(['engineering_office_id' => null, 'membership_policy_acknowledged_at' => null, 'membership_policy_version' => null])->save();

            return response()->json(['message' => 'Engineer removed from Office successfully.']);
        });
    }

    public function projects(Request $request): JsonResponse
    {
        $office = $this->office($request);
        $request->validate(['status' => ['nullable', Rule::enum(ProjectStatus::class)]]);
        $query = $this->projectsQuery($office)
            ->with([
                'client.user:id,name',
                'category:id,name',
                'contract' => fn ($contracts) => $contracts
                    ->select(['id', 'project_id', 'quotation_id', 'status', 'signed_at', 'total_amount'])
                    ->withSum(['payments as recorded_payments' => fn ($payments) => $payments->where('status', PaymentStatus::Paid->value)], 'amount'),
            ])
            ->withCount('engineers')
            ->latest('updated_at');

        if ($request->filled('status')) {
            $query->where('status', $request->string('status'));
        }
        if ($request->filled('search')) {
            $term = $request->string('search')->toString();
            $query->where(fn ($projects) => $projects
                ->where('title', 'like', "%{$term}%")
                ->orWhereHas('client.user', fn ($users) => $users->where('name', 'like', "%{$term}%")));
        }

        return response()->json([
            'currency' => $this->officeCurrency($office),
            'projects' => $query->paginate(12)->through(
                fn (Project $project) => (new OfficeProjectListResource($project))->resolve(),
            ),
        ]);
    }

    public function project(Request $request, Project $project): JsonResponse
    {
        $office = $this->office($request);
        $project = $this->projectsQuery($office)
            ->whereKey($project->id)
            ->with([
                'client.user:id,name,email,phone',
                'category:id,name',
                'projectRequest:id,title,description,target_execution_date',
                'contract' => fn ($contracts) => $contracts
                    ->select(['id', 'project_id', 'quotation_id', 'status', 'signed_at', 'total_amount'])
                    ->with([
                        'quotation:id,project_request_id,amount,timeline_days,summary,methodology,submitted_at,status',
                    ])
                    ->withSum(['payments as recorded_payments' => fn ($payments) => $payments->where('status', PaymentStatus::Paid->value)], 'amount'),
                'engineers:id,full_name,specialization,is_available',
                'documents' => fn ($documents) => $documents
                    ->where('engineering_office_id', $office->id)
                    ->whereNull('archived_at')
                    ->latest()
                    ->limit(3),
                'calendarEvents' => fn ($events) => $events
                    ->where('engineering_office_id', $office->id)
                    ->where('starts_at', '>=', now())
                    ->orderBy('starts_at')
                    ->limit(3),
            ])
            ->withCount([
                'documents as documents_count' => fn ($documents) => $documents->where('engineering_office_id', $office->id)->whereNull('archived_at'),
                'calendarEvents as calendar_events_count' => fn ($events) => $events->where('engineering_office_id', $office->id),
                'tasks',
                'tasks as completed_tasks_count' => fn ($tasks) => $tasks->where('status', 'completed'),
                'milestones',
                'milestones as completed_milestones_count' => fn ($milestones) => $milestones->where('status', 'completed'),
            ])
            ->firstOrFail();

        return response()->json([
            'currency' => $this->officeCurrency($office),
            'project' => (new OfficeProjectDetailResource($project))->resolve(),
        ]);
    }

    public function transitionProjectStatus(Request $request, Project $project): JsonResponse
    {
        $data = $request->validate(['status' => ['required', Rule::enum(ProjectStatus::class)]]);
        $project = $this->lifecycle->transition(
            $this->office($request),
            $project,
            ProjectStatus::from($data['status']),
            $request->user(),
        );

        return response()->json([
            'message' => 'Project status updated successfully.',
            'project' => ['id' => $project->id, 'status' => $project->status->value, 'progress' => (int) $project->progress],
        ]);
    }

    public function requests(Request $request): JsonResponse
    {
        $office = $this->office($request);
        $data = $request->validate([
            'search' => ['nullable', 'string', 'max:255'],
            'request_state' => ['nullable', Rule::in(['available', 'receiving_proposals', 'awarded'])],
            'proposal_state' => ['nullable', Rule::in(['none', 'draft', 'submitted', 'accepted', 'rejected', 'expired'])],
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
        ]);
        $requests = $this->requestAccess->visibleRequests($office)
            ->with([
                'client.user:id,name',
                'category:id,name',
                'quotations' => fn ($quotations) => $this->requestAccess->forOffice($quotations, $office)
                    ->select(['id', 'project_request_id', 'proposer_type', 'proposer_id', 'amount', 'timeline_days', 'status', 'valid_until', 'submitted_at']),
                'project.contract:id,project_id,quotation_id,status,total_amount',
            ])
            ->withCount('quotations');

        if (! empty($data['search'])) {
            $term = $data['search'];
            $requests->where(fn ($query) => $query->where('title', 'like', "%{$term}%")
                ->orWhereHas('client.user', fn ($users) => $users->where('name', 'like', "%{$term}%")));
        }
        if (! empty($data['category_id'])) {
            $requests->where('category_id', $data['category_id']);
        }
        if (($data['request_state'] ?? null) === 'available') {
            $requests->doesntHave('project')->doesntHave('quotations');
        } elseif (($data['request_state'] ?? null) === 'receiving_proposals') {
            $requests->doesntHave('project')->has('quotations');
        } elseif (($data['request_state'] ?? null) === 'awarded') {
            $requests->has('project');
        }
        if (($data['proposal_state'] ?? null) === 'none') {
            $requests->whereDoesntHave('quotations', fn ($quotations) => $this->requestAccess->forOffice($quotations, $office));
        } elseif (($proposalState = $data['proposal_state'] ?? null) !== null) {
            $requests->whereHas('quotations', function ($quotations) use ($office, $proposalState): void {
                $this->requestAccess->forOffice($quotations, $office);
                if ($proposalState === 'expired') {
                    $quotations->where('status', QuotationStatus::Submitted)->whereNotNull('valid_until')->where('valid_until', '<', today());
                } else {
                    $quotations->where('status', $proposalState);
                }
            });
        }

        $requests = $requests->latest()->paginate(12)->through(
            fn (ProjectRequest $projectRequest) => (new OfficeProjectRequestResource($projectRequest))->resolve(),
        );

        return response()->json(['currency' => $this->officeCurrency($office), 'requests' => $requests]);
    }

    public function request(Request $request, ProjectRequest $projectRequest): JsonResponse
    {
        $office = $this->office($request);
        $projectRequest = $this->requestAccess->visibleRequests($office)
            ->whereKey($projectRequest->id)
            ->with([
                'client.user:id,name',
                'category:id,name',
                'quotations' => fn ($quotations) => $this->requestAccess->forOffice($quotations, $office)
                    ->select(['id', 'project_request_id', 'proposer_type', 'proposer_id', 'amount', 'timeline_days', 'status', 'valid_until', 'submitted_at']),
                'project.contract:id,project_id,quotation_id,status,total_amount',
                'attachments' => fn ($attachments) => $attachments->latest()->limit(5),
            ])
            ->withCount('quotations')
            ->firstOrFail();

        return response()->json([
            'currency' => $this->officeCurrency($office),
            'request' => (new OfficeProjectRequestResource($projectRequest, true))->resolve(),
        ]);
    }

    public function clients(Request $request): JsonResponse
    {
        $office = $this->office($request);
        $data = $request->validate(['search' => ['nullable', 'string', 'max:255']]);
        $clients = $this->clients->listQuery($office);
        if (! empty($data['search'])) {
            $term = $data['search'];
            $clients->where(fn ($query) => $query
                ->where('company_name', 'like', "%{$term}%")
                ->orWhereHas('user', fn ($users) => $users
                    ->where('name', 'like', "%{$term}%")
                    ->orWhere('email', 'like', "%{$term}%")));
        }
        $clients = $clients->paginate(12);
        $financial = $this->clients->financialSummaries($office, $clients->getCollection());

        return response()->json([
            'currency' => $this->officeCurrency($office),
            'summary' => $this->clients->metrics($office),
            'clients' => $clients->through(fn (Client $client) => (new OfficeClientResource($client, $financial[$client->id]))->resolve()),
        ]);
    }

    public function client(Request $request, Client $client): JsonResponse
    {
        $office = $this->office($request);
        $client = $this->clients->listQuery($office)->whereKey($client->id)->firstOrFail();
        $financial = $this->clients->financialSummaries($office, collect([$client]))[$client->id];
        $projects = $this->clients->projects($office)
            ->where('client_id', $client->id)
            ->with([
                'client.user:id,name',
                'category:id,name',
                'contract' => fn ($contracts) => $contracts
                    ->select(['id', 'project_id', 'quotation_id', 'status', 'signed_at', 'total_amount'])
                    ->withSum(['payments as recorded_payments' => fn ($payments) => $payments->where('status', PaymentStatus::Paid->value)], 'amount'),
            ])
            ->withCount('engineers')
            ->latest('updated_at')
            ->paginate(12);

        return response()->json([
            'currency' => $this->officeCurrency($office),
            'client' => (new OfficeClientResource($client, $financial))->resolve(),
            'summary' => [
                'projects_count' => (int) $client->projects_count,
                'active_projects_count' => (int) $client->active_projects_count,
                'completed_projects_count' => (int) $client->completed_projects_count,
                'last_project_activity_at' => $client->last_project_activity_at ? Carbon::parse($client->last_project_activity_at)->toIso8601String() : null,
            ],
            'financial' => $financial,
            'projects' => $projects->through(fn (Project $project) => (new OfficeProjectListResource($project))->resolve()),
        ]);
    }

    public function financial(Request $request): JsonResponse
    {
        $office = $this->office($request);
        $summary = $this->financial->summary($office);

        return response()->json([
            'summary' => $summary + [
                // Temporary aliases preserve the existing Office Financial page until its
                // contract-centred PASS 2 redesign consumes the new fields directly.
                'revenue' => $summary['recorded_payments'],
                'outstanding' => $summary['outstanding_amount'],
            ],
            'currency' => $this->officeCurrency($office),
            'contracts' => $this->financial->paginatedContracts($office)->through(
                fn (Contract $contract) => $this->financial->contractItem($contract),
            ),
        ]);
    }

    public function recordPayment(Request $request, Contract $contract): JsonResponse
    {
        $data = $request->validate([
            'amount' => ['required', 'decimal:0,2', 'gt:0'],
            'paid_at' => ['required', 'date', 'before_or_equal:now'],
            'payment_method' => ['required', Rule::enum(PaymentMethod::class)],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);
        $office = $this->office($request);

        return DB::transaction(function () use ($office, $contract, $data): JsonResponse {
            $contract = $this->financial->ownedContract($office, $contract, lock: true)
                ->load('project.client.user');
            abort_if($contract->total_amount === null, 422, 'This contract does not have an agreed value.');
            abort_if(! $this->financial->canRecordPayment($contract), 422, 'Payments cannot be recorded for a cancelled contract or project.');

            $balance = $this->financial->balance($contract);
            $amount = $this->financial->toCents($data['amount']);
            $remaining = $this->financial->toCents($balance['outstanding_amount']);

            if ($amount > $remaining) {
                return response()->json([
                    'message' => 'Payment amount exceeds the remaining contract balance.',
                    'remaining_amount' => $balance['outstanding_amount'],
                ], 409);
            }

            $payment = Payment::query()->create([
                'contract_id' => $contract->id,
                'reference' => 'BON-PAY-'.strtoupper((string) Str::ulid()),
                'amount' => $data['amount'],
                'status' => PaymentStatus::Paid,
                'payment_method' => $data['payment_method'],
                'notes' => isset($data['notes']) ? trim($data['notes']) : null,
                'paid_at' => $data['paid_at'],
            ]);
            $updatedBalance = $this->financial->balance($contract);

            return response()->json([
                'payment' => $this->paymentItem($payment),
                'contract' => $this->paymentContractItem($contract, $updatedBalance),
            ], 201);
        });
    }

    public function contractPayments(Request $request, Contract $contract): JsonResponse
    {
        $office = $this->office($request);
        $contract = $this->financial->ownedContract($office, $contract)
            ->load('project.client.user');
        $balance = $this->financial->balance($contract);

        return response()->json([
            'office' => [
                'name' => $office->name,
            ],
            'contract' => $this->paymentContractItem($contract, $balance),
            'payments' => $contract->payments()->latest('paid_at')->latest()->paginate(20)
                ->through(fn (Payment $payment) => $this->paymentItem($payment)),
        ]);
    }

    private function profileMediaUrl(EngineeringOffice $office, ?string $path, string $slot): ?string
    {
        return \App\Services\ProfileMediaPath::exists($path) ? '/api/profile-media/office/'.$office->id.'/'.$slot.'?v='.sha1($path) : null;
    }

    private function office(Request $request): EngineeringOffice
    {
        return $request->user()->engineeringOffice()->firstOrFail();
    }

    private function officeCurrency(EngineeringOffice $office): string
    {
        return $this->settings->resolve($office)->currency;
    }

    private function projectsQuery(EngineeringOffice $office)
    {
        return Project::query()->whereHas('contract.quotation', fn ($query) => $query
            ->where('proposer_type', EngineeringOffice::class)
            ->where('proposer_id', $office->id));
    }

    private function ensureOfficeProject(EngineeringOffice $office, Project $project): void
    {
        abort_unless($this->projectsQuery($office)->whereKey($project->id)->exists(), 404);
    }

    /** @param array{contract_value: string, recorded_payments: string, outstanding_amount: string} $balance */
    private function paymentContractItem(Contract $contract, array $balance): array
    {
        return [
            'id' => $contract->id,
            'project' => $contract->project ? [
                'id' => $contract->project->id,
                'name' => $contract->project->title,
                'status' => $contract->project->status->value,
            ] : null,
            'client' => $contract->project?->client ? [
                'id' => $contract->project->client->id,
                'name' => $contract->project->client->user?->name ?? 'Client',
            ] : null,
            'contract_status' => $contract->status->value,
            ...$balance,
        ];
    }

    private function paymentItem(Payment $payment): array
    {
        return [
            'id' => $payment->id,
            'reference' => $payment->reference,
            'amount' => (string) $payment->amount,
            'paid_at' => $payment->paid_at?->toIso8601String(),
            'payment_method' => $payment->payment_method?->value,
            'notes' => $payment->notes,
            'status' => $payment->status->value,
        ];
    }
}
