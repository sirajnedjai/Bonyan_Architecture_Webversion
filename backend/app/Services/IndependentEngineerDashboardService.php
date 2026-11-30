<?php

namespace App\Services;

use App\Enums\ContractStatus;
use App\Enums\ProjectStatus;
use App\Models\Contract;
use App\Models\IndependentEngineer;
use App\Models\ProjectRequest;
use Illuminate\Database\Eloquent\Builder;

class IndependentEngineerDashboardService
{
    private const PREVIEW_LIMIT = 4;

    private const CURRENCY = 'DZD';

    public function __construct(private readonly IndependentEngineerAccess $access, private readonly RatingSummaryService $ratings) {}

    /** @return array<string, mixed> */
    public function overview(IndependentEngineer $engineer): array
    {
        $proposals = $this->access->proposals($engineer);
        $projects = $this->access->projects($engineer);
        $availableRequests = ProjectRequest::query()->whereNull('target_office_id')->doesntHave('project');
        if ($this->access->affiliated($engineer)) {
            $availableRequests->whereRaw('1 = 0');
        }
        $ratings = $this->ratings->forEngineer($engineer);

        return [
            'profile' => [
                'verification_status' => $engineer->verification_status,
                'can_submit_proposals' => $this->access->canSubmitProposals($engineer),
                'availability' => $engineer->availability,
            ],
            'metrics' => [
                // A contract is created from an accepted proposal. Draft and cancelled
                // contracts are excluded because they are not active contractual work.
                'contracted_value' => $this->decimalString($this->contracts($engineer)->sum('total_amount')),
                'active_projects' => (clone $projects)->where('status', ProjectStatus::Active)->count(),
                // Available means unawarded: a request without a resulting project.
                'available_requests' => (clone $availableRequests)->count(),
                'average_rating' => $ratings['average_rating'],
                'ratings_count' => $ratings['ratings_count'],
            ],
            'currency' => self::CURRENCY,
            'projects' => (clone $projects)
                ->where('status', ProjectStatus::Active)
                ->with('client.user:id,name')
                ->orderByRaw('CASE WHEN ends_at IS NULL THEN 1 ELSE 0 END')
                ->orderBy('ends_at')
                ->orderByDesc('updated_at')
                ->limit(self::PREVIEW_LIMIT)
                ->get()
                ->map(fn ($project) => [
                    'id' => $project->id,
                    'title' => $project->title,
                    'status' => $project->status->value,
                    'progress' => (int) $project->progress,
                    'ends_at' => $project->ends_at?->toIso8601String(),
                    'client' => $project->client?->user ? ['name' => $project->client->user->name] : null,
                ])->values(),
            'requests' => (clone $availableRequests)
                ->with('client.user:id,name', 'category:id,name')
                ->latest()
                ->limit(self::PREVIEW_LIMIT)
                ->get()
                ->map(fn ($request) => [
                    'id' => $request->id,
                    'title' => $request->title,
                    'category' => $request->category ? ['id' => $request->category->id, 'name' => $request->category->name] : null,
                    'client' => $request->client?->user ? ['name' => $request->client->user->name] : null,
                    'target_execution_date' => $request->target_execution_date?->toIso8601String(),
                    'budget' => $request->budget === null ? null : $this->decimalString($request->budget),
                    'created_at' => $request->created_at?->toIso8601String(),
                ])->values(),
            'proposals' => (clone $proposals)
                ->with('projectRequest:id,title')
                ->latest()
                ->limit(self::PREVIEW_LIMIT)
                ->get()
                ->map(fn ($proposal) => [
                    'id' => $proposal->id,
                    'status' => $proposal->status->value,
                    'amount' => $this->decimalString($proposal->amount),
                    'timeline_days' => $proposal->timeline_days,
                    'created_at' => $proposal->created_at?->toIso8601String(),
                    'valid_until' => $proposal->valid_until?->toIso8601String(),
                    'request' => $proposal->projectRequest ? ['id' => $proposal->projectRequest->id, 'title' => $proposal->projectRequest->title] : null,
                ])->values(),
        ];
    }

    private function contracts(IndependentEngineer $engineer): Builder
    {
        return Contract::query()
            ->whereHas('quotation', fn (Builder $quotations) => $quotations
                ->where('proposer_type', IndependentEngineer::class)
                ->where('proposer_id', $engineer->id))
            ->whereIn('status', [ContractStatus::Pending, ContractStatus::Active, ContractStatus::Completed]);
    }

    private function decimalString(mixed $value): string
    {
        $decimal = trim((string) ($value ?? '0'));
        if (! str_contains($decimal, '.')) {
            return $decimal.'.00';
        }
        [$whole, $fraction] = explode('.', $decimal, 2);

        return ($whole === '' ? '0' : $whole).'.'.str_pad(substr($fraction, 0, 2), 2, '0');
    }
}
