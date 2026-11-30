<?php
namespace Tests\Feature;
use App\Models\Engineer;
use App\Models\EngineeringOffice;
use App\Models\IndependentEngineer;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;
class ProfileMediaTest extends TestCase
{
    use RefreshDatabase;
    public function test_office_can_upload_replace_and_remove_both_images(): void
    {
        Storage::fake('local'); $office=EngineeringOffice::factory()->create(['is_verified'=>true]);
        foreach (['photo'=>'logo_path','cover'=>'cover_image_path'] as $slot=>$column) {
            $this->actingAs($office->user)->postJson('/api/office/profile/media/'.$slot,['image'=>UploadedFile::fake()->image('x.jpg')])->assertOk();
            $first=$office->fresh()->$column; Storage::disk('local')->assertExists($first);
            $this->get('/api/profile-media/office/'.$office->id.'/'.$slot)->assertOk()->assertHeader('Content-Type','image/jpeg');
            $this->postJson('/api/office/profile/media/'.$slot,['image'=>UploadedFile::fake()->image('y.png')])->assertOk();
            $second=$office->fresh()->$column; $this->assertNotEquals($first,$second);Storage::disk('local')->assertMissing($first);
            $this->deleteJson('/api/office/profile/media/'.$slot)->assertOk();Storage::disk('local')->assertMissing($second);$this->assertNull($office->fresh()->$column);
        }
    }
    public function test_engineer_media_is_owned_validated_and_public_only_when_eligible(): void
    {
        Storage::fake('local');$engineer=IndependentEngineer::factory()->create(['status'=>'active']);
        Engineer::query()->create(['user_id'=>$engineer->user_id,'full_name'=>$engineer->user->name,'status'=>'active']);
        foreach (['photo','cover'] as $slot) $this->actingAs($engineer->user)->postJson('/api/engineer/independent/profile/media/'.$slot,['image'=>UploadedFile::fake()->image('photo.png')])->assertOk();
        $response=$this->getJson('/api/marketplace/engineers/'.$engineer->id)->assertOk();
        $this->assertStringStartsWith('/api/profile-media/engineer/', $response->json('results.data.0.image'));
        $this->assertStringStartsWith('/api/profile-media/engineer/', $response->json('results.data.0.cover'));
        $previous=$engineer->user->fresh()->avatar_path;
        $this->postJson('/api/engineer/independent/profile/media/photo',['image'=>UploadedFile::fake()->createWithContent('evil.png','not an image')])->assertUnprocessable();
        $this->assertSame($previous,$engineer->user->fresh()->avatar_path);
        $this->postJson('/api/engineer/independent/profile/media/photo',['image'=>UploadedFile::fake()->image('big.jpg')->size(2049)])->assertUnprocessable();
        $this->actingAs(EngineeringOffice::factory()->create()->user)->deleteJson('/api/engineer/independent/profile/media/photo')->assertForbidden();
        Storage::disk('local')->assertExists($previous);
    }
    public function test_failed_database_replacement_cleans_new_file_and_keeps_previous_file(): void
    {
        Storage::fake('local'); $office=EngineeringOffice::factory()->create(['is_verified'=>true]);
        $this->actingAs($office->user)->postJson('/api/office/profile/media/photo',['image'=>UploadedFile::fake()->image('one.jpg')])->assertOk();
        $old=$office->fresh()->logo_path;
        EngineeringOffice::saving(fn () => throw new \RuntimeException('simulated database failure'));
        try { $this->postJson('/api/office/profile/media/photo',['image'=>UploadedFile::fake()->image('two.jpg')])->assertStatus(500); }
        finally { EngineeringOffice::flushEventListeners(); }
        $this->assertSame($old,$office->fresh()->logo_path);
        Storage::disk('local')->assertExists($old);
        $this->assertSame([$old],Storage::disk('local')->allFiles('profile-media'));
    }

    public function test_unmanaged_paths_and_missing_files_are_never_served_or_counted(): void
    {
        Storage::fake('local'); $office=EngineeringOffice::factory()->create(['is_verified'=>true,'logo_path'=>'profile-media/../secret.png']);
        Storage::disk('local')->put('secret.png','private');
        $this->get('/api/profile-media/office/'.$office->id.'/photo')->assertNotFound();
        $this->getJson('/api/marketplace/offices/'.$office->id)->assertOk()->assertJsonPath('results.data.0.logo',null);
        $this->assertContains('Office logo',app(\App\Services\ProfessionalProfileCompleteness::class)->office($office)['missing']);
        $office->update(['logo_path'=>'profile-media/00000000-0000-4000-8000-000000000000.png']);
        $this->get('/api/profile-media/office/'.$office->id.'/photo')->assertNotFound();
        $this->assertContains('Office logo',app(\App\Services\ProfessionalProfileCompleteness::class)->office($office->fresh())['missing']);
    }
    public function test_failed_storage_write_and_failed_removal_preserve_the_old_reference(): void
    {
        Storage::fake('local'); $office=EngineeringOffice::factory()->create(['is_verified'=>true]);
        $this->actingAs($office->user)->postJson('/api/office/profile/media/photo',['image'=>UploadedFile::fake()->image('one.jpg')])->assertOk();
        $old=$office->fresh()->logo_path;
        EngineeringOffice::saving(fn () => throw new \RuntimeException('simulated database failure'));
        try { $this->deleteJson('/api/office/profile/media/photo')->assertStatus(500); }
        finally { EngineeringOffice::flushEventListeners(); }
        $this->assertSame($old,$office->fresh()->logo_path);
        Storage::disk('local')->assertExists($old);
        $disk=\Mockery::mock(); $disk->shouldReceive('put')->once()->andReturn(false);
        Storage::shouldReceive('disk')->with('local')->andReturn($disk);
        $this->postJson('/api/office/profile/media/photo',['image'=>UploadedFile::fake()->image('two.jpg')])->assertStatus(500);
        $this->assertSame($old,$office->fresh()->logo_path);
    }
    public function test_public_media_follows_visibility_after_logout(): void
    {
        Storage::fake('local'); $office=EngineeringOffice::factory()->create(['is_verified'=>true]);
        $this->actingAs($office->user)->postJson('/api/office/profile/media/photo',['image'=>UploadedFile::fake()->image('logo.png')])->assertOk();
        auth()->logout();
        $this->get('/api/profile-media/office/'.$office->id.'/photo')->assertOk();
        $office->update(['is_verified'=>false]);
        $this->get('/api/profile-media/office/'.$office->id.'/photo')->assertNotFound();
    }
    public function test_completeness_tracks_saved_and_removed_media_without_affecting_verification(): void
    {
        Storage::fake('local'); $office=EngineeringOffice::factory()->create(['is_verified'=>false,'logo_path'=>null]);
        $before=$this->actingAs($office->user)->getJson('/api/office/profile')->assertOk()->json('completeness.percentage');
        $this->postJson('/api/office/profile/media/photo',['image'=>UploadedFile::fake()->image('logo.png')])->assertOk();
        $after=$this->getJson('/api/office/profile')->assertOk()->assertJsonPath('office.is_verified',false)->json('completeness.percentage');
        $this->assertGreaterThan($before,$after);
        $this->deleteJson('/api/office/profile/media/photo')->assertOk();
        $this->getJson('/api/office/profile')->assertOk()->assertJsonPath('completeness.percentage',$before)->assertJsonPath('office.is_verified',false);
    }
}
