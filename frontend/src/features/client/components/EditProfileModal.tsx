import { Button, Modal } from '@/components/ui';

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const EditProfileModal = ({ isOpen, onClose }: EditProfileModalProps) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Edit profile" description="Update your basic client information.">
      <div className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-[18px] border border-slate-200 bg-slate-50 p-4">
            <label className="text-sm font-semibold text-[#1E2A47]">Full Name</label>
            <input className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" defaultValue="Amina Al-Sayed" />
          </div>
          <div className="rounded-[18px] border border-slate-200 bg-slate-50 p-4">
            <label className="text-sm font-semibold text-[#1E2A47]">Email</label>
            <input className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" defaultValue="amina@bonyan.com" />
          </div>
        </div>
        <div className="rounded-[18px] border border-slate-200 bg-slate-50 p-4">
          <label className="text-sm font-semibold text-[#1E2A47]">Address</label>
          <textarea className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" rows={3} defaultValue="Sheikh Zayed Road, Dubai, UAE" />
        </div>
        <div className="flex justify-end gap-3">
          <Button variant="outline" className="rounded-full border-slate-200 bg-white text-slate-700 hover:bg-slate-50" onClick={onClose}>Cancel</Button>
          <Button className="rounded-full bg-[#D4A63F] text-[#1E2A47] hover:bg-[#c08f2f]">Save Changes</Button>
        </div>
      </div>
    </Modal>
  );
};
