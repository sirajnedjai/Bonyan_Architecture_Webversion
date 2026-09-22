<?php

if (! function_exists('bonyan_platform_name')) {
    function bonyan_platform_name(): string
    {
        return config('app.name', 'BONYAN');
    }
}
