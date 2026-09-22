import { afterEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ api: vi.fn(), mutation: vi.fn() }));
vi.mock('./client-api', () => ({ clientApi: mocks.api, clientMutation: mocks.mutation }));
import { readClientNotification } from './client-notifications-api';

describe('Client notification API', () => {
  afterEach(() => { mocks.api.mockReset(); mocks.mutation.mockReset(); });

  it('uses the Client notification read endpoint, never an Office prefix', () => {
    readClientNotification(9);
    expect(mocks.mutation).toHaveBeenCalledWith('/notifications/9/read', { method: 'PUT' });
    expect(String(mocks.mutation.mock.calls[0][0])).not.toContain('/office/');
  });
});
