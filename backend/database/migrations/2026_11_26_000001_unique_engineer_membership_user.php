<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (DB::table('engineers')->select('user_id')->groupBy('user_id')->havingRaw('count(*) > 1')->exists()) {
            throw new RuntimeException('Duplicate engineer memberships including soft-deleted records must be reviewed before adding the unique constraint.');
        }
        Schema::table('engineers', fn (Blueprint $table) => $table->unique('user_id', 'engineers_user_id_unique'));
    }

    public function down(): void
    {
        Schema::table('engineers', fn (Blueprint $table) => $table->dropUnique('engineers_user_id_unique'));
    }
};
