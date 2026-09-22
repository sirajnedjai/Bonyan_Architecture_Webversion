<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

class ConversationListResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $message = $this->resource->relationLoaded('latestMessage') ? $this->latestMessage : null;
        $activity = $this->messages_max_created_at
            ? Carbon::parse($this->messages_max_created_at)
            : $this->created_at;

        return [
            'id' => $this->id,
            'title' => $this->titleFor($request),
            'participants' => $this->participants->map(fn ($participant) => [
                'id' => $participant->id,
                'name' => $participant->name,
            ])->values()->all(),
            'last_message' => $message ? [
                'body_preview' => $this->preview($message->body),
                'sent_at' => $message->created_at?->utc()->toISOString(),
            ] : null,
            'last_activity_at' => $activity?->utc()->toISOString(),
            'created_at' => $this->created_at?->utc()->toISOString(),
        ];
    }

    private function titleFor(Request $request): string
    {
        $subject = trim((string) $this->subject);
        if ($subject !== '') {
            return Str::limit($subject, 160);
        }

        $others = $this->participants
            ->reject(fn ($participant) => $participant->id === $request->user()?->id)
            ->pluck('name')
            ->map(fn ($name) => trim((string) $name))
            ->filter()
            ->take(2)
            ->values();

        $names = $others->isNotEmpty()
            ? $others
            : $this->participants->pluck('name')->map(fn ($name) => trim((string) $name))->filter()->take(2)->values();

        return Str::limit($names->implode(', ') ?: 'Conversation', 160);
    }

    private function preview(string $body): string
    {
        return Str::limit((string) preg_replace('/\s+/u', ' ', trim($body)), 160);
    }
}
