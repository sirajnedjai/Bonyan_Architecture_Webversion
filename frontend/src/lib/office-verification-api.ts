import { officeApi, officeMutation } from '@/lib/office-api';

export type OfficeVerificationStatus = 'not_submitted' | 'submitted' | 'approved' | 'rejected';
export interface OfficeVerification { status: OfficeVerificationStatus; note: string | null; approved: boolean; }
export const getOfficeVerification = () => officeApi<{ verification: OfficeVerification }>('/verification');
export const submitOfficeVerification = (note: string) => officeMutation<{ verification: OfficeVerification }>('/verification', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ note }) });
