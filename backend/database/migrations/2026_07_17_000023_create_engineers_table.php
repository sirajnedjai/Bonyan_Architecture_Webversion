<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('engineers')) {
            Schema::create('engineers', function (Blueprint $table): void {
                $table->id();
                $table->unsignedBigInteger('user_id');
                $table->unsignedBigInteger('engineering_office_id')->nullable();
                $table->string('full_name');
                $table->string('slug')->nullable()->unique();
                $table->string('specialization')->nullable();
                $table->text('bio')->nullable();
                $table->unsignedInteger('years_of_experience')->default(0);
                $table->decimal('hourly_rate', 10, 2)->nullable();
                $table->boolean('is_available')->default(true);
                $table->string('phone')->nullable();
                $table->string('city')->nullable();
                $table->string('country')->nullable();
                $table->string('status')->default('active');
                $table->timestamps();
                $table->softDeletes();
                $table->index(['engineering_office_id', 'is_available']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('engineers');
    }
};
