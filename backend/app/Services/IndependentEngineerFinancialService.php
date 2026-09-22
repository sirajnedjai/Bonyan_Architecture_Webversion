<?php

namespace App\Services;

use App\Enums\ContractStatus;
use App\Enums\PaymentStatus;
use App\Models\Contract;
use App\Models\IndependentEngineer;
use App\Models\Payment;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Pagination\LengthAwarePaginator;

class IndependentEngineerFinancialService
{
    public function __construct(private readonly OfficeFinancialService $amounts) {}

    /** @return Builder<Contract> */
    public function contracts(IndependentEngineer $engineer): Builder
    {
        return Contract::query()->whereHas('quotation', fn (Builder $query) => $query
            ->where('proposer_type', IndependentEngineer::class)
            ->where('proposer_id', $engineer->id)
            ->where('status', 'accepted'));
    }

    public function ownedContract(IndependentEngineer $engineer, Contract $contract): Contract
    {
        return $this->contracts($engineer)->whereKey($contract->id)->firstOrFail();
    }

    /** @return array{contracted_value: string, recorded_payments: string, outstanding_amount: string, active_contracts_count: int, completed_contracts_count: int} */
    public function summary(IndependentEngineer $engineer): array
    {
        $contracts = $this->contracts($engineer);
        $ids = (clone $contracts)->select('contracts.id');
        $paid = Payment::query()->whereIn('contract_id', $ids)->where('status', PaymentStatus::Paid->value)->sum('amount');
        $outstanding = 0;
        (clone $contracts)->with('project')->withSum(['payments as recorded_payments' => fn (Builder $query) => $query->where('status', PaymentStatus::Paid->value)], 'amount')->get()
            ->each(function (Contract $contract) use (&$outstanding): void {
                $outstanding += $this->amounts->toCents($this->amounts->summaryForContract($contract, $contract->project)['outstanding_amount']);
            });

        return [
            'contracted_value' => $this->amounts->decimal((clone $contracts)->sum('total_amount')),
            'recorded_payments' => $this->amounts->decimal($paid),
            'outstanding_amount' => $this->amounts->fromCents($outstanding),
            'active_contracts_count' => (clone $contracts)->where('status', ContractStatus::Active->value)->count(),
            'completed_contracts_count' => (clone $contracts)->where('status', ContractStatus::Completed->value)->count(),
        ];
    }

    /** @return LengthAwarePaginator<Contract> */
    public function paginatedContracts(IndependentEngineer $engineer, ?string $status, ?string $search, int $perPage = 20): LengthAwarePaginator
    {
        return $this->contracts($engineer)
            ->with('project.client.user:id,name')
            ->withExists('invoice')
            ->withSum(['payments as recorded_payments' => fn (Builder $query) => $query->where('status', PaymentStatus::Paid->value)], 'amount')
            ->when($status, fn (Builder $query) => $query->where('status', $status))
            ->when($search, fn (Builder $query) => $query->where(function (Builder $query) use ($search): void {
                $query->whereHas('project', fn (Builder $projects) => $projects->where('title', 'like', "%{$search}%"))
                    ->orWhereHas('project.client.user', fn (Builder $users) => $users->where('name', 'like', "%{$search}%"));
            }))
            ->latest('contracts.updated_at')->paginate($perPage)->withQueryString();
    }

    /** @return array<string, mixed> */
    public function contractItem(Contract $contract): array
    {
        $project = $contract->project;
        $client = $project?->client;

        return [
            'id' => $contract->id,
            'project' => $project ? ['id' => $project->id, 'title' => $project->title] : null,
            'client' => $client ? ['id' => $client->id, 'name' => $client->user?->name ?? 'Client'] : null,
            'contract_status' => $contract->status->value,
            'total_amount' => $this->amounts->decimal($contract->total_amount),
            'recorded_payments' => $this->amounts->decimal($contract->recorded_payments ?? 0),
            'outstanding_amount' => $this->amounts->summaryForContract($contract, $project)['outstanding_amount'],
            'invoice_created' => (bool) ($contract->invoice_exists ?? ($contract->relationLoaded('invoice') && $contract->invoice)),
            'updated_at' => $contract->updated_at?->toIso8601String(),
        ];
    }
}
