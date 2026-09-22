import { Button, Modal } from '@/components/ui';

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ChangePasswordModal = ({ isOpen, onClose }: ChangePasswordModalProps) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Change password" description="Protect your account with a stronger password.">
      <div className="space-y-4">
        <div className="rounded-[18px] border border-slate-200 bg-slate-50 p-4">
          <label className="text-sm font-semibold text-[#1E2A47]">Current Password</label>
          <input type="password" className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" />
        </div>
        <div className="rounded-[18px] border border-slate-200 bg-slate-50 p-4">
          <label className="text-sm font-semibold text-[#1E2A47]">New Password</label>
          <input type="password" className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" />
        </div>
        <div className="flex justify-end gap-3">
          <Button variant="outline" className="rounded-full border-slate-200 bg-white text-slate-700 hover:bg-slate-50" onClick={onClose}>Cancel</Button>
          <Button className="rounded-full bg-[#D4A63F] text-[#1E2A47] hover:bg-[#c08f2f]">Update Password</Button>
        </div>
      </div>
    </Modal>
  );
};
