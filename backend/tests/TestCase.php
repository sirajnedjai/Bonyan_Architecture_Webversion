<?php

namespace Tests;

use LogicException;

abstract class TestCase extends \Illuminate\Foundation\Testing\TestCase
{
    use CreatesApplication;

    protected function setUp(): void
    {
        parent::setUp();

        if (app()->environment() !== 'testing' || config('database.default') !== 'sqlite' || config('database.connections.sqlite.database') !== ':memory:') {
            throw new LogicException('Database tests require APP_ENV=testing with an isolated SQLite in-memory database.');
        }
    }
}
