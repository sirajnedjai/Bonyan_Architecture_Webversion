interface ToggleSwitchProps {
  enabled: boolean;
  label: string;
  description: string;
}

export const ToggleSwitch = ({ description, enabled, label }: ToggleSwitchProps) => {
  return (
    <div className="flex items-center justify-between rounded-[18px] border border-slate-200 bg-slate-50 px-4 py-3">
      <div>
        <p className="font-medium text-[#1E2A47]">{label}</p>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>
      <button className={`relative h-7 w-12 rounded-full transition ${enabled ? 'bg-[#D4A63F]' : 'bg-slate-300'}`}>
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${enabled ? 'left-6' : 'left-1'}`} />
      </button>
    </div>
  );
};
