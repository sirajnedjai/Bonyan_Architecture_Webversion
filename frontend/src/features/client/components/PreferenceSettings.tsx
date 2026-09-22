import { MonitorSmartphone, CalendarRange, DollarSign, Clock3, Languages } from 'lucide-react';

interface PreferenceOption {
  label: string;
  value: string;
  icon: 'language' | 'theme' | 'timezone' | 'date' | 'currency';
}

interface PreferenceSettingsProps {
  options: PreferenceOption[];
}

const iconMap = {
  language: Languages,
  theme: MonitorSmartphone,
  timezone: Clock3,
  date: CalendarRange,
  currency: DollarSign,
};

export const PreferenceSettings = ({ options }: PreferenceSettingsProps) => {
  return (
    <section className="rounded-[30px] border border-slate-200 bg-white p-6 shadow-[0_24px_70px_-36px_rgba(15,23,42,0.16)]">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#D4A63F]">Account Preferences</p>
          <h2 className="mt-2 text-2xl font-semibold text-[#1E2A47]">Your experience</h2>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {options.map((option) => {
          const Icon = iconMap[option.icon];
          return (
            <div key={option.label} className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-[#FFF8E8] p-2 text-[#D4A63F]">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-semibold text-[#1E2A47]">{option.label}</p>
                  <p className="mt-1 text-sm text-slate-500">{option.value}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
