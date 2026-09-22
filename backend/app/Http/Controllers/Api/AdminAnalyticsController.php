<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Services\{AdminAnalyticsRangeResolver, AdminAnalyticsService};
use Illuminate\Http\{JsonResponse,Request};
final class AdminAnalyticsController extends Controller { public function overview(Request $request, AdminAnalyticsRangeResolver $ranges, AdminAnalyticsService $analytics): JsonResponse { return response()->json($analytics->overview($ranges->resolve($request))); } }
