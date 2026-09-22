<?php

namespace App\Services;

use App\Enums\ContractStatus;
use App\Enums\ProjectStatus;
use App\Models\Contract;
use App\Models\EngineeringOffice;
use App\Models\Project;
use App\Models\User;
use Closure;
use Illuminate\Support\Facades\DB;

class ProjectLifecycleService
{
    /** @return list<ProjectStatus> */
    public function allowedTargets(ProjectStatus $status): array
    {
        return match ($status) {
            ProjectStatus::Pending => [ProjectStatus::Active, ProjectStatus::Cancelled],
            ProjectStatus::Active => [ProjectStatus::OnHold, ProjectStatus::Completed, ProjectStatus::Cancelled],
            ProjectStatus::OnHold => [ProjectStatus::Active, ProjectStatus::Completed, ProjectStatus::Cancelled],
            default => [],
        };
    }

    /** @return list<string> */
    public function allowedTransitionValues(ProjectStatus $status): array
    {
        return array_map(fn (ProjectStatus $target) => $target->value, $this->allowedTargets($status));
    }

    public function transition(EngineeringOffice $office, Project $project, ProjectStatus $target, User $actor): Project
    {
        return $this->transitionOwned($project, $target, $actor, function (Project $locked) use ($office): bool {
            return $locked->contract()
                ->whereHas('quotation', fn ($query) => $query
                    ->where('proposer_type', EngineeringOffice::class)
                    ->where('proposer_id', $office->id))
                ->exists();
        });
    }

    /** @param Closure(Project): bool $owns */
    public function transitionOwned(Project $project, ProjectStatus $target, User $actor, Closure $owns): Project
    {
        return DB::transaction(function () use ($project, $target, $actor, $owns): Project {
            $project = Project::query()
                ->whereKey($project->id)
                ->lockForUpdate()
                ->firstOrFail();

            abort_unless($owns($project), 404);

            $from = $project->status;
            abort_unless(in_array($target, $this->allowedTargets($from), true), 422, 'This project status transition is not allowed.');

            $updates = ['status' => $target];
            if ($target === ProjectStatus::Completed) {
                $updates['progress'] = 100;
            }
            $project->update($updates);

            $contract = Contract::query()->where('project_id', $project->id)->lockForUpdate()->first();
            if ($contract) {
                $this->synchronizeContract($contract, $from, $target);
            }

            $project->activities()->create([
                'actor_id' => $actor->id,
                'type' => $this->activityType($from, $target),
                'metadata' => ['from_status' => $from->value, 'to_status' => $target->value],
            ]);

            return $project->fresh();
        });
    }

    private function synchronizeContract(Contract $contract, ProjectStatus $from, ProjectStatus $target): void
    {
        $status = match ($target) {
            ProjectStatus::Active => $from === ProjectStatus::Pending ? ContractStatus::Active : null,
            ProjectStatus::Completed => ContractStatus::Completed,
            ProjectStatus::Cancelled => ContractStatus::Cancelled,
            default => null,
        };

        if ($status && $contract->status !== $status) {
            $contract->update(['status' => $status]);
        }
    }

    private function activityType(ProjectStatus $from, ProjectStatus $target): string
    {
        return match ($target) {
            ProjectStatus::Active => $from === ProjectStatus::OnHold ? 'project_resumed' : 'project_activated',
            ProjectStatus::OnHold => 'project_put_on_hold',
            ProjectStatus::Completed => 'project_completed',
            ProjectStatus::Cancelled => 'project_cancelled',
            default => 'project_status_changed',
        };
    }
}
