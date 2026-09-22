import { BellRing, MessageSquareText, Mail, Smartphone, ShieldCheck, Sparkles } from 'lucide-react';

interface ToggleOption {
  label: string;
  description: string;
  enabled: boolean;
}

interface NotificationSettingsProps {
  toggles: ToggleOption[];
}

export const NotificationSettings = ({ toggles }: NotificationSettingsProps) => {
  return (
    <section className="rounded-[30px] border border-slate-200 bg-white p-6 shadow-[0_24px_70px_-36px_rgba(15,23,42,0.16)]">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#D4A63F]">Notifications</p>
          <h2 className="mt-2 text-2xl font-semibold text-[#1E2A47]">Preferences</h2>
        </div>
      </div>
      <div className="space-y-3">
        {toggles.map((toggle) => (
          <div key={toggle.label} className="flex items-center justify-between gap-4 rounded-[20px] border border-slate-200 bg-slate-50 px-4 py-4">
            <div className="flex items-start gap-3">
              <div className="rounded-2xl bg-[#FFF8E8] p-2 text-[#D4A63F]">
                {toggle.label.includes('Email') ? <Mail className="h-4 w-4" /> : null}
                {toggle.label.includes('SMS') ? <Smartphone className="h-4 w-4" /> : null}
                {toggle.label.includes('Project') || toggle.label.includes('Payment') ? <BellRing className="h-4 w-4" /> : null}
                {toggle.label.includes('Messages') ? <MessageSquareText className="h-4 w-4" /> : null}
                {toggle.label.includes('System') ? <ShieldCheck className="h-4 w-4" /> : null}
                {toggle.label.includes('Marketing') ? <Sparkles className="h-4 w-4" /> : null}
              </div>
              <div>
                <p className="font-semibold text-[#1E2A47]">{toggle.label}</p>
                <p className="mt-1 text-sm text-slate-500">{toggle.description}</p>
              </div>
            </div>
            <button className={`relative h-7 w-12 rounded-full transition ${toggle.enabled ? 'bg-[#D4A63F]' : 'bg-slate-300'}`}>
              <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${toggle.enabled ? 'left-6' : 'left-1'}`} />
            </button>
          </div>
        ))}
      </div>
    </section>
  );
};
