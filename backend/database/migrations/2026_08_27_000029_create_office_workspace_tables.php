<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('office_calendar_events', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('engineering_office_id')->constrained()->cascadeOnDelete();
            $table->foreignId('project_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('created_by')->constrained('users')->cascadeOnDelete();
            $table->string('title');
            $table->text('description')->nullable();
            $table->string('type')->default('meeting');
            $table->timestamp('starts_at');
            $table->timestamp('ends_at')->nullable();
            $table->timestamps();
            $table->index(['engineering_office_id', 'starts_at']);
        });

        Schema::create('office_documents', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('engineering_office_id')->constrained()->cascadeOnDelete();
            $table->foreignId('project_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('uploaded_by')->constrained('users')->cascadeOnDelete();
            $table->string('category')->default('technical');
            $table->string('disk')->default('local');
            $table->string('path');
            $table->string('original_name');
            $table->string('mime_type', 191);
            $table->unsignedBigInteger('size');
            $table->timestamp('archived_at')->nullable();
            $table->timestamps();
            $table->index(['engineering_office_id', 'category']);
        });

        Schema::create('office_team_roles', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('engineering_office_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->json('permissions');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->unique(['engineering_office_id', 'name']);
        });

        Schema::create('office_team_role_user', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('office_team_role_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->timestamps();
            $table->unique(['office_team_role_id', 'user_id']);
        });

        Schema::create('office_settings', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('engineering_office_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('locale')->default('en');
            $table->string('timezone')->default('UTC');
            $table->string('date_format')->default('Y-m-d');
            $table->string('currency', 8)->nullable();
            $table->json('notifications')->nullable();
            $table->json('privacy')->nullable();
            $table->timestamps();
        });

        Schema::create('office_security_events', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('engineering_office_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('event_type');
            $table->json('metadata')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->string('user_agent', 1000)->nullable();
            $table->timestamps();
            $table->index(['engineering_office_id', 'created_at']);
        });

        Schema::create('quotation_engineer', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('quotation_id')->constrained()->cascadeOnDelete();
            $table->foreignId('engineer_id')->constrained()->cascadeOnDelete();
            $table->timestamps();
            $table->unique(['quotation_id', 'engineer_id']);
        });

        Schema::table('quotations', function (Blueprint $table): void {
            $table->unsignedInteger('timeline_days')->nullable()->after('amount');
            $table->text('methodology')->nullable()->after('summary');
            $table->timestamp('submitted_at')->nullable()->after('valid_until');
            $table->index(['proposer_type', 'proposer_id', 'project_request_id'], 'quotation_office_request_index');
        });
    }

    public function down(): void
    {
        Schema::table('quotations', function (Blueprint $table): void {
            $table->dropIndex('quotation_office_request_index');
            $table->dropColumn(['timeline_days', 'methodology', 'submitted_at']);
        });
        Schema::dropIfExists('office_security_events');
        Schema::dropIfExists('quotation_engineer');
        Schema::dropIfExists('office_settings');
        Schema::dropIfExists('office_team_role_user');
        Schema::dropIfExists('office_team_roles');
        Schema::dropIfExists('office_documents');
        Schema::dropIfExists('office_calendar_events');
    }
};
