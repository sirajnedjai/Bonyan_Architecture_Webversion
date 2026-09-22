export type IndependentAnalyticsOverview = { total_projects: number; active_projects: number; completed_projects: number; completion_rate: number };
export type IndependentAnalyticsBusiness = { submitted_proposals: number; accepted_proposals: number; proposal_success_rate: number; total_clients: number };
export type IndependentAnalyticsReputation = { average_rating: number; ratings_count: number };
export type IndependentAnalyticsFinancial = { contracted_value: string; recorded_payments: string; outstanding_amount: string };
export type IndependentProjectStatusChartItem = { status: 'draft' | 'pending' | 'active' | 'on_hold' | 'completed' | 'cancelled'; count: number };
export type IndependentProposalOutcomeChartItem = { status: 'submitted' | 'accepted' | 'rejected' | 'expired'; count: number };
export type IndependentMonthlyPaymentChartItem = { month: string; label: string; amount: string };
export type IndependentAnalyticsResponse = {
  overview: IndependentAnalyticsOverview;
  business: IndependentAnalyticsBusiness;
  reputation: IndependentAnalyticsReputation;
  financial: IndependentAnalyticsFinancial;
  currency: string;
  charts: { project_status: IndependentProjectStatusChartItem[]; proposal_outcomes: IndependentProposalOutcomeChartItem[]; monthly_recorded_payments: IndependentMonthlyPaymentChartItem[] };
};
