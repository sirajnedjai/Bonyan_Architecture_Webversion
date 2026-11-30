<?php
namespace Tests\Feature;
use App\Models\Category;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;
class PublicServiceCategoriesTest extends TestCase
{
    use RefreshDatabase;
    public function test_public_categories_are_database_backed_and_return_only_approved_fields(): void
    {
        Category::factory()->create(['name'=>'Structural','description'=>'Structural services']);
        $response=$this->getJson('/api/public/service-categories')->assertOk()->assertJsonFragment(['name'=>'Structural','description'=>'Structural services']);
        $response->assertJsonMissingPath('categories.0.created_at')->assertJsonMissingPath('categories.0.updated_at');
    }
    public function test_empty_catalog_is_empty(): void
    {
        Category::query()->delete();
        $this->getJson('/api/public/service-categories')->assertOk()->assertJsonCount(0,'categories');
    }
}
