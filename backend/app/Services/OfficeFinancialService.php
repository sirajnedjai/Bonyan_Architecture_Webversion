<?php

namespace App\Services;

use App\Enums\ContractStatus;
use App\Enums\PaymentStatus;
use App\Enums\ProjectStatus;
use App\Enums\QuotationStatus;
use App\Models\Contract;
use App\Models\EngineeringOffice;
use App\Models\Payment;
use App\Models\Project;
use App\Models\Quotation;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Pagination\LengthAwarePaginator;

class OfficeFinancialService
{
    /** @return Builder<Contract> */
    public function contracts(EngineeringOffice $office): Builder
    {
        return Contract::query()->whereHas('quotation', fn (Builder $query) => $query
            ->where('proposer_type', EngineeringOffice::class)
            ->where('proposer_id', $office->id));
    }

    public function ownedContract(EngineeringOffice $office, Contract $contract, bool $lock = false): Contract
    {
        $query = $this->contracts($office)->whereKey($contract->id);

        if ($lock) {
            $query->lockForUpdate();
        }

        return $query->firstOrFail();
    }

    /** @return array{contracted_value: string, recorded_payments: string, outstanding_amount: string, accepted_quotations: int} */
    public function summary(EngineeringOffice $office): array
    {
        $contracts = $this->contracts($office);
        $contractIds = (clone $contracts)->select('contracts.id');
        $recordedPayments = Payment::query()
            ->whereIn('contract_id', $contractIds)
            ->where('status', PaymentStatus::Paid->value)
            ->sum('amount');

        $paidSql = 'COALESCE((SELECT SUM(payments.amount) FROM payments WHERE payments.contract_id = contracts.id AND payments.status = ?), 0)';
        $outstanding = (clone $contracts)
            ->join('projects', 'projects.id', '=', 'contracts.project_id')
            ->selectRaw(
                "COALESCE(SUM(CASE
                    WHEN contracts.status = ? OR projects.status = ? THEN 0
                    WHEN contracts.total_amount - {$paidSql} < 0 THEN 0
                    ELSE contracts.total_amount - {$paidSql}
                END), 0) AS amount",
                [
                    ContractStatus::Cancelled->value,
                    ProjectStatus::Cancelled->value,
                    PaymentStatus::Paid->value,
                    PaymentStatus::Paid->value,
                ],
            )
            ->value('amount');

        return [
            'contracted_value' => $this->decimal((clone $contracts)->sum('total_amount')),
            'recorded_payments' => $this->decimal($recordedPayments),
            'outstanding_amount' => $this->decimal($outstanding),
            'accepted_quotations' => Quotation::query()
                ->where('proposer_type', EngineeringOffice::class)
                ->where('proposer_id', $office->id)
                ->where('status', QuotationStatus::Accepted->value)
                ->count(),
        ];
    }

    /** @return LengthAwarePaginator<Contract> */
    public function paginatedContracts(EngineeringOffice $office, int $perPage = 20): LengthAwarePaginator
    {
        return $this->contracts($office)
            ->with(['project.client.user:id,name', 'quotation:id,proposer_type,proposer_id'])
            ->withSum(['payments as recorded_payments' => fn (Builder $query) => $query->where('status', PaymentStatus::Paid->value)], 'amount')
            ->latest('contracts.updated_at')
            ->paginate($perPage);
    }

    /** @return array{contract_id: int, project_id: int|null, project_name: string|null, client: array{id: int, name: string}|null, contract_value: string, recorded_payments: string, outstanding_amount: string, contract_status: string, project_status: string|null} */
    public function contractItem(Contract $contract): array
    {
        $client = $contract->project?->client;

        return [
            'contract_id' => $contract->id,
            'project_id' => $contract->project?->id,
            'project_name' => $contract->project?->title,
            'client' => $client ? ['id' => $client->id, 'name' => $client->user?->name ?? 'Client'] : null,
            ...$this->summaryForContract($contract, $contract->project),
            'contract_status' => $contract->status->value,
            'project_status' => $contract->project?->status?->value,
        ];
    }

    /**
     * Builds a financial summary from an already-loaded contract/payment aggregate.
     * It deliberately performs no query, making it safe for list resources.
     *
     * @return array{contract_value: string, recorded_payments: string, outstanding_amount: string}
     */
    public function summaryForContract(Contract $contract, ?Project $project = null): array
    {
        $value = $this->decimal($contract->total_amount);
        $paid = $this->decimal($contract->recorded_payments ?? 0);
        $project ??= $contract->relationLoaded('project') ? $contract->project : null;
        $isCancelled = $contract->status === ContractStatus::Cancelled
            || $project?->status === ProjectStatus::Cancelled;

        return $this->summaryForAmounts($value, $paid, $isCancelled);
    }

    /** @return array{contract_value: string, recorded_payments: string, outstanding_amount: string} */
    public function summaryForAmounts(mixed $value, mixed $paid, bool $isCancelled = false): array
    {
        $value = $this->decimal($value);
        $paid = $this->decimal($paid);

        return [
            'contract_value' => $value,
            'recorded_payments' => $paid,
            'outstanding_amount' => $isCancelled ? '0.00' : $this->subtractAtZero($value, $paid),
        ];
    }

    /** @return array{contract_value: string, recorded_payments: string, outstanding_amount: string} */
    public function balance(Contract $contract): array
    {
        $paid = Payment::query()
            ->where('contract_id', $contract->id)
            ->where('status', PaymentStatus::Paid->value)
            ->sum('amount');
        $value = $this->decimal($contract->total_amount);
        $recorded = $this->decimal($paid);

        $isCancelled = $contract->status === ContractStatus::Cancelled
            || $contract->project?->status === ProjectStatus::Cancelled;

        return [
            'contract_value' => $value,
            'recorded_payments' => $recorded,
            'outstanding_amount' => $isCancelled ? '0.00' : $this->subtractAtZero($value, $recorded),
        ];
    }

    public function canRecordPayment(Contract $contract): bool
    {
        return $contract->status !== ContractStatus::Cancelled
            && $contract->project?->status !== ProjectStatus::Cancelled;
    }

    public function decimal(mixed $value): string
    {
        return $this->fromCents($this->toCents($value));
    }

    public function toCents(mixed $value): int
    {
        $value = trim((string) ($value ?? '0'));
        if (! preg_match('/^-?(\d+)(?:\.(\d{1,2}))?$/', $value, $matches)) {
            throw new \InvalidArgumentException('Invalid decimal amount.');
        }

        $fraction = str_pad($matches[2] ?? '', 2, '0');
        $cents = ((int) $matches[1] * 100) + (int) $fraction;

        return str_starts_with($value, '-') ? -$cents : $cents;
    }

    public function fromCents(int $cents): string
    {
        $sign = $cents < 0 ? '-' : '';
        $cents = abs($cents);

        return $sign.intdiv($cents, 100).'.'.str_pad((string) ($cents % 100), 2, '0', STR_PAD_LEFT);
    }

    private function subtractAtZero(string $value, string $paid): string
    {
        return $this->fromCents(max($this->toCents($value) - $this->toCents($paid), 0));
    }
}
