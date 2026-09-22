<?php

namespace App\Repositories;

use App\Models\Conversation;

class ConversationRepository
{
    public function findWithMessages(int $conversationId): ?Conversation
    {
        return Conversation::query()->with(['participants', 'messages.sender'])->find($conversationId);
    }
}
