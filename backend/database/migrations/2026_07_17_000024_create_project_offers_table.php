<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('project_offers')) {
            Schema::create('project_offers', function (Blueprint $table): void {
                $table->id();
                $table->unsignedBigInteger('project_id');
                $table->unsignedBigInteger('engineer_id');
                $table->decimal('amount', 12, 2)->nullable();
                $table->string('currency', 3)->default('SAR');
                $table->text('message')->nullable();
                $table->string('status')->default('pending');
                $table->timestamp('valid_until')->nullable();
                $table->timestamps();
                $table->index(['project_id', 'status']);
                $table->index(['engineer_id', 'status']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('project_offers');
    }
};
