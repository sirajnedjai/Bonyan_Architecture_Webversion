<?php

namespace App\Providers;

use App\Repositories\ConversationRepository;
use App\Repositories\ProjectRepository;
use App\Repositories\ProjectRequestRepository;
use App\Repositories\QuotationRepository;
use App\Repositories\UserRepository;
use Illuminate\Support\ServiceProvider;

class RepositoryServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(UserRepository::class, UserRepository::class);
        $this->app->singleton(ProjectRepository::class, ProjectRepository::class);
        $this->app->singleton(ProjectRequestRepository::class, ProjectRequestRepository::class);
        $this->app->singleton(QuotationRepository::class, QuotationRepository::class);
        $this->app->singleton(ConversationRepository::class, ConversationRepository::class);
    }
}
