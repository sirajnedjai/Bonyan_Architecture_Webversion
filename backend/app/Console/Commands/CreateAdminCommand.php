<?php

namespace App\Console\Commands;

use App\Enums\UserRole;
use App\Models\User;
use App\Rules\StrongPassword;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Throwable;

class CreateAdminCommand extends Command
{
    protected $signature = 'bonyan:create-admin';

    protected $description = 'Create an operator-provisioned BONYAN Admin account';

    public function handle(): int
    {
        $name = trim((string) $this->ask('Admin name'));
        $email = strtolower(trim((string) $this->ask('Admin email')));
        $password = (string) $this->secret('Admin password');
        $passwordConfirmation = (string) $this->secret('Confirm admin password');

        $validator = Validator::make([
            'name' => $name,
            'email' => $email,
            'password' => $password,
            'password_confirmation' => $passwordConfirmation,
        ], [
            'name' => ['required', 'string', 'max:255', 'not_regex:/^\s*$/'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'same:password_confirmation', new StrongPassword],
        ]);

        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $error) {
                $this->error($error);
            }

            return self::FAILURE;
        }

        if (User::query()->where('role', UserRole::Admin)->exists()
            && ! $this->confirm('An Admin account already exists. Create another Admin?', false)) {
            $this->warn('Admin account creation cancelled.');

            return self::FAILURE;
        }

        if (app()->environment('production')
            && ! $this->confirm('Create this Admin account in production?', false)) {
            $this->warn('Admin account creation cancelled.');

            return self::FAILURE;
        }

        try {
            DB::transaction(function () use ($name, $email, $password): void {
                User::query()->create([
                    'name' => $name,
                    'email' => $email,
                    'password' => Hash::make($password),
                    'role' => UserRole::Admin,
                    'email_verified_at' => now(),
                ]);
            });
        } catch (Throwable) {
            $this->error('Admin account could not be created. Please verify the input and try again.');

            return self::FAILURE;
        }

        $this->info('Admin account created successfully for '.$email);

        return self::SUCCESS;
    }
}
