<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('project_requests', function (Blueprint $table) {
            $table->foreignId('target_office_id')->nullable()->constrained('engineering_offices')->restrictOnDelete();
            $table->uuid('submission_key')->nullable();
            $table->unique(['client_id', 'submission_key'], 'project_requests_client_submission_unique');
        });
        foreach ([['house-design', 'House Design', 'Residential architectural design without requiring a complete construction project.'], ['construction-project', 'Construction Project', 'Engineering or construction work that may include design, studies and supervision by agreement.']] as [$slug, $name, $description]) {
            if (! DB::table('categories')->where('slug', $slug)->orWhereRaw('LOWER(name) = ?', [strtolower($name)])->exists()) {
                DB::table('categories')->insertOrIgnore(['slug' => $slug, 'name' => $name, 'description' => $description, 'created_at' => now(), 'updated_at' => now()]);
            }
        }
    }
    public function down(): void
    {
        Schema::table('project_requests', function (Blueprint $table) {
            $table->dropUnique('project_requests_client_submission_unique');
            $table->dropConstrainedForeignId('target_office_id');
            $table->dropColumn('submission_key');
        });
        // Catalog records are retained because they may have acquired references.
    }
};
