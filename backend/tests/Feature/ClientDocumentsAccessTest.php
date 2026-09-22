<?php

namespace Tests\Feature;

use App\Models\Attachment;
use App\Models\Client;
use App\Models\EngineeringOffice;
use App\Models\Project;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ClientDocumentsAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_client_documents_are_project_scoped_and_never_expose_storage_fields(): void
    {
        Storage::fake('local');
        $clientA = Client::factory()->create();
        $clientB = Client::factory()->create();
        $office = EngineeringOffice::factory()->create();
        $projectA = Project::factory()->create(['client_id' => $clientA->id, 'title' => 'Client A Villa']);
        $projectB = Project::factory()->create(['client_id' => $clientB->id]);
        Storage::disk('local')->put('client-documents/a.pdf', UploadedFile::fake()->create('a.pdf', 4, 'application/pdf')->getContent());
        $own = Attachment::create(['attachable_type' => Project::class, 'attachable_id' => $projectA->id, 'uploaded_by' => $office->user_id, 'disk' => 'local', 'path' => 'client-documents/a.pdf', 'original_name' => 'a.pdf', 'mime_type' => 'application/pdf', 'size' => 4096]);
        $other = Attachment::create(['attachable_type' => Project::class, 'attachable_id' => $projectB->id, 'uploaded_by' => $office->user_id, 'disk' => 'local', 'path' => 'client-documents/b.pdf', 'original_name' => 'b.pdf', 'mime_type' => 'application/pdf', 'size' => 4096]);

        $this->actingAs($clientA->user)->getJson('/api/client/documents')
            ->assertOk()
            ->assertJsonPath('documents.data.0.id', $own->id)
            ->assertJsonPath('documents.data.0.project.title', 'Client A Villa')
            ->assertJsonMissingPath('documents.data.0.path')
            ->assertJsonMissingPath('documents.data.0.disk')
            ->assertJsonMissing(['id' => $other->id]);
        $this->actingAs($clientA->user)->getJson("/api/client/documents/{$own->id}")
            ->assertOk()->assertJsonMissingPath('document.path')->assertJsonMissingPath('document.disk');
        $this->actingAs($clientA->user)->get("/api/client/documents/{$own->id}/download")->assertOk();

        $this->actingAs($clientB->user)->getJson("/api/client/documents/{$own->id}")->assertNotFound();
        $this->actingAs($clientB->user)->get("/api/client/documents/{$own->id}/download")->assertNotFound();
        $this->actingAs($office->user)->getJson('/api/client/documents')->assertForbidden();
    }
}
