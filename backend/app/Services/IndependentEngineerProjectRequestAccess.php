<?php

namespace App\Services;

use App\Enums\QuotationStatus;
use App\Models\IndependentEngineer;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\Relation;

class IndependentEngineerProjectRequestAccess
{
    /** @return Builder<ProjectRequest> */
    public function availableRequests(): Builder
    {
        return ProjectRequest::query()->whereNull('target_office_id')->doesntHave('project');
    }

    /** @return Builder<ProjectRequest> */
    public function visibleRequest(ProjectRequest|Builder $requests, IndependentEngineer $engineer): Builder
    {
        $query = ($requests instanceof ProjectRequest ? ProjectRequest::query()->whereKey($requests->id) : $requests)->whereNull('target_office_id');

        if (app(IndependentEngineerAccess::class)->affiliated($engineer)) {
            return $query->whereHas('quotations', fn (Builder $q) => $this->forEngineer($q, $engineer));
        }

        return $query->where(function (Builder $requests) use ($engineer): void {
            $requests->doesntHave('project')
                ->orWhereHas('quotations', fn (Builder $quotations) => $this->forEngineer($quotations, $engineer)
                    ->whereIn('status', [
                        QuotationStatus::Submitted,
                        QuotationStatus::Accepted,
                        QuotationStatus::Rejected,
                        QuotationStatus::Expired,
                        QuotationStatus::Withdrawn,
                    ]));
        });
    }

    /** @return Builder<Quotation>|Relation<Quotation, ProjectRequest> */
    public function forEngineer(Builder|Relation $quotations, IndependentEngineer $engineer): Builder|Relation
    {
        return $quotations
            ->where('proposer_type', IndependentEngineer::class)
            ->where('proposer_id', $engineer->id);
    }

    public function requestState(ProjectRequest $request): string
    {
        if ($request->relationLoaded('project') ? $request->project !== null : $request->project()->exists()) {
            return 'awarded';
        }

        $hasProposals = isset($request->quotations_count)
            ? $request->quotations_count > 0
            : $request->quotations()->exists();

        return $hasProposals ? 'receiving_proposals' : 'available';
    }

    public function isExpired(?Quotation $proposal): bool
    {
        return $proposal !== null
            && $proposal->status === QuotationStatus::Submitted
            && $proposal->valid_until !== null
            && $proposal->valid_until->isBefore(today());
    }

    public function effectiveStatus(?Quotation $proposal): ?string
    {
        if (! $proposal) {
            return null;
        }

        return $this->isExpired($proposal) ? QuotationStatus::Expired->value : $proposal->status->value;
    }

    public function canEdit(ProjectRequest $request, ?Quotation $proposal): bool
    {
        if (! $proposal || $this->requestState($request) === 'awarded' || $this->isExpired($proposal)) {
            return $proposal === null && $this->requestState($request) !== 'awarded';
        }

        return ! in_array($proposal->status, [QuotationStatus::Accepted, QuotationStatus::Rejected, QuotationStatus::Expired, QuotationStatus::Withdrawn], true);
    }
}
