import { officeApi } from './office-api';

export type OfficeAnalyticsOverview = {
  total_projects: number;
  active_projects: number;
  completed_projects: number;
  completion_rate: number;
};

export type OfficeAnalyticsBusiness = {
  submitted_quotations: number;
  accepted_quotations: number;
  quotation_acceptance_rate: number;
  unique_clients: number;
};

export type OfficeAnalyticsTeam = {
  total_engineers: number;
  available_engineers: number;
  engineers_with_active_assignments: number;
  active_assignments: number;
};

export type OfficeAnalyticsFinancial = {
  contracted_value: string;
  recorded_payments: string;
  outstanding_amount: string;
};

export type ProjectStatusDatum = { status: 'draft' | 'pending' | 'active' | 'on_hold' | 'completed' | 'cancelled'; count: number };
export type MonthlyPaymentDatum = { month: string; label: string; amount: string };
export type QuotationOutcomeDatum = { status: 'submitted' | 'accepted' | 'rejected' | 'expired'; count: number };
export type EngineerWorkloadDatum = { engineer_id: number; name: string; active_assignments: number };

export type OfficeAnalyticsResponse = {
  currency: string;
  overview: OfficeAnalyticsOverview;
  business: OfficeAnalyticsBusiness;
  team: OfficeAnalyticsTeam;
  financial: OfficeAnalyticsFinancial;
  charts: {
    project_status: ProjectStatusDatum[];
    monthly_recorded_payments: MonthlyPaymentDatum[];
    quotation_outcomes: QuotationOutcomeDatum[];
    engineer_workload: EngineerWorkloadDatum[];
  };
};

export const getOfficeAnalytics = () => officeApi<OfficeAnalyticsResponse>('/analytics');
