import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ServicesPage } from './ServicesPage';
import { HomePage } from './HomePage';
import { ProjectsPage } from './ProjectsPage';
import { ExecutionServicesPage } from './ExecutionServicesPage';
afterEach(()=>{cleanup();vi.unstubAllGlobals()});
describe('public website data',()=>{
 it('renders public directory totals without fabricated fallback counts',async()=>{vi.stubGlobal('fetch',vi.fn().mockResolvedValueOnce({ok:true,json:async()=>({total:1})}).mockResolvedValueOnce({ok:true,json:async()=>({total:0})}));render(<MemoryRouter><HomePage/></MemoryRouter>);expect(await screen.findByText('1')).toBeTruthy();expect(screen.getByText('0')).toBeTruthy();expect(screen.queryByText('500+')).toBeNull()});
 it('links real directory results to public profiles without duplicating cards',async()=>{const provider={id:17,name:'Real Office',title:null,description:null,location:null,image:null,logo:null,verified:true,rating:null,specializations:[]};vi.stubGlobal('fetch',vi.fn().mockResolvedValueOnce({ok:true,json:async()=>({total:1,results:{data:[provider]}})}).mockResolvedValueOnce({ok:true,json:async()=>({total:0,results:{data:[]}})}));render(<MemoryRouter><HomePage/></MemoryRouter>);expect(await screen.findByText('Real Office')).toBeTruthy();expect(screen.getAllByText('Real Office')).toHaveLength(1);expect(screen.getByRole('link',{name:'View profile'}).getAttribute('href')).toBe('/engineering-offices/17');expect(screen.queryByText('Discover Independent Engineers')).toBeNull()});
 it('renders database service categories and filters by name',async()=>{vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,json:async()=>({categories:[{id:1,name:'Structural',description:'Real service'}]})}));render(<MemoryRouter><ServicesPage/></MemoryRouter>);expect(await screen.findByRole('heading',{name:'Structural'})).toBeTruthy();fireEvent.change(screen.getByLabelText('Search service categories'),{target:{value:'nomatch'}});expect(screen.getByText('No categories match your search.')).toBeTruthy()});
 it('shows an error instead of fictional services',async()=>{vi.stubGlobal('fetch',vi.fn().mockRejectedValue(Error()));render(<MemoryRouter><ServicesPage/></MemoryRouter>);expect(await screen.findByRole('alert')).toBeTruthy();expect(screen.getByText('Retry')).toBeTruthy()});
 it('keeps private projects out and describes execution as planned',()=>{render(<MemoryRouter><ProjectsPage/><ExecutionServicesPage/></MemoryRouter>);expect(screen.getByText('Public platform projects are not available yet.')).toBeTruthy();expect(screen.getByText('Coming soon')).toBeTruthy();expect(screen.queryByText('Riverfront District Expansion')).toBeNull();expect(screen.queryByText('32 scheduled today')).toBeNull()});
});
