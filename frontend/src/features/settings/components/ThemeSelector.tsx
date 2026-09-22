interface ThemeSelectorProps {
  title: string;
  description: string;
  selected?: boolean;
}

export const ThemeSelector = ({ description, selected = false, title }: ThemeSelectorProps) => {
  return (
    <div className={`rounded-[20px] border p-4 transition ${selected ? 'border-[#D4A63F] bg-[#FFF8E8]' : 'border-slate-200 bg-white'}`}>
      <div className="flex items-center justify-between">
        <div>
          <h4 className="font-semibold text-[#1E2A47]">{title}</h4>
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        </div>
        <div className={`h-4 w-4 rounded-full ${selected ? 'bg-[#D4A63F]' : 'bg-slate-300'}`} />
      </div>
    </div>
  );
};
