<?php
namespace Tests\Feature;
use App\Models\EngineeringOffice;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;
class ProfileMediaReconciliationTest extends TestCase
{
    use RefreshDatabase;
    public function test_reconciliation_defaults_to_dry_run_and_deletes_only_old_unreferenced_managed_files(): void
    {
        Storage::fake('local'); $disk=Storage::disk('local');
        $orphan='profile-media/00000000-0000-4000-8000-000000000001.png';
        $referenced='profile-media/00000000-0000-4000-8000-000000000002.jpg';
        $recent='profile-media/00000000-0000-4000-8000-000000000003.png';
        $legacy='profile-media/legacy.png';
        foreach ([$orphan,$referenced,$recent,$legacy,'documents/private.pdf'] as $path) $disk->put($path,'data');
        foreach ([$orphan,$referenced,$legacy] as $path) touch($disk->path($path),now()->subDays(2)->timestamp);
        EngineeringOffice::factory()->create(['logo_path'=>$referenced]);
        $this->artisan('profile-media:reconcile')->expectsOutputToContain('Candidates: 1; deleted: 0')->assertSuccessful();
        $disk->assertExists($orphan);
        $this->artisan('profile-media:reconcile',['--delete'=>true])->expectsOutputToContain('Candidates: 1; deleted: 1')->assertSuccessful();
        $disk->assertMissing($orphan);
        foreach ([$referenced,$recent,$legacy,'documents/private.pdf'] as $path) $disk->assertExists($path);
    }
    public function test_cleanup_does_not_delete_shared_referenced_media(): void
    {
        Storage::fake('local'); $path='profile-media/00000000-0000-4000-8000-000000000004.png';
        Storage::disk('local')->put($path,'image');
        $first=EngineeringOffice::factory()->create(['logo_path'=>$path]);
        EngineeringOffice::factory()->create(['logo_path'=>$path]);
        $this->actingAs($first->user)->deleteJson('/api/office/profile/media/photo')->assertOk();
        Storage::disk('local')->assertExists($path);
    }
}
