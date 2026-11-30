<?php

namespace App\Console\Commands;

use App\Services\ProfileMediaMaintenance;
use App\Services\ProfileMediaPath;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;

class ReconcileProfileMedia extends Command
{
    protected $signature = 'profile-media:reconcile {--dry-run : Report eligible files without deleting them} {--delete : Delete eligible orphan files; default is a dry run}';
    protected $description = 'Find managed profile media with no database reference, protecting recent files.';

    public function handle(ProfileMediaMaintenance $maintenance): int
    {
        if ($this->option('dry-run') && $this->option('delete')) {
            $this->error('Choose either --dry-run or --delete.');
            return self::FAILURE;
        }
        $result = $maintenance->locked(function () use ($maintenance) {
            $disk = Storage::disk('local'); $candidates = 0; $deleted = 0; $failed = 0;
            foreach ($disk->files('profile-media') as $path) {
                if (! ProfileMediaPath::valid($path) || $disk->lastModified($path) > now()->subDay()->timestamp || $maintenance->referenced($path)) continue;
                $candidates++;
                if ($this->option('delete')) {
                    if ($maintenance->cleanup($path)) $deleted++; else $failed++;
                }
            }
            return compact('candidates', 'deleted', 'failed');
        });
        logger()->info('Profile media reconciliation completed.', $result + ['dry_run' => ! $this->option('delete')]);
        $this->info(sprintf('Candidates: %d; deleted: %d; failed: %d; dry run: %s', $result['candidates'], $result['deleted'], $result['failed'], $this->option('delete') ? 'no' : 'yes'));
        return $result['failed'] ? self::FAILURE : self::SUCCESS;
    }
}
