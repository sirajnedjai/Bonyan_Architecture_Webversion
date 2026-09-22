<?php

namespace App\Services;

use App\Enums\EngineerWorkspace;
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
        abort_unless($u->engineerWorkspace() === EngineerWorkspace::Independent, 403, 'This account is not an Independent Engineer.');
        $e = $u->independentEngineer;
        abort_unless($e && ($e->status ?? 'active') === 'active', 403, 'Your independent profile is inactive.');

        return $e;
    }

    public function verified(IndependentEngineer $e): void
    {
        abort_unless($this->canSubmitProposals($e), 403, 'Verification is required for this business action.');
    }

    public function canSubmitProposals(IndependentEngineer $e): bool
    {
        return $e->is_verified || $e->verification_status === 'approved';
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
