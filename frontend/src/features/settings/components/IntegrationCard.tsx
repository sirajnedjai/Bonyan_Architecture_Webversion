interface IntegrationCardProps {
  name: string;
  status: 'Connected' | 'Not Connected';
}

export const IntegrationCard = ({ name, status }: IntegrationCardProps) => {
  return (
    <div className="flex items-center justify-between rounded-[20px] border border-slate-200 bg-white px-4 py-4">
      <div>
        <p className="font-semibold text-[#1E2A47]">{name}</p>
        <p className={`mt-1 text-sm ${status === 'Connected' ? 'text-emerald-600' : 'text-slate-500'}`}>{status}</p>
      </div>
      <button className="rounded-full bg-[#FFF8E8] px-3 py-2 text-sm font-semibold text-[#D4A63F]">Connect</button>
    </div>
  );
};
