<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\AdminVerificationResource;
use App\Http\Resources\AdminOfficeVerificationResource;
use App\Http\Resources\AdminVerificationAccountResource;
use App\Models\EngineeringOffice;
use App\Models\IndependentEngineer;
use App\Models\User;
use App\Services\AdminVerificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminVerificationController extends Controller
{
    public function __construct(private readonly AdminVerificationService $verifications) {}

    public function index(Request $request): JsonResponse
    {
        $data = $request->validate(['status' => ['nullable', Rule::in(['submitted'])]]);
        $status = $data['status'] ?? 'submitted';
        $verifications = IndependentEngineer::query()
            ->where('verification_status', $status)
            ->with($this->relations())
            ->latest('updated_at')
            ->get();

        return response()->json([
            'verifications' => AdminVerificationResource::collection($verifications)->resolve($request),
        ]);
    }

    public function show(Request $request, IndependentEngineer $independentEngineer): JsonResponse
    {
        $independentEngineer->load($this->relations());

        return response()->json([
            'verification' => (new AdminVerificationResource($independentEngineer))->resolve($request),
        ]);
    }

    public function officeIndex(Request $request): JsonResponse
    {
        $offices = EngineeringOffice::query()->where('verification_status', 'submitted')->with(['category', 'specializations'])->latest('updated_at')->get();

        return response()->json(['verifications' => AdminOfficeVerificationResource::collection($offices)->resolve($request)]);
    }

    public function accounts(Request $request): JsonResponse
    {
        $data = $request->validate([
            'account_type' => ['nullable', Rule::in(['client', 'independent_engineer', 'office_engineer', 'engineering_office'])],
            'verification_status' => ['nullable', Rule::in(['not_submitted', 'submitted', 'under_review', 'approved', 'rejected', 'covered_by_office', 'not_applicable'])],
        ]);

        $accounts = User::query()
            ->where('role', '!=', 'admin')
            ->with(['independentEngineer', 'engineeringOffice', 'engineerProfile.engineeringOffice'])
            ->when($data['account_type'] ?? null, fn ($query, string $type) => $this->applyAccountType($query, $type))
            ->when($data['verification_status'] ?? null, fn ($query, string $status) => $this->applyVerificationStatus($query, $status))
            ->orderBy('name')
            ->orderBy('id')
            ->paginate(50)
            ->through(fn (User $user) => (new AdminVerificationAccountResource($user))->resolve($request));

        return response()->json(['accounts' => $accounts]);
    }

    public function officeShow(Request $request, EngineeringOffice $office): JsonResponse
    {
        $office->load(['category', 'specializations']);
        return response()->json(['verification' => (new AdminOfficeVerificationResource($office))->resolve($request)]);
    }

    public function approveOffice(Request $request, EngineeringOffice $office): JsonResponse
    {
        $office = $this->verifications->approveOffice($office)->load(['category', 'specializations']);
        return response()->json(['verification' => (new AdminOfficeVerificationResource($office))->resolve($request)]);
    }

    public function rejectOffice(Request $request, EngineeringOffice $office): JsonResponse
    {
        $office = $this->verifications->rejectOffice($office)->load(['category', 'specializations']);
        return response()->json(['verification' => (new AdminOfficeVerificationResource($office))->resolve($request)]);
    }

    public function manualVerifyOffice(Request $request, EngineeringOffice $office): JsonResponse
    {
        $office = $this->verifications->manuallyVerifyOffice($office)->load(['category', 'specializations']);
        return response()->json(['verification' => (new AdminOfficeVerificationResource($office))->resolve($request)]);
    }

    public function approve(Request $request, IndependentEngineer $independentEngineer): JsonResponse
    {
        $verification = $this->verifications->approve($independentEngineer)->load($this->relations());

        return response()->json(['verification' => (new AdminVerificationResource($verification))->resolve($request)]);
    }

    public function reject(Request $request, IndependentEngineer $independentEngineer): JsonResponse
    {
        $verification = $this->verifications->reject($independentEngineer)->load($this->relations());

        return response()->json(['verification' => (new AdminVerificationResource($verification))->resolve($request)]);
    }

    public function manualVerify(Request $request, IndependentEngineer $independentEngineer): JsonResponse
    {
        $verification = $this->verifications->manuallyVerify($independentEngineer)->load($this->relations());
        return response()->json(['verification' => (new AdminVerificationResource($verification))->resolve($request)]);
    }

    /** @return array<int, string> */
    private function relations(): array
    {
        return ['user.engineerProfile.engineeringOffice', 'category'];
    }

    private function applyAccountType($query, string $type): void
    {
        if ($type === 'independent_engineer') {
            $this->applyIndependentEngineerScope($query);
            return;
        }

        if ($type === 'office_engineer') {
            $query->where('role', 'engineer')->whereHas('engineerProfile', fn ($engineers) => $engineers->whereNotNull('engineering_office_id'));
            return;
        }

        $query->where('role', match ($type) {
            'client' => 'client',
            'engineering_office' => 'office',
            default => 'client',
        });
    }

    private function applyVerificationStatus($query, string $status): void
    {
        if ($status === 'not_applicable') {
            $query->whereIn('role', ['client', 'admin']);
            return;
        }

        if ($status === 'covered_by_office') {
            $query->where('role', 'engineer')->whereHas('engineerProfile', fn ($engineers) => $engineers->whereNotNull('engineering_office_id'));
            return;
        }

        $query->where(function ($accounts) use ($status): void {
            $accounts->where(function ($engineers) use ($status): void {
                $this->applyIndependentEngineerScope($engineers);
                if ($status === 'not_submitted') {
                    $engineers->where(function ($profiles): void {
                        $profiles->whereDoesntHave('independentEngineer')
                            ->orWhereHas('independentEngineer', fn ($profile) => $profile->where('verification_status', 'not_submitted'));
                    });
                    return;
                }
                $engineers->whereHas('independentEngineer', fn ($profile) => $profile->where('verification_status', $status));
            })->orWhere(function ($offices) use ($status): void {
                $offices->where('role', 'office');
                if ($status === 'not_submitted') {
                    $offices->where(function ($profiles): void {
                        $profiles->whereDoesntHave('engineeringOffice')
                            ->orWhereHas('engineeringOffice', fn ($office) => $office->where('verification_status', 'not_submitted'));
                    });
                    return;
                }
                $offices->whereHas('engineeringOffice', fn ($office) => $office->where('verification_status', $status));
            });
        });
    }

    private function applyIndependentEngineerScope($query): void
    {
        $query->where('role', 'engineer')
            ->whereDoesntHave('engineerProfile', fn ($engineers) => $engineers->whereNotNull('engineering_office_id'));
    }
}
