<?php

namespace App\Models;

use App\Enums\EngineerWorkspace;
use App\Enums\UserRole;
use App\Services\EngineerWorkspaceResolver;
use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable implements MustVerifyEmail
{
    /** @use HasFactory<UserFactory> */
    use HasFactory;

    use Notifiable;

    protected $fillable = [
        'name',
        'email',
        'phone',
        'password',
        'role',
        'avatar_path',
        'location',
        'is_verified',
        'is_active',
        'email_verified_at',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'is_verified' => 'boolean',
            'is_active' => 'boolean',
            'password' => 'hashed',
            'role' => UserRole::class,
        ];
    }

    protected static function newFactory(): UserFactory
    {
        return UserFactory::new();
    }

    public function clientProfile(): HasOne
    {
        return $this->hasOne(Client::class);
    }

    public function engineeringOffice(): HasOne
    {
        return $this->hasOne(EngineeringOffice::class);
    }

    public function office(): HasOne
    {
        return $this->engineeringOffice();
    }

    public function independentEngineer(): HasOne
    {
        return $this->hasOne(IndependentEngineer::class);
    }

    public function notifications(): HasMany
    {
        return $this->hasMany(Notification::class);
    }

    public function sentMessages(): HasMany
    {
        return $this->hasMany(Message::class, 'sender_id');
    }

    public function authoredReviews(): HasMany
    {
        return $this->hasMany(Review::class, 'author_id');
    }

    public function ratings(): HasMany
    {
        return $this->hasMany(Rating::class);
    }

    public function securityEvents(): HasMany
    {
        return $this->hasMany(AccountSecurityEvent::class);
    }

    public function uploadedAttachments(): HasMany
    {
        return $this->hasMany(Attachment::class, 'uploaded_by');
    }

    public function engineerProfile(): HasOne
    {
        return $this->hasOne(Engineer::class);
    }

    public function engineerWorkspace(): EngineerWorkspace
    {
        return app(EngineerWorkspaceResolver::class)->resolve($this);
    }

    public function engineerSettings(): HasOne
    {
        return $this->hasOne(EngineerSetting::class);
    }

    public function independentEngineerSettings(): HasOne
    {
        return $this->hasOne(IndependentEngineerSetting::class);
    }
}
