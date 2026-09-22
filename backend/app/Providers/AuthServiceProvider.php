<?php

namespace App\Providers;

use App\Models\Conversation;
use App\Models\Project;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use App\Models\Review;
use App\Policies\ConversationPolicy;
use App\Policies\ProjectPolicy;
use App\Policies\ProjectRequestPolicy;
use App\Policies\QuotationPolicy;
use App\Policies\ReviewPolicy;
use Illuminate\Foundation\Support\Providers\AuthServiceProvider as ServiceProvider;

class AuthServiceProvider extends ServiceProvider
{
    protected $policies = [
        Conversation::class => ConversationPolicy::class,
        Project::class => ProjectPolicy::class,
        ProjectRequest::class => ProjectRequestPolicy::class,
        Quotation::class => QuotationPolicy::class,
        Review::class => ReviewPolicy::class,
    ];

    public function boot(): void
    {
        $this->registerPolicies();
    }
}
