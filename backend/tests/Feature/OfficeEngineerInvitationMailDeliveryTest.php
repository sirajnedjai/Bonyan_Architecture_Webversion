<?php

namespace Tests\Feature;

use App\Mail\EngineerInvitationMail;
use App\Models\EngineeringOffice;
use App\Models\EngineerInvitation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use RuntimeException;
use Tests\TestCase;

class OfficeEngineerInvitationMailDeliveryTest extends TestCase
{
    use RefreshDatabase;

    private function payload(array $more = []): array
    {
        return $more + [
            'name' => 'Engineer One',
            'email' => 'invite@example.test',
            'specialization' => 'Structural',
            'phone' => '123',
        ];
    }

    private function office(): array
    {
        $office = EngineeringOffice::factory()->create();

        return [$office->user, $office];
    }

    public function test_creating_an_invitation_sends_the_setup_link_to_the_invited_email(): void
    {
        Mail::fake();
        config(['bonyan.frontend_url' => 'https://app.bonyan.test']);
        [$user, $office] = $this->office();

        $response = $this->actingAs($user)->postJson('/api/office/engineer-invitations', $this->payload());

        $response->assertCreated();
        $token = $response->json('setup_token');
        Mail::assertSent(EngineerInvitationMail::class, function (EngineerInvitationMail $mail) use ($office, $token): bool {
            return $mail->hasTo('invite@example.test')
                && $mail->officeName === $office->name
                && $mail->setupUrl === 'https://app.bonyan.test/engineer-invitations/'.$token
                && str_contains($mail->render(), $mail->setupUrl);
        });
    }

    public function test_production_response_does_not_expose_the_setup_token(): void
    {
        Mail::fake();
        config(['bonyan.frontend_url' => 'https://app.bonyan.test']);
        app()->detectEnvironment(fn () => 'production');
        $this->withoutMiddleware();
        [$user] = $this->office();

        try {
            $this->actingAs($user)
                ->postJson('/api/office/engineer-invitations', $this->payload())
                ->assertCreated()
                ->assertJsonMissingPath('setup_token')
                ->assertJsonMissingPath('invitation.token_hash');

            Mail::assertSent(EngineerInvitationMail::class, fn (EngineerInvitationMail $mail) => $mail->hasTo('invite@example.test'));
        } finally {
            app()->detectEnvironment(fn () => 'testing');
        }
    }

    public function test_conflicts_and_incompatible_accounts_do_not_send_email(): void
    {
        Mail::fake();
        [$user] = $this->office();
        $this->actingAs($user)->postJson('/api/office/engineer-invitations', $this->payload())->assertCreated();

        Mail::fake();
        $this->actingAs($user)->postJson('/api/office/engineer-invitations', $this->payload())->assertConflict();
        User::factory()->create(['email' => 'client@example.test']);
        $this->actingAs($user)->postJson('/api/office/engineer-invitations', $this->payload(['email' => 'client@example.test']))->assertConflict();
        Mail::assertNothingSent();
    }

    public function test_mail_failure_removes_the_new_pending_invitation_and_returns_a_safe_retryable_response(): void
    {
        [$user] = $this->office();
        Mail::shouldReceive('to')->once()->with('invite@example.test')->andThrow(new RuntimeException('SMTP credentials failed'));

        $this->actingAs($user)
            ->postJson('/api/office/engineer-invitations', $this->payload())
            ->assertStatus(503)
            ->assertJson(['message' => 'We could not send the invitation email. Please try again.'])
            ->assertJsonMissing(['message' => 'SMTP credentials failed']);

        $this->assertDatabaseMissing('engineer_invitations', ['email' => 'invite@example.test', 'status' => 'pending']);
    }
}
