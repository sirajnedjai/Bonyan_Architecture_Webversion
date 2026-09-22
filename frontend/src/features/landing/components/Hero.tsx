import { ArrowRight, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/constants/routes';

export function Hero() {
  return (
    <section className="bg-primary text-primary-foreground">
      <div className="container grid items-center gap-12 py-20 md:grid-cols-2 md:py-28">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Badge variant="light" className="mb-6">
            Architecture · Engineering · Construction
          </Badge>
          <h1 className="text-4xl font-bold leading-tight tracking-tight md:text-5xl">
            Precision Engineering,
            <br />
            <span className="text-secondary">Redefined.</span>
          </h1>
          <p className="mt-5 max-w-md text-white/70">
            Bonyan is the premier digital ecosystem connecting visionary clients with
            world-class engineering offices and independent experts.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to={ROUTES.offices}>
              <Button variant="primary" size="lg">
                Explore Offices <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to={ROUTES.engineers}>
              <Button variant="outlineDark" size="lg">
                Join as Engineer
              </Button>
            </Link>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className="relative"
        >
          <div className="overflow-hidden rounded-xl border border-white/10">
            <img
              src="https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=70"
              alt="Modern skyscraper structural design"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
          <div className="absolute -bottom-6 left-6 flex items-center gap-3 rounded-lg bg-white p-4 shadow-card-lg">
            <ShieldCheck className="h-8 w-8 text-secondary" />
            <div>
              <p className="text-sm font-semibold text-primary">ISO 9001 Certified</p>
              <p className="text-xs text-muted-foreground">Verified engineering standards</p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
