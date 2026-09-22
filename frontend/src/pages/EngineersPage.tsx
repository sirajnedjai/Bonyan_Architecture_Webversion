import { useMemo, useState } from 'react';
import { MapPin, Search, ShieldCheck, Sparkles, Star } from 'lucide-react';
import { Pagination } from '@/components/common';
import { Badge, Button, Card } from '@/components/ui';
import { ENGINEERS } from '@/data/engineers';

type SortOption = 'rating' | 'experience' | 'projects' | 'recent';

type FilterState = {
  specialization: string;
  city: string;
  rating: string;
};

const pageSize = 9;

const specializationOptions = Array.from(new Set(ENGINEERS.flatMap((engineer) => engineer.specialization))).sort();
const cityOptions = Array.from(new Set(ENGINEERS.map((engineer) => engineer.location.split(',')[1]?.trim() ?? engineer.location))).sort();
const ratingOptions = ['5', '4.5', '4'];

export const EngineersPage = () => {
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<FilterState>({ specialization: 'all', city: 'all', rating: 'all' });
  const [sortBy, setSortBy] = useState<SortOption>('rating');
  const [currentPage, setCurrentPage] = useState(1);

  const filteredEngineers = useMemo(() => {
    const query = search.trim().toLowerCase();

    const result = ENGINEERS.filter((engineer) => {
      const matchesSearch = !query || [engineer.name, engineer.title, engineer.description, engineer.specialization.join(' '), engineer.location].join(' ').toLowerCase().includes(query);
      const matchesSpecialization = filters.specialization === 'all' || engineer.specialization.includes(filters.specialization);
      const matchesCity = filters.city === 'all' || engineer.location.toLowerCase().includes(filters.city.toLowerCase());
      const matchesRating = filters.rating === 'all' || engineer.rating >= Number(filters.rating);

      return matchesSearch && matchesSpecialization && matchesCity && matchesRating;
    });

    return [...result].sort((a, b) => {
      if (sortBy === 'experience') return b.experienceYears - a.experienceYears;
      if (sortBy === 'projects') return b.projectsCompleted - a.projectsCompleted;
      if (sortBy === 'recent') return b.experienceYears - a.experienceYears;
      return b.rating - a.rating;
    });
  }, [filters, search, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredEngineers.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const pagedEngineers = filteredEngineers.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(255,245,208,0.28),_transparent_35%),linear-gradient(135deg,_#f8fafc_0%,_#f5f7fb_100%)] py-8 sm:py-12">
      <div className="container-shell space-y-8">
        <section className="overflow-hidden rounded-[2rem] border border-slate-200/80 bg-slate-950 text-white shadow-[0_24px_80px_rgba(15,23,42,0.18)]">
          <div className="relative isolate overflow-hidden">
            <img
              src="https://images.unsplash.com/photo-1517048676731-4f90e4d7f8b2?auto=format&fit=crop&w=1600&q=80"
              alt="Independent engineers"
              className="absolute inset-0 h-full w-full object-cover opacity-45"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-900/90 to-slate-950/50" />
            <div className="relative grid gap-8 px-6 py-10 sm:px-8 lg:grid-cols-[1.15fr_0.85fr] lg:px-10 lg:py-14">
              <div className="max-w-2xl space-y-5">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-sm font-medium text-slate-200 backdrop-blur">
                  <Sparkles className="h-4 w-4 text-secondary" />
                  Premium engineering marketplace
                </div>
                <div className="space-y-3">
                  <h1 className="text-3xl font-semibold leading-tight sm:text-4xl lg:text-5xl">Independent Engineers</h1>
                  <p className="max-w-xl text-sm leading-7 text-slate-300 sm:text-base">
                    Find experienced independent engineers for your next project, from structural and civil to planning and sustainability.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <div className="rounded-2xl border border-white/20 bg-white/10 px-4 py-3 backdrop-blur">
                    <div className="text-xl font-semibold text-white">{ENGINEERS.length}</div>
                    <div className="text-sm text-slate-300">Total engineers</div>
                  </div>
                  <div className="rounded-2xl border border-white/20 bg-white/10 px-4 py-3 backdrop-blur">
                    <div className="text-xl font-semibold text-white">{ENGINEERS.filter((engineer) => engineer.verified).length}</div>
                    <div className="text-sm text-slate-300">Verified professionals</div>
                  </div>
                  <div className="rounded-2xl border border-white/20 bg-white/10 px-4 py-3 backdrop-blur">
                    <div className="text-xl font-semibold text-white">{ENGINEERS.reduce((sum, engineer) => sum + engineer.projectsCompleted, 0)}</div>
                    <div className="text-sm text-slate-300">Completed projects</div>
                  </div>
                </div>
              </div>

              <div className="rounded-[1.75rem] border border-white/15 bg-white/10 p-5 shadow-2xl backdrop-blur-xl">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary/20 text-secondary">
                    <ShieldCheck className="h-6 w-6" />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-white">Why hire through BONYAN</h2>
                    <p className="text-sm text-slate-300">Verified professionals, fast coordination, and high-quality delivery.</p>
                  </div>
                </div>
                <div className="mt-5 space-y-3">
                  {[
                    'Verified professionals with proven delivery history',
                    'Secure collaboration and transparent communication',
                    'Fast responses for urgent project needs',
                  ].map((item) => (
                    <div key={item} className="flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-900/50 px-3 py-2 text-sm text-slate-300">
                      <CheckIcon />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-[1.75rem] border border-slate-200/80 bg-white/80 p-4 shadow-soft backdrop-blur sm:p-6">
          <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
            <label className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-500">
              <Search className="h-4 w-4" />
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search engineers, titles, or specializations"
                className="w-full bg-transparent outline-none"
                aria-label="Search engineers"
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Specialization</span>
                <select
                  value={filters.specialization}
                  onChange={(event) => {
                    setFilters((current) => ({ ...current, specialization: event.target.value }));
                    setCurrentPage(1);
                  }}
                  className="w-full bg-transparent outline-none"
                  aria-label="Filter by specialization"
                >
                  <option value="all">All</option>
                  {specializationOptions.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </label>
              <label className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">City</span>
                <select
                  value={filters.city}
                  onChange={(event) => {
                    setFilters((current) => ({ ...current, city: event.target.value }));
                    setCurrentPage(1);
                  }}
                  className="w-full bg-transparent outline-none"
                  aria-label="Filter by city"
                >
                  <option value="all">All</option>
                  {cityOptions.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </label>
              <label className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Rating</span>
                <select
                  value={filters.rating}
                  onChange={(event) => {
                    setFilters((current) => ({ ...current, rating: event.target.value }));
                    setCurrentPage(1);
                  }}
                  className="w-full bg-transparent outline-none"
                  aria-label="Filter by rating"
                >
                  <option value="all">All ratings</option>
                  {ratingOptions.map((option) => (
                    <option key={option} value={option}>{option}+</option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3">
            <div className="text-sm text-slate-500">Showing {filteredEngineers.length} professionals</div>
            <label className="flex items-center gap-2 text-sm text-slate-500">
              <span className="font-semibold text-primary">Sort by</span>
              <select
                value={sortBy}
                onChange={(event) => {
                  setSortBy(event.target.value as SortOption);
                  setCurrentPage(1);
                }}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none"
                aria-label="Sort engineers"
              >
                <option value="rating">Highest Rated</option>
                <option value="experience">Most Experienced</option>
                <option value="projects">Most Projects</option>
                <option value="recent">Recently Joined</option>
              </select>
            </label>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {pagedEngineers.map((engineer) => (
                <article key={engineer.id} className="group overflow-hidden rounded-[1.5rem] border border-slate-200/80 bg-white shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_rgba(15,23,42,0.12)]">
                  <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                    {engineer.image ? (
                      <img src={engineer.image} alt={engineer.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-gradient-to-br from-primary/10 to-secondary/10 text-4xl font-semibold text-primary">
                        {engineer.name
                          .split(' ')
                          .map((part) => part[0])
                          .slice(0, 2)
                          .join('')}
                      </div>
                    )}
                    <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3">
                      {engineer.verified ? (
                        <span className="rounded-full border border-white/20 bg-white/80 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-primary backdrop-blur">
                          Verified
                        </span>
                      ) : (
                        <span className="rounded-full border border-white/20 bg-white/60 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-600 backdrop-blur">
                          New
                        </span>
                      )}
                      <span className="rounded-full border border-white/20 bg-slate-950/70 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-white backdrop-blur">
                        {engineer.availability}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-4 p-5">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="text-lg font-semibold text-primary">{engineer.name}</h3>
                        <div className="flex items-center gap-1 text-sm font-semibold text-secondary">
                          <Star className="h-4 w-4 fill-current" />
                          <span>{engineer.rating.toFixed(1)}</span>
                        </div>
                      </div>
                      <p className="text-sm font-medium text-slate-600">{engineer.title}</p>
                      <p className="line-clamp-3 text-sm leading-6 text-slate-500">{engineer.description}</p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {engineer.specialization.slice(0, 2).map((tag) => (
                        <Badge key={tag} variant="outline" className="rounded-full">
                          {tag}
                        </Badge>
                      ))}
                    </div>

                    <div className="grid gap-2 text-sm text-slate-600">
                      <div className="flex items-center justify-between">
                        <span>{engineer.projectsCompleted} Projects Completed</span>
                        <span>{engineer.experienceYears} Years</span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-500">
                        <MapPin className="h-4 w-4" />
                        <span>{engineer.location}</span>
                      </div>
                    </div>

                    <div className="flex gap-2 pt-1">
                      <Button variant="primary" className="flex-1">
                        View Profile
                      </Button>
                      <Button variant="outline" className="flex-1">
                        Contact Engineer
                      </Button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <Pagination currentPage={safePage} totalPages={totalPages} />
          </div>

          <aside className="space-y-6">
            <Card title="Featured Talent" description="Preferred engineers for premium project delivery.">
              <div className="space-y-3">
                {ENGINEERS.slice(0, 3).map((engineer) => (
                  <div key={engineer.id} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                      {engineer.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}
                    </div>
                    <div>
                      <div className="font-semibold text-primary">{engineer.name}</div>
                      <div className="text-sm text-slate-500">{engineer.title}</div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card title="How it works" description="A simple, professional way to collaborate.">
              <div className="space-y-3 text-sm text-slate-600">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">Shortlist professionals based on domain and availability.</div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">Review profiles, ratings, and project experience.</div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">Connect directly and start collaborating with confidence.</div>
              </div>
            </Card>
          </aside>
        </section>
      </div>
    </div>
  );
};

function CheckIcon() {
  return <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-secondary/20 text-secondary">✓</span>;
}
