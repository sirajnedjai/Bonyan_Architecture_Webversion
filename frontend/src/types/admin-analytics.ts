export type AdminAnalyticsRange = '7d' | '30d' | '90d' | 'year' | 'all';
export interface AdminAnalyticsSummary { total_users:number; active_users:number; verified_providers:number; active_projects:number; total_contracts:number; recorded_payment_volume:number; }
export interface AdminAnalyticsPoint { period:string; count:number; }
export interface AdminProjectActivityPoint { period:string; created:number; completed:number; }
export interface AdminDistribution { category:string; count:number; }
export interface AdminRanking { name:string; projects:number; completed_projects:number; contracts:number; recorded_payments:number; verification_status:string; }
export interface AdminProviderComparison { providers:number; projects:number; contracts:number; recorded_payment_volume:number; }
export interface AdminAnalyticsOverview { range:AdminAnalyticsRange; summary:AdminAnalyticsSummary; user_growth:AdminAnalyticsPoint[]; user_distribution:AdminDistribution[]; payment_volume:AdminAnalyticsPoint[]; project_activity:AdminProjectActivityPoint[]; provider_verification:AdminDistribution[]; top_offices:AdminRanking[]; top_independent_engineers:AdminRanking[]; project_funnel:Array<{stage:string;count:number}>; provider_comparison:{engineering_offices:AdminProviderComparison;independent_engineers:AdminProviderComparison}; }
