import { ClientApiError, clientApi, clientDownload } from './client-api';

export type ClientDocument = {
  id: number;
  name: string;
  mime_type: string | null;
  size: number;
  created_at: string | null;
  project: { id: number; title: string } | null;
};

export type ClientDocumentPage = {
  documents: { data: ClientDocument[]; current_page: number; last_page: number; per_page: number; total: number };
};

export const listClientDocuments = () => clientApi<ClientDocumentPage>('/documents');
export const getClientDocument = (id: string) => clientApi<{ document: ClientDocument }>(`/documents/${encodeURIComponent(id)}`);

const filenameFrom = (header: string | null) => {
  const filename = header?.match(/filename\*?=(?:UTF-8''|")?([^;"]+)/i)?.[1];
  return filename ? decodeURIComponent(filename.trim()) : null;
};

export const downloadClientDocument = async (id: number) => {
  const response = await clientDownload(`/documents/${id}/download`);
  if (!response.ok) {
    const contentType = response.headers.get('content-type') ?? '';
    const payload = contentType.includes('application/json') ? await response.json() as { message?: string } : null;
    throw new ClientApiError(payload?.message ?? 'Unable to download document.', response.status);
  }

  return { blob: await response.blob(), filename: filenameFrom(response.headers.get('content-disposition')) };
};
