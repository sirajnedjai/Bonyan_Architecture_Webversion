<?php

namespace App\Services;

use App\Actions\CreateProjectRequestAction;
use App\DTOs\ProjectRequestData;
use App\Models\ProjectRequest;

class ProjectRequestService
{
    public function __construct(
        protected CreateProjectRequestAction $createProjectRequestAction,
    ) {}

    public function create(ProjectRequestData $data): ProjectRequest
    {
        return $this->createProjectRequestAction->execute($data);
    }
}
