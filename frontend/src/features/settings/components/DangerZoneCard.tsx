interface DangerZoneCardProps {
  title: string;
  description: string;
}

export const DangerZoneCard = ({ description, title }: DangerZoneCardProps) => {
  return (
    <div className="flex items-center justify-between rounded-[20px] border border-rose-200 bg-rose-50 px-4 py-4">
      <div>
        <p className="font-semibold text-rose-700">{title}</p>
        <p className="mt-1 text-sm text-rose-600">{description}</p>
      </div>
      <button className="rounded-full bg-white px-3 py-2 text-sm font-semibold text-rose-700">Confirm</button>
    </div>
  );
};
