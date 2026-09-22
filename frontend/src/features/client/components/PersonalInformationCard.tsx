import { PencilLine } from 'lucide-react';

interface InfoField {
  label: string;
  value: string;
}

interface PersonalInformationCardProps {
  fields: InfoField[];
}

export const PersonalInformationCard = ({ fields }: PersonalInformationCardProps) => {
  return (
    <section className="rounded-[30px] border border-slate-200 bg-white p-6 shadow-[0_24px_70px_-36px_rgba(15,23,42,0.16)]">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#D4A63F]">Personal Information</p>
          <h2 className="mt-2 text-2xl font-semibold text-[#1E2A47]">Account details</h2>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {fields.map((field) => (
          <div key={field.label} className="rounded-[20px] border border-slate-200 bg-slate-50 p-4 transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-slate-500">{field.label}</p>
                <p className="mt-2 text-base font-semibold text-[#1E2A47]">{field.value}</p>
              </div>
              <button className="rounded-full bg-white p-2 text-[#D4A63F] shadow-sm transition hover:bg-slate-100">
                <PencilLine className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
