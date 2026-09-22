<?php

namespace App\Services;

use App\Enums\EngineerWorkspace;
use App\Enums\UserRole;
use App\Models\User;

class EngineerWorkspaceResolver
{
    public function resolve(User $user): EngineerWorkspace
    {
        if ($user->role !== UserRole::Engineer) {
            return EngineerWorkspace::Unresolved;
        }

        if ($user->engineerProfile()->whereNotNull('engineering_office_id')->exists()) {
            return EngineerWorkspace::Office;
        }

        return $user->independentEngineer()->exists()
            ? EngineerWorkspace::Independent
            : EngineerWorkspace::Unresolved;
    }
}
