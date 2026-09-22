<?php

namespace App\Events;

use App\Models\ProjectRequest;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class ProjectRequested
{
    use Dispatchable;
    use SerializesModels;

    public function __construct(
        public ProjectRequest $projectRequest,
    ) {}
}
