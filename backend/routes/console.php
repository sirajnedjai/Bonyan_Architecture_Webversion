<?php

use Illuminate\Support\Facades\Artisan;

Artisan::command('bonyan:about', function (): void {
    $this->comment('BONYAN backend foundation is ready for development.');
});
