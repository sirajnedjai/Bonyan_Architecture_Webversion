<?php
namespace Tests\Feature;
use App\Services\AdminAnalyticsRangeResolver;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;
final class AdminAnalyticsRangeResolverTest extends TestCase {
    protected function tearDown(): void { CarbonImmutable::setTestNow(); parent::tearDown(); }
    public function test_ranges_have_exact_boundaries_and_grouping(): void { CarbonImmutable::setTestNow('2026-09-22 14:35:12'); $resolver=app(AdminAnalyticsRangeResolver::class); foreach ([['7d','2026-09-16 00:00:00','day'],['30d','2026-08-24 00:00:00','day'],['90d','2026-06-25 00:00:00','day'],['year','2026-01-01 00:00:00','month'],['all',null,'month']] as [$range,$start,$group]) { $result=$resolver->resolve(Request::create('/', 'GET', ['range'=>$range])); $this->assertSame($range,$result['key']); $this->assertSame($start,$result['start']?->format('Y-m-d H:i:s')); $this->assertSame('2026-09-22 23:59:59',$result['end']->format('Y-m-d H:i:s')); $this->assertSame($group,$result['granularity']); } }
    public function test_invalid_range_throws_safe_validation_exception(): void { $this->expectException(ValidationException::class); app(AdminAnalyticsRangeResolver::class)->resolve(Request::create('/', 'GET', ['range'=>'bad'])); }
}
