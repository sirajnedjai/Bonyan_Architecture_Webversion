import { officeApi, officeMutation } from './office-api';

export interface EngineerProjectAssignment {
  id: number;
  title: string;
  status: string;
  progress: number | null;
  deadline: string | null;
  assignment_role: string | null;
  assigned_at: string | null;
}

export interface OfficeEngineerDetail {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  specialization: string | null;
  status: string | null;
  is_available: boolean;
  member_since: string;
  active_projects_count: number;
  completed_projects_count: number;
  current_assignments_count: number;
  assigned_projects: EngineerProjectAssignment[];
}

export interface OfficeAssignableProject {
  id: number;
  title: string;
  status: string;
  ends_at: string | null;
  client?: { user?: { name?: string | null } | null } | null;
}

export const getOfficeEngineerDetail = (engineerId: number) =>
  officeApi<{ engineer: OfficeEngineerDetail }>(`/engineers/${engineerId}`);

export const assignOfficeEngineer = (projectId: number, engineerId: number, assignmentRole?: string) =>
  officeMutation<{ message: string }>(`/projects/${projectId}/engineers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ engineer_id: engineerId, assignment_role: assignmentRole || undefined }),
  });

export const unassignOfficeEngineer = (projectId: number, engineerId: number) =>
  officeMutation<{ message: string }>(`/projects/${projectId}/engineers/${engineerId}`, { method: 'DELETE' });

export const removeOfficeEngineerMembership = (engineerId: number) =>
  officeMutation<{ message: string }>(`/engineers/${engineerId}/membership`, { method: 'DELETE' });
