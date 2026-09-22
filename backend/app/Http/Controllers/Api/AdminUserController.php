<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Http\Resources\AdminUserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
class AdminUserController extends Controller {
 public function index(Request $request): JsonResponse {
  $data=$request->validate(['account_type'=>['nullable',Rule::in(['client','independent_engineer','office_engineer','engineering_office'])],'search'=>['nullable','string','max:100']]);
  $q=User::query()->where('role','!=','admin')->with(['clientProfile','independentEngineer','engineeringOffice','engineerProfile.engineeringOffice']); $type=$data['account_type']??null;
  if($type==='client')$q->where('role','client'); elseif($type==='engineering_office')$q->where('role','office'); elseif($type==='office_engineer')$q->where('role','engineer')->whereHas('engineerProfile',fn($x)=>$x->whereNotNull('engineering_office_id')); elseif($type==='independent_engineer')$q->where('role','engineer')->whereDoesntHave('engineerProfile',fn($x)=>$x->whereNotNull('engineering_office_id'));
  if($term=$data['search']??null)$q->where(fn($x)=>$x->where('name','like',"%{$term}%")->orWhere('email','like',"%{$term}%"));
  return response()->json(['users'=>$q->orderBy('name')->paginate(25)->through(fn(User $user)=>(new AdminUserResource($user))->resolve($request))]);
 }
 public function show(Request $request, User $user): JsonResponse { abort_if($user->role->value==='admin',404); $user->load(['clientProfile','independentEngineer','engineeringOffice','engineerProfile.engineeringOffice']); return response()->json(['user'=>(new AdminUserResource($user))->resolve($request)]); }
 public function update(Request $request, User $user): JsonResponse { abort_if($user->role->value==='admin',404); $data=$request->validate(['name'=>['sometimes','string','min:2','max:255'],'phone'=>['nullable','string','max:50'],'location'=>['nullable','string','max:255'],'company_name'=>['nullable','string','max:255'],'address'=>['nullable','string','max:1000'],'bio'=>['nullable','string','max:5000'],'office_name'=>['nullable','string','max:255'],'office_description'=>['nullable','string','max:5000'],'office_city'=>['nullable','string','max:255'],'role'=>['prohibited'],'verification_status'=>['prohibited'],'is_verified'=>['prohibited'],'engineering_office_id'=>['prohibited'],'password'=>['prohibited'],'password_confirmation'=>['prohibited'],'user_id'=>['prohibited'],'client_id'=>['prohibited'],'project_id'=>['prohibited'],'contract_id'=>['prohibited'],'amount'=>['prohibited']]); DB::transaction(function()use($user,$data){$user->update(array_intersect_key($data,array_flip(['name','phone','location']))); if($user->role->value==='client')$user->clientProfile?->update(array_intersect_key($data,array_flip(['company_name','address']))); elseif($user->role->value==='office')$user->engineeringOffice?->update(['name'=>$data['office_name']??$user->engineeringOffice->name,'description'=>$data['office_description']??$user->engineeringOffice->description,'city'=>$data['office_city']??$user->engineeringOffice->city,'phone'=>$data['phone']??$user->engineeringOffice->phone]); elseif($user->engineerProfile?->engineering_office_id===null)$user->independentEngineer?->update(array_intersect_key($data,array_flip(['bio','location','phone']))); }); return $this->show($request,$user->fresh()); }
 public function deactivate(Request $request, User $user): JsonResponse { abort_if($user->role->value==='admin',404); DB::transaction(function()use($user){$user->update(['is_active'=>false]); DB::table('sessions')->where('user_id',$user->id)->delete(); DB::table('account_session_references')->where('user_id',$user->id)->delete();}); return $this->show($request,$user->fresh()); }
 public function reactivate(Request $request, User $user): JsonResponse { abort_if($user->role->value==='admin',404); $user->update(['is_active'=>true]); return $this->show($request,$user->fresh()); }
}
