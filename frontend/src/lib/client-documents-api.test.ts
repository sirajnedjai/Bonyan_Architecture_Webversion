import { afterEach, describe, expect, it, vi } from 'vitest';
import { downloadClientDocument } from './client-documents-api';

describe('Client document API', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('uses the protected Client download endpoint, never an Office path', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('document', { status: 200, headers: { 'content-disposition': 'attachment; filename="plan.pdf"' } }));
    vi.stubGlobal('fetch', fetch);
    await downloadClientDocument(7);
    expect(fetch).toHaveBeenCalledWith('/api/client/documents/7/download', expect.objectContaining({ credentials: 'include' }));
    expect(String(fetch.mock.calls[0][0])).not.toContain('/api/office/');
  });
});
