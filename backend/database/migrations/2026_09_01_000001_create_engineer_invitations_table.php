<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('engineer_invitations', function (Blueprint $t) {
            $t->id();
            $t->foreignId('engineering_office_id')->constrained()->restrictOnDelete();
            $t->foreignId('invited_by')->constrained('users')->restrictOnDelete();
            $t->string('name');
            $t->string('email');
            $t->string('specialization')->nullable();
            $t->string('phone', 50)->nullable();
            $t->string('token_hash', 64);
            $t->string('status')->default('pending');
            $t->timestamp('expires_at');
            $t->timestamp('accepted_at')->nullable();
            $t->timestamp('cancelled_at')->nullable();
            $t->timestamps();
            $t->index(['engineering_office_id', 'status']);
            $t->index(['email', 'status']);
            $t->index('expires_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('engineer_invitations');
    }
};
