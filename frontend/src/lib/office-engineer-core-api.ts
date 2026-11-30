import { engineerApi, engineerMutation } from './office-engineer-api';

export type OfficeEngineerProject = { id: number; title: string; description?: string | null; status: string; progress: number; starts_at: string | null; ends_at: string | null; client: { name: string } | null; assignment_role: string | null; tasks_count: number; documents_count: number; next_milestone: OfficeEngineerMilestone | null; can_update_progress: boolean; can_upload_documents: boolean };
export type OfficeEngineerMilestone = { id: number; title: string; description: string | null; status: string; progress: number; due_at: string | null; project: { id: number; title: string } | null; can_update: boolean };
export type OfficeEngineerProjectDetail = OfficeEngineerProject & { description: string | null; tasks: OfficeEngineerTask[]; milestones: OfficeEngineerMilestone[]; can_manage_milestones: boolean };
export type OfficeEngineerTask = { id: number; title: string; description: string | null; status: string; priority: string | null; progress: number; due_at: string | null; completed_at: string | null; project: { id: number; title: string } | null; is_assigned_to_me: boolean; can_update: boolean; allowed_statuses: string[] };
export type OfficeEngineerDocument = { id: number; name: string; category: string | null; mime_type: string | null; size: number | null; created_at: string | null; project: { id: number; title: string } | null; uploaded_by: { name: string } | null; download_available: boolean };
export type OfficeEngineerNotification = { id: number; type: string; title: string; body: string | null; read_at: string | null; created_at: string | null };
export type Page<T> = { data: T[] };
export type OfficeEngineerDashboardDTO = { assigned_projects_count: number; projects: OfficeEngineerProject[]; tasks: OfficeEngineerTask[]; overdue_tasks: number; milestones: OfficeEngineerMilestone[]; documents: OfficeEngineerDocument[]; unread_messages: number; notifications: OfficeEngineerNotification[] };

export const getOfficeEngineerDashboard = () => engineerApi<OfficeEngineerDashboardDTO>('/dashboard');
export const listOfficeEngineerProjects = () => engineerApi<{ projects: Page<OfficeEngineerProject> }>('/projects');
export const getOfficeEngineerProject = (id: number) => engineerApi<{ project: OfficeEngineerProjectDetail }>(`/projects/${id}`);
export const updateOfficeEngineerProgress = (id: number, progress: number, note?: string) => engineerMutation<{ project: OfficeEngineerProjectDetail }>(`/projects/${id}/progress`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ progress, note: note || undefined }) });
export const listOfficeEngineerTasks = () => engineerApi<{ tasks: Page<OfficeEngineerTask> }>('/tasks');
export const getOfficeEngineerTask = (id: number) => engineerApi<{ task: OfficeEngineerTask }>(`/tasks/${id}`);
export const updateOfficeEngineerTask = (id: number, input: Pick<OfficeEngineerTask, 'status' | 'progress'>) => engineerMutation<{ task: OfficeEngineerTask }>(`/tasks/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
export const listOfficeEngineerDocuments = () => engineerApi<{ documents: Page<OfficeEngineerDocument>; can_upload_documents: boolean; projects: OfficeEngineerProject[] }>('/documents');
export const getOfficeEngineerDocument = (id: number) => engineerApi<{ document: OfficeEngineerDocument }>(`/documents/${id}`);
export const uploadOfficeEngineerDocument = (input: FormData) => engineerMutation<{ document: OfficeEngineerDocument }>('/documents', { method: 'POST', body: input });
export const listOfficeEngineerNotifications = () => engineerApi<{ notifications: Page<OfficeEngineerNotification> }>('/notifications');
export const readOfficeEngineerNotification = (id: number) => engineerMutation<{ notification: OfficeEngineerNotification }>(`/notifications/${id}/read`, { method: 'PUT' });
