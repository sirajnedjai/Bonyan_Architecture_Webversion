<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;

class HomeController extends Controller
{
    public function __invoke(): JsonResponse
    {
        return response()->json([
            'name' => bonyan_platform_name(),
            'status' => 'Backend foundation ready',
        ]);
    }
}
