<?php

namespace App\Services;

use App\Enums\ContractStatus;
use App\Enums\PaymentStatus;
use App\Enums\ProjectStatus;
use App\Models\Client;
use App\Models\Contract;
use App\Models\EngineeringOffice;
use App\Models\Project;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

class OfficeClientService
{
    public function __construct(private readonly OfficeFinancialService $financial) {}

    /** @return Builder<Project> */
    public function projects(EngineeringOffice $office): Builder
    {
        return Project::query()->whereHas('contract.quotation', fn (Builder $quotations) => $quotations
            ->where('proposer_type', EngineeringOffice::class)
            ->where('proposer_id', $office->id));
    }

    /** @return Builder<Client> */
    public function clients(EngineeringOffice $office): Builder
    {
        return Client::query()->whereHas('projects', fn (Builder $projects) => $this->officeProjects($projects, $office));
    }

    /** @return Builder<Client> */
    public function listQuery(EngineeringOffice $office): Builder
    {
        return $this->clients($office)
            ->with('user:id,name,email,phone,location')
            ->withCount([
                'projects as projects_count' => fn (Builder $projects) => $this->officeProjects($projects, $office),
                'projects as active_projects_count' => fn (Builder $projects) => $this->officeProjects($projects, $office)
                    ->whereIn('status', [ProjectStatus::Active->value, ProjectStatus::OnHold->value]),
                'projects as completed_projects_count' => fn (Builder $projects) => $this->officeProjects($projects, $office)
                    ->where('status', ProjectStatus::Completed->value),
            ])
            ->selectSub(
                $this->projects($office)
                    ->selectRaw('MAX(projects.updated_at)')
                    ->whereColumn('projects.client_id', 'clients.id'),
                'last_project_activity_at',
            )
            ->orderByDesc('last_project_activity_at')
            ->orderByDesc('clients.id');
    }

    /** @param Collection<int, Client> $clients @return array<int, array{contracted_value: string, recorded_payments: string, outstanding_amount: string}> */
    public function financialSummaries(EngineeringOffice $office, Collection $clients): array
    {
        $ids = $clients->pluck('id')->filter()->values();
        $empty = ['contracted_value' => '0.00', 'recorded_payments' => '0.00', 'outstanding_amount' => '0.00'];
        $summaries = $ids->mapWithKeys(fn ($id) => [$id => $empty])->all();
        if ($ids->isEmpty()) {
            return $summaries;
        }

        $paidSql = 'COALESCE((SELECT SUM(payments.amount) FROM payments WHERE payments.contract_id = contracts.id AND payments.status = ?), 0)';
        $contracts = Contract::query()
            ->join('projects', 'projects.id', '=', 'contracts.project_id')
            ->join('quotations', 'quotations.id', '=', 'contracts.quotation_id')
            ->whereIn('projects.client_id', $ids)
            ->where('quotations.proposer_type', EngineeringOffice::class)
            ->where('quotations.proposer_id', $office->id)
            ->select([
                'projects.client_id', 'contracts.total_amount', 'contracts.status as contract_status', 'projects.status as project_status',
            ])
            ->selectRaw("{$paidSql} as recorded_payments", [PaymentStatus::Paid->value])
            ->get();

        foreach ($contracts as $contract) {
            $summary = $this->financial->summaryForAmounts(
                $contract->total_amount,
                $contract->recorded_payments,
                $contract->contract_status === ContractStatus::Cancelled->value || $contract->project_status === ProjectStatus::Cancelled->value,
            );
            $current = $summaries[$contract->client_id];
            $summaries[$contract->client_id] = [
                'contracted_value' => $this->financial->fromCents($this->financial->toCents($current['contracted_value']) + $this->financial->toCents($summary['contract_value'])),
                'recorded_payments' => $this->financial->fromCents($this->financial->toCents($current['recorded_payments']) + $this->financial->toCents($summary['recorded_payments'])),
                'outstanding_amount' => $this->financial->fromCents($this->financial->toCents($current['outstanding_amount']) + $this->financial->toCents($summary['outstanding_amount'])),
            ];
        }

        return $summaries;
    }

    /** @return array{total_clients: int, active_clients: int, repeat_clients: int, clients_with_outstanding: int} */
    public function metrics(EngineeringOffice $office): array
    {
        $clients = $this->clients($office);
        $allClients = (clone $clients)->get(['id']);
        $summaries = $this->financialSummaries($office, $allClients);

        return [
            'total_clients' => $allClients->count(),
            'active_clients' => (clone $clients)->whereHas('projects', fn (Builder $projects) => $this->officeProjects($projects, $office)
                ->whereIn('status', [ProjectStatus::Active->value, ProjectStatus::OnHold->value]))->count(),
            'repeat_clients' => (clone $clients)->whereHas('projects', fn (Builder $projects) => $this->officeProjects($projects, $office), '>=', 2)->count(),
            'clients_with_outstanding' => collect($summaries)->filter(fn (array $summary) => $this->financial->toCents($summary['outstanding_amount']) > 0)->count(),
        ];
    }

    /** @return Builder<Project> */
    private function officeProjects(Builder $projects, EngineeringOffice $office): Builder
    {
        return $projects->whereHas('contract.quotation', fn (Builder $quotations) => $quotations
            ->where('proposer_type', EngineeringOffice::class)
            ->where('proposer_id', $office->id));
    }
}
