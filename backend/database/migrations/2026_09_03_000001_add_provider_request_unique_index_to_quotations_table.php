<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $duplicates = DB::table('quotations')
            ->select('project_request_id', 'proposer_type', 'proposer_id')
            ->groupBy('project_request_id', 'proposer_type', 'proposer_id')
            ->havingRaw('COUNT(*) > 1')
            ->exists();

        if ($duplicates) {
            throw new RuntimeException('Cannot add the quotation provider/request unique index while duplicate historical quotations exist.');
        }

        Schema::table('quotations', function (Blueprint $table): void {
            $table->unique(['project_request_id', 'proposer_type', 'proposer_id'], 'quotations_request_provider_unique');
        });
    }

    public function down(): void
    {
        Schema::table('quotations', function (Blueprint $table): void {
            $table->dropUnique('quotations_request_provider_unique');
        });
    }
};
