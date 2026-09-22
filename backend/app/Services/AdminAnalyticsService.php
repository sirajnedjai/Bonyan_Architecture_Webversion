<?php

namespace App\Services;

use App\Models\{Contract, EngineeringOffice, IndependentEngineer, Payment, Project, ProjectActivity, ProjectRequest, Quotation, User};
use Illuminate\Support\Facades\DB;

final class AdminAnalyticsService
{
    /** @param array{start:?\Carbon\CarbonImmutable,end:\Carbon\CarbonImmutable,granularity:string,key:string} $range */
    public function overview(array $range): array
    {
        $dates = fn ($q, string $column) => $range['start'] ? $q->whereBetween($column, [$range['start'], $range['end']]) : $q->where($column, '<=', $range['end']);
        $users = User::query()->where('role', '!=', 'admin');
        $engineers = User::query()->where('role', 'engineer')->join('engineers', 'engineers.user_id', '=', 'users.id');
        $payment = Payment::query()->where('status', 'paid')->whereNotNull('paid_at');
        $dates($payment, 'paid_at');
        $projectDates = Project::query(); $dates($projectDates, 'projects.created_at');
        $completed = ProjectActivity::query()->where('type', 'project_completed'); $dates($completed, 'project_activities.created_at');
        $userGrowth = $this->series($dates(User::query()->where('role', '!=', 'admin'), 'created_at'), 'created_at', $range['granularity'], 'count');
        // Query builders are mutable: the grouped series must never add its period
        // ordering/select state to the scalar recorded-payment KPI query.
        $paymentSeries = $this->series(clone $payment, 'paid_at', $range['granularity'], 'amount');
        $projectCreated = $this->series($projectDates, 'projects.created_at', $range['granularity'], 'count');
        $projectCompleted = $this->series($completed, 'project_activities.created_at', $range['granularity'], 'distinct_project');
        return [
            'range' => $range['key'],
            'summary' => [
                'total_users' => $users->count(), 'active_users' => (clone $users)->where('is_active', true)->count(),
                'verified_providers' => $this->eligibleIndependent()->where(fn($q)=>$q->where('independent_engineers.is_verified', true)->orWhere('independent_engineers.verification_status','approved'))->count() + EngineeringOffice::query()->where(fn($q)=>$q->where('is_verified', true)->orWhere('verification_status','approved'))->count(),
                'active_projects' => Project::query()->where('status', 'active')->count(), 'total_contracts' => Contract::count(), 'recorded_payment_volume' => (float) (clone $payment)->sum('amount'),
            ],
            'user_growth' => $userGrowth,
            'user_distribution' => [
                ['category' => 'Clients', 'count' => User::where('role','client')->count()],
                ['category' => 'Independent Engineers', 'count' => (clone $engineers)->whereNull('engineers.engineering_office_id')->count()],
                ['category' => 'Engineering Offices', 'count' => User::where('role','office')->count()],
                ['category' => 'Office Engineers', 'count' => (clone $engineers)->whereNotNull('engineers.engineering_office_id')->count()],
            ],
            'payment_volume' => $paymentSeries,
            'project_activity' => $this->mergeSeries($projectCreated, $projectCompleted),
            'provider_verification' => $this->verification(),
            'top_offices' => $this->ranking(EngineeringOffice::class, $range),
            'top_independent_engineers' => $this->ranking(IndependentEngineer::class, $range),
            'project_funnel' => [
                ['stage'=>'Project Requests','count'=>ProjectRequest::count()], ['stage'=>'Proposals','count'=>Quotation::where('status','submitted')->orWhere('status','accepted')->orWhere('status','rejected')->count()],
                ['stage'=>'Accepted Proposals','count'=>Quotation::where('status','accepted')->count()], ['stage'=>'Projects','count'=>Project::count()], ['stage'=>'Contracts','count'=>Contract::count()], ['stage'=>'Completed Projects','count'=>Project::where('status','completed')->count()],
            ],
            'provider_comparison' => ['engineering_offices'=>$this->providerTotals(EngineeringOffice::class, $range), 'independent_engineers'=>$this->providerTotals(IndependentEngineer::class, $range)],
        ];
    }

    private function series($query, string $column, string $granularity, string $value): array
    {
        $driver = DB::connection()->getDriverName();
        $format = $granularity === 'month' ? '%Y-%m' : '%Y-%m-%d';
        $period = $driver === 'sqlite' ? "strftime('{$format}', {$column})" : "DATE_FORMAT({$column}, '" . ($granularity === 'month' ? '%Y-%m' : '%Y-%m-%d') . "')";
        $aggregate = match ($value) { 'amount' => 'COALESCE(SUM(amount), 0)', 'distinct_project' => 'COUNT(DISTINCT project_id)', default => 'COUNT(*)' };
        return $query->selectRaw("{$period} as period, {$aggregate} as count")->groupBy('period')->orderBy('period')->get()->map(fn($r)=>['period'=>$r->period,'count'=>(float)$r->count])->all();
    }
    private function mergeSeries(array $created, array $completed): array { $all=[]; foreach($created as $p) $all[$p['period']]['created']=$p['count']; foreach($completed as $p) $all[$p['period']]['completed']=$p['count']; ksort($all); return array_map(fn($v,$k)=>['period'=>$k,'created'=>$v['created']??0,'completed'=>$v['completed']??0],$all,array_keys($all)); }
    private function verification(): array { $all=collect([$this->eligibleIndependent()->select('independent_engineers.verification_status','independent_engineers.is_verified')->get(), EngineeringOffice::query()->select('verification_status','is_verified')->get()])->flatten(1); return collect(['Verified','Awaiting Review','Not Submitted','Rejected'])->map(fn($label)=>['category'=>$label,'count'=>$all->filter(fn($p)=>match($label){'Verified'=>$p->is_verified || $p->verification_status==='approved','Awaiting Review'=>in_array($p->verification_status,['submitted','under_review'],true),'Rejected'=>$p->verification_status==='rejected',default=>in_array($p->verification_status,['not_submitted',null],true)})->count()])->all(); }
    private function ranking(string $type, array $range): array
    {
        $table = $type === EngineeringOffice::class ? 'engineering_offices' : 'independent_engineers';
        $name = $type === EngineeringOffice::class ? 'providers.name' : 'users.name';
        return DB::table('quotations')->join('contracts','contracts.quotation_id','=','quotations.id')->join('projects','projects.id','=','contracts.project_id')->join("{$table} as providers",'providers.id','=','quotations.proposer_id')->join('users','users.id','=','providers.user_id')->join('payments',function($j) use ($range) { $j->on('payments.contract_id','=','contracts.id')->where('payments.status','=','paid'); if ($range['start']) $j->whereBetween('payments.paid_at',[$range['start'],$range['end']]); else $j->where('payments.paid_at','<=',$range['end']); })->where('quotations.proposer_type',$type)->selectRaw("{$name} as name, COALESCE(SUM(payments.amount),0) as payment_volume, COUNT(DISTINCT contracts.id) as contracts, COUNT(DISTINCT projects.id) as projects, COUNT(DISTINCT CASE WHEN projects.status = 'completed' THEN projects.id END) as completed_projects, MAX(providers.is_verified) as is_verified, MAX(providers.verification_status) as verification_status")->groupBy('providers.id', $name)->orderByDesc('payment_volume')->orderBy($name)->get()->map(fn($r)=>['name'=>$r->name,'projects'=>(int)$r->projects,'completed_projects'=>(int)$r->completed_projects,'contracts'=>(int)$r->contracts,'recorded_payments'=>(float)$r->payment_volume,'verification_status'=>$r->is_verified || $r->verification_status==='approved' ? 'Verified' : ucfirst(str_replace('_',' ',$r->verification_status ?? 'not_submitted'))])->all();
    }
    private function providerTotals(string $type, array $range): array { $r=$this->ranking($type, $range); return ['providers'=>$type::count(),'projects'=>array_sum(array_column($r,'projects')),'contracts'=>array_sum(array_column($r,'contracts')),'recorded_payment_volume'=>array_sum(array_column($r,'recorded_payments'))]; }
    private function eligibleIndependent() { return IndependentEngineer::query()->leftJoin('engineers','engineers.user_id','=','independent_engineers.user_id')->whereNull('engineers.engineering_office_id'); }
}
