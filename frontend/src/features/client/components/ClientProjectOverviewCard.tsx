import { ArrowUpRight, CalendarDays } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ClientDashboardProject } from '../types/dashboard';

const labelForStatus = (status: string) => status.replace(/_/g, ' ').replace(/\b\w/g, (letter: string) => letter.toUpperCase());

export const ClientProjectOverviewCard = ({ project }: { project: ClientDashboardProject }) => (
  <article className="rounded-xl border border-slate-200 p-4 transition hover:border-[#d6af42] hover:shadow-sm">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h3 className="font-semibold text-[#10243e]">{project.title}</h3>
        <p className="mt-1 text-sm text-slate-500">{project.category ?? 'Engineering project'}</p>
      </div>
      <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800">{labelForStatus(project.status)}</span>
    </div>
    <p className="mt-4 text-sm text-slate-600">{project.provider ?? 'Provider details will appear when available.'}</p>
    <div className="mt-4">
      <div className="mb-2 flex items-center justify-between text-xs"><span className="font-medium text-slate-600">Progress</span><span className="font-semibold text-[#10243e]">{project.progress}%</span></div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#d6af42]" style={{ width: `${Math.min(100, Math.max(0, project.progress))}%` }} /></div>
    </div>
    <div className="mt-4 grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
      <p><span className="font-medium text-[#10243e]">Next milestone:</span> {project.next_milestone?.title ?? 'No upcoming milestone'}</p>
      <p className="flex items-center gap-1"><CalendarDays aria-hidden="true" size={15} /><span>{project.deadline ? new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(project.deadline)) : 'No deadline set'}</span></p>
    </div>
    <Link to={`/client/projects/${project.id}`} className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[#9b7007] hover:text-[#725000] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58b18]">View project <ArrowUpRight aria-hidden="true" size={16} /></Link>
  </article>
);
