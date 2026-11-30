<?php

namespace App\Providers;

use App\Models\EngineeringOffice;
use App\Models\IndependentEngineer;
use App\Models\Message;
use App\Models\Project;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Auth\Notifications\ResetPassword;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        ResetPassword::createUrlUsing(fn ($user, string $token) => rtrim((string) config('app.frontend_url'), '/').'/reset-password/'.rawurlencode($token).'?email='.rawurlencode($user->getEmailForPasswordReset()));
        RateLimiter::for('security-password', fn (Request $request) => Limit::perMinute(5)->by('security-password:'.($request->user()?->id ?? 'guest').'|'.$request->ip()));
        RateLimiter::for('security-session', fn (Request $request) => Limit::perMinute(20)->by('security-session:'.($request->user()?->id ?? 'guest').'|'.$request->ip()));

        Relation::enforceMorphMap([
            'engineering_office' => EngineeringOffice::class,
            'independent_engineer' => IndependentEngineer::class,
            'project_request' => ProjectRequest::class,
            'project' => Project::class,
            'message' => Message::class,
            'quotation' => Quotation::class,
        ]);
    }
}
