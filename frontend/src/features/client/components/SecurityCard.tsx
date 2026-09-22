import { KeyRound, Laptop2, ChevronRight } from 'lucide-react';

interface SecurityCardProps {
  passwordChanged: string;
  twoFactorEnabled: boolean;
  loginDevices: number;
  activities: string[];
}

export const SecurityCard = ({ activities, loginDevices, passwordChanged, twoFactorEnabled }: SecurityCardProps) => {
  return (
    <section className="rounded-[30px] border border-slate-200 bg-white p-6 shadow-[0_24px_70px_-36px_rgba(15,23,42,0.16)]">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#D4A63F]">Security</p>
          <h2 className="mt-2 text-2xl font-semibold text-[#1E2A47]">Protection and access</h2>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-[24px] border border-slate-200 bg-slate-50 p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-[#FFF8E8] p-3 text-[#D4A63F]">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <p className="font-semibold text-[#1E2A47]">Password</p>
              <p className="text-sm text-slate-500">Last changed {passwordChanged}</p>
            </div>
          </div>
          <div className="mt-5 rounded-[20px] border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Two-factor authentication</p>
                <p className="mt-1 text-base font-semibold text-[#1E2A47]">{twoFactorEnabled ? 'Enabled' : 'Not enabled'}</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-sm font-semibold ${twoFactorEnabled ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                {twoFactorEnabled ? 'Protected' : 'Pending'}
              </span>
            </div>
          </div>
        </div>
        <div className="rounded-[24px] border border-slate-200 bg-slate-50 p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-[#EAF7EE] p-3 text-[#15803d]">
              <Laptop2 className="h-5 w-5" />
            </div>
            <div>
              <p className="font-semibold text-[#1E2A47]">Login devices</p>
              <p className="text-sm text-slate-500">{loginDevices} active sessions</p>
            </div>
          </div>
          <ul className="mt-5 space-y-3">
            {activities.map((activity) => (
              <li key={activity} className="flex items-center justify-between rounded-[16px] border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
                <span>{activity}</span>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};
