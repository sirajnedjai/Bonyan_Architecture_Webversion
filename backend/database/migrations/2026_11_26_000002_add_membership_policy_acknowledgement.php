<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('engineers', function (Blueprint $table) {
            $table->timestamp('membership_policy_acknowledged_at')->nullable();
            $table->string('membership_policy_version', 32)->nullable();
        });
        Schema::table('engineer_invitations', function (Blueprint $table) {
            $table->foreignId('policy_acknowledged_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->timestamp('policy_acknowledged_at')->nullable();
            $table->string('policy_version', 32)->nullable();
        });
    }
    public function down(): void
    {
        Schema::table('engineer_invitations', function (Blueprint $table) {
            $table->dropConstrainedForeignId('policy_acknowledged_by');
            $table->dropColumn(['policy_acknowledged_at', 'policy_version']);
        });
        Schema::table('engineers', fn (Blueprint $table) => $table->dropColumn(['membership_policy_acknowledged_at', 'membership_policy_version']));
    }
};
