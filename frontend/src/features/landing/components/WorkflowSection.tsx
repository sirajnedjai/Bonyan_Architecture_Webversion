const STEPS = [
  {
    number: '01',
    title: 'Detailed Briefing',
    description:
      'Upload your project requirements and technical specifications through our guided AI assistant.',
  },
  {
    number: '02',
    title: 'Expert Matching',
    description:
      "Receive curated proposals from certified engineering offices that match your project's specific domain.",
  },
  {
    number: '03',
    title: 'Structural Delivery',
    description:
      'Manage revisions, sign-off on milestones, and receive final stamped blueprints securely via the platform.',
  },
];

export function WorkflowSection() {
  return (
    <section className="bg-primary py-20 text-primary-foreground">
      <div className="container grid items-center gap-12 md:grid-cols-2">
        <div>
          <h2 className="text-3xl font-bold">
            Streamlined from Draft to <span className="text-secondary">Deployment.</span>
          </h2>
          <p className="mt-3 max-w-md text-white/70">
            Our proprietary workflow ensures that engineering standards are never
            compromised, providing a frictionless experience for all stakeholders.
          </p>

          <ol className="mt-8 space-y-8">
            {STEPS.map((step) => (
              <li key={step.number} className="flex gap-4">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-secondary text-sm font-semibold text-secondary">
                  {step.number.slice(1)}
                </div>
                <div>
                  <h3 className="font-semibold">{step.title}</h3>
                  <p className="mt-1 text-sm text-white/70">{step.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="overflow-hidden rounded-xl border border-white/10 shadow-card-lg">
          <img
            src="https://images.unsplash.com/photo-1454165833767-1ad1a692fb85?auto=format&fit=crop&w=1200&q=70"
            alt="Bonyan project dashboard preview"
            className="w-full object-cover"
          />
        </div>
      </div>
    </section>
  );
}
