<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SupportTicket;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class AdminSupportController extends Controller
{
    public function index(): JsonResponse
    {
        $tickets = SupportTicket::query()->with('client.user:id,name')->withCount('replies')->latest('updated_at')->paginate(25);

        return response()->json(['tickets' => $tickets->through(fn (SupportTicket $ticket) => $this->summary($ticket))]);
    }

    public function show(SupportTicket $ticket): JsonResponse
    {
        $ticket->load('client.user:id,name', 'replies.user:id,name');

        return response()->json(['ticket' => $this->detail($ticket)]);
    }

    public function reply(Request $request, SupportTicket $ticket): JsonResponse
    {
        $data = $request->validate(['body' => ['required', 'string', 'max:10000', 'not_regex:/^\s*$/']]);
        DB::transaction(function () use ($request, $ticket, $data): void {
            $locked = SupportTicket::query()->lockForUpdate()->findOrFail($ticket->id);
            abort_if(in_array($locked->status, ['closed', 'resolved'], true), 422, 'This ticket is closed.');
            $locked->replies()->create(['body' => trim($data['body']), 'user_id' => $request->user()->id]);
            $locked->touch();
        });

        return response()->json(['ticket' => $this->detail($ticket->fresh()->load('client.user:id,name', 'replies.user:id,name'))], 201);
    }

    public function updateStatus(Request $request, SupportTicket $ticket): JsonResponse
    {
        $data = $request->validate(['status' => ['required', Rule::in(['open', 'in_progress', 'awaiting_reply', 'resolved', 'closed'])]]);
        DB::transaction(function () use ($ticket, $data): void {
            $locked = SupportTicket::query()->lockForUpdate()->findOrFail($ticket->id);
            $locked->update(['status' => $data['status']]);
        });

        return response()->json(['ticket' => $this->detail($ticket->fresh()->load('client.user:id,name', 'replies.user:id,name'))]);
    }

    private function summary(SupportTicket $ticket): array
    {
        return ['id' => $ticket->id, 'reference' => 'SUP-'.$ticket->id, 'subject' => $ticket->subject, 'status' => $ticket->status, 'priority' => $ticket->priority, 'client' => ['name' => $ticket->client?->user?->name ?? 'Client unavailable'], 'replies_count' => $ticket->replies_count ?? $ticket->replies->count(), 'created_at' => $ticket->created_at?->toIso8601String(), 'updated_at' => $ticket->updated_at?->toIso8601String()];
    }

    private function detail(SupportTicket $ticket): array
    {
        return $this->summary($ticket) + ['body' => $ticket->body, 'replies' => $ticket->replies->map(fn ($reply) => ['id' => $reply->id, 'body' => $reply->body, 'sender' => ['name' => $reply->user?->name ?? 'User unavailable', 'type' => $reply->user_id === $ticket->client?->user_id ? 'client' : 'support'], 'created_at' => $reply->created_at?->toIso8601String()])->values()];
    }
}
