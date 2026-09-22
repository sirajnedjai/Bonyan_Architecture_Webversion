import { OfficeApiError } from './office-api';
import {
  independentApi,
  independentDownload,
  independentMutation,
} from './independent-engineer-api';
import type {
  IndependentDocument,
  IndependentDocumentDetailResponse,
  IndependentDocumentsParams,
  IndependentDocumentsResponse,
  IndependentDocumentUploadInput,
} from '@/types/independent-documents';

const suffix = (params: IndependentDocumentsParams = {}) => {
  const query = new URLSearchParams();
  if (params.search?.trim()) query.set('search', params.search.trim());
  if (params.category) query.set('category', params.category);
  if (params.project_id) query.set('project_id', String(params.project_id));
  if (params.archive_state) query.set('archive_state', params.archive_state);
  if (params.page && params.page > 1) query.set('page', String(params.page));
  return query.size ? `?${query}` : '';
};

export const getIndependentDocuments = (
  params: IndependentDocumentsParams = {},
) =>
  independentApi<IndependentDocumentsResponse>(`/documents${suffix(params)}`);

export const getIndependentDocument = (id: number) =>
  independentApi<IndependentDocumentDetailResponse>(`/documents/${id}`);

export const uploadIndependentDocument = ({
  file,
  category,
  project_id,
}: IndependentDocumentUploadInput) => {
  const body = new FormData();
  body.append('file', file);
  body.append('category', category);
  if (project_id) body.append('project_id', String(project_id));
  return independentMutation<IndependentDocumentDetailResponse>('/documents', {
    method: 'POST',
    body,
  });
};

export const archiveIndependentDocument = (id: number) =>
  independentMutation<IndependentDocumentDetailResponse>(
    `/documents/${id}/archive`,
    { method: 'PUT' },
  );

export const restoreIndependentDocument = (id: number) =>
  independentMutation<IndependentDocumentDetailResponse>(
    `/documents/${id}/unarchive`,
    { method: 'PUT' },
  );

export const deleteIndependentDocument = (id: number) =>
  independentMutation<{ message: string }>(`/documents/${id}`, {
    method: 'DELETE',
  });

const filenameFrom = (header: string | null) => {
  const filename = header?.match(/filename\*?=(?:UTF-8''|")?([^;"]+)/i)?.[1];
  return filename ? decodeURIComponent(filename.trim()) : null;
};

export const downloadIndependentDocument = async (id: number) => {
  const response = await independentDownload(`/documents/${id}/download`);
  if (!response.ok) {
    const contentType = response.headers.get('content-type') ?? '';
    const payload = contentType.includes('application/json')
      ? ((await response.json()) as { message?: string })
      : null;
    throw new OfficeApiError(
      payload?.message ?? 'Unable to download document.',
      response.status,
    );
  }

  return {
    blob: await response.blob(),
    filename: filenameFrom(response.headers.get('content-disposition')),
  };
};

export type { IndependentDocument };
