<?php

namespace Tests\Feature;

use App\Enums\ContractStatus;
use App\Enums\ProjectStatus;
use App\Enums\QuotationStatus;
use App\Enums\UserRole;
use App\Models\Client;
use App\Models\Contract;
use App\Models\EngineeringOffice;
use App\Models\OfficeDocument;
use App\Models\Project;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use App\Models\User;
use App\Support\DocumentFilename;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Mockery;
use Tests\TestCase;

class OfficeDocumentsTest extends TestCase
{
    use RefreshDatabase;

    private function projectFor(EngineeringOffice $office, array $attributes = []): Project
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
            'proposer_type' => EngineeringOffice::class,
            'proposer_id' => $office->id,
            'status' => QuotationStatus::Accepted,
        ]);
        Contract::factory()->create([
            'project_id' => $project->id,
            'quotation_id' => $quotation->id,
            'status' => ContractStatus::Active,
        ]);

        return $project;
    }

    private function document(EngineeringOffice $office, array $attributes = []): OfficeDocument
    {
        return OfficeDocument::create([
            'engineering_office_id' => $office->id,
            'uploaded_by' => $office->user_id,
            'category' => 'technical',
            'disk' => 'local',
            'path' => "office-documents/{$office->id}/document.pdf",
            'original_name' => 'document.pdf',
            'mime_type' => 'application/pdf',
            'size' => 1024,
            ...$attributes,
        ]);
    }

    public function test_list_is_scoped_resource_backed_and_supports_composed_filters(): void
    {
        $office = EngineeringOffice::factory()->create();
        $project = $this->projectFor($office, ['title' => 'Office Tower Design']);
        $matching = $this->document($office, ['project_id' => $project->id, 'original_name' => 'tower-plan.pdf']);
        $archived = $this->document($office, ['original_name' => 'archived.pdf', 'archived_at' => now()]);
        $other = $this->document(EngineeringOffice::factory()->create(), ['original_name' => 'other-office.pdf']);

        $this->actingAs($office->user)->getJson("/api/office/documents?search=Tower&category=technical&project_id={$project->id}")
            ->assertOk()
            ->assertJsonPath('documents.data.0.id', $matching->id)
            ->assertJsonPath('documents.data.0.name', 'tower-plan.pdf')
            ->assertJsonPath('documents.data.0.project.id', $project->id)
            ->assertJsonPath('documents.data.0.uploader.name', $office->user->name)
            ->assertJsonPath('documents.data.0.archived', false)
            ->assertJsonMissing(['id' => $other->id])
            ->assertJsonMissingPath('documents.data.0.engineering_office_id')
            ->assertJsonMissingPath('documents.data.0.project_id')
            ->assertJsonMissingPath('documents.data.0.uploaded_by')
            ->assertJsonMissingPath('documents.data.0.disk')
            ->assertJsonMissingPath('documents.data.0.path')
            ->assertJsonStructure(['documents' => ['data', 'current_page', 'last_page', 'per_page', 'total']]);

        $this->actingAs($office->user)->getJson('/api/office/documents?archive_state=archived')
            ->assertOk()->assertJsonPath('documents.data.0.id', $archived->id);
        $this->actingAs($office->user)->getJson('/api/office/documents?archive_state=all')
            ->assertOk()->assertJsonCount(2, 'documents.data');
        $this->actingAs($office->user)->getJson('/api/office/documents?category=unsupported')->assertUnprocessable();
        $this->actingAs($office->user)->getJson('/api/office/documents?archive_state=invalid')->assertUnprocessable();
        $this->actingAs($office->user)->getJson('/api/office/documents?project_id='.$this->projectFor(EngineeringOffice::factory()->create())->id)->assertUnprocessable();

        foreach (range(1, 20) as $index) {
            $this->document($office, ['original_name' => "page-{$index}.pdf"]);
        }
        $this->actingAs($office->user)->getJson('/api/office/documents?page=2')
            ->assertOk()->assertJsonPath('documents.current_page', 2)->assertJsonPath('documents.per_page', 20);
    }

    public function test_office_can_upload_office_and_project_documents_with_safe_normalized_resource_data(): void
    {
        Storage::fake('local');
        $this->assertSame('plans.pdf', DocumentFilename::normalize('../plans.pdf'));
        $this->assertSame('plans.pdf', DocumentFilename::normalize('folder\\plans.pdf'));
        $office = EngineeringOffice::factory()->create();
        $project = $this->projectFor($office);

        $response = $this->actingAs($office->user)->post('/api/office/documents', [
            'file' => UploadedFile::fake()->create('plans.pdf', 20, 'application/pdf'),
            'category' => 'blueprint',
            'project_id' => $project->id,
        ]);
        $response->assertCreated()
            ->assertJsonPath('document.name', 'plans.pdf')
            ->assertJsonPath('document.category', 'blueprint')
            ->assertJsonPath('document.project.id', $project->id)
            ->assertJsonMissingPath('document.path')
            ->assertJsonMissingPath('document.disk')
            ->assertJsonMissingPath('document.uploaded_by');
        $stored = OfficeDocument::findOrFail($response->json('document.id'));
        $this->assertStringStartsWith("office-documents/{$office->id}/", $stored->path);
        $this->assertNotSame($stored->original_name, basename($stored->path));
        Storage::disk('local')->assertExists($stored->path);

        $this->actingAs($office->user)->postJson('/api/office/documents', [
            'file' => UploadedFile::fake()->create('office-file.pdf', 20, 'application/pdf'),
            'category' => 'contract',
        ])->assertCreated()->assertJsonPath('document.project', null);

        $terminal = $this->projectFor($office, ['status' => ProjectStatus::Completed]);
        $this->actingAs($office->user)->postJson('/api/office/documents', [
            'file' => UploadedFile::fake()->create('closeout.pdf', 20, 'application/pdf'),
            'project_id' => $terminal->id,
        ])->assertCreated();

        $this->actingAs($office->user)->postJson('/api/office/documents', [
            'file' => UploadedFile::fake()->create('bad.exe', 20, 'application/x-msdownload'),
        ])->assertUnprocessable();
        $this->actingAs($office->user)->postJson('/api/office/documents', [
            'file' => UploadedFile::fake()->create('other.pdf', 20, 'application/pdf'),
            'project_id' => $this->projectFor(EngineeringOffice::factory()->create())->id,
        ])->assertUnprocessable();
    }

    public function test_detail_archive_and_unarchive_are_scoped_idempotent_and_preserve_downloads(): void
    {
        Storage::fake('local');
        $office = EngineeringOffice::factory()->create();
        $document = $this->document($office, ['path' => "office-documents/{$office->id}/keep.pdf", 'original_name' => 'keep.pdf']);
        Storage::disk('local')->put($document->path, 'contents');
        $other = $this->document(EngineeringOffice::factory()->create());

        $this->actingAs($office->user)->getJson("/api/office/documents/{$document->id}")
            ->assertOk()->assertJsonPath('document.id', $document->id)->assertJsonMissingPath('document.path');
        $this->actingAs($office->user)->putJson("/api/office/documents/{$document->id}/archive")
            ->assertOk()->assertJsonPath('document.archived', true);
        $this->actingAs($office->user)->putJson("/api/office/documents/{$document->id}/archive")
            ->assertOk()->assertJsonPath('document.archived', true);
        $this->actingAs($office->user)->getJson('/api/office/documents')
            ->assertOk()->assertJsonMissing(['id' => $document->id]);
        $this->actingAs($office->user)->getJson('/api/office/documents?archive_state=archived')
            ->assertOk()->assertJsonPath('documents.data.0.id', $document->id);
        $this->actingAs($office->user)->get("/api/office/documents/{$document->id}/download")
            ->assertOk()->assertHeader('content-disposition', 'attachment; filename=keep.pdf');
        $this->actingAs($office->user)->putJson("/api/office/documents/{$document->id}/unarchive")
            ->assertOk()->assertJsonPath('document.archived', false);
        $this->actingAs($office->user)->putJson("/api/office/documents/{$document->id}/unarchive")
            ->assertOk()->assertJsonPath('document.archived', false);

        foreach (['getJson' => "/api/office/documents/{$other->id}", 'putJson' => "/api/office/documents/{$other->id}/archive", 'deleteJson' => "/api/office/documents/{$other->id}"] as $method => $uri) {
            $this->actingAs($office->user)->{$method}($uri)->assertNotFound();
        }
        $this->actingAs($office->user)->putJson("/api/office/documents/{$other->id}/unarchive")->assertNotFound();
        $this->actingAs($office->user)->get("/api/office/documents/{$other->id}/download")->assertNotFound();

        $missing = $this->document($office, ['archived_at' => now(), 'path' => 'office-documents/missing.pdf']);
        $this->actingAs($office->user)->putJson("/api/office/documents/{$missing->id}/unarchive")->assertStatus(409);
    }

    public function test_delete_removes_existing_storage_and_records_but_handles_missing_and_failed_storage_safely(): void
    {
        Storage::fake('local');
        $office = EngineeringOffice::factory()->create();
        $document = $this->document($office, ['path' => "office-documents/{$office->id}/delete.pdf"]);
        Storage::disk('local')->put($document->path, 'contents');

        $this->actingAs($office->user)->deleteJson("/api/office/documents/{$document->id}")->assertOk();
        $this->assertDatabaseMissing('office_documents', ['id' => $document->id]);
        Storage::disk('local')->assertMissing($document->path);

        $missing = $this->document($office, ['path' => "office-documents/{$office->id}/missing.pdf"]);
        $this->actingAs($office->user)->deleteJson("/api/office/documents/{$missing->id}")->assertOk();
        $this->assertDatabaseMissing('office_documents', ['id' => $missing->id]);

        $failed = $this->document($office, ['path' => 'office-documents/failed.pdf']);
        $disk = Mockery::mock(FilesystemAdapter::class);
        $disk->shouldReceive('exists')->once()->with($failed->path)->andReturn(true);
        $disk->shouldReceive('delete')->once()->with($failed->path)->andReturn(false);
        Storage::shouldReceive('disk')->with('local')->andReturn($disk);
        $this->actingAs($office->user)->deleteJson("/api/office/documents/{$failed->id}")->assertStatus(409);
        $this->assertDatabaseHas('office_documents', ['id' => $failed->id]);
    }

    public function test_office_document_endpoints_reject_other_workspace_roles_and_missing_storage_files(): void
    {
        Storage::fake('local');
        $office = EngineeringOffice::factory()->create();
        $document = $this->document($office);
        $client = Client::factory()->create();
        $engineer = User::factory()->create(['role' => UserRole::Engineer]);

        $this->getJson('/api/office/documents')->assertUnauthorized();
        $this->actingAs($client->user)->getJson('/api/office/documents')->assertForbidden();
        $this->actingAs($engineer)->getJson('/api/office/documents')->assertForbidden();
        $this->actingAs($office->user)->get("/api/office/documents/{$document->id}/download")->assertNotFound();
    }
}
