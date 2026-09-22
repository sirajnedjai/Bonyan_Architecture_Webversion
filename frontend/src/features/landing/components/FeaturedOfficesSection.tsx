import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { OfficeCard } from '@/components/OfficeCard';
import { ROUTES } from '@/constants/routes';
import { useFeaturedOffices } from '@/features/landing/hooks/useFeaturedOffices';

export function FeaturedOfficesSection() {
  const { offices } = useFeaturedOffices();

  return (
    <section className="bg-muted py-20">
      <div className="container">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-primary">Featured Engineering Offices</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Vetted partners with proven track records in global landmarks.
            </p>
          </div>
          <Link
            to={ROUTES.offices}
            className="flex items-center gap-1 text-sm font-semibold text-secondary hover:underline"
          >
            View All Offices <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {offices.map((office) => (
            <OfficeCard key={office.id} office={office} />
          ))}
        </div>
      </div>
    </section>
  );
}
