export type ClientDashboardMetrics = {
  total_projects: number;
  active_projects: number;
  pending_requests: number;
  proposals_received: number;
  active_contracts: number;
  open_support_tickets: number;
};

export type ClientDashboardProject = {
  id: number;
  title: string;
  category: string | null;
  status: string;
  progress: number;
  provider: string | null;
  deadline: string | null;
  next_milestone: { title: string; due_at: string | null } | null;
};

export type ClientDashboardRequest = {
  id: number;
  title: string;
  category: string | null;
  created_at: string | null;
  proposals_count: number;
  status: 'pending' | 'receiving_proposals' | 'accepted';
};

export type ClientDashboardContract = {
  id: number;
  reference: string;
  project: string | null;
  provider: string | null;
  status: string;
  created_at: string | null;
};

export type ClientDashboardActivity = {
  id: string;
  type: string;
  description: string;
  entity: string | null;
  created_at: string | null;
};

export type ClientDashboardUpcoming = {
  type: 'milestone' | 'deadline';
  title: string;
  project: string;
  date: string;
};

export type ClientDashboardPayload = {
  client: { user: { name: string; email: string } };
  metrics: ClientDashboardMetrics;
  active_projects: ClientDashboardProject[];
  requests: ClientDashboardRequest[];
  contracts_requiring_attention: ClientDashboardContract[];
  recent_activity: ClientDashboardActivity[];
  upcoming: ClientDashboardUpcoming[];
};
