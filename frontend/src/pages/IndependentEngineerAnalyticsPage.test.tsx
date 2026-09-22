import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ analytics: vi.fn() }));
vi.mock('@/lib/independent-analytics-api', () => ({ getIndependentAnalytics: mocks.analytics }));
import { IndependentEngineerAnalyticsPage } from './IndependentEngineerAnalyticsPage';

const response = {
  overview: { total_projects: 12, active_projects: 4, completed_projects: 5, completion_rate: 41.67 },
  business: { submitted_proposals: 18, accepted_proposals: 6, proposal_success_rate: 50, total_clients: 5 },
  reputation: { average_rating: 4.75, ratings_count: 12 },
  financial: { contracted_value: '1500000.00', recorded_payments: '1000000.00', outstanding_amount: '500000.00' },
  currency: 'DZD',
  charts: {
    project_status: [{ status: 'draft' as const, count: 0 }, { status: 'pending' as const, count: 1 }, { status: 'active' as const, count: 4 }, { status: 'on_hold' as const, count: 0 }, { status: 'completed' as const, count: 5 }, { status: 'cancelled' as const, count: 3 }],
    proposal_outcomes: [{ status: 'submitted' as const, count: 18 }, { status: 'accepted' as const, count: 6 }, { status: 'rejected' as const, count: 6 }, { status: 'expired' as const, count: 2 }],
    monthly_recorded_payments: [{ month: '2026-04', label: 'Apr 2026', amount: '0.00' }, { month: '2026-05', label: 'May 2026', amount: '100.00' }, { month: '2026-06', label: 'Jun 2026', amount: '0.00' }, { month: '2026-07', label: 'Jul 2026', amount: '200.00' }, { month: '2026-08', label: 'Aug 2026', amount: '0.00' }, { month: '2026-09', label: 'Sep 2026', amount: '500.00' }],
  },
};

describe('IndependentEngineerAnalyticsPage', () => {
  afterEach(cleanup);
  beforeEach(() => { mocks.analytics.mockReset().mockResolvedValue(response); });

  it('renders typed aggregate sections, API-currency money, and all backend chart labels', async () => {
    render(<IndependentEngineerAnalyticsPage />);
    expect(await screen.findByRole('heading', { name: 'Analytics' })).toBeTruthy();
    expect(screen.getByText('Total Projects')).toBeTruthy();
    expect(screen.getByText('41.67%')).toBeTruthy();
    expect(screen.getByText('Submitted Proposals')).toBeTruthy();
    expect(screen.getByText('Average Rating')).toBeTruthy();
    expect(screen.getByText('1,500,000.00 DZD')).toBeTruthy();
    expect(screen.getByText('On Hold')).toBeTruthy();
    expect(screen.getAllByText('0 projects')).toHaveLength(2);
    expect(screen.getByText('Expired')).toBeTruthy();
    expect(screen.getByText('Apr 2026')).toBeTruthy();
    expect(screen.getAllByText('0.00 DZD')).toHaveLength(3);
    expect(screen.queryByText(/Revenue|Earnings|Income|On-time delivery|Average duration|Client growth|Available Requests|Forecast|AI insights/i)).toBeNull();
  });

  it('keeps the full page and chart labels for zero data', async () => {
    mocks.analytics.mockResolvedValue({ ...response, overview: { total_projects: 0, active_projects: 0, completed_projects: 0, completion_rate: 0 }, reputation: { average_rating: 0, ratings_count: 0 }, charts: { ...response.charts, project_status: response.charts.project_status.map((item) => ({ ...item, count: 0 })), proposal_outcomes: response.charts.proposal_outcomes.map((item) => ({ ...item, count: 0 })), monthly_recorded_payments: response.charts.monthly_recorded_payments.map((item) => ({ ...item, amount: '0.00' })) } });
    render(<IndependentEngineerAnalyticsPage />);
    expect(await screen.findByText('No ratings yet')).toBeTruthy();
    expect(screen.getByText('No project activity yet.')).toBeTruthy();
    expect(screen.getByText('No proposal outcomes yet.')).toBeTruthy();
    expect(screen.getByText('No recorded payments in the last 6 months.')).toBeTruthy();
    expect(screen.queryByText('No analytics yet.')).toBeNull();
  });

  it('uses a safe retryable error and preserves data on refresh failure', async () => {
    mocks.analytics.mockRejectedValueOnce(new Error('SQLSTATE sensitive detail')).mockResolvedValueOnce(response).mockRejectedValueOnce(new Error('payment reference secret'));
    render(<IndependentEngineerAnalyticsPage />);
    expect(await screen.findByText('Unable to load analytics.')).toBeTruthy();
    expect(screen.queryByText(/SQLSTATE/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await screen.findByText('Total Projects');
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    await waitFor(() => expect(mocks.analytics).toHaveBeenCalledTimes(3));
    expect(screen.getByText('Total Projects')).toBeTruthy();
    expect(screen.getByText('Unable to load analytics.')).toBeTruthy();
  });
});
