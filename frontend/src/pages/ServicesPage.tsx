import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Blocks,
  Building2,
  CircleDollarSign,
  Compass,
  Cpu,
  FileCheck2,
  Gauge,
  Landmark,
  Layers3,
  PenTool,
  Ruler,
  ShieldCheck,
  Sparkles,
  Users,
  Wrench,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button } from '@/components/ui';
import { FeatureCard, ServiceCard, StatisticCard } from '@/features/services';
import { ROUTES } from '@/constants/routes';

type ServiceCategory =
  | 'All'
  | 'Architecture'
  | 'Structural'
  | 'Electrical'
  | 'Mechanical'
  | 'Surveying'
  | 'Interior Design'
  | 'Urban Planning'
  | 'Landscape';

const categories: ServiceCategory[] = [
  'All',
  'Architecture',
  'Structural',
  'Electrical',
  'Mechanical',
  'Surveying',
  'Interior Design',
  'Urban Planning',
  'Landscape',
];

const services = [
  {
    title: 'Project Planning',
    description: 'Align scope, milestones, and delivery strategy from day one.',
    features: ['Scope validation', 'Milestone planning', 'Risk review'],
    responseTime: 'Under 12 hours',
    startingPrice: 'From AED 2,500',
    icon: Compass,
    accent: 'linear-gradient(135deg, #FFF4D2 0%, #FBE9B3 100%)',
    category: 'Architecture' as const,
  },
  {
    title: 'Architectural Design',
    description: 'Premium design concepts tailored for buildability and brand identity.',
    features: ['Concept development', 'Space planning', 'Design packages'],
    responseTime: '24-hour turnaround',
    startingPrice: 'From AED 5,000',
    icon: Building2,
    accent: 'linear-gradient(135deg, #E8F0FF 0%, #D6E4FF 100%)',
    category: 'Architecture' as const,
  },
  {
    title: 'Structural Engineering',
    description: 'Safe and efficient structural systems backed by engineering rigor.',
    features: ['Load analysis', 'Material strategy', 'Compliance review'],
    responseTime: 'Same day support',
    startingPrice: 'From AED 4,800',
    icon: Landmark,
    accent: 'linear-gradient(135deg, #F6E9FF 0%, #EBD8FF 100%)',
    category: 'Structural' as const,
  },
  {
    title: 'Electrical Engineering',
    description: 'Smart power systems, lighting design, and integrated infrastructure.',
    features: ['Power layouts', 'Lighting studies', 'Energy efficiency'],
    responseTime: 'Under 18 hours',
    startingPrice: 'From AED 3,900',
    icon: Zap,
    accent: 'linear-gradient(135deg, #E7F8F0 0%, #D5F1E2 100%)',
    category: 'Electrical' as const,
  },
  {
    title: 'Mechanical Engineering',
    description: 'HVAC, plumbing, and building service coordination for smooth operations.',
    features: ['HVAC design', 'Plumbing coordination', 'System efficiency'],
    responseTime: '12-hour response',
    startingPrice: 'From AED 3,600',
    icon: Wrench,
    accent: 'linear-gradient(135deg, #E8F6FF 0%, #D6ECF9 100%)',
    category: 'Mechanical' as const,
  },
  {
    title: 'Construction Supervision',
    description: 'On-site oversight and quality control to keep projects on track.',
    features: ['Site inspections', 'Progress reporting', 'Issue resolution'],
    responseTime: 'Priority scheduling',
    startingPrice: 'From AED 6,200',
    icon: ShieldCheck,
    accent: 'linear-gradient(135deg, #FFF1E8 0%, #FFE6D1 100%)',
    category: 'Structural' as const,
  },
  {
    title: 'Quantity Surveying',
    description: 'Accurate cost tracking and procurement planning for informed decisions.',
    features: ['BOQ creation', 'Cost monitoring', 'Budget control'],
    responseTime: '24-hour response',
    startingPrice: 'From AED 2,200',
    icon: BarChart3,
    accent: 'linear-gradient(135deg, #F3F3FF 0%, #E3E4FF 100%)',
    category: 'Surveying' as const,
  },
  {
    title: 'Cost Estimation',
    description: 'Data-backed estimates that help clients plan with confidence.',
    features: ['Benchmarking', 'Tender support', 'Cost optimization'],
    responseTime: 'Fast estimate delivery',
    startingPrice: 'From AED 1,800',
    icon: CircleDollarSign,
    accent: 'linear-gradient(135deg, #F7F0E5 0%, #F0E1CB 100%)',
    category: 'Surveying' as const,
  },
  {
    title: 'Engineering Consultation',
    description: 'Strategic advice on technical direction, feasibility, and design trades.',
    features: ['Feasibility studies', 'Technical guidance', 'Decision support'],
    responseTime: 'Same day consult',
    startingPrice: 'From AED 3,000',
    icon: Cpu,
    accent: 'linear-gradient(135deg, #EDEBFF 0%, #DFDAFF 100%)',
    category: 'Architecture' as const,
  },
  {
    title: 'Permit Management',
    description: 'Streamlined submission planning and compliance coordination.',
    features: ['Submission tracking', 'Authority coordination', 'Document management'],
    responseTime: 'Priority handling',
    startingPrice: 'From AED 2,700',
    icon: FileCheck2,
    accent: 'linear-gradient(135deg, #FFF3DF 0%, #FFE9BA 100%)',
    category: 'Urban Planning' as const,
  },
  {
    title: 'BIM Modeling',
    description: 'Integrated digital models for better collaboration and coordination.',
    features: ['3D model setup', 'Clash detection', 'Data-rich deliverables'],
    responseTime: 'Under 16 hours',
    startingPrice: 'From AED 4,500',
    icon: Layers3,
    accent: 'linear-gradient(135deg, #E8F5F2 0%, #D9F1EA 100%)',
    category: 'Architecture' as const,
  },
  {
    title: 'Interior Design',
    description: 'Elegant interior direction that pairs functionality with premium aesthetics.',
    features: ['Space styling', 'Material selection', 'Finished presentation'],
    responseTime: '24-hour response',
    startingPrice: 'From AED 3,200',
    icon: PenTool,
    accent: 'linear-gradient(135deg, #F9E6FF 0%, #F0CBFF 100%)',
    category: 'Interior Design' as const,
  },
];

const featureCards = [
  {
    title: 'Verified Professionals',
    description: 'Every engineer and office is vetted for technical quality, responsiveness, and delivery history.',
    icon: BadgeCheck,
  },
  {
    title: 'Secure Payments',
    description: 'Protect your budget with escrow-ready workflows, transparent milestones, and trusted invoicing.',
    icon: ShieldCheck,
  },
  {
    title: 'Fast Project Delivery',
    description: 'Accelerate decisions with rapid reviews, milestone updates, and coordinated execution.',
    icon: Gauge,
  },
  {
    title: 'Quality Assurance',
    description: 'Receive refined deliverables with structured review checkpoints and professional oversight.',
    icon: Award,
  },
];

const workflowSteps = [
  { title: 'Submit Project', explanation: 'Share your scope, timeline, and location through a guided request.', icon: FileCheck2 },
  { title: 'Receive Quotations', explanation: 'Compare tailored offers from verified experts in your discipline.', icon: Sparkles },
  { title: 'Choose Engineer', explanation: 'Select the right professional based on portfolio, response, and fit.', icon: Users },
  { title: 'Project Execution', explanation: 'Coordinate tasks, approvals, and milestones in one secure workspace.', icon: Blocks },
  { title: 'Completion & Review', explanation: 'Review results, close the project, and leave feedback for future collaboration.', icon: Award },
];

const stats = [
  { value: 1500, suffix: '+', label: 'Projects Completed' },
  { value: 800, suffix: '+', label: 'Professional Engineers' },
  { value: 120, suffix: '+', label: 'Engineering Offices' },
  { value: 98, suffix: '%', label: 'Client Satisfaction' },
  { value: 50, suffix: '+', label: 'Cities Served' },
];

const featuredServices = [
  {
    title: 'Enterprise Project Leadership',
    description: 'Coordinate multidisciplinary delivery with premium oversight from project kickoff to handover.',
    benefits: ['Dedicated program support', 'Milestone governance', 'Executive reporting'],
    accent: 'from-[#1E2A47] via-[#334A6D] to-[#D4A63F]',
  },
  {
    title: 'BIM-Driven Design Coordination',
    description: 'Link design intent, cost, and construction planning through centralized digital workflows.',
    benefits: ['Model coordination', 'Faster approvals', 'Collision prevention'],
    accent: 'from-[#D4A63F] via-[#F1D79A] to-[#FFF8E8]',
  },
  {
    title: 'Premium Architectural Advisory',
    description: 'Blend creativity and technical discipline to shape distinctive, build-ready spaces.',
    benefits: ['Concept refinement', 'Feasibility study', 'Vision alignment'],
    accent: 'from-[#24364F] via-[#4B678B] to-[#C6D7EA]',
  },
];

const testimonials = [
  {
    name: 'Sarah Al-Mansoori',
    company: 'Aldar Development',
    review: 'The platform helped us align architects, consultants, and site teams in one intelligent workflow. Delivery felt seamless.',
  },
  {
    name: 'Omar Haddad',
    company: 'Blue Horizon Engineering',
    review: 'Professional quality, quick quoting, and excellent communication. BONYAN gave us confidence at every milestone.',
  },
  {
    name: 'Lina Farhan',
    company: 'Urban Form Studio',
    review: 'We found the right engineering partners in days instead of weeks. The experience felt premium and efficient.',
  },
];

const faqs = [
  {
    question: 'How do I request a project?',
    answer: 'Submit your brief, upload supporting files, and define your timeline. BONYAN then connects you with suitable professionals and quotations.',
  },
  {
    question: 'How are engineers verified?',
    answer: 'Every professional profile is reviewed for credentials, references, portfolio quality, and historical responsiveness.',
  },
  {
    question: 'How does payment work?',
    answer: 'You can review quotations, approve milestones, and make secure payments through the platform with clear tracking.',
  },
  {
    question: 'Can I hire engineering offices?',
    answer: 'Yes. You can engage independent engineers or full engineering offices depending on the complexity and delivery model you need.',
  },
];

export const ServicesPage = () => {
  const [activeCategory, setActiveCategory] = useState<ServiceCategory>('All');
  const [openFaq, setOpenFaq] = useState(0);
  const [animatedValues, setAnimatedValues] = useState<number[]>(stats.map(() => 0));

  useEffect(() => {
    const duration = 1400;
    const startTime = performance.now();

    const tick = (currentTime: number) => {
      const progress = Math.min((currentTime - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedValues(stats.map((item) => Math.round(item.value * eased)));

      if (progress < 1) {
        requestAnimationFrame(tick);
      }
    };

    const frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const filteredServices =
    activeCategory === 'All'
      ? services
      : services.filter((service) => service.category === activeCategory);

  return (
    <div className="bg-[#FAFAFA] pb-16 text-slate-900">
      <section className="container-shell relative overflow-hidden py-16 md:py-24">
        <div className="absolute inset-x-0 top-0 -z-10 h-[420px] rounded-[48px] bg-[radial-gradient(circle_at_top_left,_rgba(212,166,63,0.2),_transparent_40%),radial-gradient(circle_at_top_right,_rgba(30,42,71,0.12),_transparent_35%)]" />
        <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="max-w-3xl"
          >
            <Badge variant="gold" className="mb-5">
              Premium engineering services
            </Badge>
            <h1 className="text-4xl font-semibold leading-tight text-[#1E2A47] sm:text-5xl lg:text-6xl">
              Professional Engineering Services
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
              BONYAN connects clients, engineering offices, and independent engineers through a premium ecosystem for project planning,
              design, delivery, and review.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to={ROUTES.projects} className="button-ripple">
                <Button className="rounded-full bg-[#D4A63F] px-7 text-[#1E2A47] hover:bg-[#c08f2f]">
                  Explore Services
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to={ROUTES.register} className="button-ripple">
                <Button variant="outline" className="rounded-full border-slate-300 bg-white px-7 text-slate-700 hover:bg-slate-50">
                  Request a Project
                </Button>
              </Link>
            </div>
            <div className="mt-10 flex flex-wrap gap-4 text-sm text-slate-500">
              <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-4 py-2 shadow-sm">
                <Sparkles className="h-4 w-4 text-[#D4A63F]" />
                Trusted delivery network
              </div>
              <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-4 py-2 shadow-sm">
                <ShieldCheck className="h-4 w-4 text-[#D4A63F]" />
                Secure collaboration
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut', delay: 0.05 }}
            className="relative"
          >
            <div className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-[0_30px_80px_-30px_rgba(30,42,71,0.35)]">
              <div className="rounded-[28px] bg-gradient-to-br from-[#1E2A47] via-[#203452] to-[#4E6A92] p-6 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium uppercase tracking-[0.3em] text-slate-300">Project Studio</p>
                    <h2 className="mt-2 text-2xl font-semibold">Engineering operations, simplified</h2>
                  </div>
                  <div className="rounded-full bg-white/15 p-3">
                    <Ruler className="h-6 w-6" />
                  </div>
                </div>

                <div className="mt-8 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
                    <div className="flex items-center gap-2 text-sm font-medium text-slate-200">
                      <Blocks className="h-4 w-4 text-[#D4A63F]" />
                      Multi-discipline teams
                    </div>
                    <p className="mt-3 text-3xl font-semibold">24/7</p>
                  </div>
                  <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
                    <div className="flex items-center gap-2 text-sm font-medium text-slate-200">
                      <Users className="h-4 w-4 text-[#D4A63F]" />
                      Verified partners
                    </div>
                    <p className="mt-3 text-3xl font-semibold">800+</p>
                  </div>
                </div>

                <div className="mt-6 rounded-[24px] bg-white/10 p-5 backdrop-blur-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-300">Live collaboration</p>
                      <p className="mt-1 text-xl font-semibold">Design review in progress</p>
                    </div>
                    <div className="rounded-full bg-[#D4A63F] p-3 text-[#1E2A47]">
                      <Layers3 className="h-5 w-5" />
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
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#D4A63F]">Service categories</p>
            <h2 className="mt-2 text-3xl font-semibold text-[#1E2A47]">Browse by engineering specialty</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setActiveCategory(category)}
                className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                  activeCategory === category
                    ? 'border-[#D4A63F] bg-[#FFF8E8] text-[#1E2A47] shadow-sm'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-[#D4A63F] hover:text-[#1E2A47]'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeCategory}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="grid gap-6 md:grid-cols-2 xl:grid-cols-3"
          >
            {filteredServices.map((service) => (
              <ServiceCard
                key={service.title}
                title={service.title}
                description={service.description}
                features={service.features}
                responseTime={service.responseTime}
                startingPrice={service.startingPrice}
                icon={service.icon}
                accent={service.accent}
                badge={service.category}
              />
            ))}
          </motion.div>
        </AnimatePresence>
      </section>

      <section className="container-shell py-20">
        <div className="mb-10 max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#D4A63F]">Why BONYAN</p>
          <h2 className="mt-3 text-3xl font-semibold text-[#1E2A47] sm:text-4xl">
            A full-service platform designed for professional delivery.
          </h2>
        </div>
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {featureCards.map((feature) => (
            <FeatureCard key={feature.title} {...feature} />
          ))}
        </div>
      </section>

      <section className="container-shell py-6">
        <div className="rounded-[32px] border border-slate-200 bg-white p-8 shadow-[0_30px_70px_-30px_rgba(30,42,71,0.18)] lg:p-10">
          <div className="mb-10 max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#D4A63F]">How it works</p>
            <h2 className="mt-3 text-3xl font-semibold text-[#1E2A47]">From request to completed delivery in five clear steps.</h2>
          </div>
          <div className="grid gap-6 lg:grid-cols-5">
            {workflowSteps.map((step, index) => (
              <div key={step.title} className="relative flex flex-col rounded-[24px] border border-slate-200 bg-slate-50 p-5">
                {index < workflowSteps.length - 1 ? (
                  <div className="absolute -right-3 top-10 hidden h-px w-6 bg-slate-300 lg:block" />
                ) : null}
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1E2A47] text-[#D4A63F]">
                  <step.icon className="h-5 w-5" />
                </div>
                <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-full bg-[#D4A63F] text-sm font-semibold text-[#1E2A47]">
                  {index + 1}
                </div>
                <h3 className="text-lg font-semibold text-slate-900">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{step.explanation}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-shell py-20">
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-5">
          {stats.map((stat, index) => (
            <StatisticCard key={stat.label} value={animatedValues[index].toString()} label={stat.label} suffix={stat.suffix} />
          ))}
        </div>
      </section>

      <section className="container-shell py-6">
        <div className="mb-10 max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#D4A63F]">Featured services</p>
          <h2 className="mt-3 text-3xl font-semibold text-[#1E2A47]">Premium engagement paths for ambitious teams.</h2>
        </div>
        <div className="grid gap-6 xl:grid-cols-3">
          {featuredServices.map((service) => (
            <motion.article
              key={service.title}
              whileHover={{ y: -6, scale: 1.01 }}
              className="overflow-hidden rounded-[30px] border border-slate-200 bg-white shadow-[0_20px_60px_-30px_rgba(15,23,42,0.2)]"
            >
              <div className={`h-40 bg-gradient-to-br ${service.accent}`} />
              <div className="p-7">
                <h3 className="text-2xl font-semibold text-slate-900">{service.title}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-600">{service.description}</p>
                <ul className="mt-5 space-y-2 text-sm text-slate-600">
                  {service.benefits.map((benefit) => (
                    <li key={benefit} className="flex items-center gap-2">
                      <BadgeCheck className="h-4 w-4 text-[#D4A63F]" />
                      {benefit}
                    </li>
                  ))}
                </ul>
                <Link to={ROUTES.projects} className="button-ripple mt-6 inline-flex">
                  <Button className="rounded-full bg-[#1E2A47] px-5 text-white hover:bg-[#24364F]">
                    Request This Service
                  </Button>
                </Link>
              </div>
            </motion.article>
          ))}
        </div>
      </section>

      <section className="container-shell py-20">
        <div className="mb-10 max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#D4A63F]">Client feedback</p>
          <h2 className="mt-3 text-3xl font-semibold text-[#1E2A47]">Trusted by ambitious clients across the region.</h2>
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          {testimonials.map((testimonial) => (
            <motion.article
              key={testimonial.name}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              className="rounded-[28px] border border-slate-200 bg-white p-7 shadow-[0_20px_60px_-30px_rgba(15,23,42,0.18)]"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF8E8] text-lg font-semibold text-[#D4A63F]">
                  {testimonial.name
                    .split(' ')
                    .map((word) => word[0])
                    .join('')}
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900">{testimonial.name}</h3>
                  <p className="text-sm text-slate-500">{testimonial.company}</p>
                </div>
              </div>
              <div className="mt-5 flex gap-1 text-[#D4A63F]">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Sparkles key={index} className="h-4 w-4" />
                ))}
              </div>
              <p className="mt-4 text-sm leading-7 text-slate-600">“{testimonial.review}”</p>
            </motion.article>
          ))}
        </div>
      </section>

      <section className="container-shell py-6">
        <div className="rounded-[32px] border border-slate-200 bg-[#1E2A47] p-8 text-white shadow-[0_30px_80px_-30px_rgba(30,42,71,0.5)] lg:p-10">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#D4A63F]">Frequently asked questions</p>
              <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">Everything you need to know before you begin.</h2>
            </div>
          </div>
          <div className="mt-8 space-y-3">
            {faqs.map((faq, index) => {
              const isOpen = openFaq === index;
              return (
                <div key={faq.question} className="rounded-[20px] border border-white/10 bg-white/10">
                  <button
                    className="flex w-full items-center justify-between px-5 py-4 text-left"
                    onClick={() => setOpenFaq(isOpen ? -1 : index)}
                    aria-expanded={isOpen}
                  >
                    <span className="text-lg font-medium">{faq.question}</span>
                    <span className="text-2xl text-[#D4A63F]">{isOpen ? '−' : '+'}</span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen ? (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: 'easeOut' }}
                        className="overflow-hidden"
                      >
                        <p className="px-5 pb-5 text-sm leading-7 text-slate-300">{faq.answer}</p>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="container-shell py-20">
        <div className="rounded-[34px] border border-slate-200 bg-gradient-to-r from-[#FFF8E8] via-white to-[#F5F7FB] p-10 text-center shadow-[0_25px_70px_-30px_rgba(30,42,71,0.3)] lg:p-14">
          <Badge variant="gold" className="mb-5">
            Ready to begin?
          </Badge>
          <h2 className="text-3xl font-semibold text-[#1E2A47] sm:text-4xl">
            Ready to Start Your Engineering Project?
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg leading-8 text-slate-600">
            Join thousands of clients using BONYAN to connect with trusted engineering professionals and deliver smarter projects.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to={ROUTES.projects} className="button-ripple">
              <Button className="rounded-full bg-[#D4A63F] px-7 text-[#1E2A47] hover:bg-[#c08f2f]">
                Request a Project
              </Button>
            </Link>
            <Link to={ROUTES.engineers} className="button-ripple">
              <Button variant="outline" className="rounded-full border-slate-300 bg-white px-7 text-slate-700 hover:bg-slate-50">
                Browse Engineers
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
