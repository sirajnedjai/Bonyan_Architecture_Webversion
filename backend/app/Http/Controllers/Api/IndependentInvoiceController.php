<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Contract;
use App\Models\Invoice;
use App\Services\IndependentEngineerAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Database\QueryException;

class IndependentInvoiceController extends Controller
{
    public function __construct(private IndependentEngineerAccess $access) {}

    public function store(Request $request): JsonResponse
    {
        $engineer = $this->access->engineer($request->user());
        $this->access->verified($engineer);
        $data = $request->validate(['contract_id' => ['required', 'integer', 'exists:contracts,id'], 'subtotal' => ['required', 'numeric', 'gt:0'], 'tax' => ['nullable', 'numeric', 'min:0'], 'due_at' => ['required', 'date', 'after_or_equal:today']]);
        try {
            $invoice = DB::transaction(function () use ($data, $engineer): Invoice {
                $contract = Contract::query()->lockForUpdate()->findOrFail($data['contract_id']);
                $this->access->contract($engineer, $contract);
                abort_if(Invoice::query()->where('contract_id', $contract->id)->exists(), 409, 'An invoice already exists for this contract.');
                $tax = $data['tax'] ?? 0;

                return Invoice::create(['contract_id' => $contract->id, 'number' => 'INV-'.str_pad((string) ($contract->id), 6, '0', STR_PAD_LEFT), 'subtotal' => $data['subtotal'], 'tax' => $tax, 'total' => $data['subtotal'] + $tax, 'issued_at' => today(), 'due_at' => $data['due_at']]);
            });
        } catch (QueryException $exception) {
            if (in_array((string) $exception->getCode(), ['23000', '23505'], true)) abort(409, 'An invoice already exists for this contract.');
            throw $exception;
        }

        return response()->json(['invoice' => ['id' => $invoice->id, 'number' => $invoice->number, 'subtotal' => $invoice->subtotal, 'tax' => $invoice->tax, 'total' => $invoice->total, 'issued_at' => $invoice->issued_at?->toDateString(), 'due_at' => $invoice->due_at?->toDateString()]], 201);
    }
}
