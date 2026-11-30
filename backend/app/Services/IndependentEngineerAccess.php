<?php

namespace App\Services;

use App\Enums\UserRole;
use App\Enums\QuotationStatus;
use App\Models\Contract;
use App\Models\IndependentEngineer;
use App\Models\Invoice;
use App\Models\Project;
use App\Models\Quotation;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;

class IndependentEngineerAccess
{
    public function engineer(User $u): IndependentEngineer
    {
        abort_unless($u->role === UserRole::Engineer, 403, 'This account is not an engineer.');
        $e = $u->independentEngineer;
        abort_unless($e && ($e->status ?? 'active') === 'active', 403, 'Your independent profile is inactive.');

        return $e;
    }

    public function verified(IndependentEngineer $e): void
    {
        abort_unless($e->is_verified || $e->verification_status === 'approved', 403, 'Verification is required for this business action.');
    }

    public function canSubmitProposals(IndependentEngineer $e): bool
    {
        return ! $this->affiliated($e) && ($e->is_verified || $e->verification_status === 'approved');
    }

    public function affiliated(IndependentEngineer $e): bool
    {
        return $e->user->engineerProfile()->whereNotNull('engineering_office_id')->exists();
    }

    public function canAcceptProposal(Quotation $quotation): bool
    {
        if (! in_array($quotation->proposer_type, [IndependentEngineer::class, 'independent_engineer'], true)) return true;
        $profile = IndependentEngineer::query()->find($quotation->proposer_id);
        if (! $profile) return false;
        $membership = $profile->user->engineerProfile()->first();
        if (! $membership || ! $membership->engineering_office_id) return true;
        return $quotation->valid_until !== null
            && ! $quotation->valid_until->isBefore(today())
            && $membership->membership_policy_acknowledged_at !== null
            && $membership->membership_policy_version === \App\Actions\AcceptEngineerInvitationAction::POLICY_VERSION
            && $quotation->submitted_at !== null
            && $quotation->submitted_at->lessThanOrEqualTo($membership->membership_policy_acknowledged_at);
    }

    public function proposals(IndependentEngineer $e): Builder
    {
        return Quotation::where('proposer_type', IndependentEngineer::class)->where('proposer_id', $e->id);
    }

    public function projects(IndependentEngineer $e): Builder
    {
        return $this->projectScope(Project::query(), $e);
    }

    /** @param Builder<Project> $projects @return Builder<Project> */
    public function projectScope(Builder $projects, IndependentEngineer $e): Builder
    {
        return $projects->whereHas('contract.quotation', fn (Builder $q) => $q
            ->where('proposer_type', IndependentEngineer::class)
            ->where('proposer_id', $e->id)
            ->where('status', QuotationStatus::Accepted->value));
    }

    public function project(IndependentEngineer $e, Project $p): void
    {
        abort_unless($this->projects($e)->whereKey($p->id)->exists(), 404);
    }

    public function contract(IndependentEngineer $e, Contract $c): void
    {
        $this->project($e, $c->project);
    }

    public function invoice(IndependentEngineer $e, Invoice $i): void
    {
        $this->contract($e, $i->contract);
    }
}
