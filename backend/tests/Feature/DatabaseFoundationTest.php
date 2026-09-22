<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class DatabaseFoundationTest extends TestCase
{
    use RefreshDatabase;

    public function test_core_mvp_tables_and_key_columns_exist(): void
    {
        $this->assertTrue(Schema::hasTable('users'));
        $this->assertTrue(Schema::hasTable('engineering_offices'));
        $this->assertTrue(Schema::hasTable('engineers'));
        $this->assertTrue(Schema::hasTable('projects'));
        $this->assertTrue(Schema::hasTable('project_offers'));
        $this->assertTrue(Schema::hasTable('messages'));
        $this->assertTrue(Schema::hasTable('attachments'));
        $this->assertTrue(Schema::hasTable('notifications'));

        $this->assertTrue(Schema::hasColumn('messages', 'project_id'));
        $this->assertTrue(Schema::hasColumn('engineers', 'engineering_office_id'));
        $this->assertTrue(Schema::hasColumn('engineers', 'user_id'));
        $this->assertTrue(Schema::hasColumn('users', 'is_active'));
        $this->assertTrue(Schema::hasColumn('engineers', 'deleted_at'));
        $this->assertTrue(Schema::hasColumn('projects', 'deleted_at'));
        $this->assertTrue(Schema::hasColumn('project_offers', 'status'));
    }
}
