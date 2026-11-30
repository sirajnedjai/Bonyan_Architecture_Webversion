<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('engineer_invitations', fn (Blueprint $table) => $table->foreignId('invited_user_id')->nullable()->constrained('users')->restrictOnDelete());
    }
    public function down(): void
    {
        Schema::table('engineer_invitations', fn (Blueprint $table) => $table->dropConstrainedForeignId('invited_user_id'));
    }
};
