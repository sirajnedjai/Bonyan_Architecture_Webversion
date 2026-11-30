<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Conversation;
use App\Models\EngineerSetting;
use App\Models\Notification;
use App\Models\OfficeCalendarEvent;
use App\Models\OfficeDocument;
use App\Models\Project;
use App\Models\ProjectMilestone;
use App\Models\ProjectTask;
use App\Services\OfficeEngineerAccess;
use App\Support\DocumentFilename;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Symfony\Component\HttpFoundation\StreamedResponse;

class OfficeEngineerWorkspaceController extends Controller
{
    public function __construct(private OfficeEngineerAccess $access) {}

    private function context(Request $r): array
    {
        $e = $this->access->engineer($r->user());

        return [$e, $this->access->permissions($r->user(), $e)];
    }

    private function projects(Request $r)
    {
        [$e] = $this->context($r);

        return $this->access->projects($r->user(), $e);
    }

    public function bootstrap(Request $r): JsonResponse
    {
        [$e,$permissions] = $this->context($r);

        return response()->json(['membership' => ['office' => $e->engineeringOffice->only('id', 'name'), 'title' => $e->full_name, 'status' => $e->status], 'permissions' => $permissions]);
    }

    public function dashboard(Request $r): JsonResponse
    {
        [$e, $permissions] = $this->context($r);
        $p = $this->access->projects($r->user(), $e);
        $ids = (clone $p)->pluck('id');

        return response()->json([
            'assigned_projects_count' => (clone $p)->whereHas('engineers', fn ($q) => $q->whereKey($e->id))->count(),
            'projects' => (clone $p)->with(['client.user:id,name', 'engineers:id'])->withCount(['tasks', 'documents'])->latest()->limit(6)->get()->map(fn (Project $project) => $this->projectSummary($project, $e, $permissions))->values(),
            'tasks' => $e->assignedTasks()->whereIn('project_id', $ids)->with('project:id,title')->whereIn('status', ['todo', 'in_progress', 'blocked', 'review'])->orderBy('due_at')->limit(8)->get()->map(fn (ProjectTask $task) => $this->taskDto($task, $e, $permissions))->values(),
            'overdue_tasks' => $e->assignedTasks()->whereIn('project_id', $ids)->where('due_at', '<', now())->whereNotIn('status', ['completed'])->count(),
            'milestones' => ProjectMilestone::whereIn('project_id', $ids)->with('project:id,title')->where('due_at', '>=', now())->orderBy('due_at')->limit(5)->get()->map(fn (ProjectMilestone $milestone) => $this->milestoneDto($milestone, $permissions))->values(),
            'documents' => OfficeDocument::where('engineering_office_id', $e->engineering_office_id)->where(fn ($q) => $q->whereNull('project_id')->orWhereIn('project_id', $ids))->with(['project:id,title', 'uploader:id,name'])->latest()->limit(5)->get()->map(fn (OfficeDocument $document) => $this->documentDto($document))->values(),
            'unread_messages' => Conversation::whereHas('participants', fn ($q) => $q->whereKey($r->user()->id))->whereHas('messages', fn ($q) => $q->whereNull('read_at')->where('sender_id', '!=', $r->user()->id))->count(),
            'notifications' => Notification::where('user_id', $r->user()->id)->latest()->limit(5)->get()->map(fn (Notification $notification) => $this->notificationDto($notification))->values(),
        ]);
    }

    public function projectList(Request $r): JsonResponse
    {
        [$e, $permissions] = $this->context($r);
        $q = $this->access->projects($r->user(), $e)->withCount(['tasks', 'documents'])->with(['client.user:id,name', 'engineers:id', 'milestones' => fn ($q) => $q->orderBy('due_at')->limit(1)]);
        if ($r->filled('search')) {
            $q->where('title', 'like', '%'.$r->string('search').'%');
        } if ($r->filled('status')) {
            $q->where('status', $r->string('status'));
        }

        return response()->json(['projects' => $q->paginate(15)->through(fn (Project $project) => $this->projectSummary($project, $e, $permissions))]);
    }

    public function project(Request $r, Project $project): JsonResponse
    {
        [$e, $permissions] = $this->context($r);
        $this->access->project($r->user(), $e, $project);

        $project->load(['client.user:id,name', 'engineers:id', 'tasks.project:id,title', 'milestones.project:id,title'])->loadCount(['tasks', 'documents']);

        return response()->json(['project' => $this->projectDetailDto($project, $e, $permissions)]);
    }

    public function updateProgress(Request $r, Project $project): JsonResponse
    {
        [$e] = $this->context($r);
        $this->access->project($r->user(), $e, $project);
        $this->access->require($r->user(), $e, 'projects.progress');
        $data = $r->validate(['progress' => ['required', 'integer', 'between:0,100'], 'note' => ['nullable', 'string', 'max:2000']]);
        $previous = $project->progress;
        $project->update(['progress' => $data['progress']]);
        $project->activities()->create(['actor_id' => $r->user()->id, 'type' => 'progress_update', 'metadata' => ['previous' => $previous, 'progress' => $data['progress']], 'note' => $data['note'] ?? null]);

        return response()->json(['project' => $this->projectDetailDto($project->fresh()->load(['client.user:id,name', 'engineers:id', 'tasks.project:id,title', 'milestones.project:id,title'])->loadCount(['tasks', 'documents']), $e, $this->access->permissions($r->user(), $e))]);
    }

    public function tasks(Request $r): JsonResponse
    {
        [$e, $permissions] = $this->context($r);
        $q = ProjectTask::with('project:id,title')->whereIn('project_id', $this->access->projects($r->user(), $e)->select('id'));
        if (! $this->access->allows($r->user(), $e, 'tasks.view_all')) {
            $q->where('assigned_engineer_id', $e->id);
        } if ($r->filled('status')) {
            $q->where('status', $r->string('status'));
        }

        return response()->json(['tasks' => $q->orderBy('due_at')->paginate(20)->through(fn (ProjectTask $task) => $this->taskDto($task, $e, $permissions))]);
    }

    public function task(Request $r, ProjectTask $task): JsonResponse
    {
        [$e, $permissions] = $this->context($r);
        $this->access->project($r->user(), $e, $task->project);
        abort_unless($task->assigned_engineer_id === $e->id || $this->access->allows($r->user(), $e, 'tasks.view_all'), 404);

        return response()->json(['task' => $this->taskDto($task->load('project:id,title'), $e, $permissions)]);
    }

    public function updateTask(Request $r, ProjectTask $task): JsonResponse
    {
        [$e] = $this->context($r);
        $this->access->ownsTask($r->user(), $e, $task, true);
        $data = $r->validate(['status' => [Rule::in(['todo', 'in_progress', 'review', 'completed', 'blocked'])], 'progress' => ['integer', 'between:0,100'], 'description' => ['nullable', 'string', 'max:5000']]);
        abort_if(isset($data['status']) && ! $this->access->transitionAllowed($task->status, $data['status']), 422, 'Invalid task status transition.');
        if (($data['status'] ?? '') === 'completed') {
            $data['completed_at'] = now();
        } if (($data['progress'] ?? null) === 100 && ! isset($data['status'])) {
            $data['status'] = 'review';
        } $task->update($data);
        $task->project->activities()->create(['actor_id' => $r->user()->id, 'type' => 'task_update', 'metadata' => ['task_id' => $task->id, 'status' => $task->status]]);

        return response()->json(['task' => $this->taskDto($task->fresh()->load('project:id,title'), $e, $this->access->permissions($r->user(), $e))]);
    }

    public function updateMilestone(Request $r, ProjectMilestone $milestone): JsonResponse
    {
        [$e] = $this->context($r);
        $this->access->project($r->user(), $e, $milestone->project);
        abort_unless($this->access->allows($r->user(), $e, 'milestones.update'), 403);
        $data = $r->validate(['progress' => ['required', 'integer', 'between:0,100'], 'progress_note' => ['nullable', 'string', 'max:2000'], 'status' => [Rule::in(['planned', 'in_progress', 'ready_for_review', 'completed'])]]);
        $milestone->update($data);
        $milestone->project->activities()->create(['actor_id' => $r->user()->id, 'type' => 'milestone_update', 'metadata' => ['milestone_id' => $milestone->id]]);

        return response()->json(['milestone' => $milestone]);
    }

    public function calendar(Request $r): JsonResponse
    {
        [$e] = $this->context($r);
        $ids = $this->access->projects($r->user(), $e)->pluck('id');

        return response()->json([
            'events' => OfficeCalendarEvent::where('engineering_office_id', $e->engineering_office_id)->where(fn ($q) => $q->whereNull('project_id')->orWhereIn('project_id', $ids))->with('project:id,title')->orderBy('starts_at')->paginate(100)->through(fn (OfficeCalendarEvent $event) => $this->calendarEventDto($event)),
            'tasks' => $e->assignedTasks()->whereIn('project_id', $ids)->with('project:id,title')->get(['id', 'project_id', 'title', 'due_at', 'status'])->map(fn (ProjectTask $task) => $this->calendarTaskDto($task))->values(),
            'milestones' => ProjectMilestone::whereIn('project_id', $ids)->with('project:id,title')->get(['id', 'project_id', 'title', 'due_at', 'status'])->map(fn (ProjectMilestone $milestone) => $this->calendarMilestoneDto($milestone))->values(),
        ]);
    }

    public function conversations(Request $r): JsonResponse
    {
        $this->context($r);

        $conversations = Conversation::query()
            ->whereHas('participants', fn ($q) => $q->whereKey($r->user()->id))
            ->with(['participants:id,name', 'latestMessage'])
            ->withMax('messages', 'created_at')
            ->orderByRaw('COALESCE(messages_max_created_at, conversations.created_at) DESC')
            ->paginate(30);
        $conversations->through(fn (Conversation $conversation) => $this->conversationSummaryDto($conversation, $r->user()->id));

        return response()->json(['conversations' => $conversations]);
    }

    public function conversation(Request $r, Conversation $conversation): JsonResponse
    {
        $this->context($r);
        abort_unless($conversation->participants()->whereKey($r->user()->id)->exists(), 404);
        $conversation->messages()->whereNull('read_at')->where('sender_id', '!=', $r->user()->id)->update(['read_at' => now()]);
        $conversation->load('participants:id,name');
        $messages = $conversation->messages()->with('sender:id,name')->latest()->paginate(50);
        $messages->through(fn ($message) => $this->messageDto($message, $r->user()->id));

        return response()->json([
            'conversation' => $this->conversationDetailDto($conversation, $r->user()->id),
            'messages' => $messages,
        ]);
    }

    public function sendMessage(Request $r, Conversation $conversation): JsonResponse
    {
        $this->context($r);
        abort_unless($conversation->participants()->whereKey($r->user()->id)->exists(), 404);
        $d = $r->validate(['body' => ['required', 'string', 'max:10000', 'regex:/\\S/u']]);
        $message = $conversation->messages()->create(['body' => trim($d['body']), 'sender_id' => $r->user()->id]);
        $conversation->touch();

        return response()->json(['message' => $this->messageDto($message->load('sender:id,name'), $r->user()->id)], 201);
    }

    private function permittedDocument(Request $r, OfficeDocument $document): void
    {
        [$e] = $this->context($r);
        abort_unless($document->engineering_office_id === $e->engineering_office_id && ($document->project_id === null || $this->access->projects($r->user(), $e)->whereKey($document->project_id)->exists()), 404);
    }

    public function documents(Request $r): JsonResponse
    {
        [$e, $permissions] = $this->context($r);
        $ids = $this->access->projects($r->user(), $e)->pluck('id');
        $q = OfficeDocument::where('engineering_office_id', $e->engineering_office_id)->where(fn ($q) => $q->whereNull('project_id')->orWhereIn('project_id', $ids))->whereNull('archived_at')->with(['project:id,title', 'uploader:id,name']);
        if ($r->filled('search')) {
            $q->where('original_name', 'like', '%'.$r->string('search').'%');
        }

        $projects = $this->access->projects($r->user(), $e)->with(['client.user:id,name', 'engineers:id'])->withCount(['tasks', 'documents'])->get();

        return response()->json([
            'documents' => $q->latest()->paginate(20)->through(fn (OfficeDocument $document) => $this->documentDto($document)),
            'can_upload_documents' => in_array('*', $permissions, true) || in_array('documents.upload', $permissions, true),
            'projects' => $projects->map(fn (Project $project) => $this->projectSummary($project, $e, $permissions))->values(),
        ]);
    }

    public function document(Request $r, OfficeDocument $document): JsonResponse
    {
        $this->permittedDocument($r, $document);

        return response()->json(['document' => $this->documentDto($document->load(['project:id,title', 'uploader:id,name']))]);
    }

    public function download(Request $r, OfficeDocument $document): StreamedResponse
    {
        $this->permittedDocument($r, $document);
        abort_unless(Storage::disk($document->disk)->exists($document->path), 404);

        return Storage::disk($document->disk)->download($document->path, $document->original_name, ['Content-Type' => $document->mime_type]);
    }

    public function upload(Request $r): JsonResponse
    {
        [$e] = $this->context($r);
        abort_unless($this->access->allows($r->user(), $e, 'documents.upload'), 403);
        $data = $r->validate(['file' => ['required', 'file', 'max:20480', 'mimes:pdf,dwg,doc,docx,xls,xlsx,png,jpg,jpeg'], 'category' => ['nullable', Rule::in(config('office_documents.office_engineer_categories', []))], 'project_id' => ['required', 'integer']]);
        $p = Project::findOrFail($data['project_id']);
        $this->access->project($r->user(), $e, $p);
        $f = $data['file'];
        $doc = OfficeDocument::create(['engineering_office_id' => $e->engineering_office_id, 'project_id' => $p->id, 'uploaded_by' => $r->user()->id, 'category' => $data['category'] ?? 'technical', 'disk' => 'local', 'path' => $f->store('office-documents/'.$e->engineering_office_id, 'local'), 'original_name' => DocumentFilename::normalize($f->getClientOriginalName()), 'mime_type' => $f->getMimeType() ?? 'application/octet-stream', 'size' => $f->getSize()]);

        return response()->json(['document' => $this->documentDto($doc->load(['project:id,title', 'uploader:id,name']))], 201);
    }

    public function notifications(Request $r): JsonResponse
    {
        $this->context($r);

        return response()->json(['notifications' => Notification::where('user_id', $r->user()->id)->latest()->paginate(30)->through(fn (Notification $notification) => $this->notificationDto($notification))]);
    }

    public function readNotification(Request $r, Notification $notification): JsonResponse
    {
        $this->context($r);
        abort_unless($notification->user_id === $r->user()->id, 404);
        $notification->update(['read_at' => now()]);

        return response()->json(['notification' => $this->notificationDto($notification->fresh())]);
    }

    public function profile(Request $r): JsonResponse
    {
        [$e,$p] = $this->context($r);

        return response()->json(['profile' => $this->profileDto($r, $e), 'permissions' => $p]);
    }

    public function updateProfile(Request $r): JsonResponse
    {
        [$e] = $this->context($r);
        $d = $r->validate(['name' => ['sometimes', 'string', 'max:255'], 'phone' => ['nullable', 'string', 'max:40'], 'location' => ['nullable', 'string', 'max:255'], 'specialization' => ['nullable', 'string', 'max:255'], 'bio' => ['nullable', 'string', 'max:5000']]);
        $r->user()->update(collect($d)->only(['name', 'phone', 'location'])->all());
        $e->update(collect($d)->only(['specialization', 'bio'])->all() + ['full_name' => $d['name'] ?? $e->full_name]);

        return $this->profile($r);
    }

    public function settings(Request $r): JsonResponse
    {
        $this->context($r);

        return response()->json(['settings' => $this->settingsDto(EngineerSetting::firstOrCreate(['user_id' => $r->user()->id]))]);
    }

    public function updateSettings(Request $r): JsonResponse
    {
        $this->context($r);
        $d = $r->validate(['locale' => ['sometimes', 'string', 'max:10'], 'timezone' => ['sometimes', 'timezone'], 'date_format' => ['sometimes', 'string', 'max:30']]);

        return response()->json(['settings' => $this->settingsDto(EngineerSetting::updateOrCreate(['user_id' => $r->user()->id], $d))]);
    }

    public function security(Request $r): JsonResponse
    {
        $this->context($r);

        return response()->json(['sessions' => DB::table('sessions')->where('user_id', $r->user()->id)->orderByDesc('last_activity')->get(['ip_address', 'user_agent', 'last_activity'])->map(fn ($session) => ['device' => $session->user_agent, 'ip_address' => $session->ip_address, 'last_activity' => $session->last_activity ? now()->setTimestamp($session->last_activity)->toIso8601String() : null])->values()]);
    }

    public function password(Request $r): JsonResponse
    {
        $this->context($r);
        $d = $r->validate(['current_password' => ['required', 'current_password'], 'password' => ['required', 'confirmed', Password::defaults()]]);
        $r->user()->update(['password' => Hash::make($d['password'])]);

        return response()->json(['message' => 'Password updated.']);
    }

    /** @param array<int, string> $permissions */
    private function projectSummary(Project $project, \App\Models\Engineer $engineer, array $permissions): array
    {
        $assignment = $project->engineers->firstWhere('id', $engineer->id);

        return [
            'id' => $project->id,
            'title' => $project->title,
            'status' => $project->status->value,
            'progress' => $project->progress,
            'starts_at' => $project->starts_at?->toDateString(),
            'ends_at' => $project->ends_at?->toDateString(),
            'client' => $project->client?->user ? ['name' => $project->client->user->name] : null,
            'assignment_role' => $assignment?->pivot?->assignment_role,
            'tasks_count' => (int) ($project->tasks_count ?? 0),
            'documents_count' => (int) ($project->documents_count ?? 0),
            'next_milestone' => $project->milestones->first() ? $this->milestoneDto($project->milestones->first(), $permissions) : null,
            'can_update_progress' => in_array('*', $permissions, true) || in_array('projects.progress', $permissions, true),
            'can_upload_documents' => in_array('*', $permissions, true) || in_array('documents.upload', $permissions, true),
        ];
    }

    /** @param array<int, string> $permissions */
    private function projectDetailDto(Project $project, \App\Models\Engineer $engineer, array $permissions): array
    {
        return $this->projectSummary($project, $engineer, $permissions) + [
            'description' => $project->description,
            'tasks' => $project->tasks->filter(fn (ProjectTask $task) => $task->assigned_engineer_id === $engineer->id || in_array('*', $permissions, true) || in_array('tasks.view_all', $permissions, true))->map(fn (ProjectTask $task) => $this->taskDto($task, $engineer, $permissions))->values(),
            'milestones' => $project->milestones->map(fn (ProjectMilestone $milestone) => $this->milestoneDto($milestone, $permissions))->values(),
            'can_manage_milestones' => in_array('*', $permissions, true) || in_array('milestones.update', $permissions, true),
        ];
    }

    /** @param array<int, string> $permissions */
    private function taskDto(ProjectTask $task, \App\Models\Engineer $engineer, array $permissions): array
    {
        $canUpdate = $task->assigned_engineer_id === $engineer->id || in_array('*', $permissions, true) || in_array('tasks.update_all', $permissions, true);

        return [
            'id' => $task->id,
            'title' => $task->title,
            'description' => $task->description,
            'status' => $task->status,
            'priority' => $task->priority,
            'progress' => $task->progress,
            'due_at' => $task->due_at?->toIso8601String(),
            'completed_at' => $task->completed_at?->toIso8601String(),
            'project' => $task->project ? ['id' => $task->project->id, 'title' => $task->project->title] : null,
            'is_assigned_to_me' => $task->assigned_engineer_id === $engineer->id,
            'can_update' => $canUpdate,
            'allowed_statuses' => $canUpdate ? $this->allowedTaskStatuses($task->status) : [],
        ];
    }

    /** @param array<int, string> $permissions */
    private function milestoneDto(ProjectMilestone $milestone, array $permissions): array
    {
        return [
            'id' => $milestone->id,
            'title' => $milestone->title,
            'description' => $milestone->description,
            'status' => $milestone->status,
            'progress' => $milestone->progress,
            'due_at' => $milestone->due_at?->toIso8601String(),
            'project' => $milestone->project ? ['id' => $milestone->project->id, 'title' => $milestone->project->title] : null,
            'can_update' => in_array('*', $permissions, true) || in_array('milestones.update', $permissions, true),
        ];
    }

    private function calendarEventDto(OfficeCalendarEvent $event): array
    {
        return [
            'id' => $event->id,
            'title' => $event->title,
            'description' => $event->description,
            'type' => $event->type,
            'starts_at' => $event->starts_at?->toIso8601String(),
            'ends_at' => $event->ends_at?->toIso8601String(),
            'project' => $event->project ? ['id' => $event->project->id, 'title' => $event->project->title] : null,
        ];
    }

    private function calendarTaskDto(ProjectTask $task): array
    {
        return ['id' => $task->id, 'title' => $task->title, 'status' => $task->status, 'due_at' => $task->due_at?->toIso8601String(), 'project' => $task->project ? ['id' => $task->project->id, 'title' => $task->project->title] : null];
    }

    private function calendarMilestoneDto(ProjectMilestone $milestone): array
    {
        return ['id' => $milestone->id, 'title' => $milestone->title, 'status' => $milestone->status, 'due_at' => $milestone->due_at?->toIso8601String(), 'project' => $milestone->project ? ['id' => $milestone->project->id, 'title' => $milestone->project->title] : null];
    }

    private function conversationSummaryDto(Conversation $conversation, int $userId): array
    {
        $last = $conversation->latestMessage;
        $participants = $conversation->participants->pluck('name')->filter()->values()->all();

        return [
            'id' => $conversation->id,
            'title' => $conversation->subject ?: implode(', ', array_slice($participants, 0, 2)),
            'participants' => $participants,
            'last_message' => $last ? ['body_preview' => \Illuminate\Support\Str::limit((string) preg_replace('/\\s+/u', ' ', trim($last->body)), 160), 'sent_at' => $last->created_at?->toIso8601String()] : null,
            'last_activity_at' => $conversation->messages_max_created_at ? \Illuminate\Support\Carbon::parse($conversation->messages_max_created_at)->toIso8601String() : $conversation->created_at?->toIso8601String(),
        ];
    }

    private function conversationDetailDto(Conversation $conversation, int $userId): array
    {
        $names = $conversation->participants->reject(fn ($participant) => $participant->id === $userId)->pluck('name')->filter()->values();

        return ['id' => $conversation->id, 'title' => $conversation->subject ?: ($names->implode(', ') ?: 'Conversation'), 'participants' => $conversation->participants->pluck('name')->filter()->values()->all()];
    }

    private function messageDto($message, int $userId): array
    {
        return ['id' => $message->id, 'body' => $message->body, 'sent_at' => $message->created_at?->toIso8601String(), 'mine' => $message->sender_id === $userId, 'sender_name' => $message->sender?->name];
    }

    private function profileDto(Request $request, \App\Models\Engineer $engineer): array
    {
        $engineer->loadMissing('engineeringOffice:id,name');

        return ['name' => $request->user()->name, 'phone' => $request->user()->phone, 'location' => $request->user()->location, 'specialization' => $engineer->specialization, 'bio' => $engineer->bio, 'office' => $engineer->engineeringOffice ? ['name' => $engineer->engineeringOffice->name] : null, 'workspace' => 'office'];
    }

    private function settingsDto(EngineerSetting $settings): array
    {
        return ['locale' => $settings->locale, 'timezone' => $settings->timezone, 'date_format' => $settings->date_format, 'currency' => 'DZD'];
    }

    private function documentDto(OfficeDocument $document): array
    {
        return [
            'id' => $document->id,
            'name' => $document->original_name,
            'category' => $document->category,
            'mime_type' => $document->mime_type,
            'size' => $document->size,
            'created_at' => $document->created_at?->toIso8601String(),
            'project' => $document->project ? ['id' => $document->project->id, 'title' => $document->project->title] : null,
            'uploaded_by' => $document->uploader ? ['name' => $document->uploader->name] : null,
            'download_available' => true,
        ];
    }

    private function notificationDto(Notification $notification): array
    {
        return [
            'id' => $notification->id,
            'type' => $notification->type->value,
            'title' => $notification->title,
            'body' => $notification->body,
            'read_at' => $notification->read_at?->toIso8601String(),
            'created_at' => $notification->created_at?->toIso8601String(),
        ];
    }

    /** @return array<int, string> */
    private function allowedTaskStatuses(string $status): array
    {
        return match ($status) {
            'todo' => ['todo', 'in_progress', 'blocked'],
            'in_progress' => ['in_progress', 'review', 'blocked', 'todo'],
            'review' => ['review', 'completed', 'in_progress', 'blocked'],
            'blocked' => ['blocked', 'todo', 'in_progress'],
            'completed' => ['completed'],
            default => [],
        };
    }
}
