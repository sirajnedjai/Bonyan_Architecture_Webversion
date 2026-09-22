<?php
namespace App\Http\Middleware;
use Closure;
use Illuminate\Http\Request;
class EnsureActiveAccount { public function handle(Request $request, Closure $next) { if ($request->user() && ! $request->user()->is_active) { auth()->logout(); $request->session()->invalidate(); $request->session()->regenerateToken(); abort(403, 'This account is deactivated.'); } return $next($request); } }
