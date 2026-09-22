<?php

namespace Database\Factories;

use App\Models\Contract;
use App\Models\Invoice;
use Illuminate\Database\Eloquent\Factories\Factory;

class InvoiceFactory extends Factory
{
    protected $model = Invoice::class;

    public function definition(): array
    {
        $subtotal = fake()->randomFloat(2, 1000, 50000);
        $tax = round($subtotal * 0.15, 2);

        return [
            'contract_id' => Contract::factory(),
            'number' => 'INV-'.fake()->unique()->numerify('######'),
            'subtotal' => $subtotal,
            'tax' => $tax,
            'total' => $subtotal + $tax,
            'issued_at' => fake()->dateTimeBetween('-1 month', 'now'),
            'due_at' => fake()->dateTimeBetween('now', '+1 month'),
        ];
    }
}
