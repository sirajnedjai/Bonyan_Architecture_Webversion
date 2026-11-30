<?php

namespace App\Services;

use App\Enums\EngineerWorkspace;
use App\Models\Engineer;
use App\Models\Project;
use App\Models\ProjectTask;
use App\Models\User;
use App\Support\OfficePermissions;
use Illuminate\Database\Eloquent\Builder;

class OfficeEngineerAccess
{
    public function engineer(User $user): Engineer
    {
        abort_unless($user->engineerWorkspace() === EngineerWorkspace::Office, 403, 'This engineer does not have access to the Office workspace.');
        $engineer = $user->engineerProfile()->with('engineeringOffice')->first();
        abort_unless($engineer && $engineer->engineering_office_id && $engineer->status === 'active', 403, 'Your Office membership is inactive.');

        return $engineer;
    }

    public function permissions(User $user, Engineer $engineer): array
    {
        return $user->id === $engineer->engineeringOffice->user_id
            ? ['*']
            : OfficePermissions::normalize($engineer->engineeringOffice->teamRoles()
                ->where('is_active', true)
                ->whereHas('users', fn (Builder $q) => $q->whereKey($user->id))
                ->get()
                ->pluck('permissions')
                ->flatten()
                ->all());
    }

    public function allows(User $user, Engineer $engineer, string $permission): bool
    {
        $permissions = $this->permissions($user, $engineer);

        return in_array('*', $permissions, true) || in_array($permission, $permissions, true);
    }

    public function require(User $user, Engineer $engineer, string $permission): void
    {
        abort_unless($this->allows($user, $engineer, $permission), 403, 'Your Office role does not grant this action.');
    }

    public function projects(User $user, Engineer $engineer): Builder
    {
        $query = Project::query()->whereHas('contract.quotation', fn (Builder $q) => $q->where('proposer_type', 'App\\Models\\EngineeringOffice')->where('proposer_id', $engineer->engineering_office_id))
            ->whereHas('engineers', fn (Builder $q) => $q->where('engineers.id', $engineer->id));
        if ($this->allows($user, $engineer, 'projects.view_all')) {
            $query->orWhereHas('contract.quotation', fn (Builder $q) => $q->where('proposer_type', 'App\\Models\\EngineeringOffice')->where('proposer_id', $engineer->engineering_office_id));
        }

        return $query;
    }

    public function project(User $user, Engineer $engineer, Project $project): Project
    {
        abort_unless($this->projects($user, $engineer)->whereKey($project->id)->exists(), 404);

        return $project;
    }

    public function ownsTask(User $user, Engineer $engineer, ProjectTask $task, bool $update = false): void
    {
        $this->project($user, $engineer, $task->project);
        abort_unless($task->assigned_engineer_id === $engineer->id || $this->allows($user, $engineer, $update ? 'tasks.update_all' : 'tasks.view_all'), $update ? 403 : 404);
    }

    public function transitionAllowed(string $from, string $to): bool
    {
        return in_array($to, ['todo', 'in_progress', 'review', 'completed', 'blocked'], true) && match ($from) {
            'todo' => in_array($to, ['todo', 'in_progress', 'blocked'], true), 'in_progress' => in_array($to, ['in_progress', 'review', 'blocked', 'todo'], true), 'review' => in_array($to, ['review', 'completed', 'in_progress', 'blocked'], true), 'blocked' => in_array($to, ['blocked', 'todo', 'in_progress'], true), 'completed' => $to === 'completed', default => false
        };
    }
}
