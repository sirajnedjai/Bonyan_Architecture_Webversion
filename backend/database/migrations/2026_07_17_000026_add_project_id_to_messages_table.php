<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('messages') && ! Schema::hasColumn('messages', 'project_id')) {
            Schema::table('messages', function (Blueprint $table): void {
                $table->unsignedBigInteger('project_id')->nullable()->after('conversation_id');
                $table->index(['project_id', 'sender_id']);
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('messages', 'project_id')) {
            Schema::table('messages', function (Blueprint $table): void {
                $table->dropIndex(['project_id', 'sender_id']);
                $table->dropColumn('project_id');
            });
        }
    }
};
