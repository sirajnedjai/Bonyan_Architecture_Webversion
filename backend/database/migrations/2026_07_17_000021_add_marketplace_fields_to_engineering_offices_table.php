<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('engineering_offices', function (Blueprint $table): void {
            $table->string('slug')->nullable()->unique()->after('name');
            $table->string('tagline')->nullable()->after('headline');
            $table->string('logo_path')->nullable()->after('description');
            $table->string('cover_image_path')->nullable()->after('logo_path');
            $table->string('hq_city')->nullable()->after('city');
            $table->string('hq_country')->nullable()->after('hq_city');
            $table->decimal('rating', 3, 2)->default(0)->after('hq_country');
            $table->unsignedInteger('projects_count')->default(0)->after('rating');
            $table->unsignedInteger('years_active')->default(0)->after('projects_count');
            $table->decimal('satisfaction_rate', 5, 2)->default(0)->after('years_active');
            $table->enum('verification_status', ['unverified', 'pending', 'verified', 'prime_vendor'])
                ->default('unverified')
                ->after('satisfaction_rate');
        });
    }

    public function down(): void
    {
        Schema::table('engineering_offices', function (Blueprint $table): void {
            $table->dropUnique(['slug']);
            $table->dropColumn([
                'slug',
                'tagline',
                'logo_path',
                'cover_image_path',
                'hq_city',
                'hq_country',
                'rating',
                'projects_count',
                'years_active',
                'satisfaction_rate',
                'verification_status',
            ]);
        });
    }
};
