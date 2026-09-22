import { ImagePlus, UploadCloud } from 'lucide-react';
import { Button, Modal } from '@/components/ui';

interface UploadAvatarModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const UploadAvatarModal = ({ isOpen, onClose }: UploadAvatarModalProps) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Upload profile picture" description="PNG, JPG, or JPEG up to 5 MB. Crop before saving.">
      <div className="space-y-4">
        <div className="flex flex-col items-center justify-center rounded-[24px] border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
          <div className="rounded-full bg-[#FFF8E8] p-4 text-[#D4A63F]">
            <UploadCloud className="h-8 w-8" />
          </div>
          <p className="mt-4 text-lg font-semibold text-[#1E2A47]">Drop your image here</p>
          <p className="mt-2 text-sm text-slate-500">Supports PNG, JPG, and JPEG formats up to 5 MB</p>
          <Button className="mt-5 rounded-full bg-[#D4A63F] text-[#1E2A47] hover:bg-[#c08f2f]">Choose Image</Button>
        </div>
        <div className="flex items-center justify-between rounded-[18px] border border-slate-200 bg-slate-50 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-[#EAF7EE] p-2 text-[#15803d]">
              <ImagePlus className="h-4 w-4" />
            </div>
            <div>
              <p className="font-semibold text-[#1E2A47]">Preview before upload</p>
              <p className="text-sm text-slate-500">Crop and align your portrait</p>
            </div>
          </div>
          <Button variant="outline" className="rounded-full border-slate-200 bg-white text-slate-700 hover:bg-slate-50">
            Preview
          </Button>
        </div>
      </div>
    </Modal>
  );
};
