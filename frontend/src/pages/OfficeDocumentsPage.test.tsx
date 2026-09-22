import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { OfficeApiError } from '@/lib/office-api';
import type { OfficeDocument } from '@/lib/office-documents-api';

const mocks = vi.hoisted(() => ({
  list: vi.fn(),
  detail: vi.fn(),
  upload: vi.fn(),
  archive: vi.fn(),
  restore: vi.fn(),
  remove: vi.fn(),
  projects: vi.fn(),
}));
vi.mock('@/lib/office-documents-api', async () => {
  const actual = await vi.importActual<
    typeof import('@/lib/office-documents-api')
  >('@/lib/office-documents-api');
  return {
    ...actual,
    listOfficeDocuments: mocks.list,
    getOfficeDocument: mocks.detail,
    uploadOfficeDocument: mocks.upload,
    archiveOfficeDocument: mocks.archive,
    unarchiveOfficeDocument: mocks.restore,
    deleteOfficeDocument: mocks.remove,
  };
});
vi.mock('@/lib/office-projects-api', async () => {
  const actual = await vi.importActual<
    typeof import('@/lib/office-projects-api')
  >('@/lib/office-projects-api');
  return { ...actual, listOfficeProjects: mocks.projects };
});
import { OfficeDocumentsPage } from './OfficeDocumentsPage';

const document: OfficeDocument = {
  id: 1,
  name: 'plans.pdf',
  category: 'blueprint' as const,
  mime_type: 'application/pdf',
  size: 1048576,
  archived: false,
  archived_at: null,
  uploaded_at: '2026-09-03T10:00:00+00:00',
  project: { id: 5, title: 'Office Tower Design' },
  uploader: { name: 'Office Admin' },
};
const archivedDocument: OfficeDocument = {
  ...document,
  id: 2,
  name: 'archive.pdf',
  archived: true,
  archived_at: '2026-09-02T10:00:00+00:00',
  project: null,
};
const response = (data = [document]) => ({
  documents: { data, current_page: 1, last_page: 2, per_page: 20, total: 21 },
});
const projects = {
  projects: {
    data: [
      {
        id: 5,
        title: 'Office Tower Design',
        status: 'completed',
        progress: 100,
        starts_at: null,
        ends_at: null,
        updated_at: null,
        client: null,
        category: null,
        assigned_engineers_count: 0,
        contract: null,
        financial: null,
      },
    ],
    current_page: 1,
    last_page: 1,
    per_page: 12,
    total: 1,
  },
};
const renderPage = (entry = '/office/documents') =>
  render(
    <MemoryRouter initialEntries={[entry]}>
      <OfficeDocumentsPage />
    </MemoryRouter>,
  );

describe('OfficeDocumentsPage', () => {
  beforeEach(() => {
    mocks.list.mockReset().mockResolvedValue(response());
    mocks.detail.mockReset().mockResolvedValue({ document });
    mocks.upload.mockReset().mockResolvedValue({ document });
    mocks.archive
      .mockReset()
      .mockResolvedValue({ document: { ...document, archived: true } });
    mocks.restore.mockReset().mockResolvedValue({ document });
    mocks.remove
      .mockReset()
      .mockResolvedValue({ message: 'Document deleted.' });
    mocks.projects.mockReset().mockResolvedValue(projects);
  });
  afterEach(cleanup);

  it('loads safe document data, filters through the backend, and initializes a project deep link', async () => {
    renderPage('/office/documents?project_id=5');
    expect(await screen.findAllByText('plans.pdf')).toHaveLength(2);
    expect(screen.getAllByText(/1 MB/)).toHaveLength(2);
    expect(screen.getByText('Office Admin')).toBeTruthy();
    await waitFor(() =>
      expect(mocks.list).toHaveBeenCalledWith(
        expect.objectContaining({ archive_state: 'active', project_id: 5 }),
      ),
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Archived' }));
    await waitFor(() =>
      expect(mocks.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ archive_state: 'archived', project_id: 5 }),
      ),
    );
    fireEvent.change(screen.getByLabelText('Category filter'), {
      target: { value: 'blueprint' },
    });
    fireEvent.change(screen.getByLabelText('Search documents'), {
      target: { value: 'tower' },
    });
    await waitFor(() =>
      expect(mocks.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ category: 'blueprint', search: 'tower' }),
      ),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() =>
      expect(mocks.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 2 }),
      ),
    );
  });

  it('distinguishes global, filtered, and archived empty states without raw errors', async () => {
    mocks.list.mockResolvedValueOnce(response([]));
    renderPage();
    expect(await screen.findByText('No active documents yet')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Archived' }));
    await waitFor(() =>
      expect(screen.getByText('No archived documents')).toBeTruthy(),
    );
    mocks.list.mockRejectedValueOnce(
      new OfficeApiError('SQLSTATE sensitive', 500),
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Active' }));
    expect(await screen.findByText('Unable to load documents.')).toBeTruthy();
    expect(screen.queryByText('SQLSTATE sensitive')).toBeNull();
  });

  it('uploads project-linked and office-wide documents with no server-controlled fields', async () => {
    renderPage();
    await screen.findAllByText('plans.pdf');
    fireEvent.click(screen.getByRole('button', { name: 'Upload Document' }));
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Upload Document' })[1],
    );
    expect(
      await screen.findByText('Choose a document to upload.'),
    ).toBeTruthy();
    const file = new File(['plan'], 'plan.pdf', { type: 'application/pdf' });
    fireEvent.change(screen.getByLabelText('File'), {
      target: { files: [file] },
    });
    fireEvent.change(screen.getByLabelText('Category'), {
      target: { value: 'contract' },
    });
    fireEvent.change(screen.getByLabelText('Project'), {
      target: { value: '5' },
    });
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Upload Document' })[1],
    );
    await waitFor(() =>
      expect(mocks.upload).toHaveBeenCalledWith({
        file,
        category: 'contract',
        project_id: 5,
      }),
    );
    expect(JSON.stringify(mocks.upload.mock.calls[0][0])).not.toContain(
      'uploaded_by',
    );
  });

  it('loads details, uses authorized downloads, confirms archive/delete, and handles restore conflict safely', async () => {
    renderPage();
    await screen.findAllByText('plans.pdf');
    fireEvent.click(screen.getAllByRole('button', { name: 'Details' })[0]);
    expect(await screen.findByText('Document Details')).toBeTruthy();
    expect(
      screen.getByRole('link', { name: /Open Project/ }).getAttribute('href'),
    ).toBe('/office/projects/5');
    expect(
      screen.getAllByRole('link', { name: 'Download' })[0].getAttribute('href'),
    ).toBe('/api/office/documents/1/download');
    fireEvent.click(screen.getAllByRole('button', { name: 'Archive' })[0]);
    expect(
      await screen.findByText(/removed from the active Documents list/),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(mocks.archive).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByRole('button', { name: 'Archive' })[0]);
    fireEvent.click(
      within(screen.getAllByRole('dialog').at(-1)!).getByRole('button', {
        name: 'Archive',
      }),
    );
    await waitFor(() => expect(mocks.archive).toHaveBeenCalledWith(1));
    mocks.list.mockResolvedValue(response([archivedDocument]));
    fireEvent.click(screen.getByRole('tab', { name: 'Archived' }));
    await screen.findAllByText('archive.pdf');
    fireEvent.click(screen.getAllByRole('button', { name: 'Restore' })[0]);
    fireEvent.click(
      within(screen.getAllByRole('dialog').at(-1)!).getByRole('button', {
        name: 'Restore',
      }),
    );
    await waitFor(() => expect(mocks.restore).toHaveBeenCalledWith(2));
    mocks.restore.mockRejectedValueOnce(new OfficeApiError('missing', 409));
    fireEvent.click(screen.getAllByRole('button', { name: 'Restore' })[0]);
    fireEvent.click(
      within(screen.getAllByRole('dialog').at(-1)!).getByRole('button', {
        name: 'Restore',
      }),
    );
    expect(await screen.findByText(/stored file is missing/)).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: 'Delete' })[0]);
    expect(await screen.findByText(/permanently removed/)).toBeTruthy();
    fireEvent.click(
      within(screen.getAllByRole('dialog').at(-1)!).getByRole('button', {
        name: 'Delete Document',
      }),
    );
    await waitFor(() => expect(mocks.remove).toHaveBeenCalledWith(2));
  });
});
