import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ get: vi.fn(), save: vi.fn() }));
vi.mock('@/lib/office-project-requests-api', async (importOriginal) => ({ ...(await importOriginal<typeof import('@/lib/office-project-requests-api')>()), getOfficeProjectRequestProposal: api.get, saveOfficeProjectRequestProposal: api.save }));
import { OfficeProposalEditorPage } from './OfficeProposalEditorPage';

const editor = { currency: 'DZD', request: { id: 7, title: 'Clinic design', description: 'Safe request detail.', budget: '1000.00', target_execution_date: null, request_state: 'available', client: { name: 'Client' }, outcome: 'pending', project: null, contract: null }, proposal: null, can_edit: true, engineers: [{ engineer_id: 4, name: 'Office Engineer', specialization: 'Civil', availability: true }] };
const renderPage = () => render(<MemoryRouter initialEntries={['/office/project-requests/7/proposal']}><Routes><Route path="/office/project-requests/:id/proposal" element={<OfficeProposalEditorPage />}/><Route path="/office/project-requests/:id" element={<p>Request detail</p>}/></Routes></MemoryRouter>);
describe('OfficeProposalEditorPage', () => {
  beforeEach(() => { api.get.mockReset().mockResolvedValue(editor); api.save.mockReset().mockResolvedValue({ proposal: {} }); });
  it('renders a dedicated typed form using the canonical engineer DTO', async () => { renderPage(); expect(screen.getByRole('status')).not.toBeNull(); expect(await screen.findByRole('heading', { name: 'Create Proposal' })).not.toBeNull(); expect(screen.getByText('Office Engineer')).not.toBeNull(); expect(screen.queryByText('full_name')).toBeNull(); });
  it('validates and submits the canonical proposal payload once', async () => { renderPage(); await screen.findByRole('heading', { name: 'Create Proposal' }); fireEvent.click(screen.getByRole('button', { name: 'Submit Proposal' })); expect(api.save).not.toHaveBeenCalled(); fireEvent.change(screen.getByLabelText('Proposed Amount'), { target: { value: '1200' } }); fireEvent.change(screen.getByLabelText('Estimated Delivery Duration (days)'), { target: { value: '12' } }); fireEvent.click(screen.getByText('Office Engineer')); fireEvent.click(screen.getByRole('button', { name: 'Submit Proposal' })); expect(api.save).toHaveBeenCalledWith(7, expect.objectContaining({ amount: '1200', timeline_days: '12', engineer_ids: [4], submit: true })); });
});
