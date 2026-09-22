import { engineerApi, engineerMutation } from './office-engineer-api';

export type OfficeEngineerProjectContext = { id: number; title: string };
export type OfficeEngineerCalendarEvent = { id: number; title: string; description: string | null; type: string | null; starts_at: string | null; ends_at: string | null; project: OfficeEngineerProjectContext | null };
export type OfficeEngineerCalendarItem = { id: number; title: string; status: string; due_at: string | null; project: OfficeEngineerProjectContext | null };
export type OfficeEngineerConversation = { id: number; title: string; participants: string[]; last_message: { body_preview: string; sent_at: string | null } | null; last_activity_at: string | null };
export type OfficeEngineerMessage = { id: number; body: string; sent_at: string | null; mine: boolean; sender_name: string | null };
export type OfficeEngineerProfile = { name: string; phone: string | null; location: string | null; specialization: string | null; bio: string | null; office: { name: string } | null; workspace: 'office' };
export type OfficeEngineerSettings = { locale: string | null; timezone: string | null; date_format: string | null; currency: 'DZD' };
export type OfficeEngineerSession = { device: string | null; ip_address: string | null; last_activity: string | null };
type Page<T> = { data: T[] };

export const getOfficeEngineerCalendar = () => engineerApi<{ events: Page<OfficeEngineerCalendarEvent>; tasks: OfficeEngineerCalendarItem[]; milestones: OfficeEngineerCalendarItem[] }>('/calendar');
export const getOfficeEngineerConversations = () => engineerApi<{ conversations: Page<OfficeEngineerConversation> }>('/messages');
export const getOfficeEngineerConversation = (id: number) => engineerApi<{ conversation: { id: number; title: string; participants: string[] }; messages: Page<OfficeEngineerMessage> }>(`/messages/${id}`);
export const sendOfficeEngineerMessage = (id: number, body: string) => engineerMutation<{ message: OfficeEngineerMessage }>(`/messages/${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ body }) });
export const getOfficeEngineerProfile = () => engineerApi<{ profile: OfficeEngineerProfile }>('/profile');
export const updateOfficeEngineerProfile = (profile: Pick<OfficeEngineerProfile, 'name' | 'phone' | 'location' | 'specialization' | 'bio'>) => engineerMutation<{ profile: OfficeEngineerProfile }>('/profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(profile) });
export const getOfficeEngineerSettings = () => engineerApi<{ settings: OfficeEngineerSettings }>('/settings');
export const updateOfficeEngineerSettings = (settings: Pick<OfficeEngineerSettings, 'locale' | 'timezone' | 'date_format'>) => engineerMutation<{ settings: OfficeEngineerSettings }>('/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(settings) });
export const getOfficeEngineerSecurity = () => engineerApi<{ sessions: OfficeEngineerSession[] }>('/security');
export const updateOfficeEngineerPassword = (values: { current_password: string; password: string; password_confirmation: string }) => engineerMutation<{ message: string }>('/security/password', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values) });
