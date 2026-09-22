import { Building2, UserSquare2, Users } from 'lucide-react';
import { Card } from '@/components/ui/Card';

const AUDIENCES = [
  {
    icon: Users,
    title: 'For Clients',
    description:
      "Find top-tier engineering firms, manage your project lifecycle, and ensure transparency in every structural calculation.",
    points: ['Verified Portfolio Review', 'Secure Milestone Payments', 'Direct Expert Communication'],
  },
  {
    icon: Building2,
    title: 'For Offices',
    description:
      'Scale your engineering firm by accessing high-value leads and streamlined project management tools designed for AEC.',
    points: ['Automated Lead Generation', 'Cloud Blueprint Management', 'Compliance & Standards Hub'],
  },
  {
    icon: UserSquare2,
    title: 'For Engineers',
    description:
      'Connect with global projects, collaborate with prestigious offices, and showcase your technical credentials to the world.',
    points: ['Career Progression Tools', 'Peer Review Network', 'Specialized Job Board'],
  },
];

export function EcosystemSection() {
  return (
    <section className="bg-white py-20">
      <div className="container">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold text-primary">A Complete Ecosystem</h2>
          <p className="mt-3 text-muted-foreground">
            Whether you&apos;re commissioning a skyscraper or designing a bespoke residence,
            Bonyan provides the structural integrity your project deserves.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {AUDIENCES.map((audience) => (
            <Card key={audience.title} className="border-none bg-muted p-6 shadow-none">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <audience.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-semibold text-primary">{audience.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{audience.description}</p>
              <ul className="mt-4 space-y-2">
                {audience.points.map((point) => (
                  <li key={point} className="flex items-center gap-2 text-sm text-foreground">
                    <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
                    {point}
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
