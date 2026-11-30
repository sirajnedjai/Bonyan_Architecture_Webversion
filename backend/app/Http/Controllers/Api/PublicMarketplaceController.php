<?php

namespace App\Http\Controllers\Api;

use App\Enums\ProjectStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\EngineeringOffice;
use App\Models\IndependentEngineer;
use Illuminate\Http\Request;

class PublicMarketplaceController extends Controller
{
    public function index(Request $request, string $type, ?int $id = null)
    {
        abort_unless(in_array($type, ['offices', 'engineers'], true), 404);
        $office = $type === 'offices';
        $base = $office
            ? EngineeringOffice::query()->where('is_verified', true)->whereHas('user', fn ($q) => $q->where('is_active', true))
            : IndependentEngineer::query()->where('status', 'active')->whereHas('user', fn ($q) => $q->where('role', UserRole::Engineer)->where('is_active', true)->whereHas('engineerProfile', fn ($p) => $p->whereNull('engineering_office_id')));
        $count = (clone $base)->count();
        $cityExpression = $office ? 'COALESCE(hq_city, city)' : 'COALESCE(location, city)';
        $cities = (clone $base)->selectRaw("$cityExpression as marketplace_city")->distinct()->pluck('marketplace_city')->filter()->sort()->values();
        $specializations = $office
            ? \App\Models\OfficeSpecialization::query()->whereHas('office', fn ($q) => $q->whereIn('id', (clone $base)->select('id')))->distinct()->pluck('label')->sort()->values()
            : \App\Models\Category::query()->whereIn('id', (clone $base)->whereNotNull('category_id')->select('category_id'))->pluck('name')->sort()->values();
        if ($id !== null) $base->whereKey($id);
        $query = (clone $base)->with($office ? ['specializations', 'category'] : ['user:id,name,location,avatar_path', 'category'])->withCount('ratings')->withAvg('ratings', 'score')->withCount(['quotations as completed_projects_count' => fn ($q) => $q->whereHas('contract.project', fn ($p) => $p->where('status', ProjectStatus::Completed))]);
        if ($office) $query->withCount(['engineers as engineers_count' => fn ($q) => $q]);
        if ($term = $request->query('search')) {
            $query->where(function ($q) use ($term, $office) {
                if ($office) $q->where('name', 'like', "%{$term}%")->orWhereHas('specializations', fn ($s) => $s->where('label', 'like', "%{$term}%"));
                else $q->whereHas('user', fn ($u) => $u->where('name', 'like', "%{$term}%"))->orWhereHas('category', fn ($c) => $c->where('name', 'like', "%{$term}%"));
            });
        }
        if ($city = $request->query('city')) $query->whereRaw("$cityExpression = ?", [$city]);
        if ($specialization = $request->query('specialization')) $query->whereHas($office ? 'specializations' : 'category', fn ($q) => $q->where($office ? 'label' : 'name', $specialization));
        if ($rating = $request->query('rating')) $query->whereHas('ratings', fn ($q) => $q->selectRaw('rateable_id')->groupBy('rateable_id')->havingRaw('AVG(score) >= ?', [(float) $rating]));
        $sort = $request->query('sort');
        if ($sort === 'rating') $query->orderByDesc('ratings_avg_score');
        elseif ($sort === 'projects') $query->orderByDesc('completed_projects_count');
        elseif ($sort === 'engineers' && $office) $query->orderByDesc('engineers_count');
        elseif ($sort === 'experience' && ! $office) $query->orderByDesc('years_of_experience');
        else $query->latest();
        $results = $query->orderByDesc('id')->paginate(9)->through(function ($item) use ($office, $id) {
            return [
                'id' => $item->id, 'name' => $office ? $item->name : $item->user->name,
                'image' => $this->mediaUrl($office ? $item->cover_image_path : $item->user->avatar_path, $office ? 'office' : 'engineer', $item->id, $office ? 'cover' : 'photo'),
                'cover' => $office ? null : $this->mediaUrl($item->cover_image_path, 'engineer', $item->id, 'cover'),
                'logo' => $office ? $this->mediaUrl($item->logo_path, 'office', $item->id, 'photo') : null,
                'description' => $office ? $item->description : $item->bio,
                'title' => $item->headline, 'location' => $office ? ($item->hq_city ?? $item->city) : ($item->location ?? $item->city ?? $item->user->location),
                'specializations' => $office ? $item->specializations->pluck('label')->values() : ($item->category ? [$item->category->name] : []),
                'verified' => $office ? $item->is_verified : ($item->is_verified || $item->verification_status === 'approved'),
                'verification_status' => $office ? null : (($item->is_verified || $item->verification_status === 'approved') ? 'verified' : (in_array($item->verification_status, ['submitted', 'under_review'], true) ? 'pending' : 'not_verified')),
                'portfolio' => (!$office && $id !== null) ? $item->portfolios()->where('is_public', true)->get(['title', 'description', 'project_type', 'location', 'completed_at']) : [],
                'rating' => $item->ratings_avg_score === null ? null : round((float) $item->ratings_avg_score, 1),
                'projects' => $item->completed_projects_count, 'engineers' => $office ? $item->engineers_count : null,
                'experience' => $office ? $item->years_active : $item->years_of_experience,
                'availability' => $office ? null : $item->availability,
            ];
        });
        if ($id !== null && $results->isEmpty()) abort(404);
        return response()->json(['results' => $results, 'total' => $count, 'cities' => $cities, 'specializations' => $specializations]);
    }
    private function mediaUrl(?string $path, string $kind, int $id, string $slot): ?string
    {
        return \App\Services\ProfileMediaPath::exists($path) ? '/api/profile-media/'.$kind.'/'.$id.'/'.$slot.'?v='.sha1($path) : null;
    }
}
