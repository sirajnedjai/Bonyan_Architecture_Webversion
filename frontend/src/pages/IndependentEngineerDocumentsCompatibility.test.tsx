import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IndependentCollection } from './IndependentEngineerPages';

const response = (body: unknown) =>
  new Response(JSON.stringify(body), {
    headers: { 'Content-Type': 'application/json' },
  });

const envelope = (page: number) => ({
  documents: {
    data: [
      {
        id: page,
        name: page === 1 ? 'structural-plan.pdf' : 'closeout.pdf',
        category: 'technical',
        mime_type: 'application/pdf',
        size: 20480,
        archived: false,
        archived_at: null,
        uploaded_at: '2026-09-11T10:00:00+00:00',
        project: null,
      },
    ],
    current_page: page,
    last_page: 2,
    per_page: 20,
    total: 21,
  },
});

describe('Independent Documents compatibility', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('uses the safe document resource and paginator without rendering storage internals', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(response(envelope(1)))
      .mockResolvedValueOnce(response(envelope(2)));
    render(
      <MemoryRouter>
        <IndependentCollection kind="documents" title="Documents" />
      </MemoryRouter>,
    );

    expect(await screen.findByText('structural-plan.pdf')).not.toBeNull();
    expect(screen.queryByText('attachments/private-plan.pdf')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() =>
      expect(
        fetchMock.mock.calls.some(([url]) =>
          String(url).includes('/api/engineer/independent/documents?page=2'),
        ),
      ).toBe(true),
    );
    expect(await screen.findByText('closeout.pdf')).not.toBeNull();
  });

  it('keeps the truthful empty and safe error states', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      response({
        documents: {
          data: [],
          current_page: 1,
          last_page: 1,
          per_page: 20,
          total: 0,
        },
      }),
    );
    render(
      <MemoryRouter>
        <IndependentCollection kind="documents" title="Documents" />
      </MemoryRouter>,
    );
    expect(await screen.findByText('No documents uploaded yet.')).not.toBeNull();

    vi.restoreAllMocks();
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Storage path leaked'));
    render(
      <MemoryRouter>
        <IndependentCollection kind="documents" title="Documents" />
      </MemoryRouter>,
    );
    expect(await screen.findByText('Unable to load documents.')).not.toBeNull();
    expect(screen.queryByText('Storage path leaked')).toBeNull();
  });
});
