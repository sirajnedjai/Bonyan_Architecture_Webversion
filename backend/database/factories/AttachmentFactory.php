<?php

namespace Database\Factories;

use App\Models\Attachment;
use App\Models\Message;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

class AttachmentFactory extends Factory
{
    protected $model = Attachment::class;

    public function definition(): array
    {
        return [
            'attachable_type' => Message::class,
            'attachable_id' => Message::factory(),
            'uploaded_by' => User::factory(),
            'disk' => 'public',
            'path' => 'attachments/'.fake()->uuid().'.pdf',
            'original_name' => fake()->word().'.pdf',
            'mime_type' => 'application/pdf',
            'size' => fake()->numberBetween(2048, 100000),
        ];
    }
}
