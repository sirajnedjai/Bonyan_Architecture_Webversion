<?php

namespace App\Http\Resources;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin User */
class AdminVerificationAccountResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $officeEngineer = $this->role === UserRole::Engineer
            && $this->engineerProfile?->engineering_office_id !== null;
        $office = $officeEngineer ? $this->engineerProfile?->engineeringOffice : null;

        [$accountType, $workspaceType, $status, $label, $reviewPath] = match (true) {
            $this->role === UserRole::Client => ['client', 'Client', 'not_applicable', 'Not applicable', null],
            $this->role === UserRole::Admin => ['admin', 'Admin', 'not_applicable', 'Not applicable', null],
            $this->role === UserRole::Office => $this->officeState(),
            $officeEngineer => [
                'office_engineer',
                'Office Engineer',
                'covered_by_office',
                'Covered by Office',
                null,
            ],
            default => $this->independentEngineerState(),
        };

        return [
            // This stable account identifier is used only as a client-side list key.
            'id' => $this->id,
            'display_name' => $this->role === UserRole::Office
                ? ($this->engineeringOffice?->name ?? $this->name)
                : $this->name,
            'account_type' => $accountType,
            'workspace_type' => $workspaceType,
            'verification_status' => $status,
            'verification_label' => $label,
            'can_review' => $reviewPath !== null,
            'review_path' => $reviewPath,
            'office_name' => $office?->name,
            'office_verification_label' => $office ? $this->officeVerificationLabel($office->verification_status) : null,
        ];
    }

    /** @return array{string, string, string, string, ?string} */
    private function independentEngineerState(): array
    {
        $status = $this->independentEngineer?->verification_status ?? 'not_submitted';

        return [
            'independent_engineer',
            'Independent Engineer',
            $status,
            $this->verificationLabel($status),
            $status === 'submitted' && $this->independentEngineer
                ? "/admin/verifications/{$this->independentEngineer->id}"
                : null,
        ];
    }

    /** @return array{string, string, string, string, ?string} */
    private function officeState(): array
    {
        $status = $this->engineeringOffice?->verification_status ?? 'not_submitted';

        return [
            'engineering_office',
            'Engineering Office',
            $status,
            $this->verificationLabel($status),
            $status === 'submitted' && $this->engineeringOffice
                ? "/admin/verifications/offices/{$this->engineeringOffice->id}"
                : null,
        ];
    }

    private function verificationLabel(string $status): string
    {
        return match ($status) {
            'submitted', 'under_review' => 'Awaiting review',
            'approved' => 'Verified',
            'rejected' => 'Rejected',
            default => 'Not submitted',
        };
    }

    private function officeVerificationLabel(?string $status): string
    {
        return match ($status) {
            'approved' => 'Office verified',
            'submitted', 'under_review' => 'Office awaiting review',
            'rejected' => 'Office rejected',
            default => 'Office not submitted',
        };
    }
}
