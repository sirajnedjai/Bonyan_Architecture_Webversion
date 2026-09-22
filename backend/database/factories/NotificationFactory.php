<?php

namespace Database\Factories;

use App\Enums\NotificationType;
use App\Models\Notification;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

class NotificationFactory extends Factory
{
    protected $model = Notification::class;

    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'type' => fake()->randomElement(array_map(fn (NotificationType $type) => $type->value, NotificationType::cases())),
            'title' => fake()->sentence(3),
            'body' => fake()->sentence(),
            'data' => ['placeholder' => true],
            'read_at' => fake()->optional()->dateTimeBetween('-1 week', 'now'),
        ];
    }
}
