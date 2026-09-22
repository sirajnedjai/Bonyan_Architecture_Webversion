<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('engineering_offices', function (Blueprint $table): void {
            $table->string('verification_status')->default('not_submitted')->change();
            $table->text('verification_note')->nullable()->after('verification_status');
        });

        DB::table('engineering_offices')->where('verification_status', 'unverified')->update(['verification_status' => 'not_submitted']);
        DB::table('engineering_offices')->where('verification_status', 'pending')->update(['verification_status' => 'submitted']);
        DB::table('engineering_offices')->whereIn('verification_status', ['verified', 'prime_vendor'])->update(['verification_status' => 'approved', 'is_verified' => true]);
        DB::table('engineering_offices')->where('is_verified', true)->where('verification_status', '!=', 'approved')->update(['verification_status' => 'approved']);
    }

    public function down(): void
    {
        DB::table('engineering_offices')->where('verification_status', 'not_submitted')->update(['verification_status' => 'unverified']);
        DB::table('engineering_offices')->where('verification_status', 'submitted')->update(['verification_status' => 'pending']);
        DB::table('engineering_offices')->where('verification_status', 'approved')->update(['verification_status' => 'verified']);
        DB::table('engineering_offices')->where('verification_status', 'rejected')->update(['verification_status' => 'unverified']);
        Schema::table('engineering_offices', function (Blueprint $table): void {
            $table->dropColumn('verification_note');
            $table->enum('verification_status', ['unverified', 'pending', 'verified', 'prime_vendor'])->default('unverified')->change();
        });
    }
};
