import { Button, Modal } from '@/components/ui';

interface ConfirmationModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  onClose: () => void;
}

export const ConfirmationModal = ({ description, isOpen, onClose, title }: ConfirmationModalProps) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} description={description}>
      <div className="flex justify-end gap-3">
        <Button variant="outline" className="rounded-full border-slate-200 bg-white text-slate-700 hover:bg-slate-50" onClick={onClose}>Cancel</Button>
        <Button className="rounded-full bg-[#D4A63F] text-[#1E2A47] hover:bg-[#c08f2f]">Confirm</Button>
      </div>
    </Modal>
  );
};
