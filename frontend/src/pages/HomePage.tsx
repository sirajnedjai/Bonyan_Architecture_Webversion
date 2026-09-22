import { Link } from 'react-router-dom';
import { SearchBar } from '@/components/common';
import { Badge, Button, Card } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { heroStats, serviceHighlights } from '@/data/home';
import { CTABanner } from '@/features/landing/components/CTABanner';
import { EcosystemSection } from '@/features/landing/components/EcosystemSection';
import { FeaturedOfficesSection } from '@/features/landing/components/FeaturedOfficesSection';
import { Hero } from '@/features/landing/components/Hero';
import { WorkflowSection } from '@/features/landing/components/WorkflowSection';

export const HomePage = () => {
  return (
    <div>
      <Hero />
      <EcosystemSection />
      <WorkflowSection />
      <FeaturedOfficesSection />
      <section className="container-shell grid gap-10 py-16 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
        <div className="space-y-6">
          <Badge variant="navy">BONYAN Startup Platform</Badge>
          <h1 className="max-w-3xl text-4xl font-bold leading-tight text-text dark:text-white md:text-6xl">
            Connect clients with trusted engineering offices and independent engineers.
          </h1>
          <p className="max-w-2xl text-lg text-slate-600 dark:text-slate-300">
            Built as a production-ready digital foundation for project requests, quotations, hiring,
            execution planning, reviews, and communication.
          </p>
          <SearchBar />
          <div className="flex flex-wrap gap-3">
            <Link to={ROUTES.projects}>
              <Button>Request a project</Button>
            </Link>
            <Link to={ROUTES.offices}>
              <Button variant="outline">Browse professionals</Button>
            </Link>
          </div>
        </div>
        <Card
          title="Platform snapshot"
          description="Initial commercial frontend scaffold with routing, dashboards, and reusable UI."
        >
          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
            {heroStats.map((stat) => (
              <div key={stat.label} className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800">
                <p className="text-2xl font-bold text-primary">{stat.value}</p>
                <p className="mt-2 font-medium">{stat.label}</p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{stat.helper}</p>
              </div>
            ))}
          </div>
        </Card>
      </section>

      <section className="container-shell">
        <div className="grid gap-6 md:grid-cols-3">
          {serviceHighlights.map((item) => (
            <Card key={item} title={item}>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Placeholder content prepared for future Laravel-powered dynamic data.
              </p>
            </Card>
          ))}
        </div>
      </section>
      <CTABanner />
    </div>
  );
};
