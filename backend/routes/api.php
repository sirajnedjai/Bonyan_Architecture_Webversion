<?php

use App\Http\Controllers\Api\ClientWorkspaceController;
use App\Http\Controllers\Api\AdminVerificationController;
use App\Http\Controllers\Api\AdminWorkspaceController;
use App\Http\Controllers\Api\AdminUserController;
use App\Http\Controllers\Api\AdminAnalyticsController;
use App\Http\Controllers\Api\EngineerInvitationSetupController;
use App\Http\Controllers\Api\ReceivedEngineerInvitationController;
use App\Http\Controllers\Api\IndependentEngineerWorkspaceController;
use App\Http\Controllers\Api\IndependentInvoiceController;
use App\Http\Controllers\Api\OfficeAdvancedWorkspaceController;
use App\Http\Controllers\Api\OfficeEngineerWorkspaceController;
use App\Http\Controllers\Api\OfficeWorkspaceController;
use App\Http\Controllers\Auth\AuthenticatedSessionController;
use App\Http\Controllers\Auth\RegisteredUserController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/public/service-categories', fn () => response()->json(['categories' => \App\Models\Category::query()->orderBy('name')->get(['id', 'name', 'description'])]));
Route::get('/marketplace/{type}/{id}', [\App\Http\Controllers\Api\PublicMarketplaceController::class, 'index'])->whereNumber('id');
Route::get('/marketplace/{type}', [\App\Http\Controllers\Api\PublicMarketplaceController::class, 'index']);

Route::middleware('web')->group(function (): void {
    Route::get('/profile-media/{kind}/{id}/{slot}', [\App\Http\Controllers\Api\ProfileMediaController::class, 'show'])->whereNumber('id');
    Route::get('/engineer-invitations/{token}', [EngineerInvitationSetupController::class, 'show'])->middleware('throttle:60,1');
    Route::post('/engineer-invitations/{token}/accept', [EngineerInvitationSetupController::class, 'accept'])->middleware('throttle:10,1');
    Route::get('/csrf-token', fn (Request $request) => response()->json(['token' => csrf_token()]));
    Route::post('/forgot-password', [\App\Http\Controllers\Auth\PasswordResetLinkController::class, 'store'])->middleware(['guest', 'throttle:5,1']);
    Route::post('/reset-password', [\App\Http\Controllers\Auth\NewPasswordController::class, 'store'])->middleware(['guest', 'throttle:10,1']);
    Route::post('/register', [RegisteredUserController::class, 'store'])->middleware('guest')->name('api.register');
    // API consumers must receive JSON even when a valid session already exists.
    // The browser-form login route retains its guest middleware in routes/auth.php.
    Route::post('/login', [AuthenticatedSessionController::class, 'store'])->name('api.login');
    Route::middleware(['auth', 'active'])->group(function (): void {
        Route::get('/me', fn (Request $request) => response()->json(['user' => [
            'id' => (string) $request->user()->id,
            'name' => $request->user()->name,
            'email' => $request->user()->email,
            'role' => $request->user()->role->value,
            'engineer_workspace' => $request->user()->engineerWorkspace()->value,
            'has_personal_workspace' => $request->user()->role === \App\Enums\UserRole::Engineer && $request->user()->independentEngineer()->exists(),
        ]]));
        Route::post('/logout', [AuthenticatedSessionController::class, 'destroy'])->name('api.logout');
    });

    Route::middleware(['auth', 'role:office'])->prefix('office')->group(function (): void {
        Route::get('/dashboard', [OfficeWorkspaceController::class, 'dashboard']);
        Route::get('/profile', [OfficeWorkspaceController::class, 'profile']);
        Route::post('/profile/media/{slot}', fn (Request $request, string $slot) => app(\App\Http\Controllers\Api\ProfileMediaController::class)->update($request, 'office', $slot));
        Route::delete('/profile/media/{slot}', fn (Request $request, string $slot) => app(\App\Http\Controllers\Api\ProfileMediaController::class)->destroy($request, 'office', $slot));
        Route::put('/profile', [OfficeWorkspaceController::class, 'updateProfile']);
        Route::get('/verification', [OfficeWorkspaceController::class, 'verification']);
        Route::post('/verification', [OfficeWorkspaceController::class, 'submitVerification']);
        Route::get('/engineers', [OfficeWorkspaceController::class, 'engineers']);
        Route::get('/engineers/{engineer}', [OfficeWorkspaceController::class, 'engineer']);
        Route::delete('/engineers/{engineer}/membership', [OfficeWorkspaceController::class, 'removeEngineerMembership']);
        Route::post('/projects/{project}/engineers', [OfficeWorkspaceController::class, 'assignEngineer']);
        Route::delete('/projects/{project}/engineers/{engineer}', [OfficeWorkspaceController::class, 'unassignEngineer']);
        Route::patch('/projects/{project}/status', [OfficeWorkspaceController::class, 'transitionProjectStatus']);
        Route::get('/projects/{project}', [OfficeWorkspaceController::class, 'project']);
        Route::get('/engineer-invitations', [OfficeWorkspaceController::class, 'invitations']);
        Route::post('/engineer-invitations/check-email', [OfficeWorkspaceController::class, 'checkInvitationEmail']);
        Route::post('/engineer-invitations', [OfficeWorkspaceController::class, 'createInvitation']);
        Route::patch('/engineer-invitations/{invitation}/cancel', [OfficeWorkspaceController::class, 'cancelInvitation']);
        Route::get('/projects', [OfficeWorkspaceController::class, 'projects']);
        Route::get('/requests', [OfficeWorkspaceController::class, 'requests']);
        Route::get('/requests/{projectRequest}', [OfficeWorkspaceController::class, 'request']);
        Route::get('/clients', [OfficeWorkspaceController::class, 'clients']);
        Route::get('/clients/{client}', [OfficeWorkspaceController::class, 'client']);
        Route::get('/financial', [OfficeWorkspaceController::class, 'financial']);
        Route::post('/contracts/{contract}/payments', [OfficeWorkspaceController::class, 'recordPayment']);
        Route::get('/contracts/{contract}/payments', [OfficeWorkspaceController::class, 'contractPayments']);

        Route::get('/calendar', [OfficeAdvancedWorkspaceController::class, 'calendar']);
        Route::post('/calendar', [OfficeAdvancedWorkspaceController::class, 'storeCalendar']);
        Route::put('/calendar/{event}', [OfficeAdvancedWorkspaceController::class, 'updateCalendar']);
        Route::delete('/calendar/{event}', [OfficeAdvancedWorkspaceController::class, 'destroyCalendar']);

        Route::get('/documents', [OfficeAdvancedWorkspaceController::class, 'documents']);
        Route::post('/documents', [OfficeAdvancedWorkspaceController::class, 'storeDocument']);
        Route::get('/documents/{document}', [OfficeAdvancedWorkspaceController::class, 'document']);
        Route::get('/documents/{document}/download', [OfficeAdvancedWorkspaceController::class, 'downloadDocument']);
        Route::put('/documents/{document}/archive', [OfficeAdvancedWorkspaceController::class, 'archiveDocument']);
        Route::put('/documents/{document}/unarchive', [OfficeAdvancedWorkspaceController::class, 'unarchiveDocument']);
        Route::delete('/documents/{document}', [OfficeAdvancedWorkspaceController::class, 'destroyDocument']);

        Route::get('/requests/{projectRequest}/proposal', [OfficeAdvancedWorkspaceController::class, 'proposal']);
        Route::put('/requests/{projectRequest}/proposal', [OfficeAdvancedWorkspaceController::class, 'saveProposal']);

        Route::get('/team-roles', [OfficeAdvancedWorkspaceController::class, 'roles']);
        Route::get('/team-permissions', [OfficeAdvancedWorkspaceController::class, 'teamPermissions']);
        Route::post('/team-roles', [OfficeAdvancedWorkspaceController::class, 'storeRole']);
        Route::put('/team-roles/{role}', [OfficeAdvancedWorkspaceController::class, 'updateRole']);
        Route::post('/team-roles/{role}/users', [OfficeAdvancedWorkspaceController::class, 'assignRole']);
        Route::delete('/team-roles/{role}/users/{user}', [OfficeAdvancedWorkspaceController::class, 'detachRoleUser']);

        Route::get('/settings/options', [OfficeAdvancedWorkspaceController::class, 'settingOptions']);
        Route::get('/settings', [OfficeAdvancedWorkspaceController::class, 'settings']);
        Route::put('/settings', [OfficeAdvancedWorkspaceController::class, 'updateSettings']);
        Route::get('/security', [OfficeAdvancedWorkspaceController::class, 'security']);
        Route::put('/security/password', [OfficeAdvancedWorkspaceController::class, 'changePassword'])->middleware('throttle:security-password');
        Route::delete('/security/sessions', [OfficeAdvancedWorkspaceController::class, 'revokeAllOtherSessions'])->middleware('throttle:security-session');
        Route::delete('/security/sessions/{session}', [OfficeAdvancedWorkspaceController::class, 'revokeSession'])->middleware('throttle:security-session');
        Route::get('/analytics', [OfficeAdvancedWorkspaceController::class, 'analytics']);
        Route::get('/messages', [OfficeAdvancedWorkspaceController::class, 'messages']);
        Route::get('/messages/{conversation}', [OfficeAdvancedWorkspaceController::class, 'conversation']);
        Route::post('/messages/{conversation}', [OfficeAdvancedWorkspaceController::class, 'sendMessage']);
        Route::get('/notifications', [OfficeAdvancedWorkspaceController::class, 'notifications']);
        Route::put('/notifications/{notification}/read', [OfficeAdvancedWorkspaceController::class, 'readNotification']);
    });

    Route::middleware(['auth', 'role:admin'])->prefix('admin')->group(function (): void {
        Route::get('/support', [\App\Http\Controllers\Api\AdminSupportController::class, 'index']);
        Route::get('/support/{ticket}', [\App\Http\Controllers\Api\AdminSupportController::class, 'show']);
        Route::post('/support/{ticket}/replies', [\App\Http\Controllers\Api\AdminSupportController::class, 'reply']);
        Route::patch('/support/{ticket}/status', [\App\Http\Controllers\Api\AdminSupportController::class, 'updateStatus']);
        Route::get('/dashboard', [AdminWorkspaceController::class, 'dashboard']);
        Route::get('/analytics/overview', [AdminAnalyticsController::class, 'overview'])->middleware('active');
        Route::get('/users', [AdminUserController::class, 'index']);
        Route::get('/users/{user}', [AdminUserController::class, 'show']);
        Route::put('/users/{user}', [AdminUserController::class, 'update']);
        Route::patch('/users/{user}/deactivate', [AdminUserController::class, 'deactivate']);
        Route::patch('/users/{user}/reactivate', [AdminUserController::class, 'reactivate']);
        Route::get('/profile', [AdminWorkspaceController::class, 'profile']);
        Route::put('/profile', [AdminWorkspaceController::class, 'updateProfile']);
        Route::get('/security', [AdminWorkspaceController::class, 'security']);
        Route::put('/security/password', [AdminWorkspaceController::class, 'changePassword'])->middleware('throttle:security-password');
        Route::get('/verifications/offices', [AdminVerificationController::class, 'officeIndex']);
        Route::get('/verifications/offices/{office}', [AdminVerificationController::class, 'officeShow']);
        Route::patch('/verifications/offices/{office}/approve', [AdminVerificationController::class, 'approveOffice']);
        Route::patch('/verifications/offices/{office}/reject', [AdminVerificationController::class, 'rejectOffice']);
        Route::patch('/verifications/offices/{office}/manual-verify', [AdminVerificationController::class, 'manualVerifyOffice']);
        Route::get('/verifications/accounts', [AdminVerificationController::class, 'accounts']);
        Route::get('/verifications', [AdminVerificationController::class, 'index']);
        Route::get('/verifications/{independentEngineer}', [AdminVerificationController::class, 'show']);
        Route::patch('/verifications/{independentEngineer}/approve', [AdminVerificationController::class, 'approve']);
        Route::patch('/verifications/{independentEngineer}/reject', [AdminVerificationController::class, 'reject']);
        Route::patch('/verifications/{independentEngineer}/manual-verify', [AdminVerificationController::class, 'manualVerify']);
    });

    Route::middleware(['auth', 'role:client'])->prefix('client')->group(function (): void {
        Route::get('/dashboard', [ClientWorkspaceController::class, 'dashboard']);
        Route::get('/projects', [ClientWorkspaceController::class, 'projects']);
        Route::get('/projects/{project}', [ClientWorkspaceController::class, 'project']);
        Route::get('/projects/{project}/rating', [ClientWorkspaceController::class, 'projectRating']);
        Route::post('/projects/{project}/rating', [ClientWorkspaceController::class, 'storeProjectRating']);
        Route::put('/projects/{project}', [ClientWorkspaceController::class, 'updateProject']);
        Route::get('/project-requests', [ClientWorkspaceController::class, 'requests']);
        Route::get('/categories', [ClientWorkspaceController::class, 'requestCategories']);
        Route::post('/project-requests', [ClientWorkspaceController::class, 'storeRequest']);
        Route::get('/project-requests/{projectRequest}', [ClientWorkspaceController::class, 'request']);
        Route::get('/proposals', [ClientWorkspaceController::class, 'proposals']);
        Route::get('/proposals/{quotation}', [ClientWorkspaceController::class, 'proposal']);
        Route::post('/proposals/{quotation}/accept', [ClientWorkspaceController::class, 'acceptProposal']);
        Route::get('/offices', [ClientWorkspaceController::class, 'offices']);
        Route::get('/offices/{office}', [ClientWorkspaceController::class, 'office']);
        Route::get('/independent-engineers', [ClientWorkspaceController::class, 'independentEngineers']);
        Route::get('/independent-engineers/{engineer}', [ClientWorkspaceController::class, 'independentEngineer']);
        Route::get('/contracts', [ClientWorkspaceController::class, 'contracts']);
        Route::get('/contracts/{contract}', [ClientWorkspaceController::class, 'contract']);
        Route::get('/financial', [ClientWorkspaceController::class, 'financial']);
        Route::get('/support', [ClientWorkspaceController::class, 'tickets']);
        Route::post('/support', [ClientWorkspaceController::class, 'storeTicket']);
        Route::get('/support/{ticket}', [ClientWorkspaceController::class, 'ticket']);
        Route::get('/settings', [ClientWorkspaceController::class, 'settings']);
        Route::put('/settings', [ClientWorkspaceController::class, 'updateSettings']);
        Route::get('/profile', [ClientWorkspaceController::class, 'profile']);
        Route::put('/profile', [ClientWorkspaceController::class, 'updateProfile']);
        Route::put('/profile/email', [ClientWorkspaceController::class, 'changeEmail']);
        Route::get('/security', [ClientWorkspaceController::class, 'security']);
        Route::put('/security/password', [ClientWorkspaceController::class, 'changePassword']);
        Route::get('/notifications', [ClientWorkspaceController::class, 'notifications']);
        Route::put('/notifications/{notification}/read', [ClientWorkspaceController::class, 'readNotification']);
        Route::post('/support/{ticket}/replies', [ClientWorkspaceController::class, 'replyTicket']);
        Route::get('/messages', [ClientWorkspaceController::class, 'messages']);
        Route::get('/messages/{conversation}', [ClientWorkspaceController::class, 'conversation']);
        Route::post('/messages/{conversation}', [ClientWorkspaceController::class, 'sendMessage']);
        Route::get('/documents', [ClientWorkspaceController::class, 'documents']);
        Route::get('/documents/{attachment}', [ClientWorkspaceController::class, 'document']);
        Route::get('/documents/{attachment}/download', [ClientWorkspaceController::class, 'downloadDocument']);
    });
    Route::middleware(['auth', 'role:engineer'])->prefix('engineer/office')->group(function (): void {
        Route::get('/bootstrap', [OfficeEngineerWorkspaceController::class, 'bootstrap']);
        Route::get('/dashboard', [OfficeEngineerWorkspaceController::class, 'dashboard']);
        Route::get('/projects', [OfficeEngineerWorkspaceController::class, 'projectList']);
        Route::get('/projects/{project}', [OfficeEngineerWorkspaceController::class, 'project']);
        Route::put('/projects/{project}/progress', [OfficeEngineerWorkspaceController::class, 'updateProgress']);
        Route::get('/tasks', [OfficeEngineerWorkspaceController::class, 'tasks']);
        Route::get('/tasks/{task}', [OfficeEngineerWorkspaceController::class, 'task']);
        Route::put('/tasks/{task}', [OfficeEngineerWorkspaceController::class, 'updateTask']);
        Route::put('/milestones/{milestone}', [OfficeEngineerWorkspaceController::class, 'updateMilestone']);
        Route::get('/calendar', [OfficeEngineerWorkspaceController::class, 'calendar']);
        Route::get('/messages', [OfficeEngineerWorkspaceController::class, 'conversations']);
        Route::get('/messages/{conversation}', [OfficeEngineerWorkspaceController::class, 'conversation']);
        Route::post('/messages/{conversation}', [OfficeEngineerWorkspaceController::class, 'sendMessage']);
        Route::get('/documents', [OfficeEngineerWorkspaceController::class, 'documents']);
        Route::post('/documents', [OfficeEngineerWorkspaceController::class, 'upload']);
        Route::get('/documents/{document}', [OfficeEngineerWorkspaceController::class, 'document']);
        Route::get('/documents/{document}/download', [OfficeEngineerWorkspaceController::class, 'download']);
        Route::get('/notifications', [OfficeEngineerWorkspaceController::class, 'notifications']);
        Route::put('/notifications/{notification}/read', [OfficeEngineerWorkspaceController::class, 'readNotification']);
        Route::get('/profile', [OfficeEngineerWorkspaceController::class, 'profile']);
        Route::put('/profile', [OfficeEngineerWorkspaceController::class, 'updateProfile']);
        Route::get('/settings', [OfficeEngineerWorkspaceController::class, 'settings']);
        Route::put('/settings', [OfficeEngineerWorkspaceController::class, 'updateSettings']);
        Route::get('/security', [OfficeEngineerWorkspaceController::class, 'security']);
        Route::put('/security/password', [OfficeEngineerWorkspaceController::class, 'password']);
    });
    Route::middleware(['auth', 'role:engineer'])->prefix('engineer/independent')->group(function (): void {
        Route::get('/dashboard', [IndependentEngineerWorkspaceController::class, 'dashboard']);
        Route::get('/profile', [IndependentEngineerWorkspaceController::class, 'profile']);
        Route::post('/profile/media/{slot}', fn (Request $request, string $slot) => app(\App\Http\Controllers\Api\ProfileMediaController::class)->update($request, 'engineer', $slot));
        Route::delete('/profile/media/{slot}', fn (Request $request, string $slot) => app(\App\Http\Controllers\Api\ProfileMediaController::class)->destroy($request, 'engineer', $slot));
        Route::get('/profile/options', [IndependentEngineerWorkspaceController::class, 'profileOptions']);
        Route::put('/profile', [IndependentEngineerWorkspaceController::class, 'updateProfile']);
        Route::get('/verification', [IndependentEngineerWorkspaceController::class, 'verification']);
        Route::post('/verification', [IndependentEngineerWorkspaceController::class, 'submitVerification']);
        Route::get('/portfolio', [IndependentEngineerWorkspaceController::class, 'portfolios']);
        Route::post('/portfolio', [IndependentEngineerWorkspaceController::class, 'storePortfolio']);
        Route::get('/portfolio/{portfolio}', [IndependentEngineerWorkspaceController::class, 'portfolio']);
        Route::put('/portfolio/{portfolio}', [IndependentEngineerWorkspaceController::class, 'updatePortfolio']);
        Route::delete('/portfolio/{portfolio}', [IndependentEngineerWorkspaceController::class, 'destroyPortfolio']);
        Route::get('/requests', [IndependentEngineerWorkspaceController::class, 'requests']);
        Route::get('/requests/{projectRequest}', [IndependentEngineerWorkspaceController::class, 'request']);
        Route::get('/proposals', [IndependentEngineerWorkspaceController::class, 'proposals']);
        Route::post('/proposals', [IndependentEngineerWorkspaceController::class, 'storeProposal']);
        Route::get('/proposals/{quotation}', [IndependentEngineerWorkspaceController::class, 'proposal']);
        Route::post('/proposals/{quotation}/withdraw', [IndependentEngineerWorkspaceController::class, 'withdrawProposal']);
        Route::get('/projects', [IndependentEngineerWorkspaceController::class, 'projects']);
        Route::get('/projects/{project}', [IndependentEngineerWorkspaceController::class, 'project']);
        Route::patch('/projects/{project}/status', [IndependentEngineerWorkspaceController::class, 'transitionProjectStatus']);
        Route::put('/projects/{project}/progress', [IndependentEngineerWorkspaceController::class, 'updateProgress']);
        Route::get('/clients', [IndependentEngineerWorkspaceController::class, 'clients']);
        Route::get('/clients/{client}', [IndependentEngineerWorkspaceController::class, 'client']);
        Route::get('/calendar', [IndependentEngineerWorkspaceController::class, 'calendar']);
        Route::post('/calendar', [IndependentEngineerWorkspaceController::class, 'storeCalendar']);
        Route::put('/calendar/{event}', [IndependentEngineerWorkspaceController::class, 'updateCalendar']);
        Route::delete('/calendar/{event}', [IndependentEngineerWorkspaceController::class, 'deleteCalendar']);
        Route::get('/messages', [IndependentEngineerWorkspaceController::class, 'messages']);
        Route::get('/messages/{conversation}', [IndependentEngineerWorkspaceController::class, 'conversation']);
        Route::post('/messages/{conversation}', [IndependentEngineerWorkspaceController::class, 'sendMessage']);
        Route::get('/contracts', [IndependentEngineerWorkspaceController::class, 'contracts']);
        Route::get('/contracts/{contract}', [IndependentEngineerWorkspaceController::class, 'contract']);
        Route::get('/financial', [IndependentEngineerWorkspaceController::class, 'financial']);
        Route::get('/financial/contracts/{contract}', [IndependentEngineerWorkspaceController::class, 'financialContract']);
        Route::get('/financial/invoices/{invoice}', [IndependentEngineerWorkspaceController::class, 'invoice']);
        Route::get('/analytics', [IndependentEngineerWorkspaceController::class, 'analytics']);
        Route::get('/ratings', [IndependentEngineerWorkspaceController::class, 'ratings']);
        Route::get('/invitations/{id}', [ReceivedEngineerInvitationController::class, 'show']);
        Route::post('/invitations/{id}/accept', [ReceivedEngineerInvitationController::class, 'accept']);
        Route::post('/invitations/{id}/decline', [ReceivedEngineerInvitationController::class, 'decline']);
        Route::get('/notifications', [IndependentEngineerWorkspaceController::class, 'notifications']);
        Route::put('/notifications/{notification}/read', [IndependentEngineerWorkspaceController::class, 'readNotification']);
        Route::get('/settings', [IndependentEngineerWorkspaceController::class, 'settings']);
        Route::get('/settings/options', [IndependentEngineerWorkspaceController::class, 'settingOptions']);
        Route::put('/settings', [IndependentEngineerWorkspaceController::class, 'updateSettings']);
        Route::get('/security', [IndependentEngineerWorkspaceController::class, 'security']);
        Route::put('/security/password', [IndependentEngineerWorkspaceController::class, 'password'])->middleware('throttle:security-password');
        Route::delete('/security/sessions', [IndependentEngineerWorkspaceController::class, 'revokeAllOtherSecuritySessions'])->middleware('throttle:security-session');
        Route::delete('/security/sessions/{session}', [IndependentEngineerWorkspaceController::class, 'revokeSecuritySession'])->middleware('throttle:security-session');
    });
    Route::middleware(['auth', 'role:engineer'])->prefix('engineer/independent')->group(function (): void {
        Route::post('/financial/invoices', [IndependentInvoiceController::class, 'store']);
        Route::get('/documents', [IndependentEngineerWorkspaceController::class, 'documents']);
        Route::post('/documents', [IndependentEngineerWorkspaceController::class, 'storeDocument']);
        Route::get('/documents/{attachment}', [IndependentEngineerWorkspaceController::class, 'document']);
        Route::get('/documents/{attachment}/download', [IndependentEngineerWorkspaceController::class, 'downloadDocument']);
        Route::put('/documents/{attachment}/archive', [IndependentEngineerWorkspaceController::class, 'archiveDocument']);
        Route::put('/documents/{attachment}/unarchive', [IndependentEngineerWorkspaceController::class, 'unarchiveDocument']);
        Route::delete('/documents/{attachment}', [IndependentEngineerWorkspaceController::class, 'destroyDocument']);
    });
});
