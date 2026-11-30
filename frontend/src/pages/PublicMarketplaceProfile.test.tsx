import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { PublicMarketplaceProfile } from './PublicMarketplaceProfile';
afterEach(()=>{cleanup();vi.unstubAllGlobals()});
const show=(type:'offices'|'engineers')=>render(<MemoryRouter initialEntries={[`/${type}/7`]}><Routes><Route path="/:type/:id" element={<PublicMarketplaceProfile type={type}/>}/></Routes></MemoryRouter>);
describe('public profiles',()=>{
 it('renders public engineer data, accurate status and portfolio',async()=>{vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,json:async()=>({results:{data:[{id:7,name:'Engineer',title:null,description:null,image:null,logo:null,location:null,verified:false,verification_status:'pending',specializations:['Structures'],rating:null,projects:0,engineers:null,experience:null,availability:null,portfolio:[{title:'Public work',description:null,project_type:null,location:null,completed_at:null}]}]}})}));show('engineers');expect(await screen.findByText('Verification Pending')).toBeTruthy();expect(screen.getByText('Public work')).toBeTruthy();expect(screen.getByText('Not rated yet')).toBeTruthy();expect(screen.getByText(/has not yet completed/)).toBeTruthy();expect(screen.queryByText('Request a service')).toBeNull()});
 it('handles unavailable profiles',async()=>{vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:false,status:404}));show('offices');expect(await screen.findByText('Profile unavailable')).toBeTruthy()});
 it('offers a retry after an API failure',async()=>{vi.stubGlobal('fetch',vi.fn().mockRejectedValue(Error()));show('engineers');expect(await screen.findByRole('alert')).toBeTruthy();expect(screen.getByText('Retry')).toBeTruthy()});
});
