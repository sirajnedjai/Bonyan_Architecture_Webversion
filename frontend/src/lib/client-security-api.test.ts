import { afterEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ api: vi.fn() }));
vi.mock('./client-api', () => ({ clientApi: mocks.api }));
import { getClientSecurity } from './client-security-api';

describe('Client security API', () => {
  afterEach(() => mocks.api.mockReset());
  it('uses the Client security endpoint, never an Office or Engineer prefix', () => {
    getClientSecurity();
    expect(mocks.api).toHaveBeenCalledWith('/security');
    expect(String(mocks.api.mock.calls[0][0])).not.toMatch(/office|engineer/);
  });
});
