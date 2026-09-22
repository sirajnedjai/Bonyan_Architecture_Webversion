import { officeApi, officeMutation } from './office-api';
import type { Pagination } from './office-projects-api';

export const officeDocumentCategories = [
  'blueprint',
  'technical',
  'financial',
  'contract',
  'general',
] as const;

export type OfficeDocumentCategory = (typeof officeDocumentCategories)[number];
export type OfficeDocumentArchiveState = 'active' | 'archived' | 'all';

export type OfficeDocumentProject = { id: number; title: string };
export type OfficeDocumentUploader = { name: string };
export type OfficeDocument = {
  id: number;
  name: string;
  category: OfficeDocumentCategory;
  mime_type: string;
  size: number;
  archived: boolean;
  archived_at: string | null;
  uploaded_at: string | null;
  project: OfficeDocumentProject | null;
  uploader: OfficeDocumentUploader | null;
};

export type OfficeDocumentFilters = {
  search?: string;
  category?: OfficeDocumentCategory;
  project_id?: number;
  archive_state?: OfficeDocumentArchiveState;
  page?: number;
};

export type OfficeDocumentUploadInput = {
  file: File;
  category: OfficeDocumentCategory;
  project_id?: number;
};

const queryFor = (params: OfficeDocumentFilters) => {
  const query = new URLSearchParams();
  if (params.search?.trim()) query.set('search', params.search.trim());
  if (params.category) query.set('category', params.category);
  if (params.project_id) query.set('project_id', String(params.project_id));
  if (params.archive_state) query.set('archive_state', params.archive_state);
  if (params.page && params.page > 1) query.set('page', String(params.page));
  return query.size ? `?${query}` : '';
};

export const listOfficeDocuments = (params: OfficeDocumentFilters = {}) =>
  officeApi<{ documents: Pagination<OfficeDocument> }>(
    `/documents${queryFor(params)}`,
  );

export const getOfficeDocument = (id: number) =>
  officeApi<{ document: OfficeDocument }>(`/documents/${id}`);

export const uploadOfficeDocument = ({
  file,
  category,
  project_id,
}: OfficeDocumentUploadInput) => {
  const body = new FormData();
  body.append('file', file);
  body.append('category', category);
  if (project_id) body.append('project_id', String(project_id));
  return officeMutation<{ document: OfficeDocument }>('/documents', {
    method: 'POST',
    body,
  });
};

export const archiveOfficeDocument = (id: number) =>
  officeMutation<{ document: OfficeDocument }>(`/documents/${id}/archive`, {
    method: 'PUT',
  });

export const unarchiveOfficeDocument = (id: number) =>
  officeMutation<{ document: OfficeDocument }>(`/documents/${id}/unarchive`, {
    method: 'PUT',
  });

export const deleteOfficeDocument = (id: number) =>
  officeMutation<{ message: string }>(`/documents/${id}`, { method: 'DELETE' });

export const downloadOfficeDocument = (id: number) =>
  `/api/office/documents/${id}/download`;
