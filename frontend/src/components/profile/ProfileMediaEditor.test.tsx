import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ProfileMediaEditor } from './ProfileMediaEditor';
const { mutate }=vi.hoisted(()=>({mutate:vi.fn()}));
vi.mock('@/lib/office-api',()=>({officeMutation:mutate}));
vi.mock('@/lib/independent-engineer-api',()=>({independentMutation:mutate}));
afterEach(()=>{cleanup();vi.clearAllMocks();vi.unstubAllGlobals()});
describe('profile media editor',()=>{
 it('previews and uploads the selected file',async()=>{vi.stubGlobal('URL',{createObjectURL:()=> 'blob:test',revokeObjectURL:vi.fn()});mutate.mockResolvedValue({});const reload=vi.fn();render(<ProfileMediaEditor kind="office" media={{photo:null,cover:null}} onChange={reload}/>);const file=new File(['image'],'logo.png',{type:'image/png'});fireEvent.change(screen.getByLabelText('Select office logo'),{target:{files:[file]}});expect(screen.getByAltText('Office logo preview').getAttribute('src')).toBe('blob:test');fireEvent.click(screen.getByText('Save image'));await waitFor(()=>expect(reload).toHaveBeenCalled());expect(mutate.mock.calls[0][0]).toBe('/profile/media/photo')});
 it('confirms removal before calling the API',async()=>{mutate.mockResolvedValue({});render(<ProfileMediaEditor kind="engineer" media={{photo:'/api/image',cover:null}} onChange={()=>{}}/>);fireEvent.click(screen.getByText('Remove image'));expect(mutate).not.toHaveBeenCalled();fireEvent.click(screen.getByText('Confirm removal'));await waitFor(()=>expect(mutate).toHaveBeenCalledWith('/profile/media/photo',{method:'DELETE'}))});
});
