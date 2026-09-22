<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        try {
            Schema::table('office_engineers', function (Blueprint $table): void {
                $table->unique(['engineering_office_id', 'independent_engineer_id'], 'office_engineers_pair_unique');
            });
        } catch (Throwable $e) {
            // The initial migration already creates this index in fresh databases.
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('office_engineers')) {
            try {
                Schema::table('office_engineers', function (Blueprint $table): void {
                    $table->dropUnique('office_engineers_pair_unique');
                });
            } catch (Throwable $e) {
                // Ignore rollback issues for MySQL foreign key constraints.
            }
        }
    }
};
