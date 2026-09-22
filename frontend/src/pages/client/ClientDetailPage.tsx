import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { clientApi } from '@/lib/client-api';

type RecordValue = Record<string, unknown>;

const titleFor = (record: RecordValue) => String(record.title ?? record.name ?? record.subject ?? record.number ?? 'Details');
const displayValue = (value: unknown): string => value === null || value === undefined ? '—' : typeof value === 'object' ? JSON.stringify(value) : String(value);

export const ClientDetailPage = ({ resource, label }: { resource: string; label: string }) => {
  const { id } = useParams();
  const [record, setRecord] = useState<RecordValue>();
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    clientApi<Record<string, RecordValue>>(`/${resource}/${encodeURIComponent(id)}`)
      .then((payload) => setRecord(Object.values(payload)[0]))
      .catch((requestError: Error) => setError(requestError.message));
  }, [id, resource]);

  if (error) return <section className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700"><h1 className="font-bold">{label} unavailable</h1><p className="mt-2">{error}</p></section>;
  if (!record) return <div className="h-48 animate-pulse rounded-xl bg-slate-200" aria-label={`Loading ${label}`} />;

  return <section className="space-y-6"><Link to=".." className="text-sm font-semibold text-[#b4872c]">Back</Link><header><p className="text-xs font-semibold uppercase tracking-[.18em] text-[#b4872c]">Client workspace</p><h1 className="mt-2 text-3xl font-bold text-[#14213d]">{titleFor(record)}</h1></header><dl className="grid gap-4 rounded-xl border border-slate-200 bg-white p-6 md:grid-cols-2">{Object.entries(record).filter(([key]) => !['id', 'path', 'disk'].includes(key)).map(([key, value]) => <div key={key}><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{key.replace(/_/g, ' ')}</dt><dd className="mt-1 break-words text-sm text-slate-800">{displayValue(value)}</dd></div>)}</dl></section>;
};
