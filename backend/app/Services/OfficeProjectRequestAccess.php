<?php

namespace App\Services;

use App\Enums\QuotationStatus;
use App\Models\EngineeringOffice;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\Relation;

class OfficeProjectRequestAccess
{
    /** @return Builder<ProjectRequest> */
    public function visibleRequests(EngineeringOffice $office): Builder
    {
        return ProjectRequest::query()->where(fn (Builder $q) => $q->whereNull('target_office_id')->orWhere('target_office_id', $office->id))->where(function (Builder $requests) use ($office): void {
            $requests->doesntHave('project')->orWhereHas('quotations', fn (Builder $quotations) => $this->forOffice($quotations, $office));
        });
    }

    /** @return Builder<Quotation>|Relation<Quotation, ProjectRequest> */
    public function forOffice(Builder|Relation $quotations, EngineeringOffice $office): Builder|Relation
    {
        return $quotations
            ->where('proposer_type', EngineeringOffice::class)
            ->where('proposer_id', $office->id);
    }

    public function proposal(ProjectRequest $request, EngineeringOffice $office): ?Quotation
    {
        return $this->forOffice($request->quotations(), $office)->first();
    }

    public function isExpired(?Quotation $proposal): bool
    {
        return $proposal?->status === QuotationStatus::Submitted
            && $proposal->valid_until !== null
            && $proposal->valid_until->isBefore(today());
    }

    public function proposalStatus(?Quotation $proposal): ?string
    {
        if (! $proposal) {
            return null;
        }

        return $this->isExpired($proposal) ? QuotationStatus::Expired->value : $proposal->status->value;
    }

    public function requestState(ProjectRequest $request): string
    {
        if ($request->relationLoaded('project') ? $request->project !== null : $request->project()->exists()) {
            return 'awarded';
        }

        if (isset($request->quotations_count) ? $request->quotations_count > 0 : $request->quotations()->exists()) {
            return 'receiving_proposals';
        }

        return 'available';
    }

    public function outcome(ProjectRequest $request, ?Quotation $proposal): string
    {
        if (! $proposal) {
            return 'none';
        }

        if ($request->relationLoaded('project') && $request->project !== null) {
            return $proposal->status === QuotationStatus::Accepted ? 'won' : 'lost';
        }

        return 'pending';
    }

    public function canEdit(ProjectRequest $request, ?Quotation $proposal): bool
    {
        if ($this->requestState($request) === 'awarded' || $this->isExpired($proposal)) {
            return false;
        }

        return ! $proposal || ! in_array($proposal->status, [QuotationStatus::Accepted, QuotationStatus::Rejected, QuotationStatus::Expired], true);
    }
}
