<?php

namespace Tests\Feature;

use App\Enums\ContractStatus;
use App\Enums\ProjectStatus;
use App\Enums\QuotationStatus;
use App\Enums\UserRole;
use App\Models\Attachment;
use App\Models\Client;
use App\Models\Contract;
use App\Models\Engineer;
use App\Models\EngineeringOffice;
use App\Models\IndependentEngineer;
use App\Models\Message;
use App\Models\Project;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use App\Models\User;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Mockery;
use RuntimeException;
use Tests\TestCase;

class IndependentEngineerDocumentsTest extends TestCase
{
    use RefreshDatabase;

    /** @return array{0: User, 1: IndependentEngineer} */
    private function independent(): array
    {
        $user = User::factory()->create([
            'role' => UserRole::Engineer,
            'password' => Hash::make('CurrentPassword123!'),
        ]);
        $engineer = IndependentEngineer::factory()->create([
            'user_id' => $user->id,
            'status' => 'active',
        ]);

        return [$user, $engineer];
    }

    private function projectFor(IndependentEngineer $engineer, array $attributes = []): Project
    {
        $client = Client::factory()->create();
        $request = ProjectRequest::factory()->create(['client_id' => $client->id]);
        $project = Project::factory()->create([
            'project_request_id' => $request->id,
            'client_id' => $client->id,
            'category_id' => $request->category_id,
            'status' => ProjectStatus::Active,
            ...$attributes,
        ]);
        $quotation = Quotation::factory()->create([
            'project_request_id' => $request->id,
            'proposer_type' => IndependentEngineer::class,
            'proposer_id' => $engineer->id,
            'status' => QuotationStatus::Accepted,
        ]);
        Contract::factory()->create([
            'project_id' => $project->id,
            'quotation_id' => $quotation->id,
            'status' => ContractStatus::Active,
        ]);

        return $project;
    }

    private function document(IndependentEngineer $engineer, array $attributes = []): Attachment
    {
        return $engineer->attachments()->create([
            'uploaded_by' => $engineer->user_id,
            'category' => 'technical',
            'disk' => 'local',
            'path' => "independent-documents/{$engineer->id}/document.pdf",
            'original_name' => 'document.pdf',
            'mime_type' => 'application/pdf',
            'size' => 1024,
            ...$attributes,
        ]);
    }

    public function test_list_is_private_resource_backed_and_supports_composed_filters(): void
    {
        [$user, $engineer] = $this->independent();
        $project = $this->projectFor($engineer, ['title' => 'Villa Structural Design']);
        $matching = $this->document($engineer, ['project_id' => $project->id, 'original_name' => 'villa-plan.pdf']);
        $archived = $this->document($engineer, ['original_name' => 'archived.pdf', 'archived_at' => now()]);
        [, $other] = $this->independent();
        $foreign = $this->document($other);
        $messageAttachment = Attachment::factory()->create(['uploaded_by' => $user->id, 'attachable_type' => Message::class, 'attachable_id' => Message::factory()]);
        $requestAttachment = Attachment::factory()->create(['uploaded_by' => $user->id, 'attachable_type' => ProjectRequest::class, 'attachable_id' => ProjectRequest::factory()]);

        $this->actingAs($user)->getJson("/api/engineer/independent/documents?search=Villa&category=technical&project_id={$project->id}")
            ->assertOk()
            ->assertJsonPath('documents.data.0.id', $matching->id)
            ->assertJsonPath('documents.data.0.name', 'villa-plan.pdf')
            ->assertJsonPath('documents.data.0.project.id', $project->id)
            ->assertJsonPath('documents.data.0.archived', false)
            ->assertJsonMissing(['id' => $foreign->id])
            ->assertJsonMissing(['id' => $messageAttachment->id])
            ->assertJsonMissing(['id' => $requestAttachment->id])
            ->assertJsonMissingPath('documents.data.0.path')
            ->assertJsonMissingPath('documents.data.0.disk')
            ->assertJsonMissingPath('documents.data.0.uploaded_by')
            ->assertJsonMissingPath('documents.data.0.attachable_type')
            ->assertJsonMissingPath('documents.data.0.attachable_id')
            ->assertJsonMissingPath('documents.data.0.project_id')
            ->assertJsonStructure(['documents' => ['data', 'current_page', 'last_page', 'per_page', 'total']]);

        $this->actingAs($user)->getJson('/api/engineer/independent/documents?archive_state=archived')
            ->assertOk()->assertJsonPath('documents.data.0.id', $archived->id);
        $this->actingAs($user)->getJson('/api/engineer/independent/documents?archive_state=all')
            ->assertOk()->assertJsonCount(2, 'documents.data');
        $this->actingAs($user)->getJson('/api/engineer/independent/documents?search=villa-plan')
            ->assertOk()->assertJsonPath('documents.data.0.id', $matching->id);
        $this->actingAs($user)->getJson('/api/engineer/independent/documents?category=unsupported')->assertUnprocessable();
        $this->actingAs($user)->getJson('/api/engineer/independent/documents?archive_state=invalid')->assertUnprocessable();
        [, $otherEngineer] = $this->independent();
        $this->actingAs($user)->getJson('/api/engineer/independent/documents?project_id='.$this->projectFor($otherEngineer)->id)->assertNotFound();

        foreach (range(1, 20) as $index) {
            $this->document($engineer, ['original_name' => "page-{$index}.pdf"]);
        }
        $this->actingAs($user)->getJson('/api/engineer/independent/documents?page=2')
            ->assertOk()->assertJsonPath('documents.current_page', 2)->assertJsonPath('documents.per_page', 20);
    }

    public function test_uploads_are_private_owned_and_never_become_client_project_attachments(): void
    {
        Storage::fake('local');
        [$user, $engineer] = $this->independent();
        $project = $this->projectFor($engineer);

        $response = $this->actingAs($user)->post('/api/engineer/independent/documents', [
            'file' => UploadedFile::fake()->create('../plans.pdf', 20, 'application/pdf'),
            'category' => 'blueprint',
            'project_id' => $project->id,
        ]);
        $response->assertCreated()
            ->assertJsonPath('document.name', 'plans.pdf')
            ->assertJsonPath('document.category', 'blueprint')
            ->assertJsonPath('document.project.id', $project->id)
            ->assertJsonMissingPath('document.path')
            ->assertJsonMissingPath('document.disk')
            ->assertJsonMissingPath('document.uploaded_by')
            ->assertJsonMissingPath('document.attachable_type');
        $document = Attachment::findOrFail($response->json('document.id'));
        $this->assertSame($engineer->getMorphClass(), $document->attachable_type);
        $this->assertSame($engineer->id, $document->attachable_id);
        $this->assertStringStartsWith("independent-documents/{$engineer->id}/", $document->path);
        $this->assertNotSame($document->original_name, basename($document->path));
        Storage::disk('local')->assertExists($document->path);

        $client = $project->client;
        $this->actingAs($client->user)->getJson('/api/client/documents')
            ->assertOk()->assertJsonMissing(['id' => $document->id]);

        $this->actingAs($user)->postJson('/api/engineer/independent/documents', [
            'file' => UploadedFile::fake()->create('bad.exe', 20, 'application/x-msdownload'),
        ])->assertUnprocessable();
        $this->actingAs($user)->postJson('/api/engineer/independent/documents', [])
            ->assertUnprocessable()->assertJsonValidationErrors('file');
        $this->actingAs($user)->postJson('/api/engineer/independent/documents', [
            'file' => UploadedFile::fake()->create('too-large.pdf', 20481, 'application/pdf'),
        ])->assertUnprocessable()->assertJsonValidationErrors('file');
        [, $other] = $this->independent();
        $before = Attachment::count();
        $this->actingAs($user)->postJson('/api/engineer/independent/documents', [
            'file' => UploadedFile::fake()->create('other.pdf', 20, 'application/pdf'),
            'project_id' => $this->projectFor($other)->id,
        ])->assertNotFound();
        $this->assertSame($before, Attachment::count());
    }

    public function test_terminal_projects_and_duplicate_display_names_are_supported(): void
    {
        Storage::fake('local');
        [$user, $engineer] = $this->independent();
        foreach ([ProjectStatus::Completed, ProjectStatus::Cancelled] as $status) {
            $project = $this->projectFor($engineer, ['status' => $status]);
            $this->actingAs($user)->post('/api/engineer/independent/documents', [
                'file' => UploadedFile::fake()->create('closeout.pdf', 20, 'application/pdf'),
                'project_id' => $project->id,
            ])->assertCreated()->assertJsonPath('document.project.id', $project->id);
        }
        $documents = Attachment::query()->where('attachable_id', $engineer->id)->where('original_name', 'closeout.pdf')->get();
        $this->assertCount(2, $documents);
        $this->assertNotSame($documents[0]->path, $documents[1]->path);
    }

    public function test_detail_download_archive_restore_and_delete_are_private_and_handle_stale_files(): void
    {
        Storage::fake('local');
        [$user, $engineer] = $this->independent();
        $document = $this->document($engineer, ['path' => "independent-documents/{$engineer->id}/keep.pdf", 'original_name' => 'keep.pdf']);
        Storage::disk('local')->put($document->path, 'contents');
        [, $otherEngineer] = $this->independent();
        $other = $this->document($otherEngineer);

        $this->actingAs($user)->getJson("/api/engineer/independent/documents/{$document->id}")
            ->assertOk()->assertJsonPath('document.id', $document->id)->assertJsonMissingPath('document.path');
        $messageAttachment = Attachment::factory()->create(['uploaded_by' => $user->id]);
        $this->actingAs($user)->getJson("/api/engineer/independent/documents/{$messageAttachment->id}")->assertNotFound();
        $this->actingAs($user)->putJson("/api/engineer/independent/documents/{$document->id}/archive")
            ->assertOk()->assertJsonPath('document.archived', true);
        $this->actingAs($user)->putJson("/api/engineer/independent/documents/{$document->id}/archive")
            ->assertOk()->assertJsonPath('document.archived', true);
        $this->actingAs($user)->get("/api/engineer/independent/documents/{$document->id}/download")
            ->assertOk()->assertHeader('content-disposition', 'attachment; filename=keep.pdf');
        $this->actingAs($user)->putJson("/api/engineer/independent/documents/{$document->id}/unarchive")
            ->assertOk()->assertJsonPath('document.archived', false);

        foreach (['getJson' => "/api/engineer/independent/documents/{$other->id}", 'putJson' => "/api/engineer/independent/documents/{$other->id}/archive", 'deleteJson' => "/api/engineer/independent/documents/{$other->id}"] as $method => $uri) {
            $this->actingAs($user)->{$method}($uri)->assertNotFound();
        }
        $this->actingAs($user)->get("/api/engineer/independent/documents/{$other->id}/download")->assertNotFound();

        $missing = $this->document($engineer, ['archived_at' => now(), 'path' => 'independent-documents/missing.pdf']);
        $this->actingAs($user)->putJson("/api/engineer/independent/documents/{$missing->id}/unarchive")->assertStatus(409);
        $this->assertNotNull($missing->fresh()->archived_at);

        $this->actingAs($user)->deleteJson("/api/engineer/independent/documents/{$document->id}")->assertOk();
        $this->assertDatabaseMissing('attachments', ['id' => $document->id]);
        Storage::disk('local')->assertMissing($document->path);
        $this->actingAs($user)->deleteJson("/api/engineer/independent/documents/{$missing->id}")->assertOk();
        $this->assertDatabaseMissing('attachments', ['id' => $missing->id]);
    }

    public function test_failed_storage_delete_preserves_record_and_workspace_authorization_is_enforced(): void
    {
        [$user, $engineer] = $this->independent();
        $document = $this->document($engineer, ['path' => 'independent-documents/failed.pdf']);
        $disk = Mockery::mock(FilesystemAdapter::class);
        $disk->shouldReceive('exists')->once()->with($document->path)->andReturn(true);
        $disk->shouldReceive('delete')->once()->with($document->path)->andReturn(false);
        Storage::shouldReceive('disk')->with('local')->andReturn($disk);
        $this->actingAs($user)->deleteJson("/api/engineer/independent/documents/{$document->id}")->assertStatus(409);
        $this->assertDatabaseHas('attachments', ['id' => $document->id]);

        $client = Client::factory()->create();
        $office = EngineeringOffice::factory()->create();
        $officeEngineer = User::factory()->create(['role' => UserRole::Engineer]);
        Engineer::query()->create(['user_id' => $officeEngineer->id, 'engineering_office_id' => $office->id, 'full_name' => 'Office Engineer', 'status' => 'active']);
        $unresolved = User::factory()->create(['role' => UserRole::Engineer]);

        Auth::logout();
        $this->getJson('/api/engineer/independent/documents')->assertUnauthorized();
        foreach ([$client->user, $office->user, User::factory()->create(['role' => UserRole::Admin]), $officeEngineer, $unresolved] as $blocked) {
            $this->actingAs($blocked)->getJson('/api/engineer/independent/documents')->assertForbidden();
        }
    }

    public function test_upload_rolls_back_private_storage_when_document_persistence_fails(): void
    {
        Storage::fake('local');
        [$user, $engineer] = $this->independent();
        Attachment::creating(fn () => throw new RuntimeException('Persistence failed'));

        try {
            $this->withoutExceptionHandling();
            $this->actingAs($user)->post('/api/engineer/independent/documents', [
                'file' => UploadedFile::fake()->create('rollback.pdf', 20, 'application/pdf'),
            ]);
        } catch (RuntimeException $exception) {
            $this->assertSame('Persistence failed', $exception->getMessage());
        } finally {
            Attachment::flushEventListeners();
        }

        $this->assertSame([], Storage::disk('local')->allFiles("independent-documents/{$engineer->id}"));
        $this->assertDatabaseCount('attachments', 0);
    }
}
