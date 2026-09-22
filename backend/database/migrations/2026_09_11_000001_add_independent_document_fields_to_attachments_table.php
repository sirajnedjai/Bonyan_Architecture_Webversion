<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('attachments', function (Blueprint $table): void {
            $table->foreignId('project_id')->nullable()->after('attachable_id')->constrained()->nullOnDelete();
            $table->string('category')->nullable()->after('uploaded_by');
            $table->timestamp('archived_at')->nullable()->after('size');
            $table->index(['attachable_type', 'attachable_id', 'category'], 'attachments_independent_documents_index');
            $table->index(['project_id', 'archived_at'], 'attachments_document_project_archive_index');
        });
    }

    public function down(): void
    {
        Schema::table('attachments', function (Blueprint $table): void {
            $table->dropIndex('attachments_independent_documents_index');
            $table->dropIndex('attachments_document_project_archive_index');
            $table->dropConstrainedForeignId('project_id');
            $table->dropColumn(['category', 'archived_at']);
        });
    }
};
