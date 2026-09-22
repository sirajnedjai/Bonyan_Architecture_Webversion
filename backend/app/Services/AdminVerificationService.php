<?php

namespace App\Services;

use App\Models\IndependentEngineer;
use App\Models\EngineeringOffice;

class AdminVerificationService
{
    public function approve(IndependentEngineer $engineer): IndependentEngineer
    {
        return $this->decide($engineer, 'approved', true);
    }

    public function reject(IndependentEngineer $engineer): IndependentEngineer
    {
        return $this->decide($engineer, 'rejected', false);
    }

    public function approveOffice(EngineeringOffice $office): EngineeringOffice
    {
        return $this->decideOffice($office, 'approved', true);
    }

    public function rejectOffice(EngineeringOffice $office): EngineeringOffice
    {
        return $this->decideOffice($office, 'rejected', false);
    }

    public function manuallyVerify(IndependentEngineer $engineer): IndependentEngineer
    {
        $updated = IndependentEngineer::query()->whereKey($engineer->id)->whereIn('verification_status', ['not_submitted', 'rejected'])->update(['verification_status' => 'approved', 'is_verified' => true, 'updated_at' => now()]);
        abort_unless($updated === 1, 409, 'Only providers that have not submitted or were rejected can be manually verified.');
        return $engineer->fresh() ?? abort(404);
    }

    public function manuallyVerifyOffice(EngineeringOffice $office): EngineeringOffice
    {
        $updated = EngineeringOffice::query()->whereKey($office->id)->whereIn('verification_status', ['not_submitted', 'rejected'])->update(['verification_status' => 'approved', 'is_verified' => true, 'updated_at' => now()]);
        abort_unless($updated === 1, 409, 'Only providers that have not submitted or were rejected can be manually verified.');
        return $office->fresh() ?? abort(404);
    }

    private function decide(IndependentEngineer $engineer, string $status, bool $verified): IndependentEngineer
    {
        // The conditional update is atomic: only one concurrent decision can consume
        // the submitted state. No request input is used for the decision fields.
        $updated = IndependentEngineer::query()
            ->whereKey($engineer->id)
            ->where('verification_status', 'submitted')
            ->update([
                'verification_status' => $status,
                'is_verified' => $verified,
                'updated_at' => now(),
            ]);

        abort_unless($updated === 1, 409, 'This verification request has already been finalized or is not ready for review.');

        return $engineer->fresh() ?? abort(404);
    }

    private function decideOffice(EngineeringOffice $office, string $status, bool $verified): EngineeringOffice
    {
        $updated = EngineeringOffice::query()->whereKey($office->id)->where('verification_status', 'submitted')->update(['verification_status' => $status, 'is_verified' => $verified, 'updated_at' => now()]);
        abort_unless($updated === 1, 409, 'This verification request has already been finalized or is not ready for review.');

        return $office->fresh() ?? abort(404);
    }
}
