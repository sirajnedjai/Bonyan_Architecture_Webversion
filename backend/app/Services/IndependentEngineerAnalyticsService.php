<?php

namespace App\Services;

use App\Enums\PaymentStatus;
use App\Enums\ProjectStatus;
use App\Enums\QuotationStatus;
use App\Models\IndependentEngineer;
use App\Models\Payment;
use App\Models\Project;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

class IndependentEngineerAnalyticsService
{
    public function __construct(
        private readonly IndependentEngineerAccess $access,
        private readonly IndependentEngineerClientService $clients,
        private readonly IndependentEngineerFinancialService $financial,
        private readonly RatingSummaryService $ratings,
    ) {}

    /** @return array<string, mixed> */
    public function payload(IndependentEngineer $engineer): array
    {
        $projects = $this->access->projects($engineer);
        $projectStatuses = $this->projectStatusCounts($projects);
        $totalProjects = array_sum($projectStatuses);
        $proposalStatuses = $this->proposalStatusCounts($engineer);
        $ratings = $this->ratings->forEngineer($engineer);
        $financial = $this->financial->summary($engineer);

        return [
            'overview' => [
                'total_projects' => $totalProjects,
                'active_projects' => $projectStatuses[ProjectStatus::Active->value],
                'completed_projects' => $projectStatuses[ProjectStatus::Completed->value],
                'completion_rate' => $this->percentage($projectStatuses[ProjectStatus::Completed->value], $totalProjects),
            ],
            'business' => [
                'submitted_proposals' => $proposalStatuses[QuotationStatus::Submitted->value],
                'accepted_proposals' => $proposalStatuses[QuotationStatus::Accepted->value],
                'proposal_success_rate' => $this->percentage(
                    $proposalStatuses[QuotationStatus::Accepted->value],
                    $proposalStatuses[QuotationStatus::Accepted->value] + $proposalStatuses[QuotationStatus::Rejected->value],
                ),
                'total_clients' => $this->clients->clients($engineer)->count(),
            ],
            'reputation' => [
                'average_rating' => $ratings['average_rating'],
                'ratings_count' => $ratings['ratings_count'],
            ],
            'financial' => collect($financial)->only(['contracted_value', 'recorded_payments', 'outstanding_amount'])->all(),
            'currency' => 'DZD',
            'charts' => [
                'project_status' => collect(ProjectStatus::cases())->map(fn (ProjectStatus $status) => [
                    'status' => $status->value,
                    'count' => $projectStatuses[$status->value],
                ])->values()->all(),
                'proposal_outcomes' => collect([
                    QuotationStatus::Submitted,
                    QuotationStatus::Accepted,
                    QuotationStatus::Rejected,
                    QuotationStatus::Expired,
                ])->map(fn (QuotationStatus $status) => [
                    'status' => $status->value,
                    'count' => $proposalStatuses[$status->value],
                ])->values()->all(),
                'monthly_recorded_payments' => $this->monthlyRecordedPayments($engineer),
            ],
        ];
    }

    /** @param Builder<Project> $projects @return array<string, int> */
    private function projectStatusCounts(Builder $projects): array
    {
        $counts = (clone $projects)->select('status', DB::raw('COUNT(*) AS aggregate'))->groupBy('status')
            ->pluck('aggregate', 'status')->map(fn ($count) => (int) $count)->all();

        return collect(ProjectStatus::cases())->mapWithKeys(fn (ProjectStatus $status) => [$status->value => $counts[$status->value] ?? 0])->all();
    }

    /** @return array<string, int> */
    private function proposalStatusCounts(IndependentEngineer $engineer): array
    {
        // This exactly matches IndependentEngineerProjectRequestAccess::isExpired(): only
        // submitted quotations with a past valid_until are effectively expired.
        $effective = "CASE WHEN status = 'submitted' AND valid_until IS NOT NULL AND valid_until < ? THEN 'expired' ELSE status END";
        $counts = $this->access->proposals($engineer)->selectRaw("{$effective} AS effective_status, COUNT(*) AS aggregate", [today()])
            ->groupBy('effective_status')->pluck('aggregate', 'effective_status')
            ->map(fn ($count) => (int) $count)->all();

        return collect(QuotationStatus::cases())->mapWithKeys(fn (QuotationStatus $status) => [$status->value => $counts[$status->value] ?? 0])->all();
    }

    /** @return array<int, array{month: string, label: string, amount: string}> */
    private function monthlyRecordedPayments(IndependentEngineer $engineer): array
    {
        $start = now()->startOfMonth()->subMonths(5);
        $monthSql = match (DB::connection()->getDriverName()) {
            'sqlite' => "strftime('%Y-%m', payments.paid_at)",
            'pgsql' => "TO_CHAR(payments.paid_at, 'YYYY-MM')",
            default => "DATE_FORMAT(payments.paid_at, '%Y-%m')",
        };
        $amounts = Payment::query()->whereIn('contract_id', $this->financial->contracts($engineer)->select('contracts.id'))
            ->where('status', PaymentStatus::Paid->value)->whereNotNull('paid_at')->where('paid_at', '>=', $start)
            ->selectRaw("{$monthSql} AS month, SUM(payments.amount) AS amount")->groupBy('month')->pluck('amount', 'month');

        return collect(range(0, 5))->map(function (int $offset) use ($start, $amounts): array {
            $month = $start->copy()->addMonths($offset);
            $key = $month->format('Y-m');

            return ['month' => $key, 'label' => $month->format('M Y'), 'amount' => $this->financialAmount($amounts[$key] ?? 0)];
        })->all();
    }

    private function financialAmount(mixed $amount): string
    {
        return app(OfficeFinancialService::class)->decimal($amount);
    }

    private function percentage(int $numerator, int $denominator): float
    {
        return $denominator === 0 ? 0.0 : round(($numerator / $denominator) * 100, 2);
    }
}
