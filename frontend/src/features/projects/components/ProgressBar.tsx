interface ProgressBarProps {
  value: number;
  label?: string;
}

export const ProgressBar = ({ value, label }: ProgressBarProps) => {
  return (
    <div>
      {label ? (
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="font-medium text-slate-600">{label}</span>
          <span className="font-semibold text-[#1E2A47]">{value}%</span>
        </div>
      ) : null}
      <div className="h-2 rounded-full bg-slate-100">
        <div className="h-2 rounded-full bg-[#D4A63F] transition-all duration-500" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
};
