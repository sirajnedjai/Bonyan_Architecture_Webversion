<?php

namespace App\Repositories;

use App\Models\Project;
use Illuminate\Database\Eloquent\Collection;

class ProjectRepository
{
    public function active(): Collection
    {
        return Project::query()->with(['category', 'client', 'projectRequest'])->get();
    }
}
