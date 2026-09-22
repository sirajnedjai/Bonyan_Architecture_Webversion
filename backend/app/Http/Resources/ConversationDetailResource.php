<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Str;

class ConversationDetailResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $subject = trim((string) $this->subject);
        $others = $this->participants
            ->reject(fn ($participant) => $participant->id === $request->user()?->id)
            ->pluck('name')
            ->map(fn ($name) => trim((string) $name))
            ->filter()
            ->take(2)
            ->values();

        return [
            'id' => $this->id,
            'title' => Str::limit($subject !== '' ? $subject : ($others->implode(', ') ?: 'Conversation'), 160),
            'participants' => $this->participants->map(fn ($participant) => [
                'id' => $participant->id,
                'name' => $participant->name,
            ])->values()->all(),
        ];
    }
}
