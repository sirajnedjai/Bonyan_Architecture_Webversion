<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('office_specializations', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('office_id')->constrained('engineering_offices')->cascadeOnDelete();
            $table->string('label');
            $table->timestamps();

            $table->unique(['office_id', 'label'], 'office_specializations_pair_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('office_specializations');
    }
};
