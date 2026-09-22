import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ClientDocumentDetailPage, ClientDocumentsPage } from './ClientDocumentsPage';
import { ClientLayout } from '@/layouts/ClientLayout';

const mocks = vi.hoisted(() => ({ list: vi.fn(), detail: vi.fn(), download: vi.fn() }));
vi.mock('@/lib/client-documents-api', () => ({ listClientDocuments: mocks.list, getClientDocument: mocks.detail, downloadClientDocument: mocks.download }));
vi.mock('@/lib/client-api', () => ({ ClientApiError: class ClientApiError extends Error { constructor(message: string, public status?: number) { super(message); } } }));
vi.mock('@/context/auth-context', () => ({ useAuth: () => ({ logout: vi.fn() }) }));

const document = (overrides = {}) => ({ id: 7, name: 'structural-plan.pdf', mime_type: 'application/pdf', size: 2048, created_at: '2026-09-10T00:00:00Z', project: { id: 2, title: 'Villa Structure' }, ...overrides });
const list = (data = [document()]) => ({ documents: { data, current_page: 1, last_page: 1, per_page: 20, total: data.length } });

describe('Client documents workspace', () => {
  beforeEach(() => { mocks.list.mockReset(); mocks.detail.mockReset(); mocks.download.mockReset(); });
  afterEach(cleanup);

  it('renders a real loading collection, safe document metadata, and a detail link', async () => {
    mocks.list.mockResolvedValue(list());
    render(<MemoryRouter><ClientDocumentsPage /></MemoryRouter>);
    expect(screen.getByLabelText('Loading documents')).toBeTruthy();
    expect(await screen.findByText('structural-plan.pdf')).toBeTruthy();
    expect(screen.getByText('Villa Structure')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'View document' }).getAttribute('href')).toBe('/client/documents/7');
    expect(screen.queryByText(/storage\/|attachments\//i)).toBeNull();
  });

  it('renders empty and retryable safe error states', async () => {
    mocks.list.mockResolvedValueOnce(list([]));
    const { unmount } = render(<MemoryRouter><ClientDocumentsPage /></MemoryRouter>);
    expect(await screen.findByText('No documents available yet')).toBeTruthy();
    unmount();
    mocks.list.mockRejectedValueOnce(new Error('database path')).mockResolvedValueOnce(list());
    render(<MemoryRouter><ClientDocumentsPage /></MemoryRouter>);
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.queryByText(/database path/i)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('structural-plan.pdf')).toBeTruthy();
  });

  it('loads document detail and downloads only through the secure client helper', async () => {
    mocks.detail.mockResolvedValue({ document: document() });
    mocks.download.mockResolvedValue({ blob: new Blob(['secure']), filename: 'structural-plan.pdf' });
    const createObjectURL = vi.fn(() => 'blob:secure'); const revokeObjectURL = vi.fn(); const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });
    render(<MemoryRouter initialEntries={['/client/documents/7']}><Routes><Route path="/client/documents/:documentId" element={<ClientDocumentDetailPage />} /></Routes></MemoryRouter>);
    expect(await screen.findByRole('button', { name: 'Download document' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Download document' }));
    await waitFor(() => expect(mocks.download).toHaveBeenCalledWith(7));
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals(); click.mockRestore();
  });

  it('handles unavailable details and download failures without exposing raw server errors', async () => {
    mocks.detail.mockRejectedValue({ status: 404, message: 'storage/private/client-b.pdf' });
    render(<MemoryRouter initialEntries={['/client/documents/99']}><Routes><Route path="/client/documents/:documentId" element={<ClientDocumentDetailPage />} /></Routes></MemoryRouter>);
    expect(await screen.findByText('Unable to load this document. Please try again.')).toBeTruthy();
    expect(screen.queryByText(/storage\/private/i)).toBeNull();

    cleanup(); mocks.detail.mockResolvedValue({ document: document() }); mocks.download.mockRejectedValue(new Error('SQL failure'));
    render(<MemoryRouter initialEntries={['/client/documents/7']}><Routes><Route path="/client/documents/:documentId" element={<ClientDocumentDetailPage />} /></Routes></MemoryRouter>);
    fireEvent.click(await screen.findByRole('button', { name: 'Download document' }));
    expect(await screen.findByText('Unable to download this document. Please try again.')).toBeTruthy();
    expect(screen.queryByText(/SQL failure/i)).toBeNull();
  });

  it('exposes Documents through the Client workspace navigation', () => {
    render(<MemoryRouter initialEntries={['/client/documents']}><Routes><Route element={<ClientLayout />}><Route path="/client/documents" element={<p>Document content</p>} /></Route></Routes></MemoryRouter>);
    expect(screen.getByRole('link', { name: 'Documents' }).getAttribute('href')).toBe('/client/documents');
  });
});
