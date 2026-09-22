import { BadgeCheck, Clock3, ShieldAlert, UserRound } from 'lucide-react';

interface AccountField {
  label: string;
  value: string;
  tone: 'verified' | 'pending' | 'disabled';
}

interface AccountInformationCardProps {
  fields: AccountField[];
}

const toneClassName = {
  verified: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  pending: 'border-amber-200 bg-amber-50 text-amber-700',
  disabled: 'border-rose-200 bg-rose-50 text-rose-700',
};

export const AccountInformationCard = ({ fields }: AccountInformationCardProps) => {
  return (
    <section className="rounded-[30px] border border-slate-200 bg-white p-6 shadow-[0_24px_70px_-36px_rgba(15,23,42,0.16)]">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#D4A63F]">Account Information</p>
          <h2 className="mt-2 text-2xl font-semibold text-[#1E2A47]">Security & status</h2>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((field) => (
          <div key={field.label} className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {field.label.includes('Role') || field.label.includes('Account Type') ? <UserRound className="h-4 w-4 text-[#D4A63F]" /> : null}
                {field.label.includes('Registration') || field.label.includes('Last Login') ? <Clock3 className="h-4 w-4 text-[#D4A63F]" /> : null}
                {field.label.includes('Verified') || field.label.includes('Authentication') ? <ShieldAlert className="h-4 w-4 text-[#D4A63F]" /> : null}
                <p className="text-sm font-medium text-slate-500">{field.label}</p>
              </div>
              <span className={`rounded-full border px-3 py-1 text-sm font-semibold ${toneClassName[field.tone]}`}>
                {field.value}
              </span>
            </div>
            {field.label === 'Email Verified' || field.label === 'Phone Verified' ? (
              <div className="mt-3 flex items-center gap-2 text-sm font-semibold text-emerald-700">
                <BadgeCheck className="h-4 w-4" /> Protected by BONYAN security standards
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
};
