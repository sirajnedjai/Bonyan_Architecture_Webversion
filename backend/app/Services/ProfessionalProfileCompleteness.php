<?php

namespace App\Services;

use App\Models\EngineeringOffice;
use App\Models\IndependentEngineer;

class ProfessionalProfileCompleteness
{
    public function office(EngineeringOffice $office): array
    {
        return $this->summarize([
            'Office name' => filled($office->name),
            'Professional description' => filled($office->description),
            'Location' => filled($office->hq_city) || filled($office->city),
            'Office logo' => $this->usable($office->logo_path),
            'Cover image' => $this->usable($office->cover_image_path),
        ]);
    }

    public function engineer(IndependentEngineer $engineer): array
    {
        return $this->summarize([
            'Full name' => filled($engineer->user?->name),
            'Professional title' => filled($engineer->headline),
            'Biography' => filled($engineer->bio),
            'Specialization' => $engineer->category_id !== null,
            'Location' => filled($engineer->location) || filled($engineer->city) || filled($engineer->user?->location),
            'Experience' => $engineer->years_of_experience !== null,
            'Profile photo' => $this->usable($engineer->user?->avatar_path),
            'Cover image' => $this->usable($engineer->cover_image_path),
            'Public portfolio' => $engineer->portfolios()->where('is_public', true)->exists(),
        ]);
    }

    private function usable(?string $path): bool
    {
        return \App\Services\ProfileMediaPath::exists($path);
    }

    private function summarize(array $fields): array
    {
        return [
            'percentage' => (int) round(count(array_filter($fields)) / count($fields) * 100),
            'missing' => array_keys(array_filter($fields, fn ($complete) => ! $complete)),
        ];
    }
}
