import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OfficeApiError } from '@/lib/office-api';

const api = vi.hoisted(() => ({ profile: vi.fn(), options: vi.fn(), update: vi.fn() }));
vi.mock('@/lib/independent-profile-api', () => ({ getIndependentProfile: api.profile, getIndependentProfileOptions: api.options, updateIndependentProfile: api.update }));

import { IndependentEngineerProfilePage } from './IndependentEngineerProfilePage';

const profile = { account: { name: 'Amina Engineer' }, professional: { headline: 'Structural Engineer', bio: 'Safe biography', specialization: { id: 3, name: 'Structural Engineering' }, location: 'Algiers', availability: 'available' as const, years_of_experience: 5 }, verification: { status: 'approved', verified: true, can_submit_proposals: true }, rating: { average: 4.5, count: 2 } };
const options = { categories: [{ id: 3, name: 'Structural Engineering' }, { id: 4, name: 'Civil Engineering' }], availability: ['available', 'limited', 'busy', 'unavailable'] as const };
const renderPage = () => render(<MemoryRouter><IndependentEngineerProfilePage /></MemoryRouter>);

describe('IndependentEngineerProfilePage', () => {
  beforeEach(() => { api.profile.mockReset().mockResolvedValue(profile); api.options.mockReset().mockResolvedValue(options); api.update.mockReset(); });

  it('renders the safe professional identity, status, rating, and portfolio shortcut', async () => {
    renderPage();
    expect(await screen.findByText('Amina Engineer')).not.toBeNull();
    expect(screen.getByDisplayValue('Structural Engineer')).not.toBeNull();
    expect(screen.getByDisplayValue('Algiers')).not.toBeNull();
    expect(screen.getByDisplayValue('5')).not.toBeNull();
    expect(screen.getAllByText('Verified Engineer')).toHaveLength(2);
    expect(screen.getByText('2 ratings received')).not.toBeNull();
    expect(screen.getByRole('link', { name: /manage portfolio/i }).getAttribute('href')).toBe('/engineer/independent/portfolio');
    expect(screen.queryByText(/email/i)).toBeNull();
    expect(screen.queryByText(/hourly rate/i)).toBeNull();
    expect(screen.queryByText(/verification note/i)).toBeNull();
  });

  it('keeps Save Changes disabled until valid supported data changes, then saves only the change', async () => {
    api.update.mockResolvedValue({ ...profile, account: { name: 'Amina Updated' } });
    renderPage();
    const save = await screen.findByRole('button', { name: 'Save Changes' });
    expect(save.hasAttribute('disabled')).toBe(true);
    fireEvent.change(screen.getByLabelText('Full Name'), { target: { value: 'Amina Updated' } });
    expect(save.hasAttribute('disabled')).toBe(false);
    fireEvent.click(save);
    await waitFor(() => expect(api.update).toHaveBeenCalledWith({ name: 'Amina Updated' }));
    expect(await screen.findByText('Professional profile updated successfully.')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Save Changes' }).hasAttribute('disabled')).toBe(true);
  });

  it('prevents a blank name and exposes only backend category options', async () => {
    renderPage();
    await screen.findByDisplayValue('Structural Engineer');
    fireEvent.change(screen.getByLabelText('Full Name'), { target: { value: '   ' } });
    expect(screen.getByText('Full Name is required.')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Save Changes' }).hasAttribute('disabled')).toBe(true);
    const specialization = screen.getByLabelText('Specialization') as HTMLSelectElement;
    expect(Array.from(specialization.options).map((option) => option.text)).toContain('Civil Engineering');
    expect(screen.queryByRole('textbox', { name: 'Specialization' })).toBeNull();
  });

  it('handles zero ratings, unverified capability, and options failure without a broken CTA', async () => {
    api.profile.mockResolvedValueOnce({ ...profile, verification: { status: 'not_submitted', verified: false, can_submit_proposals: false }, rating: { average: 0, count: 0 } });
    api.options.mockRejectedValueOnce(new Error('network'));
    renderPage();
    expect(await screen.findByText('No ratings yet')).not.toBeNull();
    expect(screen.getByText('Proposal submission is unavailable until verification requirements are completed.')).not.toBeNull();
    expect(screen.queryByText(/complete verification/i)).toBeNull();
    expect(screen.getByText('Unable to load specialization options.')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Retry specialization options' })).not.toBeNull();
  });

  it('maps safe 422 field errors without exposing backend details', async () => {
    api.update.mockRejectedValueOnce(new OfficeApiError('SQL details must not reach the screen', 422, { headline: ['Use a clearer title.'] }));
    renderPage();
    await screen.findByDisplayValue('Structural Engineer');
    fireEvent.change(screen.getByLabelText('Professional Title'), { target: { value: 'New title' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(await screen.findByText('Use a clearer title.')).not.toBeNull();
    expect(screen.getByText('Unable to update professional profile.')).not.toBeNull();
    expect(screen.queryByText('SQL details must not reach the screen')).toBeNull();
  });

  it('uses structured loading', () => {
    api.profile.mockImplementationOnce(() => new Promise(() => {}));
    api.options.mockImplementationOnce(() => new Promise(() => {}));
    renderPage();
    expect(screen.getByLabelText('Loading professional profile')).not.toBeNull();
  });
});
