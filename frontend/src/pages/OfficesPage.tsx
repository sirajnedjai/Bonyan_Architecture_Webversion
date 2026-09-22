import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, MapPin, Search, ShieldCheck, Sparkles, Star } from 'lucide-react';
import { Pagination } from '@/components/common';
import { OfficeCard } from '@/components/OfficeCard';
import { Badge, Button, Card } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { FEATURED_OFFICES } from '@/features/landing/data/featuredOffices';

type SortOption = 'featured' | 'rating' | 'projects' | 'engineers';

type FilterState = {
  specialization: string;
  city: string;
  rating: string;
};

const pageSize = 9;

export const OfficesPage = () => {
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<FilterState>({ specialization: 'all', city: 'all', rating: 'all' });
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [currentPage, setCurrentPage] = useState(1);

  const specializationOptions = Array.from(new Set(FEATURED_OFFICES.flatMap((office) => office.tags))).sort();
  const cityOptions = Array.from(new Set(FEATURED_OFFICES.map((office) => office.location.split(',')[1]?.trim() ?? office.location))).sort();
  const ratingOptions = ['5', '4.5', '4'];

  const filteredOffices = useMemo(() => {
    const query = search.trim().toLowerCase();

    const result = FEATURED_OFFICES.filter((office) => {
      const matchesSearch = !query || [office.name, office.tagline, office.location, office.tags.join(' '), office.description ?? ''].join(' ').toLowerCase().includes(query);
      const matchesSpecialization = filters.specialization === 'all' || office.tags.includes(filters.specialization);
      const matchesCity = filters.city === 'all' || office.location.toLowerCase().includes(filters.city.toLowerCase());
      const matchesRating = filters.rating === 'all' || office.rating >= Number(filters.rating);

      return matchesSearch && matchesSpecialization && matchesCity && matchesRating;
    });

    return [...result].sort((a, b) => {
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'projects') return b.projectsCount - a.projectsCount;
      if (sortBy === 'engineers') return (b.engineersCount ?? 0) - (a.engineersCount ?? 0);
      return a.featuredBadge ? -1 : 1;
    });
  }, [filters, search, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredOffices.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const pagedOffices = filteredOffices.slice((safePage - 1) * pageSize, safePage * pageSize);
  const featuredOffice = filteredOffices[0] ?? FEATURED_OFFICES[0];

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(255,245,208,0.28),_transparent_35%),linear-gradient(135deg,_#f8fafc_0%,_#f5f7fb_100%)] py-8 sm:py-12">
      <div className="container-shell space-y-8">
        <section className="overflow-hidden rounded-[2rem] border border-slate-200/80 bg-slate-950 text-white shadow-[0_24px_80px_rgba(15,23,42,0.18)]">
          <div className="relative isolate overflow-hidden">
            <img src={featuredOffice.image} alt={featuredOffice.name} className="absolute inset-0 h-full w-full object-cover opacity-40" />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-900/90 to-slate-950/50" />
            <div className="relative grid gap-8 px-6 py-8 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:px-10 lg:py-12">
              <div className="max-w-2xl space-y-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="light">Verified engineering offices</Badge>
                  <Badge variant="light">Trusted by high-growth clients</Badge>
                </div>
                <div className="space-y-3">
                  <h1 className="text-3xl font-semibold leading-tight sm:text-4xl lg:text-5xl">Engineering Offices</h1>
                  <p className="max-w-xl text-sm leading-7 text-slate-300 sm:text-base">
                    Discover premium engineering teams for structural, civil, sustainable, and infrastructure projects.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <div className="rounded-2xl border border-white/20 bg-white/10 px-4 py-3 backdrop-blur">
                    <div className="text-2xl font-semibold text-white">{FEATURED_OFFICES.length}</div>
                    <div className="text-sm text-slate-300">Featured offices</div>
                  </div>
                  <div className="rounded-2xl border border-white/20 bg-white/10 px-4 py-3 backdrop-blur">
                    <div className="text-2xl font-semibold text-white">{FEATURED_OFFICES.filter((office) => office.verified).length}</div>
                    <div className="text-sm text-slate-300">Verified partners</div>
                  </div>
                  <div className="rounded-2xl border border-white/20 bg-white/10 px-4 py-3 backdrop-blur">
                    <div className="text-2xl font-semibold text-white">{FEATURED_OFFICES.reduce((sum, office) => sum + office.projectsCount, 0)}</div>
                    <div className="text-sm text-slate-300">Completed projects</div>
                  </div>
                </div>
              </div>

              <div className="rounded-[1.75rem] border border-white/15 bg-white/10 p-5 shadow-2xl backdrop-blur-xl">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary/20 text-secondary">
                    <Building2 className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-xl font-semibold text-white">{featuredOffice.name}</h2>
                      {featuredOffice.verified ? <ShieldCheck className="h-5 w-5 text-secondary" /> : null}
                    </div>
                    <p className="text-sm text-slate-300">{featuredOffice.tagline}</p>
                  </div>
                </div>
                <div className="mt-5 rounded-2xl border border-white/10 bg-slate-900/60 p-4">
                  <div className="flex items-center gap-2 text-sm text-slate-300">
                    <MapPin className="h-4 w-4 text-secondary" />
                    <span>{featuredOffice.location}</span>
                  </div>
                  <div className="mt-3 flex items-center gap-2 text-sm text-slate-300">
                    <Star className="h-4 w-4 fill-secondary text-secondary" />
                    <span>{featuredOffice.rating.toFixed(1)} rating · {featuredOffice.projectsCount}+ projects</span>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {featuredOffice.tags.slice(0, 3).map((tag) => (
                      <Badge key={tag} variant="light">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div className="mt-5 flex gap-3">
                  <Button variant="primary" className="flex-1">Book a consultation</Button>
                  <Button variant="outlineDark" className="flex-1">View office</Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
          <div className="space-y-6">
            <div className="rounded-[1.75rem] border border-slate-200/80 bg-white/80 p-4 shadow-soft backdrop-blur sm:p-6">
              <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
                <label className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-500">
                  <Search className="h-4 w-4" />
                  <input
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder="Search offices, teams, or specializations"
                    className="w-full bg-transparent outline-none"
                    aria-label="Search engineering offices"
                  />
                </label>

                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500">
                    <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Specialization</span>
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
                    <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">City</span>
                    <select
                      value={filters.city}
                      onChange={(event) => {
                        setFilters((current) => ({ ...current, city: event.target.value }));
                        setCurrentPage(1);
                      }}
                      className="w-full bg-transparent outline-none"
                      aria-label="Filter by city"
                    >
                      <option value="all">All cities</option>
                      {cityOptions.map((option) => (
                        <option key={option} value={option}>{option}</option>
                      ))}
                    </select>
                  </label>
                  <label className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500">
                    <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Rating</span>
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
                <div className="text-sm text-slate-500">Showing {filteredOffices.length} offices</div>
                <label className="flex items-center gap-2 text-sm text-slate-500">
                  <span className="font-semibold text-primary">Sort by</span>
                  <select
                    value={sortBy}
                    onChange={(event) => {
                      setSortBy(event.target.value as SortOption);
                      setCurrentPage(1);
                    }}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none"
                    aria-label="Sort offices"
                  >
                    <option value="featured">Featured</option>
                    <option value="rating">Highest Rated</option>
                    <option value="projects">Most Projects</option>
                    <option value="engineers">Most Engineers</option>
                  </select>
                </label>
              </div>
            </div>

            {filteredOffices.length > 0 ? (
              <div className="grid gap-6 md:grid-cols-2 2xl:grid-cols-3">
                {pagedOffices.map((office) => (
                  <OfficeCard key={office.id} office={office} />
                ))}
              </div>
            ) : (
              <div className="rounded-[1.75rem] border border-dashed border-slate-300 bg-white/80 p-10 text-center shadow-soft">
                <h3 className="text-xl font-semibold text-primary">No offices match your search.</h3>
                <p className="mt-2 text-sm text-slate-500">Try adjusting the filters or searching for another specialization.</p>
              </div>
            )}

            <Pagination currentPage={safePage} totalPages={totalPages} />
          </div>

          <aside className="space-y-6">
            <Card title="Why choose BONYAN" description="A trusted marketplace for high-stakes engineering delivery.">
              <div className="space-y-3 text-sm text-slate-600">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">Verified professionals with proven delivery history.</div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">Secure collaboration and transparent communication.</div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">Fast response for urgent project needs.</div>
              </div>
            </Card>

            <Card title="Platform stats" description="A high-conviction network for demanding projects.">
              <div className="space-y-3">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                  <div className="text-2xl font-semibold text-primary">4.8/5</div>
                  <div className="text-sm text-slate-500">Average partner rating</div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                  <div className="text-2xl font-semibold text-primary">24/7</div>
                  <div className="text-sm text-slate-500">Dedicated support</div>
                </div>
              </div>
            </Card>

            <Card title="Quick actions" description="Move from discovery to delivery in a few clicks.">
              <div className="space-y-2">
                <Link to={ROUTES.projects} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-medium text-primary hover:bg-slate-100">
                  <span>View project pipeline</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to={ROUTES.register} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-medium text-primary hover:bg-slate-100">
                  <span>Join BONYAN</span>
                  <Sparkles className="h-4 w-4" />
                </Link>
              </div>
            </Card>
          </aside>
        </section>
      </div>
    </div>
  );
};
