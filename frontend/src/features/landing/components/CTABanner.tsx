import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/constants/routes';

export function CTABanner() {
  return (
    <section className="py-20">
      <div className="container">
        <div className="rounded-2xl bg-primary px-8 py-16 text-center text-primary-foreground">
          <h2 className="text-3xl font-bold">
            Ready to Build the <span className="text-secondary">Future?</span>
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-white/70">
            Join 500+ Engineering Offices and 10,000+ Clients who trust Bonyan for their
            mission-critical structural projects.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to={ROUTES.projects}>
              <Button variant="primary" size="lg">
                Start Project
              </Button>
            </Link>
            <Link to={ROUTES.register}>
              <Button variant="outlineDark" size="lg">
                Create Account
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
