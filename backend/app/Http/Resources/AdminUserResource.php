<?php
namespace App\Http\Resources;
use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
/** @mixin User */
class AdminUserResource extends JsonResource {
 public function toArray(Request $request): array {
  $officeEngineer = $this->role === UserRole::Engineer && $this->engineerProfile?->engineering_office_id !== null;
  $office = $officeEngineer ? $this->engineerProfile?->engineeringOffice : null;
  $type = $this->role === UserRole::Client ? 'client' : ($this->role === UserRole::Office ? 'engineering_office' : ($officeEngineer ? 'office_engineer' : 'independent_engineer'));
  $profile = $this->independentEngineer;
  $providerStatus = $this->role === UserRole::Office ? ($this->engineeringOffice?->verification_status ?? 'not_submitted') : ($profile?->verification_status ?? 'not_submitted');
  return ['id' => $this->id, 'display_name' => $this->role === UserRole::Office ? ($this->engineeringOffice?->name ?? $this->name) : $this->name, 'email' => $this->email, 'phone' => $this->phone, 'location' => $this->role === UserRole::Office ? ($this->engineeringOffice?->hq_city ?? $this->engineeringOffice?->city) : ($profile?->location ?? $this->location), 'account_type' => $type, 'workspace_type' => match($type) {'client'=>'Client','engineering_office'=>'Engineering Office','office_engineer'=>'Office Engineer',default=>'Independent Engineer'}, 'account_status' => $this->is_active ? 'active' : 'deactivated', 'verification_display_status' => $officeEngineer ? 'Covered by Office' : ($this->role === UserRole::Client ? 'Not applicable' : match($providerStatus) {'submitted','under_review'=>'Awaiting review','approved'=>'Verified','rejected'=>'Rejected',default=>'Not submitted'}), 'office_name' => $office?->name, 'member_since' => $this->created_at?->toIso8601String(), 'editable' => ['name'=>$this->name,'phone'=>$this->phone,'location'=>$this->location,'company_name'=>$this->clientProfile?->company_name,'address'=>$this->clientProfile?->address,'bio'=>$profile?->bio,'profile_location'=>$profile?->location,'office_name'=>$this->engineeringOffice?->name,'office_description'=>$this->engineeringOffice?->description,'office_city'=>$this->engineeringOffice?->city]];
 }
}
