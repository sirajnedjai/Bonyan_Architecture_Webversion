import { motion } from 'framer-motion';
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  ChartNoAxesCombined,
  Compass,
  HardHat,
  House,
  Layers3,
  PaintbrushVertical,
  Ruler,
  ShieldCheck,
  Sparkles,
  Users,
  Wrench,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Button } from '@/components/ui';
import { CategoryCard, ContractorCard, StatisticCard, TestimonialCard, Timeline } from '@/features/execution';
import { ROUTES } from '@/constants/routes';

const categories = [
  { title: 'General Contracting', description: 'Turnkey delivery for complex builds and phased execution.', icon: Building2 },
  { title: 'Residential Construction', description: 'Premium home builds, renovations, and developer partnerships.', icon: House },
  { title: 'Commercial Construction', description: 'Workplaces, retail, and hospitality built for smooth operations.', icon: Layers3 },
  { title: 'Concrete Works', description: 'Structural and civil concrete delivery with quality control.', icon: Ruler },
  { title: 'Steel Structures', description: 'Reliable steel fabrication and site assembly support.', icon: HardHat },
  { title: 'Electrical Installation', description: 'Power, control, and systems integration delivered safely.', icon: Sparkles },
  { title: 'Mechanical Installation', description: 'HVAC, plumbing, and service systems for efficient operations.', icon: Wrench },
  { title: 'Interior Finishing', description: 'Detailed fit-out and finishing craftsmanship at scale.', icon: PaintbrushVertical },
];

const contractors = [
  {
    company: 'Northline Build Co.',
    category: 'General Contracting',
    experience: '18 years experience',
    rating: '4.9',
    completedProjects: '320',
    workers: '120+',
    location: 'Dubai',
    responseTime: '2h response',
    priceRange: 'AED 180K–1.2M',
    verified: true,
    cover: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1200&q=80',
    logo: 'https://images.unsplash.com/photo-1520607162513-77705c0f0d4a?auto=format&fit=crop&w=300&q=80',
  },
  {
    company: 'Apex Civil Works',
    category: 'Concrete Works',
    experience: '14 years experience',
    rating: '4.8',
    completedProjects: '240',
    workers: '90+',
    location: 'Abu Dhabi',
    responseTime: '4h response',
    priceRange: 'AED 95K–650K',
    verified: true,
    cover: 'https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=1200&q=80',
    logo: 'https://images.unsplash.com/photo-1517048676731-8a11a4e2f6ff?auto=format&fit=crop&w=300&q=80',
  },
  {
    company: 'Prime Install Group',
    category: 'Mechanical Installation',
    experience: '12 years experience',
    rating: '4.7',
    completedProjects: '180',
    workers: '70+',
    location: 'Riyadh',
    responseTime: '3h response',
    priceRange: 'AED 70K–480K',
    verified: true,
    cover: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80',
    logo: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=300&q=80',
  },
  {
    company: 'Civic Steel Ltd.',
    category: 'Steel Structures',
    experience: '16 years experience',
    rating: '4.9',
    completedProjects: '260',
    workers: '110+',
    location: 'Doha',
    responseTime: '5h response',
    priceRange: 'AED 140K–900K',
    verified: true,
    cover: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1200&q=80',
    logo: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=300&q=80',
  },
  {
    company: 'Harbor Electrical',
    category: 'Electrical Installation',
    experience: '11 years experience',
    rating: '4.8',
    completedProjects: '150',
    workers: '60+',
    location: 'Sharjah',
    responseTime: '2h response',
    priceRange: 'AED 60K–350K',
    verified: true,
    cover: 'https://images.unsplash.com/photo-1460317442991-0ec209397118?auto=format&fit=crop&w=1200&q=80',
    logo: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=300&q=80',
  },
  {
    company: 'Studio Finish Works',
    category: 'Interior Finishing',
    experience: '10 years experience',
    rating: '4.7',
    completedProjects: '130',
    workers: '80+',
    location: 'Jeddah',
    responseTime: '3h response',
    priceRange: 'AED 40K–280K',
    verified: true,
    cover: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80',
    logo: 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=300&q=80',
  },
];

const stats = [
  { value: '800+', label: 'Execution Companies' },
  { value: '3,500+', label: 'Completed Projects' },
  { value: '12,000+', label: 'Workers' },
  { value: '95%', label: 'On-time Delivery' },
  { value: '4.9★', label: 'Average Rating' },
];

const steps = [
  { title: 'Submit Request', description: 'Describe the scope, location, and urgency of your work.', icon: Compass },
  { title: 'Receive Offers', description: 'Compare quotes, teams, and verified contractor profiles.', icon: BadgeCheck },
  { title: 'Compare Companies', description: 'Review capabilities, timelines, and previous delivery quality.', icon: Users },
  { title: 'Sign Agreement', description: 'Approve the best match and set milestones with confidence.', icon: ShieldCheck },
  { title: 'Project Execution', description: 'Monitor construction progress with real-time updates.', icon: HardHat },
  { title: 'Completion', description: 'Close out the job and review final outcomes together.', icon: ChartNoAxesCombined },
];

const tiers = [
  {
    title: 'Basic',
    inspection: true,
    labor: 'Shared team access',
    equipment: 'Standard tools',
    supervision: 'Weekly check-in',
    qa: 'Basic review',
    safety: 'Standard compliance',
  },
  {
    title: 'Professional',
    inspection: true,
    labor: 'Dedicated crew',
    equipment: 'Full site support',
    supervision: 'Daily supervision',
    qa: 'Advanced quality control',
    safety: 'Full safety protocols',
  },
  {
    title: 'Enterprise',
    inspection: true,
    labor: 'Multi-discipline team',
    equipment: 'Premium equipment pool',
    supervision: 'Executive oversight',
    qa: 'Certified QA system',
    safety: 'Compliance management',
  },
];

const reviews = [
  {
    name: 'Saleh Mansour',
    company: 'Mira Developments',
    project: 'Commercial fit-out',
    review: 'We hired a contractor in hours and completed the project with very strong coordination.',
  },
  {
    name: 'Dana Alqahtani',
    company: 'Aster Interiors',
    project: 'Residential renovation',
    review: 'The process felt premium and organized from the first quote to final delivery.',
  },
  {
    name: 'Omar Haddad',
    company: 'Blue Horizon Construction',
    project: 'Infrastructure upgrade',
    review: 'Our team gained visibility, speed, and confidence through every phase of the job.',
  },
];

const faqs = [
  { question: 'How do I hire a contractor?', answer: 'Submit a request with your scope and location, then review offers from verified teams.', },
  { question: 'How are contractors verified?', answer: 'We review licenses, portfolios, safety history, and project quality before they appear on the platform.', },
  { question: 'How are payments handled?', answer: 'Payments are structured around milestones, with clear terms and transparent working agreements.', },
  { question: 'Can I monitor work progress?', answer: 'Yes. You can track milestones, updates, and completion status directly inside the project workspace.', },
];

export const ExecutionServicesPage = () => {
  return (
    <div className="bg-[#FAFAFA] pb-16 text-slate-900">
      <section className="container-shell relative overflow-hidden py-16 md:py-24">
        <div className="absolute inset-x-0 top-0 -z-10 h-[430px] rounded-[48px] bg-[radial-gradient(circle_at_top_left,_rgba(212,166,63,0.2),_transparent_35%),radial-gradient(circle_at_top_right,_rgba(30,42,71,0.12),_transparent_35%)]" />
        <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35 }} className="max-w-3xl">
            <Badge variant="gold" className="mb-5">Execution marketplace</Badge>
            <h1 className="text-4xl font-semibold leading-tight text-[#1E2A47] sm:text-5xl lg:text-6xl">Execution Services</h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
              Connect with verified construction companies, contractors, and execution professionals to transform engineering designs into reality.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to={ROUTES.execution} className="button-ripple">
                <Button className="rounded-full bg-[#D4A63F] px-7 text-[#1E2A47] hover:bg-[#c08f2f]">
                  Hire Execution Team
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to={ROUTES.register} className="button-ripple">
                <Button variant="outline" className="rounded-full border-slate-300 bg-white px-7 text-slate-700 hover:bg-slate-50">
                  Request Execution
                </Button>
              </Link>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35, delay: 0.05 }} className="relative">
            <div className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-[0_30px_80px_-30px_rgba(30,42,71,0.3)]">
              <div className="rounded-[28px] bg-gradient-to-br from-[#1E2A47] to-[#324B6A] p-6 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium uppercase tracking-[0.3em] text-slate-300">On-site delivery</p>
                    <h2 className="mt-2 text-2xl font-semibold">Construction readiness, aligned</h2>
                  </div>
                  <div className="rounded-full bg-white/10 p-3">
                    <HardHat className="h-6 w-6" />
                  </div>
                </div>
                <div className="mt-6 rounded-[24px] border border-white/10 bg-white/10 p-5 backdrop-blur-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-300">Active crews</p>
                      <p className="mt-1 text-xl font-semibold">32 scheduled today</p>
                    </div>
                    <div className="rounded-full bg-[#D4A63F] p-3 text-[#1E2A47]">
                      <Users className="h-5 w-5" />
                    </div>
                  </div>
                  <div className="mt-4 h-2 rounded-full bg-white/20">
                    <div className="h-2 w-4/5 rounded-full bg-[#D4A63F]" />
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="container-shell py-6">
        <div className="mb-10 max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#D4A63F]">Service categories</p>
          <h2 className="mt-3 text-3xl font-semibold text-[#1E2A47]">Choose the right execution capability for your project.</h2>
        </div>
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {categories.map((category) => (
            <CategoryCard key={category.title} {...category} />
          ))}
        </div>
      </section>

      <section className="container-shell py-20">
        <div className="mb-10 max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#D4A63F]">Why BONYAN</p>
          <h2 className="mt-3 text-3xl font-semibold text-[#1E2A47]">A trusted procurement layer for construction execution.</h2>
        </div>
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {[
            { title: 'Verified Contractors', description: 'Each contractor is reviewed for licensing, capability, and delivery history.', icon: BadgeCheck },
            { title: 'Licensed Companies', description: 'Work with firms that meet recognized operating standards and compliance expectations.', icon: ShieldCheck },
            { title: 'Transparent Pricing', description: 'Compare quotes clearly and avoid hidden costs through structured offers.', icon: ChartNoAxesCombined },
            { title: 'Project Tracking', description: 'Follow milestones, progress, and workforce activity from a single dashboard.', icon: Compass },
          ].map((item) => (
            <motion.article key={item.title} whileHover={{ y: -6 }} className="rounded-[24px] border border-slate-200 bg-white p-7 shadow-[0_20px_55px_-30px_rgba(15,23,42,0.2)]">
              <div className="inline-flex rounded-2xl bg-[#FFF8E8] p-3 text-[#D4A63F]">
                <item.icon className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-lg font-semibold text-slate-900">{item.title}</h3>
              <p className="mt-3 text-sm leading-7 text-slate-600">{item.description}</p>
            </motion.article>
          ))}
        </div>
      </section>

      <section className="container-shell py-6">
        <div className="mb-10 max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#D4A63F]">Featured contractors</p>
          <h2 className="mt-3 text-3xl font-semibold text-[#1E2A47]">Premium execution partners ready for your next job.</h2>
        </div>
        <div className="grid gap-6 xl:grid-cols-3">
          {contractors.slice(0, 3).map((contractor) => (
            <motion.article key={contractor.company} whileHover={{ y: -6 }} className="overflow-hidden rounded-[30px] border border-slate-200 bg-white shadow-[0_20px_60px_-30px_rgba(15,23,42,0.18)]">
              <div className="h-40 bg-gradient-to-br from-[#1E2A47] to-[#4A6B91]" />
              <div className="p-7">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#D4A63F]">Featured</p>
                    <h3 className="mt-2 text-2xl font-semibold text-slate-900">{contractor.company}</h3>
                  </div>
                  <div className="rounded-full bg-[#FFF8E8] px-3 py-1 text-sm font-semibold text-[#D4A63F]">Available now</div>
                </div>
                <p className="mt-5 text-sm leading-7 text-slate-600">Specializations: {contractor.category}, site supervision, and disciplined execution.</p>
                <div className="mt-6 flex flex-wrap gap-2 text-sm text-slate-500">
                  <span className="rounded-full bg-slate-50 px-3 py-1">{contractor.experience}</span>
                  <span className="rounded-full bg-slate-50 px-3 py-1">{contractor.location}</span>
                  <span className="rounded-full bg-slate-50 px-3 py-1">{contractor.completedProjects} jobs</span>
                </div>
                <Link to={ROUTES.execution} className="button-ripple mt-6 inline-flex">
                  <Button className="rounded-full bg-[#1E2A47] px-5 text-white hover:bg-[#24364F]">View Profile</Button>
                </Link>
              </div>
            </motion.article>
          ))}
        </div>
      </section>

      <section className="container-shell py-20">
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-5">
          {stats.map((stat) => (
            <StatisticCard key={stat.label} value={stat.value} label={stat.label} />
          ))}
        </div>
      </section>

      <section className="container-shell py-6">
        <div className="mb-10 max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#D4A63F]">Execution professionals</p>
          <h2 className="mt-3 text-3xl font-semibold text-[#1E2A47]">Browse trusted firms and crews for your next build.</h2>
        </div>
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {contractors.map((contractor) => (
            <ContractorCard key={contractor.company} {...contractor} />
          ))}
        </div>
      </section>

      <section className="container-shell py-20">
        <div className="rounded-[32px] border border-slate-200 bg-white p-8 shadow-[0_25px_70px_-30px_rgba(30,42,71,0.18)] lg:p-10">
          <div className="mb-10 max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#D4A63F]">Hiring process</p>
            <h2 className="mt-3 text-3xl font-semibold text-[#1E2A47]">Simple steps from request to completed delivery.</h2>
          </div>
          <div className="grid gap-4 lg:grid-cols-6">
            {steps.map((step, index) => (
              <Timeline key={step.title} icon={step.icon} title={step.title} description={step.description} index={index} />
            ))}
          </div>
        </div>
      </section>

      <section className="container-shell py-6">
        <div className="mb-10 max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#D4A63F]">Services comparison</p>
          <h2 className="mt-3 text-3xl font-semibold text-[#1E2A47]">Choose the support model that matches your delivery needs.</h2>
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          {tiers.map((tier) => (
            <div key={tier.title} className="rounded-[28px] border border-slate-200 bg-white p-7 shadow-[0_20px_60px_-30px_rgba(15,23,42,0.2)]">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-slate-900">{tier.title}</h3>
                {tier.title === 'Professional' ? <div className="rounded-full bg-[#FFF8E8] px-3 py-1 text-sm font-semibold text-[#D4A63F]">Popular</div> : null}
              </div>
              <ul className="mt-6 space-y-3 text-sm text-slate-600">
                <li className="flex items-center justify-between border-b border-slate-100 pb-3"><span>Inspection</span><span className="font-semibold text-[#1E2A47]">{tier.inspection ? 'Included' : '—'}</span></li>
                <li className="flex items-center justify-between border-b border-slate-100 pb-3"><span>Labor</span><span className="font-semibold text-[#1E2A47]">{tier.labor}</span></li>
                <li className="flex items-center justify-between border-b border-slate-100 pb-3"><span>Equipment</span><span className="font-semibold text-[#1E2A47]">{tier.equipment}</span></li>
                <li className="flex items-center justify-between border-b border-slate-100 pb-3"><span>Site Supervision</span><span className="font-semibold text-[#1E2A47]">{tier.supervision}</span></li>
                <li className="flex items-center justify-between border-b border-slate-100 pb-3"><span>Quality Assurance</span><span className="font-semibold text-[#1E2A47]">{tier.qa}</span></li>
                <li className="flex items-center justify-between"><span>Safety Compliance</span><span className="font-semibold text-[#1E2A47]">{tier.safety}</span></li>
              </ul>
              <Link to={ROUTES.execution} className="button-ripple mt-6 inline-flex">
                <Button className="rounded-full bg-[#D4A63F] px-5 text-[#1E2A47] hover:bg-[#c08f2f]">Choose Plan</Button>
              </Link>
            </div>
          ))}
        </div>
      </section>

      <section className="container-shell py-20">
        <div className="mb-10 max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#D4A63F]">Client reviews</p>
          <h2 className="mt-3 text-3xl font-semibold text-[#1E2A47]">Trusted by companies that value precision and reliability.</h2>
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          {reviews.map((review) => (
            <TestimonialCard key={review.name} {...review} />
          ))}
        </div>
      </section>

      <section className="container-shell py-6">
        <div className="rounded-[32px] border border-slate-200 bg-[#1E2A47] p-8 text-white shadow-[0_30px_80px_-30px_rgba(30,42,71,0.5)] lg:p-10">
          <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#D4A63F]">Safety & quality</p>
              <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">Execution standards that protect people, outcomes, and schedules.</h2>
            </div>
            <div className="rounded-[24px] border border-white/10 bg-white/10 p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                {['Licensed Contractors', 'Insurance Coverage', 'Quality Control', 'Progress Monitoring', 'Compliance Standards'].map((item) => (
                  <div key={item} className="rounded-[20px] border border-white/10 bg-white/10 p-4 text-sm text-slate-200">
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container-shell py-20">
        <div className="rounded-[32px] border border-slate-200 bg-white p-8 shadow-[0_25px_70px_-35px_rgba(30,42,71,0.25)] lg:p-10">
          <div className="mb-8 max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#D4A63F]">FAQ</p>
            <h2 className="mt-3 text-3xl font-semibold text-[#1E2A47]">Questions clients ask before hiring execution teams.</h2>
          </div>
          <div className="space-y-3">
            {faqs.map((faq) => (
              <details key={faq.question} className="group rounded-[20px] border border-slate-200 bg-slate-50 p-4">
                <summary className="cursor-pointer list-none text-lg font-medium text-slate-900">{faq.question}</summary>
                <p className="mt-3 text-sm leading-7 text-slate-600">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="container-shell py-20">
        <div className="rounded-[34px] border border-slate-200 bg-gradient-to-r from-[#FFF8E8] via-white to-[#F4F8FC] p-10 text-center shadow-[0_20px_70px_-30px_rgba(15,23,42,0.22)] lg:p-14">
          <Badge variant="gold" className="mb-5">Ready to build</Badge>
          <h2 className="text-3xl font-semibold text-[#1E2A47] sm:text-4xl">Ready to Start Construction?</h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg leading-8 text-slate-600">Bring clarity and confidence to your next build with verified execution partners on BONYAN.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to={ROUTES.execution} className="button-ripple">
              <Button className="rounded-full bg-[#D4A63F] px-7 text-[#1E2A47] hover:bg-[#c08f2f]">Request Execution</Button>
            </Link>
              <Link to={ROUTES.engineers} className="button-ripple">
              <Button variant="outline" className="rounded-full border-slate-300 bg-white px-7 text-slate-700 hover:bg-slate-50">Browse Contractors</Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
