import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ analytics: vi.fn() }));

vi.mock('@/lib/office-analytics-api', async () => {
  const actual = await vi.importActual<typeof import('@/lib/office-analytics-api')>('@/lib/office-analytics-api');
  return { ...actual, getOfficeAnalytics: mocks.analytics };
});

import { OfficeAnalyticsPage } from './OfficeAnalyticsPage';

const response = {
  overview: { total_projects: 12, active_projects: 5, completed_projects: 4, completion_rate: 33.33 },
  business: { submitted_quotations: 8, accepted_quotations: 4, quotation_acceptance_rate: 57.14, unique_clients: 6 },
  team: { total_engineers: 5, available_engineers: 2, engineers_with_active_assignments: 4, active_assignments: 7 },
  financial: { contracted_value: '1500000.00', recorded_payments: '1000000.00', outstanding_amount: '500000.00' },
  charts: {
    project_status: [
      { status: 'draft' as const, count: 0 }, { status: 'pending' as const, count: 1 }, { status: 'active' as const, count: 5 },
      { status: 'on_hold' as const, count: 0 }, { status: 'completed' as const, count: 4 }, { status: 'cancelled' as const, count: 2 },
    ],
    monthly_recorded_payments: [
      { month: '2026-04', label: 'Apr 2026', amount: '0.00' }, { month: '2026-05', label: 'May 2026', amount: '100000.00' },
      { month: '2026-06', label: 'Jun 2026', amount: '0.00' }, { month: '2026-07', label: 'Jul 2026', amount: '250000.00' },
      { month: '2026-08', label: 'Aug 2026', amount: '0.00' }, { month: '2026-09', label: 'Sep 2026', amount: '500000.00' },
    ],
    quotation_outcomes: [
      { status: 'submitted' as const, count: 2 }, { status: 'accepted' as const, count: 4 },
      { status: 'rejected' as const, count: 1 }, { status: 'expired' as const, count: 1 },
    ],
    engineer_workload: [
      { engineer_id: 12, name: 'Amine Engineer', active_assignments: 2 },
      { engineer_id: 13, name: 'Sara Engineer', active_assignments: 0 },
    ],
  },
};

describe('OfficeAnalyticsPage', () => {
  afterEach(cleanup);

  beforeEach(() => {
    mocks.analytics.mockReset().mockResolvedValue(response);
  });

  it('renders all overview, business, team, and financial metrics from the typed API response', async () => {
    render(<OfficeAnalyticsPage />);

    expect(await screen.findByText('Total Projects')).toBeTruthy();
    expect(screen.getByText('33.33%')).toBeTruthy();
    expect(screen.getByText('Submitted Quotations')).toBeTruthy();
    expect(screen.getByText('57.14%')).toBeTruthy();
    expect(screen.getByText('Available Engineers')).toBeTruthy();
    expect(screen.getByText('1,500,000.00 DZD')).toBeTruthy();
    expect(screen.getByText('1,000,000.00 DZD')).toBeTruthy();
    expect(screen.getByText('500,000.00 DZD')).toBeTruthy();
  });

  it('renders status, payment, quotation, and workload chart labels including zero-assignment engineers', async () => {
    render(<OfficeAnalyticsPage />);

    expect(await screen.findByText('Project Status Distribution')).toBeTruthy();
    expect(screen.getByText('On Hold')).toBeTruthy();
    expect(screen.getByText('Recorded Payments — Last 6 Months')).toBeTruthy();
    expect(screen.getByText('Apr')).toBeTruthy();
    expect(screen.getByText('Quotation Outcomes')).toBeTruthy();
    expect(screen.getByText('Amine Engineer')).toBeTruthy();
    expect(screen.getByText('Sara Engineer')).toBeTruthy();
    expect(screen.getByText('0 active assignments')).toBeTruthy();
  });

  it('shows honest empty states when chart data is unavailable', async () => {
    mocks.analytics.mockResolvedValue({
      ...response,
      overview: { ...response.overview, total_projects: 0 },
      team: { ...response.team, total_engineers: 0 },
      charts: {
        ...response.charts,
        project_status: response.charts.project_status.map((item) => ({ ...item, count: 0 })),
        monthly_recorded_payments: response.charts.monthly_recorded_payments.map((item) => ({ ...item, amount: '0.00' })),
        quotation_outcomes: response.charts.quotation_outcomes.map((item) => ({ ...item, count: 0 })),
        engineer_workload: [],
      },
    });
    render(<OfficeAnalyticsPage />);

    expect(await screen.findByText('No project data yet')).toBeTruthy();
    expect(screen.getByText('No payment activity yet')).toBeTruthy();
    expect(screen.getByText('No quotation outcome data yet')).toBeTruthy();
    expect(screen.getByText('No team workload data yet')).toBeTruthy();
  });

  it('shows a safe retryable error without exposing backend details', async () => {
    mocks.analytics.mockRejectedValueOnce(new Error('SQLSTATE[42S22]: unknown column projects.start_date')).mockResolvedValueOnce(response);
    render(<OfficeAnalyticsPage />);

    expect(await screen.findByText('Unable to load Analytics')).toBeTruthy();
    expect(screen.queryByText(/SQLSTATE/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(mocks.analytics).toHaveBeenCalledTimes(2));
    expect(await screen.findByText('Total Projects')).toBeTruthy();
  });

  it('refreshes the complete analytics response once from the dedicated action', async () => {
    render(<OfficeAnalyticsPage />);
    await screen.findByText('Total Projects');
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    await waitFor(() => expect(mocks.analytics).toHaveBeenCalledTimes(2));
  });
});
