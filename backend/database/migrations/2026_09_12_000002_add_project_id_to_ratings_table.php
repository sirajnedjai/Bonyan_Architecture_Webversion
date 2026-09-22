<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('ratings', function (Blueprint $table): void {
            $table->foreignId('project_id')->nullable()->after('user_id')->constrained()->nullOnDelete();
            $table->unique(['project_id', 'user_id', 'rateable_type', 'rateable_id'], 'ratings_project_rater_provider_unique');
        });
    }

    public function down(): void
    {
        Schema::table('ratings', function (Blueprint $table): void {
            $table->dropUnique('ratings_project_rater_provider_unique');
            $table->dropConstrainedForeignId('project_id');
        });
    }
};
