import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { PublicMarketplace } from './PublicMarketplace';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
describe('public engineer discovery', () => {
 it('shows an unverified profile without a request action and links to its public profile', async () => {
  const fetchMock = vi.fn().mockResolvedValue({ok:true,json:async()=>({total:1,cities:[],specializations:[],results:{data:[{id:7,name:'Test Engineer',image:null,logo:null,title:null,description:null,location:null,specializations:[],verified:false,verification_status:'not_verified',rating:null,projects:0,engineers:null,experience:null,availability:null}],total:1,current_page:1,last_page:1}})}); vi.stubGlobal('fetch',fetchMock);
  render(<MemoryRouter><PublicMarketplace type="engineers"/></MemoryRouter>);
  expect(await screen.findByText('Not Verified')).toBeTruthy(); expect(screen.getByText('Not rated yet')).toBeTruthy(); expect(screen.getByText("This engineer has not yet completed BONYAN's verification process.")).toBeTruthy(); expect(screen.getByRole('link',{name:'View Profile'}).getAttribute('href')).toBe('/independent-engineers/7'); expect(screen.queryByText('Request Project')).toBeNull();
  expect(fetchMock.mock.calls[0][0]).toContain('search=&specialization=&city=&rating=');
 });
 it('offers retry on failure and distinguishes empty results', async () => {
  const fetchMock=vi.fn().mockRejectedValueOnce(Error()).mockResolvedValue({ok:true,json:async()=>({total:0,cities:[],specializations:[],results:{data:[],total:0,current_page:1,last_page:1}})});vi.stubGlobal('fetch',fetchMock);
  render(<MemoryRouter><PublicMarketplace type="engineers"/></MemoryRouter>); fireEvent.click(await screen.findByText('Retry')); await waitFor(()=>expect(screen.getByText(/No independent engineers available/)).toBeTruthy());
 });
});
