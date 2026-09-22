<?php

namespace App\Http\Requests\Quotations;

use App\Enums\QuotationStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Enum;

class StoreQuotationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'project_request_id' => ['required', 'exists:project_requests,id'],
            'proposer_type' => ['required', 'string'],
            'proposer_id' => ['required', 'integer'],
            'amount' => ['required', 'numeric', 'min:0'],
            'summary' => ['nullable', 'string'],
            'valid_until' => ['nullable', 'date'],
            'status' => ['nullable', new Enum(QuotationStatus::class)],
        ];
    }
}
