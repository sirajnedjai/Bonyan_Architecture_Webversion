<?php

namespace App\Services;

use App\Models\Attachment;
use App\Models\IndependentEngineer;
use App\Models\Project;
use Illuminate\Database\Eloquent\Builder;

class IndependentEngineerDocumentService
{
    public function __construct(private readonly IndependentEngineerAccess $access) {}

    /** @return Builder<Attachment> */
    public function query(IndependentEngineer $engineer): Builder
    {
        // Workspace documents are deliberately attached to the engineer, not
        // directly to a Project. Client document APIs enumerate Project
        // attachments, so this keeps the Independent workspace private.
        // A non-null category is the migration-safe marker for records made by
        // this Documents workflow; legacy generic attachments remain excluded.
        return Attachment::query()
            ->where('attachable_type', $engineer->getMorphClass())
            ->where('attachable_id', $engineer->id)
            ->whereNotNull('category')
            ->with('project:id,title');
    }

    public function document(IndependentEngineer $engineer, Attachment $attachment): Attachment
    {
        return $this->query($engineer)->whereKey($attachment->id)->firstOrFail();
    }

    public function project(IndependentEngineer $engineer, ?int $projectId): ?Project
    {
        if ($projectId === null) {
            return null;
        }

        return $this->access->projects($engineer)->whereKey($projectId)->firstOrFail();
    }
}
