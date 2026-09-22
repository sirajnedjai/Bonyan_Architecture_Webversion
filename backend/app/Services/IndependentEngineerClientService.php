<?php

namespace App\Services;

use App\Enums\ProjectStatus;
use App\Models\Client;
use App\Models\IndependentEngineer;
use App\Models\Project;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;

class IndependentEngineerClientService
{
    public function __construct(private readonly IndependentEngineerAccess $access) {}

    /** @return Builder<Project> */
    public function projects(IndependentEngineer $engineer): Builder
    {
        return $this->access->projects($engineer);
    }

    /** @return Builder<Client> */
    public function clients(IndependentEngineer $engineer): Builder
    {
        return Client::query()->whereHas('projects', fn (Builder $projects) => $this->ownedProjects($projects, $engineer));
    }

    /** @return Builder<Client> */
    public function listQuery(IndependentEngineer $engineer): Builder
    {
        return $this->clients($engineer)
            ->with('user:id,name,location')
            ->withCount([
                'projects as projects_count' => fn (Builder $projects) => $this->ownedProjects($projects, $engineer),
                'projects as active_projects_count' => fn (Builder $projects) => $this->ownedProjects($projects, $engineer)
                    ->whereIn('status', [ProjectStatus::Active->value, ProjectStatus::OnHold->value]),
                'projects as completed_projects_count' => fn (Builder $projects) => $this->ownedProjects($projects, $engineer)
                    ->where('status', ProjectStatus::Completed->value),
            ])
            ->selectSub(
                $this->projects($engineer)
                    ->selectRaw('MAX(projects.updated_at)')
                    ->whereColumn('projects.client_id', 'clients.id'),
                'last_project_activity_at',
            )
            ->orderByDesc('last_project_activity_at')
            ->orderBy(User::query()->select('name')->whereColumn('users.id', 'clients.user_id'))
            ->orderBy('clients.id');
    }

    /** @return Builder<Project> */
    public function projectHistory(IndependentEngineer $engineer, Client $client): Builder
    {
        return $this->projects($engineer)
            ->where('client_id', $client->id)
            ->select(['id', 'project_request_id', 'client_id', 'category_id', 'title', 'status', 'progress', 'starts_at', 'ends_at', 'updated_at'])
            ->with(['client:id,user_id', 'client.user:id,name', 'category:id,name'])
            ->orderByDesc('updated_at')
            ->orderByDesc('id');
    }

    /** @return Builder<Project> */
    private function ownedProjects(Builder $projects, IndependentEngineer $engineer): Builder
    {
        return $this->access->projectScope($projects, $engineer);
    }
}
