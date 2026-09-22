<?php

namespace App\Services;

use App\Enums\PaymentStatus;
use App\Enums\ProjectStatus;
use App\Enums\QuotationStatus;
use App\Models\Engineer;
use App\Models\EngineeringOffice;
use App\Models\Payment;
use App\Models\Project;
use App\Models\Quotation;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

class OfficeAnalyticsService
{
    public function __construct(private readonly OfficeFinancialService $financial) {}

    /** @return Builder<Project> */
    public function projects(EngineeringOffice $office): Builder
    {
        return Project::query()->whereHas('contract.quotation', fn (Builder $query) => $query
            ->where('proposer_type', EngineeringOffice::class)
            ->where('proposer_id', $office->id));
    }

    /** @return Builder<Quotation> */
    public function quotations(EngineeringOffice $office): Builder
    {
        return Quotation::query()
            ->where('proposer_type', EngineeringOffice::class)
            ->where('proposer_id', $office->id);
    }

    /** @return array<string, mixed> */
    public function payload(EngineeringOffice $office): array
    {
        $projects = $this->projects($office);
        $statusCounts = $this->projectStatusCounts($projects);
        $totalProjects = array_sum($statusCounts);
        $quotations = $this->quotations($office);
        $quotationStatusCounts = $this->quotationStatusCounts($quotations);
        $acceptedQuotations = $quotationStatusCounts[QuotationStatus::Accepted->value];
        $rejectedQuotations = $quotationStatusCounts[QuotationStatus::Rejected->value];
        $engineers = $office->engineers();
        $assignmentSummary = $this->assignmentSummary($office);

        return [
            'overview' => [
                'total_projects' => $totalProjects,
                'active_projects' => $statusCounts[ProjectStatus::Active->value],
                'completed_projects' => $statusCounts[ProjectStatus::Completed->value],
                'completion_rate' => $this->percentage($statusCounts[ProjectStatus::Completed->value], $totalProjects),
            ],
            'business' => [
                'submitted_quotations' => $quotationStatusCounts[QuotationStatus::Submitted->value],
                'accepted_quotations' => $acceptedQuotations,
                'quotation_acceptance_rate' => $this->percentage($acceptedQuotations, $acceptedQuotations + $rejectedQuotations),
                'unique_clients' => (clone $projects)->whereNotNull('client_id')->distinct('client_id')->count('client_id'),
            ],
            'team' => [
                'total_engineers' => (clone $engineers)->count(),
                'available_engineers' => (clone $engineers)->where('is_available', true)->count(),
                'engineers_with_active_assignments' => $assignmentSummary['engineers_with_active_assignments'],
                'active_assignments' => $assignmentSummary['active_assignments'],
            ],
            'financial' => collect($this->financial->summary($office))->only([
                'contracted_value', 'recorded_payments', 'outstanding_amount',
            ])->all(),
            'charts' => [
                'project_status' => collect(ProjectStatus::cases())->map(fn (ProjectStatus $status) => [
                    'status' => $status->value,
                    'count' => $statusCounts[$status->value],
                ])->values()->all(),
                'monthly_recorded_payments' => $this->monthlyRecordedPayments($office),
                'quotation_outcomes' => collect([
                    QuotationStatus::Submitted,
                    QuotationStatus::Accepted,
                    QuotationStatus::Rejected,
                    QuotationStatus::Expired,
                ])->map(fn (QuotationStatus $status) => [
                    'status' => $status->value,
                    'count' => $quotationStatusCounts[$status->value],
                ])->values()->all(),
                'engineer_workload' => $this->engineerWorkload($office),
            ],
        ];
    }

    /** @param Builder<Project> $projects
     * @return array<string, int>
     */
    private function projectStatusCounts(Builder $projects): array
    {
        $counts = (clone $projects)->select('status', DB::raw('COUNT(*) as aggregate'))
            ->groupBy('status')
            ->pluck('aggregate', 'status')
            ->map(fn ($count) => (int) $count)
            ->all();

        return collect(ProjectStatus::cases())->mapWithKeys(fn (ProjectStatus $status) => [
            $status->value => $counts[$status->value] ?? 0,
        ])->all();
    }

    /** @param Builder<Quotation> $quotations
     * @return array<string, int>
     */
    private function quotationStatusCounts(Builder $quotations): array
    {
        $counts = (clone $quotations)->select('status', DB::raw('COUNT(*) as aggregate'))
            ->groupBy('status')
            ->pluck('aggregate', 'status')
            ->map(fn ($count) => (int) $count)
            ->all();

        return collect(QuotationStatus::cases())->mapWithKeys(fn (QuotationStatus $status) => [
            $status->value => $counts[$status->value] ?? 0,
        ])->all();
    }

    /** @return array{active_assignments: int, engineers_with_active_assignments: int} */
    private function assignmentSummary(EngineeringOffice $office): array
    {
        $query = $this->activeAssignments($office);

        return [
            'active_assignments' => (clone $query)->count(),
            'engineers_with_active_assignments' => (clone $query)->distinct('project_engineers.engineer_id')->count('project_engineers.engineer_id'),
        ];
    }

    /** @return array<int, array{engineer_id: int, name: string, active_assignments: int}> */
    private function engineerWorkload(EngineeringOffice $office): array
    {
        $active = $this->activeAssignments($office)
            ->select('project_engineers.engineer_id', DB::raw('COUNT(*) as active_assignments'))
            ->groupBy('project_engineers.engineer_id');

        return Engineer::query()
            ->where('engineering_office_id', $office->id)
            ->leftJoinSub($active, 'active_assignments', fn ($join) => $join->on('active_assignments.engineer_id', '=', 'engineers.id'))
            ->orderByDesc('active_assignments.active_assignments')
            ->orderBy('engineers.full_name')
            ->get([
                'engineers.id as engineer_id',
                'engineers.full_name as name',
                DB::raw('COALESCE(active_assignments.active_assignments, 0) as active_assignments'),
            ])
            ->map(fn ($engineer) => [
                'engineer_id' => (int) $engineer->engineer_id,
                'name' => $engineer->name,
                'active_assignments' => (int) $engineer->active_assignments,
            ])
            ->all();
    }

    private function activeAssignments(EngineeringOffice $office)
    {
        return DB::table('project_engineers')
            ->join('engineers', 'engineers.id', '=', 'project_engineers.engineer_id')
            ->join('projects', 'projects.id', '=', 'project_engineers.project_id')
            ->join('contracts', 'contracts.project_id', '=', 'projects.id')
            ->join('quotations', 'quotations.id', '=', 'contracts.quotation_id')
            ->where('engineers.engineering_office_id', $office->id)
            ->where('projects.status', ProjectStatus::Active->value)
            ->where('quotations.proposer_type', EngineeringOffice::class)
            ->where('quotations.proposer_id', $office->id);
    }

    /** @return array<int, array{month: string, label: string, amount: string}> */
    private function monthlyRecordedPayments(EngineeringOffice $office): array
    {
        $start = now()->startOfMonth()->subMonths(5);
        $monthSql = match (DB::connection()->getDriverName()) {
            'sqlite' => "strftime('%Y-%m', payments.paid_at)",
            'pgsql' => "TO_CHAR(payments.paid_at, 'YYYY-MM')",
            default => "DATE_FORMAT(payments.paid_at, '%Y-%m')",
        };
        $amounts = Payment::query()
            ->whereIn('contract_id', $this->financial->contracts($office)->select('contracts.id'))
            ->where('status', PaymentStatus::Paid->value)
            ->whereNotNull('paid_at')
            ->where('paid_at', '>=', $start)
            ->selectRaw("{$monthSql} as month, SUM(payments.amount) as amount")
            ->groupBy('month')
            ->pluck('amount', 'month');

        return collect(range(0, 5))->map(function (int $offset) use ($start, $amounts): array {
            $month = $start->copy()->addMonths($offset);
            $key = $month->format('Y-m');

            return [
                'month' => $key,
                'label' => $month->format('M Y'),
                'amount' => $this->financial->decimal($amounts[$key] ?? 0),
            ];
        })->all();
    }

    private function percentage(int $numerator, int $denominator): float
    {
        return $denominator === 0 ? 0.0 : round(($numerator / $denominator) * 100, 2);
    }
}
