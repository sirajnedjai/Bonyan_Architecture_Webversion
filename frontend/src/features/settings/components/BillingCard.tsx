interface BillingCardProps {
  title: string;
  value: string;
  detail: string;
}

export const BillingCard = ({ detail, title, value }: BillingCardProps) => {
  return (
    <div className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#D4A63F]">{title}</p>
      <p className="mt-2 text-2xl font-semibold text-[#1E2A47]">{value}</p>
      <p className="mt-2 text-sm text-slate-500">{detail}</p>
    </div>
  );
};
