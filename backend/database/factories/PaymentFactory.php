<?php

namespace Database\Factories;

use App\Enums\PaymentStatus;
use App\Models\Contract;
use App\Models\Invoice;
use App\Models\Payment;
use Illuminate\Database\Eloquent\Factories\Factory;

class PaymentFactory extends Factory
{
    protected $model = Payment::class;

    public function definition(): array
    {
        return [
            'contract_id' => Contract::factory(),
            'invoice_id' => Invoice::factory(),
            'reference' => 'PAY-'.fake()->unique()->numerify('######'),
            'amount' => fake()->randomFloat(2, 500, 50000),
            'status' => fake()->randomElement(array_map(fn (PaymentStatus $status) => $status->value, PaymentStatus::cases())),
            'paid_at' => fake()->optional()->dateTimeBetween('-1 month', 'now'),
        ];
    }
}
