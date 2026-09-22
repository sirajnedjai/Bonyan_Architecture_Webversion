<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('independent_engineers', function (Blueprint $t) {
            $t->string('status')->default('active');
            $t->string('verification_status')->default('not_submitted');
            $t->text('verification_note')->nullable();
            $t->string('availability')->default('available');
            $t->string('phone')->nullable();
            $t->string('location')->nullable();
        });
        Schema::create('independent_portfolios', function (Blueprint $t) {
            $t->id();
            $t->foreignId('independent_engineer_id')->constrained()->cascadeOnDelete();
            $t->string('title');
            $t->text('description')->nullable();
            $t->string('project_type')->nullable();
            $t->string('location')->nullable();
            $t->date('completed_at')->nullable();
            $t->boolean('is_public')->default(true);
            $t->timestamps();
        });
        Schema::create('independent_calendar_events', function (Blueprint $t) {
            $t->id();
            $t->foreignId('independent_engineer_id')->constrained()->cascadeOnDelete();
            $t->foreignId('project_id')->nullable()->constrained()->nullOnDelete();
            $t->string('title');
            $t->text('description')->nullable();
            $t->string('type')->default('meeting');
            $t->timestamp('starts_at');
            $t->timestamp('ends_at')->nullable();
            $t->timestamps();
        });
        Schema::create('independent_engineer_settings', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $t->string('locale')->default('en');
            $t->string('timezone')->default('UTC');
            $t->string('date_format')->default('Y-m-d');
            $t->json('notifications')->nullable();
            $t->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('independent_engineer_settings');
        Schema::dropIfExists('independent_calendar_events');
        Schema::dropIfExists('independent_portfolios');
        Schema::table('independent_engineers', fn (Blueprint $t) => $t->dropColumn(['status', 'verification_status', 'verification_note', 'availability', 'phone', 'location']));
    }
};
