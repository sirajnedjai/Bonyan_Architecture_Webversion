<?php

namespace App\Services;

use App\Models\Conversation;
use App\Models\User;

class ConversationService
{
    public function createBetween(User $firstUser, User $secondUser, ?string $subject = null): Conversation
    {
        $conversation = Conversation::query()->create([
            'subject' => $subject,
        ]);

        $conversation->participants()->sync([$firstUser->id, $secondUser->id]);

        return $conversation;
    }
}
