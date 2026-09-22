import { Button } from '@/components/ui';

export const SaveChangesBar = () => {
  return (
    <div className="sticky bottom-4 flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-slate-200 bg-white/90 p-4 shadow-lg backdrop-blur">
      <div>
        <p className="font-semibold text-[#1E2A47]">Unsaved changes</p>
        <p className="text-sm text-slate-500">Your workspace preferences have pending updates.</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button variant="outline" className="rounded-full border-slate-200 bg-white text-slate-700 hover:bg-slate-50">Reset Defaults</Button>
        <Button className="rounded-full bg-[#D4A63F] text-[#1E2A47] hover:bg-[#c08f2f]">Save Changes</Button>
      </div>
    </div>
  );
};
