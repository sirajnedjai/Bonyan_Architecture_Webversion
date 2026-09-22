<?php

namespace App\Http\Requests\EngineerInvitations;

use App\Rules\StrongPassword;
use Illuminate\Foundation\Http\FormRequest;
use App\Models\EngineerInvitation;
use App\Models\User;

class AcceptEngineerInvitationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $invitation = EngineerInvitation::query()->where('token_hash', hash('sha256', (string) $this->route('token')))->first();
        $existing = $invitation && User::query()->where('email', $invitation->email)->exists();
        return [
            'password' => [$existing ? 'nullable' : 'required', 'confirmed', ...($existing ? [] : [new StrongPassword])],
        ];
    }
}
