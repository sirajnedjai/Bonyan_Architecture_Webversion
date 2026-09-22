<?php

namespace App\Services;

use App\Enums\ContractStatus;
use App\Enums\ProjectStatus;
use App\Enums\QuotationStatus;
use App\Models\Client;
use App\Models\Contract;
use App\Models\ProjectActivity;
use App\Models\Quotation;
use Illuminate\Support\Collection;

class ClientDashboardService
{
    /** @return array<string, mixed> */
    public function overview(Client $client): array
    {
        $projects = $client->projects();
        $requests = $client->projectRequests();
        $requestIds = (clone $requests)->select('id');
        $projectIds = (clone $projects)->select('id');

        $activeProjects = (clone $projects)->where('status', ProjectStatus::Active)->with([
            'category:id,name', 'contract.quotation.proposer',
            'milestones' => fn ($query) => $query->where('due_at', '>=', now())->orderBy('due_at'),
        ])->orderBy('ends_at')->limit(3)->get()->map(fn ($project) => $this->projectSummary($project))->values();

        $latestRequests = (clone $requests)->with('category:id,name')->withCount('quotations')->withExists('project')->latest()->limit(4)->get()
            ->map(fn ($request) => [
                'id' => $request->id, 'title' => $request->title, 'category' => $request->category?->name,
                'created_at' => $request->created_at?->toIso8601String(), 'proposals_count' => $request->quotations_count,
                'status' => $request->project_exists ? 'accepted' : ($request->quotations_count > 0 ? 'receiving_proposals' : 'pending'),
            ])->values();

        $contracts = Contract::query()->whereHas('project', fn ($query) => $query->where('client_id', $client->id))
            ->whereIn('status', [ContractStatus::Draft, ContractStatus::Pending])->with(['project:id,title', 'quotation.proposer'])
            ->latest()->limit(3)->get()->map(fn (Contract $contract) => [
                'id' => $contract->id, 'reference' => "Contract #{$contract->id}", 'project' => $contract->project?->title,
                'provider' => $this->providerName($contract->quotation?->proposer), 'status' => $contract->status->value,
                'created_at' => $contract->created_at?->toIso8601String(),
            ])->values();

        $upcoming = collect();
        (clone $projects)->where('status', ProjectStatus::Active)->with(['milestones' => fn ($query) => $query->where('due_at', '>=', now())->orderBy('due_at')])->get()
            ->each(function ($project) use ($upcoming): void {
                if (($milestone = $project->milestones->first()) !== null) {
                    $upcoming->push(['type' => 'milestone', 'title' => $milestone->title, 'project' => $project->title, 'date' => $milestone->due_at?->toIso8601String()]);
                }
                if ($project->ends_at !== null && $project->ends_at->isFuture()) {
                    $upcoming->push(['type' => 'deadline', 'title' => 'Project deadline', 'project' => $project->title, 'date' => $project->ends_at->toIso8601String()]);
                }
            });

        return [
            'client' => $client->loadMissing('user:id,name,email'),
            'metrics' => [
                'total_projects' => (clone $projects)->count(),
                'active_projects' => (clone $projects)->where('status', ProjectStatus::Active)->count(),
                'pending_requests' => (clone $requests)->doesntHave('project')->count(),
                'proposals_received' => Quotation::query()->whereIn('project_request_id', $requestIds)->where('status', QuotationStatus::Submitted)->count(),
                'active_contracts' => Contract::query()->whereHas('project', fn ($query) => $query->where('client_id', $client->id))->where('status', ContractStatus::Active)->count(),
                'open_support_tickets' => $client->supportTickets()->whereIn('status', ['open', 'in_progress'])->count(),
            ],
            'active_projects' => $activeProjects,
            'requests' => $latestRequests,
            'contracts_requiring_attention' => $contracts,
            'recent_activity' => $this->recentActivity($client, $projectIds, $requestIds),
            'upcoming' => $upcoming->filter(fn (array $item) => $item['date'] !== null)->sortBy('date')->take(3)->values(),
        ];
    }

    /** @return array<string, mixed> */
    private function projectSummary(object $project): array
    {
        $milestone = $project->milestones->first();

        return [
            'id' => $project->id, 'title' => $project->title, 'category' => $project->category?->name,
            'status' => $project->status->value, 'progress' => $project->progress,
            'provider' => $this->providerName($project->contract?->quotation?->proposer), 'deadline' => $project->ends_at?->toIso8601String(),
            'next_milestone' => $milestone === null ? null : ['title' => $milestone->title, 'due_at' => $milestone->due_at?->toIso8601String()],
        ];
    }

    /** @return Collection<int, array<string, mixed>> */
    private function recentActivity(Client $client, $projectIds, $requestIds): Collection
    {
        $projectActivities = ProjectActivity::query()->whereIn('project_id', $projectIds)->with('project:id,title')->latest()->limit(5)->get()
            ->map(fn (ProjectActivity $activity) => ['id' => "activity-{$activity->id}", 'type' => $activity->type, 'description' => $activity->note ?: 'A project update was recorded', 'entity' => $activity->project?->title, 'created_at' => $activity->created_at?->toIso8601String()]);
        $requests = (clone $client->projectRequests())->latest()->limit(3)->get()
            ->map(fn ($request) => ['id' => "request-{$request->id}", 'type' => 'request_created', 'description' => 'Project request submitted', 'entity' => $request->title, 'created_at' => $request->created_at?->toIso8601String()]);
        $proposals = Quotation::query()->whereIn('project_request_id', $requestIds)->whereNotNull('submitted_at')->with('projectRequest:id,title')->latest('submitted_at')->limit(3)->get()
            ->map(fn (Quotation $quotation) => ['id' => "proposal-{$quotation->id}", 'type' => 'proposal_received', 'description' => 'Proposal received', 'entity' => $quotation->projectRequest?->title, 'created_at' => $quotation->submitted_at?->toIso8601String()]);
        $contracts = Contract::query()->whereHas('project', fn ($query) => $query->where('client_id', $client->id))->with('project:id,title')->latest()->limit(3)->get()
            ->map(fn (Contract $contract) => ['id' => "contract-{$contract->id}", 'type' => 'contract_created', 'description' => 'Contract created', 'entity' => $contract->project?->title, 'created_at' => $contract->created_at?->toIso8601String()]);

        return $projectActivities->concat($requests)->concat($proposals)->concat($contracts)->filter(fn (array $item) => $item['created_at'] !== null)->sortByDesc('created_at')->take(8)->values();
    }

    private function providerName(?object $provider): ?string
    {
        return $provider?->name ?? $provider?->user?->name;
    }
}
