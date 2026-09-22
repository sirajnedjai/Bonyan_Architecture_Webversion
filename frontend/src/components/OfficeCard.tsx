import { MapPin, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/utils/cn';
import type { OfficeSummary } from '@/types/office';

interface OfficeCardProps {
  office: OfficeSummary;
}

export function OfficeCard({ office }: OfficeCardProps) {
  const initials = office.name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('');

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[1.5rem] border border-slate-200/80 bg-white shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_rgba(15,23,42,0.12)]">
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        <img
          src={office.image}
          alt={office.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-900/20 to-transparent" />
        <div className="absolute left-4 top-4 flex items-center gap-2">
          {office.featuredBadge ? (
            <Badge variant="light" className="rounded-full">
              {office.featuredBadge}
            </Badge>
          ) : null}
          {office.verified ? <Badge variant="light" className="rounded-full">Verified</Badge> : null}
        </div>
        <div className="absolute bottom-4 left-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/20 bg-white/90 text-lg font-semibold text-primary shadow-lg backdrop-blur">
          {initials}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-primary">{office.name}</h3>
            <p className="mt-1 text-sm leading-6 text-slate-500">{office.description ?? office.tagline}</p>
          </div>
          <div className="flex items-center gap-1 rounded-full bg-secondary/10 px-2.5 py-1 text-sm font-semibold text-secondary">
            <Star className="h-4 w-4 fill-current" />
            <span>{office.rating.toFixed(1)}</span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 text-sm">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-2 text-center">
            <div className="font-semibold text-primary">{office.projectsCount}</div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Projects</div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-2 text-center">
            <div className="font-semibold text-primary">{office.engineersCount ?? 24}</div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Engineers</div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-2 text-center">
            <div className="font-semibold text-primary">{office.yearsInBusiness ?? 8}</div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Years</div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {office.tags.slice(0, 3).map((tag) => (
            <Badge key={tag} variant="outline" className="rounded-full">
              {tag}
            </Badge>
          ))}
        </div>

        <div className="mt-4 flex items-center gap-2 text-sm text-slate-500">
          <MapPin className="h-4 w-4 text-secondary" />
          <span>{office.location}</span>
        </div>

        <div className="mt-5 flex gap-2">
          <Link
            to={ROUTES.offices}
            className={cn(
              'inline-flex flex-1 items-center justify-center rounded-xl bg-secondary px-4 py-3 text-sm font-semibold text-secondary-foreground transition hover:bg-bonyan-gold-600',
            )}
          >
            View Office
          </Link>
          <Link
            to={ROUTES.register}
            className="inline-flex flex-1 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-foreground transition hover:bg-slate-50"
          >
            Get Started
          </Link>
        </div>
      </div>
    </article>
  );
}
