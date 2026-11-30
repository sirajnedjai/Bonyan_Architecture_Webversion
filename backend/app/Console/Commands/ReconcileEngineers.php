<?php

namespace App\Console\Commands;

use App\Enums\UserRole;
use App\Models\Engineer;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class ReconcileEngineers extends Command
{
    protected $signature = 'engineers:reconcile {--apply : Create missing membership records}';
    protected $description = 'Audit engineer membership records; optionally create safe missing records';

    public function handle(): int
    {
        $issues = 0;
        User::where('role', UserRole::Engineer)->orderBy('id')->chunkById(100, function ($users) use (&$issues) {
            foreach ($users as $user) {
                try {
                    DB::transaction(function () use ($user, &$issues) {
                        $locked = User::whereKey($user->id)->lockForUpdate()->firstOrFail();
                        $profiles = Engineer::withTrashed()->where('user_id', $locked->id)->lockForUpdate()->get();
                        if ($profiles->count() > 1 || $profiles->first()?->trashed()) {
                            $issues++;
                            $this->warn("User {$locked->id}: duplicate or deleted membership requires review.");
                        } elseif ($profiles->isEmpty()) {
                            if (! $locked->independentEngineer()->exists()) {
                                $issues++;
                                $this->warn("User {$locked->id}: missing independent and membership profiles; manual review required.");
                            } elseif ($this->option('apply')) {
                                $locked->engineerProfile()->create(['full_name' => $locked->name]);
                                $this->info("User {$locked->id}: created unaffiliated membership.");
                            } else {
                                $this->line("User {$locked->id}: would create unaffiliated membership.");
                            }
                        }
                    });
                } catch (\Throwable $e) {
                    $issues++;
                    $this->error("User {$user->id}: reconciliation failed: {$e->getMessage()}");
                }
            }
        });
        $orphans = Engineer::withTrashed()->whereDoesntHave('user')->count();
        $invalid = Engineer::withTrashed()->whereHas('user', fn ($q) => $q->where('role', '!=', UserRole::Engineer->value))->count();
        $invalidOffices = DB::table('engineers as e')->leftJoin('engineering_offices as o', 'o.id', '=', 'e.engineering_office_id')->whereNotNull('e.engineering_office_id')->whereNull('o.id')->count();
        $independentOrphans = DB::table('independent_engineers as i')->leftJoin('users as u', 'u.id', '=', 'i.user_id')->whereNull('u.id')->count();
        $verificationConflicts = DB::table('independent_engineers')->where(function ($q) {
            $q->where('is_verified', true)->where('verification_status', '!=', 'approved');
        })->orWhere(function ($q) {
            $q->where('is_verified', false)->where('verification_status', 'approved');
        })->count();
        $withoutIndependent = User::where('role', UserRole::Engineer)->whereDoesntHave('independentEngineer')->count();
        $orphanProposals = DB::table('quotations as q')->leftJoin('independent_engineers as i', 'i.id', '=', 'q.proposer_id')->whereIn('q.proposer_type', [\App\Models\IndependentEngineer::class, 'independent_engineer'])->whereNull('i.id')->count();
        $orphanContracts = DB::table('contracts as c')->leftJoin('quotations as q', 'q.id', '=', 'c.quotation_id')->leftJoin('projects as p', 'p.id', '=', 'c.project_id')->where(fn ($q) => $q->whereNull('q.id')->orWhereNull('p.id'))->count();
        $this->line("Orphan membership records: {$orphans}; memberships for non-engineer users: {$invalid}; invalid office references: {$invalidOffices}; review/errors: {$issues}.");
        $this->line("Missing independent profiles (office-only accounts may be intentional): {$withoutIndependent}; orphan independent profiles: {$independentOrphans}; conflicting professional verification flags: {$verificationConflicts}.");
        $this->line("Independent quotations without an owner: {$orphanProposals}; contracts without quotation or project: {$orphanContracts}.");
        $duplicateEmails = DB::table('users')->selectRaw('LOWER(TRIM(email)) as normalized_email')->groupByRaw('LOWER(TRIM(email))')->havingRaw('count(*) > 1')->get()->count();
        $invalidInvoices = DB::table('invoices as i')->leftJoin('contracts as c', 'c.id', '=', 'i.contract_id')->whereNull('c.id')->count();
        $invalidPayments = DB::table('payments as p')->leftJoin('contracts as c', 'c.id', '=', 'p.contract_id')->leftJoin('invoices as i', 'i.id', '=', 'p.invoice_id')->where(fn ($q) => $q->whereNull('c.id')->orWhere(fn ($q) => $q->whereNotNull('p.invoice_id')->whereNull('i.id'))->orWhere(fn ($q) => $q->whereNotNull('p.invoice_id')->whereColumn('i.contract_id', '!=', 'p.contract_id')))->count();
        $mismatchedContracts = DB::table('contracts as c')->join('quotations as q', 'q.id', '=', 'c.quotation_id')->join('projects as p', 'p.id', '=', 'c.project_id')->whereColumn('q.project_request_id', '!=', 'p.project_request_id')->count();
        $invalidDocuments = DB::table('attachments as a')->leftJoin('independent_engineers as i', 'i.id', '=', 'a.attachable_id')->whereIn('a.attachable_type', ['independent_engineer', \App\Models\IndependentEngineer::class])->where(fn ($q) => $q->whereNull('i.id')->orWhereColumn('a.uploaded_by', '!=', 'i.user_id'))->count();
        $officeProposalOrphans = DB::table('quotations as q')->leftJoin('engineering_offices as o', 'o.id', '=', 'q.proposer_id')->whereIn('q.proposer_type', [\App\Models\EngineeringOffice::class, 'engineering_office'])->whereNull('o.id')->count();
        $this->line("Duplicate normalized emails: {$duplicateEmails}; orphan invoices: {$invalidInvoices}; invalid payment/contract links: {$invalidPayments}; contract/request mismatches: {$mismatchedContracts}.");
        $this->line("Independent documents with missing owner or different uploader (review): {$invalidDocuments}; office quotations without owner: {$officeProposalOrphans}.");
        if (\Illuminate\Support\Facades\Schema::hasColumn('engineers', 'membership_policy_acknowledged_at')) {
            $unacknowledged = DB::table('engineers')->whereNotNull('engineering_office_id')->whereNull('membership_policy_acknowledged_at')->count();
            $this->line("Office memberships without a recorded policy acknowledgement (office-only memberships may be legitimate): {$unacknowledged}.");
        } else {
            $this->line('Policy acknowledgement columns are not installed; existing affiliations require review.');
        }
        $this->line($this->option('apply') ? 'Apply complete.' : 'Dry run; no records changed.');
        return ($issues || $orphans || $invalid || $invalidOffices || $independentOrphans || $verificationConflicts || $orphanProposals || $orphanContracts || $duplicateEmails || $invalidInvoices || $invalidPayments || $mismatchedContracts || $invalidDocuments || $officeProposalOrphans) ? self::FAILURE : self::SUCCESS;
    }
}
