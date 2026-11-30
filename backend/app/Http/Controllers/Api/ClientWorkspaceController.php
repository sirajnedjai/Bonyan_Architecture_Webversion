<?php

namespace App\Http\Controllers\Api;

use App\Enums\ContractStatus;
use App\Enums\PaymentStatus;
use App\Enums\ProjectStatus;
use App\Enums\QuotationStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Resources\ClientProfileResource;
use App\Http\Resources\ConversationDetailResource;
use App\Http\Resources\ConversationListResource;
use App\Http\Resources\ConversationMessageResource;
use App\Http\Resources\IndependentEngineerPublicResource;
use App\Models\Attachment;
use App\Models\Category;
use App\Models\Client;
use App\Models\ClientSetting;
use App\Models\Contract;
use App\Models\Conversation;
use App\Models\EngineeringOffice;
use App\Models\IndependentEngineer;
use App\Models\Notification;
use App\Models\OfficeSpecialization;
use App\Models\Payment;
use App\Models\Project;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use App\Models\Rating;
use App\Models\SupportTicket;
use App\Models\User;
use App\Services\ClientDashboardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ClientWorkspaceController extends Controller
{
    public function dashboard(Request $request, ClientDashboardService $dashboard): JsonResponse
    {
        return response()->json($dashboard->overview($this->client($request)));
    }

    public function projects(Request $request): JsonResponse
    {
        $client = $this->client($request);
        $query = $client->projects()->with(['category:id,name', 'contract.quotation.proposer', 'milestones' => fn ($milestones) => $milestones->where('due_at', '>=', now())->orderBy('due_at')]);
        if ($request->filled('status') && ($status = ProjectStatus::tryFrom($request->string('status')->toString())) !== null) {
            $query->where('status', $status);
        }
        if ($request->filled('search')) {
            $term = $request->string('search')->toString();
            $query->where(fn ($projects) => $projects->where('title', 'like', "%{$term}%")->orWhereHas('category', fn ($categories) => $categories->where('name', 'like', "%{$term}%")));
        }
        $projects = $query->latest('updated_at')->paginate(50);

        return response()->json(['projects' => $projects->through(fn (Project $project) => $this->projectListItem($project)), 'summary' => ['total' => (clone $client->projects())->count(), 'active' => (clone $client->projects())->where('status', ProjectStatus::Active)->count(), 'pending' => (clone $client->projects())->where('status', ProjectStatus::Pending)->count(), 'completed' => (clone $client->projects())->where('status', ProjectStatus::Completed)->count()], 'categories' => $client->projects()->with('category:id,name')->get()->pluck('category.name')->filter()->unique()->values()]);
    }

    public function project(Request $request, Project $project): JsonResponse
    {
        $this->assertProject($request, $project);

        return response()->json(['project' => $this->projectDetailItem($project->load(['category:id,name', 'projectRequest.category:id,name', 'contract.quotation.proposer', 'attachments']))]);
    }

    public function projectRating(Request $request, Project $project): JsonResponse
    {
        $client = $this->client($request);
        abort_unless($project->client_id === $client->id, 404);
        $rating = Rating::query()->where('project_id', $project->id)->where('user_id', $request->user()->id)->with('project:id,title')->first();

        return response()->json(['can_rate' => $rating === null && $this->independentRatingProvider($project) !== null && $project->status === ProjectStatus::Completed, 'reason' => $rating ? 'already_rated' : null, 'rating' => $rating ? $this->clientRatingItem($rating) : null]);
    }

    public function storeProjectRating(Request $request, Project $project): JsonResponse
    {
        $data = $request->validate(['score' => ['required', 'integer', 'min:1', 'max:5'], 'comment' => ['nullable', 'string', 'max:2000']]);
        $client = $this->client($request);
        abort_unless($project->client_id === $client->id, 404);

        return DB::transaction(function () use ($request, $project, $data): JsonResponse {
            $project = Project::query()->lockForUpdate()->with('contract.quotation.proposer')->findOrFail($project->id);
            abort_unless($project->status === ProjectStatus::Completed, 422, 'Only completed projects can be rated.');
            $provider = $this->independentRatingProvider($project);
            abort_unless($provider !== null, 422, 'This project is not eligible for an Independent Engineer rating.');
            if (Rating::query()->where('project_id', $project->id)->where('user_id', $request->user()->id)->where('rateable_type', $provider->getMorphClass())->where('rateable_id', $provider->id)->exists()) {
                abort(409, 'A rating has already been submitted for this project.');
            }
            $comment = isset($data['comment']) ? trim($data['comment']) : null;
            $rating = Rating::query()->create(['user_id' => $request->user()->id, 'project_id' => $project->id, 'rateable_type' => $provider->getMorphClass(), 'rateable_id' => $provider->id, 'score' => $data['score'], 'comment' => $comment === '' ? null : $comment]);

            return response()->json(['rating' => $this->clientRatingItem($rating->load('project:id,title'), $provider)], 201);
        });
    }

    private function independentRatingProvider(Project $project): ?IndependentEngineer
    {
        $quotation = $project->contract?->quotation;

        return $quotation?->status === QuotationStatus::Accepted && $quotation->proposer instanceof IndependentEngineer ? $quotation->proposer : null;
    }

    private function clientRatingItem(Rating $rating, ?IndependentEngineer $provider = null): array
    {
        $provider ??= $rating->rateable instanceof IndependentEngineer ? $rating->rateable : null;

        return ['id' => $rating->id, 'score' => $rating->score, 'comment' => $rating->comment, 'created_at' => $rating->created_at?->toIso8601String(), 'project' => $rating->project ? ['id' => $rating->project->id, 'title' => $rating->project->title] : null, 'provider' => $provider ? ['type' => 'independent_engineer', 'id' => $provider->id, 'name' => $provider->user?->name ?? 'Independent Engineer'] : null];
    }

    public function updateProject(Request $request, Project $project): JsonResponse
    {
        $this->assertProject($request, $project);
        abort_if(! in_array($project->status, [ProjectStatus::Draft, ProjectStatus::Pending], true), 422, 'This project can no longer be edited.');
        $data = $request->validate(['title' => ['sometimes', 'string', 'max:255'], 'description' => ['sometimes', 'string', 'max:10000'], 'category_id' => ['nullable', 'exists:categories,id'], 'starts_at' => ['nullable', 'date'], 'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at']]);
        $project->update($data);

        return response()->json(['project' => $this->projectDetailItem($project->fresh()->load(['category:id,name', 'projectRequest.category:id,name', 'contract.quotation.proposer', 'attachments']))]);
    }

    public function requests(Request $request): JsonResponse
    {
        $client = $this->client($request);
        $requests = $client->projectRequests()->with(['category:id,name', 'project.contract.quotation.proposer'])->withCount('quotations')->withExists('project')->latest('updated_at')->paginate(50);

        return response()->json(['requests' => $requests->through(fn (ProjectRequest $item) => $this->requestListItem($item)), 'summary' => ['total' => (clone $client->projectRequests())->count(), 'open' => (clone $client->projectRequests())->doesntHave('project')->doesntHave('quotations')->count(), 'receiving_proposals' => (clone $client->projectRequests())->doesntHave('project')->has('quotations')->count(), 'accepted' => (clone $client->projectRequests())->has('project')->count()], 'categories' => $client->projectRequests()->with('category:id,name')->get()->pluck('category.name')->filter()->unique()->values()]);
    }

    public function requestCategories(): JsonResponse
    {
        return response()->json(['categories' => Category::query()->orderBy('name')->get(['id', 'name'])]);
    }

    public function storeRequest(Request $request): JsonResponse
    {
        $data = $request->validate(['title' => ['required', 'string', 'max:255', 'not_regex:/^\s*$/'], 'description' => ['required', 'string', 'max:10000', 'not_regex:/^\s*$/'], 'category_id' => ['required', 'integer', 'exists:categories,id'], 'target_office_id' => ['nullable', 'integer', 'exists:engineering_offices,id'], 'submission_key' => ['nullable', 'uuid'], 'budget' => ['nullable', 'numeric', 'min:0'], 'target_execution_date' => ['nullable', 'date'], 'requested_for_future' => ['boolean']]);
        $client = $this->client($request);
        $item = DB::transaction(function () use ($data, $client) {
            Client::query()->whereKey($client->id)->lockForUpdate()->firstOrFail();
            if (! empty($data['submission_key'])) {
                $existing = $client->projectRequests()->where('submission_key', $data['submission_key'])->first();
                if ($existing) return $existing;
            }
            $office = null;
            if (! empty($data['target_office_id'])) {
                $office = EngineeringOffice::query()->whereKey($data['target_office_id'])->where('is_verified', true)->whereHas('user', fn ($q) => $q->where('is_active', true))->first();
                if (! $office) throw \Illuminate\Validation\ValidationException::withMessages(['target_office_id' => 'This office is not available.']);
            }
            $item = $client->projectRequests()->create($data);
            if ($office) {
                \App\Models\Notification::create(['user_id' => $office->user_id, 'type' => \App\Enums\NotificationType::Project, 'title' => 'New Project Request', 'body' => 'A client has sent your office a project request.', 'data' => ['project_request_id' => $item->id]]);
            }
            return $item;
        });
        return response()->json(['request' => $item], 201);
    }

    public function request(Request $request, ProjectRequest $projectRequest): JsonResponse
    {
        $this->assertRequest($request, $projectRequest);

        $projectRequest->load(['category:id,name', 'project:id,project_request_id', 'quotations.proposer'])->loadCount('quotations');

        return response()->json(['request' => $this->requestDetailItem($projectRequest)]);
    }

    public function proposals(Request $request): JsonResponse
    {
        $requests = $this->client($request)->projectRequests();
        $proposals = Quotation::whereIn('project_request_id', $requests->select('id'))
            ->with(['proposer', 'projectRequest.category', 'projectRequest.project'])
            ->latest()
            ->paginate(20);

        return response()->json([
            'proposals' => $proposals->through(fn (Quotation $quotation) => $this->proposalItem($quotation)),
        ]);
    }

    public function proposal(Request $request, Quotation $quotation): JsonResponse
    {
        $this->assertRequest($request, $quotation->projectRequest);

        return response()->json([
            'proposal' => $this->proposalItem($quotation->load(['proposer', 'projectRequest.category', 'projectRequest.project'])),
        ]);
    }

    public function acceptProposal(Request $request, Quotation $quotation): JsonResponse
    {
        $client = $this->client($request);
        $this->assertRequest($request, $quotation->projectRequest);

        $contract = DB::transaction(function () use ($quotation, $client) {
            if (in_array($quotation->proposer_type, [IndependentEngineer::class, 'independent_engineer'], true)) {
                $profile = IndependentEngineer::query()->findOrFail($quotation->proposer_id);
                User::query()->whereKey($profile->user_id)->lockForUpdate()->firstOrFail();
            }
            $projectRequest = ProjectRequest::query()->whereKey($quotation->project_request_id)->lockForUpdate()->firstOrFail();
            abort_unless($projectRequest->client_id === $client->id, 404);
            abort_if($projectRequest->project()->exists(), 409, 'This request has already been awarded.');

            $selected = Quotation::query()->whereKey($quotation->id)->lockForUpdate()->firstOrFail();
            abort_unless($selected->project_request_id === $projectRequest->id, 404);
            abort_unless($selected->status === QuotationStatus::Submitted, 422, 'Only submitted proposals can be accepted.');
            abort_if($selected->valid_until !== null && $selected->valid_until->isBefore(today()), 422, 'This proposal has expired and cannot be accepted.');
            abort_unless(app(\App\Services\IndependentEngineerAccess::class)->canAcceptProposal($selected), 409, 'This proposal is unavailable pending membership policy acknowledgement.');

            $selected->update(['status' => QuotationStatus::Accepted]);
            Quotation::query()
                ->where('project_request_id', $projectRequest->id)
                ->whereKeyNot($selected->id)
                ->where('status', QuotationStatus::Submitted)
                ->update(['status' => QuotationStatus::Rejected]);

            $project = Project::firstOrCreate(['project_request_id' => $projectRequest->id], [
                'client_id' => $client->id,
                'category_id' => $projectRequest->category_id,
                'title' => $projectRequest->title,
                'description' => $projectRequest->description,
                'status' => ProjectStatus::Pending,
            ]);

            return Contract::firstOrCreate(['quotation_id' => $selected->id], [
                'project_id' => $project->id,
                'status' => ContractStatus::Pending,
                'total_amount' => $selected->amount,
            ]);
        });

        return response()->json(['contract' => $contract->load('project'), 'message' => 'Proposal accepted.'], 201);
    }

    public function offices(Request $request): JsonResponse
    {
        $query = EngineeringOffice::query()->where('is_verified', true)->whereHas('user', fn ($users) => $users->where('is_active', true))->with(['specializations:id,office_id,label', 'category:id,name'])->withCount(['officeEngineers', 'ratings'])->withAvg('ratings', 'score');
        if ($request->filled('search')) {
            $term = $request->string('search')->toString();
            $query->where(fn ($offices) => $offices->where('name', 'like', "%{$term}%")->orWhere('city', 'like', "%{$term}%")->orWhere('description', 'like', "%{$term}%")->orWhereHas('specializations', fn ($specializations) => $specializations->where('label', 'like', "%{$term}%")));
        }

        return response()->json(['offices' => $query->latest()->paginate(24)->through(fn (EngineeringOffice $office) => $this->officeListItem($office)), 'specializations' => OfficeSpecialization::query()->whereHas('office', fn ($offices) => $offices->where('is_verified', true))->pluck('label')->unique()->values()]);
    }

    public function office(Request $request, EngineeringOffice $office): JsonResponse
    {
        abort_unless($office->is_verified && $office->user?->is_active, 404);

        return response()->json(['office' => $this->officeListItem($office->load(['specializations:id,office_id,label', 'category:id,name'])->loadCount(['officeEngineers', 'ratings'])->loadAvg('ratings', 'score'))]);
    }

    public function independentEngineers(Request $request): JsonResponse
    {
        $query = $this->eligibleIndependentEngineers()->with(['user:id,name,location', 'category:id,name'])->withCount('ratings')->withAvg('ratings', 'score')->withCount(['quotations as completed_projects_count' => fn ($quotations) => $quotations->whereHas('contract.project', fn ($projects) => $projects->where('status', ProjectStatus::Completed))]);
        if ($request->filled('search')) {
            $term = $request->string('search')->toString();
            $query->where(fn ($engineers) => $engineers->where('headline', 'like', "%{$term}%")->orWhere('bio', 'like', "%{$term}%")->orWhere('city', 'like', "%{$term}%")->orWhere('location', 'like', "%{$term}%")->orWhereHas('user', fn ($users) => $users->where('name', 'like', "%{$term}%"))->orWhereHas('category', fn ($categories) => $categories->where('name', 'like', "%{$term}%")));
        }

        return response()->json([
            'engineers' => $query->latest()->paginate(24)->through(fn (IndependentEngineer $engineer) => (new IndependentEngineerPublicResource($engineer))->resolve($request)),
            'categories' => Category::query()
                ->whereIn('id', $this->eligibleIndependentEngineers()->whereNotNull('category_id')->select('category_id'))
                ->orderBy('name')
                ->pluck('name')
                ->values(),
        ]);
    }

    public function independentEngineer(Request $request, IndependentEngineer $engineer): JsonResponse
    {
        abort_unless($this->eligibleIndependentEngineers()->whereKey($engineer->id)->exists(), 404);

        $profile = $engineer
            ->load(['user:id,name,location', 'category:id,name'])
            ->loadCount('ratings')
            ->loadAvg('ratings', 'score')
            ->loadCount([
                'quotations as completed_projects_count' => fn ($quotations) => $quotations
                    ->whereHas('contract.project', fn ($projects) => $projects->where('status', ProjectStatus::Completed)),
            ]);

        return response()->json(['engineer' => (new IndependentEngineerPublicResource($profile))->resolve($request)]);
    }

    public function contracts(Request $request): JsonResponse
    {
        $client = $this->client($request);
        $query = Contract::query()->whereHas('project', fn ($projects) => $projects->where('client_id', $client->id))->with(['project:id,client_id,title,starts_at,ends_at', 'quotation.proposer']);
        if ($request->filled('search')) {
            $term = $request->string('search')->toString();
            $query->where(function ($contracts) use ($term) {
                $contracts->where('id', 'like', "%{$term}%")
                    ->orWhereHas('project', fn ($projects) => $projects->where('title', 'like', "%{$term}%"))
                    ->orWhereHasMorph('quotation.proposer', [EngineeringOffice::class, IndependentEngineer::class], function ($professionals, $type) use ($term) {
                        if ($type === EngineeringOffice::class) {
                            $professionals->where('name', 'like', "%{$term}%");
                        } else {
                            $professionals->whereHas('user', fn ($users) => $users->where('name', 'like', "%{$term}%"));
                        }
                    });
            });
        }
        $contracts = $query->latest('updated_at')->paginate(24);
        $base = Contract::query()->whereHas('project', fn ($projects) => $projects->where('client_id', $client->id));

        return response()->json(['contracts' => $contracts->through(fn (Contract $contract) => $this->contractListItem($contract)), 'summary' => ['total' => (clone $base)->count(), 'awaiting_action' => (clone $base)->where('status', ContractStatus::Pending)->whereNull('signed_at')->count(), 'active' => (clone $base)->where('status', ContractStatus::Active)->count(), 'completed' => (clone $base)->where('status', ContractStatus::Completed)->count(), 'cancelled' => (clone $base)->where('status', ContractStatus::Cancelled)->count()]]);
    }

    public function contract(Request $request, Contract $contract): JsonResponse
    {
        $this->assertContract($request, $contract);

        return response()->json(['contract' => $this->contractDetailItem($contract->load(['project:id,client_id,title,description,starts_at,ends_at', 'quotation.proposer']))]);
    }

    public function financial(Request $request): JsonResponse
    {
        $client = $this->client($request);
        $scope = Contract::query()->whereHas('project', fn ($projects) => $projects->where('client_id', $client->id));
        $paidSql = 'COALESCE((SELECT SUM(payments.amount) FROM payments WHERE payments.contract_id = contracts.id AND payments.status = ?), 0)';
        $contracts = (clone $scope)->select('contracts.*')->selectRaw("{$paidSql} as recorded_amount", [PaymentStatus::Paid->value])->selectRaw("contracts.total_amount - {$paidSql} as remaining_amount", [PaymentStatus::Paid->value])->with(['project:id,client_id,title', 'quotation.proposer'])->latest('updated_at')->paginate(24);
        $contractIds = (clone $scope)->select('id');
        $recorded = Payment::query()->whereIn('contract_id', $contractIds)->where('status', PaymentStatus::Paid);
        $remaining = (clone $scope)->selectRaw("SUM(contracts.total_amount - {$paidSql}) as amount", [PaymentStatus::Paid->value])->value('amount');
        $activities = (clone $recorded)->with(['contract.project:id,title'])->latest('paid_at')->latest()->limit(10)->get();

        return response()->json(['summary' => ['total_contract_value' => (string) ((clone $scope)->sum('total_amount')), 'recorded_payments' => (string) ((clone $recorded)->sum('amount')), 'remaining_amount' => (string) ($remaining ?? 0), 'active_commitments' => (clone $scope)->where('status', ContractStatus::Active)->count()], 'projects' => $contracts->through(fn (Contract $contract) => $this->financialProjectItem($contract)), 'recent_activity' => $activities->map(fn (Payment $payment) => ['id' => $payment->id, 'reference' => $payment->reference, 'amount' => (string) $payment->amount, 'status' => $payment->status->value, 'paid_at' => $payment->paid_at?->toIso8601String(), 'project' => $payment->contract?->project?->only(['id', 'title'])])->values()]);
    }

    public function tickets(Request $request): JsonResponse
    {
        $client = $this->client($request);
        $tickets = $client->supportTickets()->withCount('replies')->latest('updated_at')->paginate(25);
        $base = $client->supportTickets();

        return response()->json(['tickets' => $tickets->through(fn (SupportTicket $ticket) => $this->ticketListItem($ticket)), 'summary' => ['open' => (clone $base)->whereIn('status', ['open', 'in_progress'])->count(), 'awaiting_reply' => (clone $base)->where('status', 'awaiting_reply')->count(), 'resolved' => (clone $base)->whereIn('status', ['resolved', 'closed'])->count()]]);
    }

    public function storeTicket(Request $request): JsonResponse
    {
        $data = $request->validate(['subject' => ['required', 'string', 'min:3', 'max:255', 'not_regex:/^\s*$/'], 'body' => ['required', 'string', 'min:3', 'max:10000', 'not_regex:/^\s*$/'], 'priority' => ['required', Rule::in(['low', 'normal', 'high'])]]);
        $ticket = $this->client($request)->supportTickets()->create($data);

        return response()->json(['ticket' => $this->ticketListItem($ticket->fresh())], 201);
    }

    public function ticket(Request $request, SupportTicket $ticket): JsonResponse
    {
        abort_unless($ticket->client_id === $this->client($request)->id, 404);

        return response()->json(['ticket' => $this->ticketDetailItem($ticket->load('replies.user:id,name'))]);
    }

    public function settings(Request $request): JsonResponse
    {
        $settings = $this->client($request)->setting()->firstOrCreate([])->fresh();

        return response()->json(['settings' => $this->settingsItem($settings)]);
    }

    public function updateSettings(Request $request): JsonResponse
    {
        $data = $request->validate(['locale' => ['sometimes', 'string', 'max:10'], 'timezone' => ['sometimes', 'timezone'], 'date_format' => ['sometimes', 'string', 'max:30'], 'notifications' => ['nullable', 'array'], 'privacy' => ['nullable', 'array']]);

        $settings = $this->client($request)->setting()->firstOrCreate([]);
        $settings->update($data);

        return response()->json(['settings' => $this->settingsItem($settings->fresh())]);
    }

    public function profile(Request $request): JsonResponse
    {
        return response()->json(['profile' => (new ClientProfileResource($this->client($request)->load('user')))->resolve($request)]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $data = $request->validate(['name' => ['sometimes', 'string', 'min:2', 'max:255', 'not_regex:/^\s*$/'], 'phone' => ['nullable', 'string', 'max:50'], 'location' => ['nullable', 'string', 'max:255'], 'company_name' => ['nullable', 'string', 'max:255'], 'address' => ['nullable', 'string', 'max:1000']]);
        $request->user()->update(collect($data)->only(['name', 'phone', 'location'])->all());
        $this->client($request)->update(collect($data)->only(['company_name', 'address', 'phone'])->all());

        return $this->profile($request);
    }

    public function changeEmail(Request $request): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($request->user()->id)], 'current_password' => ['required', 'current_password']]);
        $request->user()->update(['email' => $data['email'], 'email_verified_at' => null]);

        return $this->profile($request);
    }

    public function security(Request $request): JsonResponse
    {
        $currentSessionId = $request->session()->getId();
        $sessions = DB::table('sessions')->where('user_id', $request->user()->id)->orderByDesc('last_activity')->get(['id', 'ip_address', 'user_agent', 'last_activity'])->map(fn ($session) => [
            'current' => $session->id === $currentSessionId,
            'ip_address' => $session->ip_address,
            'user_agent' => $session->user_agent,
            'last_activity_at' => \Illuminate\Support\Carbon::createFromTimestamp($session->last_activity)->toIso8601String(),
        ]);

        return response()->json(['sessions' => $sessions]);
    }

    public function changePassword(Request $request): JsonResponse
    {
        $data = $request->validate(['current_password' => ['required', 'current_password'], 'password' => ['required', 'confirmed', Password::defaults()]]);
        $request->user()->update(['password' => Hash::make($data['password'])]);

        return response()->json(['message' => 'Password updated.']);
    }

    public function notifications(Request $request): JsonResponse
    {
        return response()->json(['notifications' => $request->user()->notifications()->latest()->paginate(30)->through(fn (Notification $notification) => $this->notificationItem($notification))]);
    }

    public function readNotification(Request $request, Notification $notification): JsonResponse
    {
        abort_unless($notification->user_id === $request->user()->id, 404);
        $notification->update(['read_at' => now()]);

        return response()->json(['notification' => $this->notificationItem($notification->fresh())]);
    }

    public function replyTicket(Request $request, SupportTicket $ticket): JsonResponse
    {
        abort_unless($ticket->client_id === $this->client($request)->id, 404);
        abort_if(in_array($ticket->status, ['closed', 'resolved'], true), 422, 'This ticket is closed.');
        $data = $request->validate(['body' => ['required', 'string', 'max:10000']]);

        $reply = $ticket->replies()->create($data + ['user_id' => $request->user()->id]);

        return response()->json(['reply' => ['id' => $reply->id, 'body' => $reply->body, 'sender' => ['name' => $request->user()->name, 'type' => 'client'], 'created_at' => $reply->created_at?->toIso8601String()]], 201);
    }

    public function messages(Request $request): JsonResponse
    {
        $user = $request->user();

        $conversations = Conversation::query()
            ->whereHas('participants', fn ($q) => $q->whereKey($user->id))
            ->with(['participants:id,name', 'latestMessage'])
            ->withMax('messages', 'created_at')
            ->orderByRaw('COALESCE(messages_max_created_at, conversations.created_at) DESC')
            ->paginate(25);
        $conversations->through(fn (Conversation $conversation) => (new ConversationListResource($conversation))->toArray($request));

        return response()->json(['conversations' => $conversations]);
    }

    public function conversation(Request $request, Conversation $conversation): JsonResponse
    {
        abort_unless($conversation->participants()->whereKey($request->user()->id)->exists(), 404);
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

    public function documents(Request $request): JsonResponse
    {
        $projects = $this->client($request)->projects()->select('id');
        $query = Attachment::where('attachable_type', Project::class)->whereIn('attachable_id', $projects)->with('attachable:id,title')->latest();
        if ($request->filled('search')) {
            $term = $request->string('search')->toString();
            $query->where('original_name', 'like', "%{$term}%");
        }

        return response()->json(['documents' => $query->paginate(20)->through(fn (Attachment $attachment) => $this->documentItem($attachment))]);
    }

    public function document(Request $request, Attachment $attachment): JsonResponse
    {
        $this->assertAttachment($request, $attachment);

        return response()->json(['document' => $this->documentItem($attachment)]);
    }

    public function downloadDocument(Request $request, Attachment $attachment): StreamedResponse
    {
        $this->assertAttachment($request, $attachment);
        abort_unless(Storage::disk($attachment->disk)->exists($attachment->path), 404);

        return Storage::disk($attachment->disk)->download($attachment->path, $attachment->original_name, ['Content-Type' => $attachment->mime_type ?? 'application/octet-stream']);
    }

    private function projectListItem(Project $project): array
    {
        $provider = $project->contract?->quotation?->proposer;
        $name = $provider?->name ?? $provider?->full_name ?? $provider?->user?->name;
        $milestone = $project->milestones->first();

        return ['id' => $project->id, 'reference' => "PRJ-{$project->id}", 'title' => $project->title, 'category' => $project->category?->name, 'status' => $project->status->value, 'progress' => max(0, min(100, (int) ($project->progress ?? 0))), 'assigned_to' => $name === null ? null : ['name' => $name, 'type' => $provider instanceof EngineeringOffice ? 'office' : 'independent_engineer'], 'starts_at' => $project->starts_at?->toIso8601String(), 'deadline' => $project->ends_at?->toIso8601String(), 'next_milestone' => $milestone === null ? null : ['title' => $milestone->title, 'due_at' => $milestone->due_at?->toIso8601String()], 'updated_at' => $project->updated_at?->toIso8601String()];
    }

    private function projectDetailItem(Project $project): array
    {
        $contract = $project->contract;
        $provider = $contract?->quotation?->proposer;
        $providerName = $provider?->name ?? $provider?->full_name ?? $provider?->user?->name;
        $recordedAmount = $contract === null
            ? null
            : (string) Payment::query()->where('contract_id', $contract->id)->where('status', PaymentStatus::Paid)->sum('amount');
        $totalAmount = $contract?->total_amount === null ? null : (string) $contract->total_amount;

        return [
            'id' => $project->id,
            'title' => $project->title,
            'description' => $project->description,
            'status' => $project->status->value,
            'progress' => max(0, min(100, (int) ($project->progress ?? 0))),
            'starts_at' => $project->starts_at?->toIso8601String(),
            'ends_at' => $project->ends_at?->toIso8601String(),
            'created_at' => $project->created_at?->toIso8601String(),
            'updated_at' => $project->updated_at?->toIso8601String(),
            'can_edit' => in_array($project->status, [ProjectStatus::Draft, ProjectStatus::Pending], true),
            'category' => $project->category ? ['id' => $project->category->id, 'name' => $project->category->name] : null,
            'provider' => $providerName === null ? null : ['name' => $providerName, 'type' => $provider instanceof EngineeringOffice ? 'office' : 'independent_engineer'],
            'contract' => $contract === null ? null : ['id' => $contract->id, 'status' => $contract->status->value, 'total_amount' => $totalAmount, 'signed_at' => $contract->signed_at?->toIso8601String()],
            'financial' => $contract === null ? null : ['recorded_amount' => $recordedAmount, 'remaining_amount' => (string) max(0, (float) ($contract->total_amount ?? 0) - (float) $recordedAmount)],
            'request' => $project->projectRequest ? ['id' => $project->projectRequest->id, 'title' => $project->projectRequest->title, 'category' => $project->projectRequest->category?->name] : null,
            'documents' => $project->attachments->map(fn (Attachment $attachment) => ['id' => $attachment->id, 'name' => $attachment->original_name, 'mime_type' => $attachment->mime_type, 'size' => $attachment->size, 'created_at' => $attachment->created_at?->toIso8601String()])->values(),
        ];
    }

    private function requestListItem(ProjectRequest $request): array
    {
        $provider = $request->project?->contract?->quotation?->proposer;
        $name = $provider?->name ?? $provider?->full_name ?? $provider?->user?->name;
        $status = $request->project_exists ? 'accepted' : ($request->quotations_count > 0 ? 'receiving_proposals' : 'open');

        return ['id' => $request->id, 'reference' => "REQ-{$request->id}", 'title' => $request->title, 'category' => $request->category?->name, 'status' => $status, 'budget' => $request->budget === null ? null : (string) $request->budget, 'target_execution_date' => $request->target_execution_date?->toIso8601String(), 'created_at' => $request->created_at?->toIso8601String(), 'updated_at' => $request->updated_at?->toIso8601String(), 'proposal_count' => $request->quotations_count, 'selected_professional' => $name === null ? null : ['name' => $name, 'type' => $provider instanceof EngineeringOffice ? 'office' : 'independent_engineer'], 'linked_project_id' => $request->project?->id];
    }

    private function requestDetailItem(ProjectRequest $request): array
    {
        $quotations = $request->quotations;
        $accepted = $quotations->first(fn (Quotation $quotation) => $quotation->status === QuotationStatus::Accepted);
        $provider = $accepted?->proposer;
        $providerName = $provider?->name ?? $provider?->full_name ?? $provider?->user?->name;
        $status = $request->project !== null ? 'accepted' : ($quotations->isNotEmpty() ? 'receiving_proposals' : 'open');

        return [
            'id' => $request->id,
            'reference' => "REQ-{$request->id}",
            'title' => $request->title,
            'description' => $request->description,
            'category' => $request->category?->name,
            'status' => $status,
            'budget' => $request->budget === null ? null : (string) $request->budget,
            'target_execution_date' => $request->target_execution_date?->toIso8601String(),
            'requested_for_future' => (bool) $request->requested_for_future,
            'created_at' => $request->created_at?->toIso8601String(),
            'updated_at' => $request->updated_at?->toIso8601String(),
            'proposal_summary' => [
                'total' => (int) ($request->quotations_count ?? $quotations->count()),
                'submitted' => $quotations->where('status', QuotationStatus::Submitted)->count(),
                'accepted' => $accepted === null ? null : [
                    'provider' => $providerName === null ? null : ['name' => $providerName, 'type' => $provider instanceof EngineeringOffice ? 'office' : 'independent_engineer'],
                    'amount' => (string) $accepted->amount,
                ],
            ],
        ];
    }

    private function officeListItem(EngineeringOffice $office): array
    {
        $rating = $office->ratings_avg_score === null ? (float) $office->rating : (float) $office->ratings_avg_score;

        return ['id' => $office->id, 'slug' => $office->slug, 'name' => $office->name, 'headline' => $office->headline, 'description' => $office->description, 'logo_path' => $office->logo_path, 'city' => $office->hq_city ?? $office->city, 'category' => $office->category?->name, 'specializations' => $office->specializations->pluck('label')->values(), 'is_verified' => $office->is_verified, 'rating' => $rating > 0 ? $rating : null, 'reviews_count' => $office->ratings_count, 'engineers_count' => $office->office_engineers_count, 'years_active' => $office->years_active];
    }

    private function eligibleIndependentEngineers()
    {
        return IndependentEngineer::query()->where('status', 'active')->where(fn ($engineers) => $engineers->where('is_verified', true)->orWhere('verification_status', 'approved'))->whereHas('user', fn ($users) => $users->where('role', UserRole::Engineer))->whereDoesntHave('user.engineerProfile', fn ($profiles) => $profiles->whereNotNull('engineering_office_id'));
    }

    private function contractListItem(Contract $contract): array
    {
        $professional = $contract->quotation?->proposer;
        $name = $professional?->name ?? $professional?->full_name ?? $professional?->user?->name;

        return ['id' => $contract->id, 'reference' => 'CTR-'.$contract->id, 'status' => $contract->status->value, 'project' => $contract->project?->only(['id', 'title']), 'professional' => $name === null ? null : ['name' => $name, 'type' => $professional instanceof EngineeringOffice ? 'office' : 'independent_engineer', 'avatar_path' => $professional?->logo_path ?? $professional?->user?->avatar_path], 'total_amount' => $contract->total_amount === null ? null : (string) $contract->total_amount, 'created_at' => $contract->created_at?->toIso8601String(), 'signed_at' => $contract->signed_at?->toIso8601String(), 'starts_at' => $contract->project?->starts_at?->toIso8601String(), 'ends_at' => $contract->project?->ends_at?->toIso8601String(), 'updated_at' => $contract->updated_at?->toIso8601String(), 'requires_client_action' => $contract->status === ContractStatus::Pending && $contract->signed_at === null];
    }

    private function proposalItem(Quotation $quotation): array
    {
        $provider = $quotation->proposer;
        $providerType = $provider instanceof EngineeringOffice ? 'office' : 'independent_engineer';
        $providerName = $provider instanceof EngineeringOffice
            ? $provider->name
            : ($provider?->user?->name ?? $provider?->headline ?? 'Independent Engineer');
        $projectRequest = $quotation->projectRequest;
        $isExpired = $quotation->valid_until !== null && $quotation->valid_until->isBefore(today());

        return [
            'id' => $quotation->id,
            'status' => $quotation->status->value,
            'amount' => (string) $quotation->amount,
            'timeline_days' => $quotation->timeline_days,
            'summary' => $quotation->summary,
            'methodology' => $quotation->methodology,
            'valid_until' => $quotation->valid_until?->toDateString(),
            'submitted_at' => $quotation->submitted_at?->toIso8601String(),
            'created_at' => $quotation->created_at?->toIso8601String(),
            'updated_at' => $quotation->updated_at?->toIso8601String(),
            'provider' => [
                'name' => $providerName,
                'type' => $providerType,
            ],
            'request' => $projectRequest ? [
                'id' => $projectRequest->id,
                'title' => $projectRequest->title,
                'category' => $projectRequest->category?->name,
                'project_id' => $projectRequest->project?->id,
            ] : null,
            'can_accept' => app(\App\Services\IndependentEngineerAccess::class)->canAcceptProposal($quotation)
                && $quotation->status === QuotationStatus::Submitted
                && ! $isExpired
                && $projectRequest !== null
                && $projectRequest->project === null,
        ];
    }

    private function contractDetailItem(Contract $contract): array
    {
        return $this->contractListItem($contract) + ['terms' => $contract->terms, 'project_description' => $contract->project?->description, 'quotation_id' => $contract->quotation_id];
    }

    private function financialProjectItem(Contract $contract): array
    {
        $recorded = (string) ($contract->recorded_amount ?? 0);

        return $this->contractListItem($contract) + ['recorded_amount' => $recorded, 'remaining_amount' => (string) ($contract->remaining_amount ?? $contract->total_amount ?? 0), 'financial_status' => str_replace(['0', '.', '-'], '', $recorded) === '' ? 'no_payments_recorded' : 'recorded_payment'];
    }

    private function ticketListItem(SupportTicket $ticket): array
    {
        return ['id' => $ticket->id, 'reference' => 'SUP-'.$ticket->id, 'subject' => $ticket->subject, 'status' => $ticket->status, 'priority' => $ticket->priority, 'created_at' => $ticket->created_at?->toIso8601String(), 'updated_at' => $ticket->updated_at?->toIso8601String(), 'replies_count' => $ticket->replies_count ?? 0];
    }

    private function ticketDetailItem(SupportTicket $ticket): array
    {
        return $this->ticketListItem($ticket) + [
            'body' => $ticket->body,
            'replies' => $ticket->replies->map(fn ($reply) => [
                'id' => $reply->id,
                'body' => $reply->body,
                'sender' => ['name' => $reply->user?->name ?? 'Support team', 'type' => $reply->user_id === $ticket->client?->user_id ? 'client' : 'support'],
                'created_at' => $reply->created_at?->toIso8601String(),
            ])->values(),
        ];
    }

    private function settingsItem(ClientSetting $settings): array
    {
        return [
            'locale' => $settings->locale ?? 'en',
            'timezone' => $settings->timezone ?? 'UTC',
            'date_format' => $settings->date_format ?? 'Y-m-d',
        ];
    }

    private function client(Request $request): Client
    {
        return $request->user()->clientProfile()->firstOrFail();
    }

    private function assertProject(Request $request, Project $project): void
    {
        abort_unless($project->client_id === $this->client($request)->id, 404);
    }

    private function assertRequest(Request $request, ProjectRequest $item): void
    {
        abort_unless($item->client_id === $this->client($request)->id, 404);
    }

    private function assertContract(Request $request, Contract $contract): void
    {
        abort_unless($contract->project && $contract->project->client_id === $this->client($request)->id, 404);
    }

    private function assertAttachment(Request $request, Attachment $attachment): void
    {
        abort_unless($attachment->attachable_type === Project::class && $attachment->attachable && $attachment->attachable->client_id === $this->client($request)->id, 404);
    }

    private function documentItem(Attachment $attachment): array
    {
        return [
            'id' => $attachment->id,
            'name' => $attachment->original_name,
            'mime_type' => $attachment->mime_type,
            'size' => $attachment->size,
            'created_at' => $attachment->created_at?->toIso8601String(),
            'project' => $attachment->attachable ? [
                'id' => $attachment->attachable->id,
                'title' => $attachment->attachable->title,
            ] : null,
        ];
    }

    private function notificationItem(Notification $notification): array
    {
        return [
            'id' => $notification->id,
            'type' => $notification->type->value,
            'title' => $notification->title,
            'body' => $notification->body,
            'read_at' => $notification->read_at?->toIso8601String(),
            'created_at' => $notification->created_at?->toIso8601String(),
        ];
    }
}
