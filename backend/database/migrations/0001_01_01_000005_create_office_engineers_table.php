<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('office_engineers')) {
            Schema::create('office_engineers', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('engineering_office_id')->constrained()->cascadeOnDelete();
                $table->foreignId('independent_engineer_id')->constrained()->cascadeOnDelete();
                $table->string('title')->nullable();
                $table->date('joined_at')->nullable();
                $table->date('left_at')->nullable();
                $table->boolean('is_primary')->default(false);
                $table->timestamps();
                $table->unique(['engineering_office_id', 'independent_engineer_id'], 'office_engineers_pair_unique');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('office_engineers');
    }
};
