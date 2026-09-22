<?php

namespace App\Http\Requests\Auth;

use App\Enums\UserRole;
use App\Rules\StrongPassword;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RegisterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'confirmed', new StrongPassword],
            'role' => [
                'required',
                Rule::in([
                    UserRole::Client->value,
                    UserRole::Office->value,
                    UserRole::Engineer->value,
                ]),
            ],
        ];
    }
}
