<?php

namespace App\DTOs;

readonly class ProjectRequestData
{
    public function __construct(
        public int $clientId,
        public int $categoryId,
        public string $title,
        public ?string $description,
        public ?float $budget,
        public ?string $targetExecutionDate,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            clientId: (int) $data['client_id'],
            categoryId: (int) $data['category_id'],
            title: $data['title'],
            description: $data['description'] ?? null,
            budget: isset($data['budget']) ? (float) $data['budget'] : null,
            targetExecutionDate: $data['target_execution_date'] ?? null,
        );
    }
}
