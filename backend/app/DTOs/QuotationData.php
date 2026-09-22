<?php

namespace App\DTOs;

readonly class QuotationData
{
    public function __construct(
        public int $projectRequestId,
        public string $proposerType,
        public int $proposerId,
        public float $amount,
        public ?string $summary,
        public ?string $validUntil,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            projectRequestId: (int) $data['project_request_id'],
            proposerType: $data['proposer_type'],
            proposerId: (int) $data['proposer_id'],
            amount: (float) $data['amount'],
            summary: $data['summary'] ?? null,
            validUntil: $data['valid_until'] ?? null,
        );
    }
}
