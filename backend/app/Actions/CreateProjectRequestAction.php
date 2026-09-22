<?php

namespace App\Actions;

use App\DTOs\ProjectRequestData;
use App\Events\ProjectRequested;
use App\Models\ProjectRequest;

class CreateProjectRequestAction
{
    public function execute(ProjectRequestData $data): ProjectRequest
    {
        $projectRequest = ProjectRequest::query()->create([
            'client_id' => $data->clientId,
            'category_id' => $data->categoryId,
            'title' => $data->title,
            'description' => $data->description,
            'budget' => $data->budget,
            'target_execution_date' => $data->targetExecutionDate,
        ]);

        event(new ProjectRequested($projectRequest));

        return $projectRequest;
    }
}
