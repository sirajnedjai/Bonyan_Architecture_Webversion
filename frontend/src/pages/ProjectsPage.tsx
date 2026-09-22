import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Building2,
  CalendarRange,
  ChartNoAxesCombined,
  Compass,
  FileText,
  Layers3,
  PackageOpen,
  PencilRuler,
  ShieldCheck,
  Sparkles,
  Users,
  Wrench,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button } from '@/components/ui';
import { FilterBar, ProgressBar, ProjectCard, StatisticCard, Timeline } from '@/features/projects';
import { ROUTES } from '@/constants/routes';

const categories = ['All', 'Residential', 'Commercial', 'Industrial', 'Infrastructure', 'Healthcare', 'Education', 'Urban Development', 'Government'];

const featuredProjects = [
  {
    title: 'Riverfront District Expansion',
    client: 'City Authority',
    location: 'Abu Dhabi',
    budget: 'AED 42M',
    duration: '18 months',
    status: 'In Progress',
    progress: 74,
    office: 'Northline Engineering',
    lead: 'Mona Rahman',
    description: 'A multi-phase urban development program combining civil, structural, and infrastructure coordination.',
  },
  {
    title: 'Medical Campus Retrofit',
    client: 'Al Safa Hospitals',
    location: 'Dubai',
    budget: 'AED 18M',
    duration: '9 months',
    status: 'Under Review',
    progress: 52,
    office: 'Apex Design Office',
    lead: 'Nabil Hussein',
    description: 'Complex renovation planning with strict healthcare compliance and phased execution needs.',
  },
  {
    title: 'Smart Logistics Hub',
    client: 'Aster Group',
    location: 'Riyadh',
    budget: 'AED 29M',
    duration: '12 months',
    status: 'Planning',
    progress: 28,
    office: 'Prime Structural Studio',
    lead: 'Sara Khamis',
    description: 'Integrated workflow for industrial infrastructure planning and approvals.',
  },
];

const projectCards = [
  {
    title: 'Residential Tower Design',
    category: 'Residential',
    client: 'Royal View Developments',
    location: 'Jeddah',
    budget: 'AED 11.2M',
    timeline: '6 months',
    progress: 86,
    status: 'In Progress',
    engineer: 'Lina Haddad',
    office: 'BluePeak Studio',
    image: 'https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=1200&q=80',
  },
  {
    title: 'Airport Terminal Upgrade',
    category: 'Infrastructure',
    client: 'National Aviation Authority',
    location: 'Muscat',
    budget: 'AED 24.8M',
    timeline: '10 months',
    progress: 68,
    status: 'Quotation',
    engineer: 'Khaled Alvi',
    office: 'Civic Works Office',
    image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80',
  },
  {
    title: 'Hospital Expansion',
    category: 'Healthcare',
    client: 'MediCare Partners',
    location: 'Doha',
    budget: 'AED 15.6M',
    timeline: '8 months',
    progress: 72,
    status: 'Under Review',
    engineer: 'Rami Salem',
    office: 'Healthline Engineering',
    image: 'https://images.unsplash.com/photo-1584515933487-779824d29309?auto=format&fit=crop&w=1200&q=80',
  },
  {
    title: 'Government Office Complex',
    category: 'Government',
    client: 'Ministry of Infrastructure',
    location: 'Manama',
    budget: 'AED 31M',
    timeline: '14 months',
    progress: 54,
    status: 'Planning',
    engineer: 'Yasmeen Faris',
    office: 'Urban Bridge Labs',
    image: 'https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1200&q=80',
  },
  {
    title: 'Retail Mall Fit-Out',
    category: 'Commercial',
    client: 'Harbor Retail',
    location: 'Kuwait City',
    budget: 'AED 8.1M',
    timeline: '5 months',
    progress: 91,
    status: 'Completed',
    engineer: 'Noor Badr',
    office: 'Vertex Interiors',
    image: 'https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?auto=format&fit=crop&w=1200&q=80',
  },
  {
    title: 'Industrial Plant Upgrade',
    category: 'Industrial',
    client: 'Aqua Systems',
    location: 'Sharjah',
    budget: 'AED 19.4M',
    timeline: '9 months',
    progress: 63,
    status: 'In Progress',
    engineer: 'Dania Sayegh',
    office: 'Field Forge Engineering',
    image: 'https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=1200&q=80',
  },
  {
    title: 'University Innovation Centre',
    category: 'Education',
    client: 'Global Education Foundation',
    location: 'Ajman',
    budget: 'AED 12.7M',
    timeline: '7 months',
    progress: 81,
    status: 'In Progress',
    engineer: 'Ahmed El-Tayeb',
    office: 'Studio Nine',
    image: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1200&q=80',
  },
  {
    title: 'Transit Hub Redevelopment',
    category: 'Urban Development',
    client: 'Metro Growth Authority',
    location: 'Abu Dhabi',
    budget: 'AED 26.5M',
    timeline: '11 months',
    progress: 47,
    status: 'Under Review',
    engineer: 'Hessa Nabil',
    office: 'Civic Point',
    image: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1200&q=80',
  },
  {
    title: 'Water Treatment Facility',
    category: 'Infrastructure',
    client: 'Desert Water Co.',
    location: 'Al Ain',
    budget: 'AED 14.9M',
    timeline: '8 months',
    progress: 95,
    status: 'Completed',
    engineer: 'Zaid Marwan',
    office: 'Flowline Associates',
    image: 'https://images.unsplash.com/photo-1581092919535-4ed7b2f8c9be?auto=format&fit=crop&w=1200&q=80',
  },
];

const stats = [
  { value: '2,500+', label: 'Completed Projects' },
  { value: '320+', label: 'Active Projects' },
  { value: '850+', label: 'Engineers Working' },
  { value: '120+', label: 'Engineering Offices' },
  { value: '98%', label: 'Client Satisfaction' },
];

const timelineSteps = [
  { title: 'Planning', description: 'Define scope, requirements, and delivery strategy.', icon: Compass },
  { title: 'Quotation', description: 'Receive tailored offers and compare experts.', icon: FileText },
  { title: 'Approval', description: 'Confirm timelines, budgets, and collaboration scope.', icon: ShieldCheck },
  { title: 'Execution', description: 'Monitor workstreams and maintain transparent updates.', icon: Wrench },
  { title: 'Inspection', description: 'Review quality, compliance, and handover readiness.', icon: ChartNoAxesCombined },
  { title: 'Completion', description: 'Close the loop with delivery review and feedback.', icon: CalendarRange },
];

const collaborationItems = [
  'Clients define goals and budgets',
  'Offices propose delivery plans',
  'Independent engineers join the workflow',
  'Execution teams coordinate with live updates',
];

const caseStudies = [
  {
    title: 'Smart Transit Redevelopment',
    challenge: 'Coordinating multidisciplinary stakeholders under a strict public-sector timeline.',
    solution: 'BONYAN centralized procurement, communication, and milestone tracking across consultants and contractors.',
    result: 'Delivery was accelerated by 22% while reducing approval delays.',
    testimonial: 'The transparency gave our leadership team confidence from kickoff through handover.',
  },
  {
    title: 'Healthcare Facility Modernization',
    challenge: 'Balancing complex compliance demands with a tight occupancy schedule.',
    solution: 'The platform aligned engineering offices, site teams, and review checkpoints in a single workspace.',
    result: 'The renovation stayed within budget and launched on schedule.',
    testimonial: 'We had complete visibility across every milestone and decision.',
  },
  {
    title: 'Commercial Campus Expansion',
    challenge: 'Managing design updates across several specialist consultants.',
    solution: 'BONYAN simplified document sharing and progress visibility through structured project workflows.',
    result: 'The client received faster feedback cycles and a more predictable delivery path.',
    testimonial: 'It felt like a premium project management environment rather than a simple portal.',
  },
];

const testimonials = [
  {
    name: 'Mariam Abdulla',
    company: 'Apex Urban Group',
    review: 'The project visibility is exceptional. We always know where every decision stands.',
  },
  {
    name: 'Rashid Al-Khatib',
    company: 'Northline Construction',
    review: 'We manage our engineering partners with far more clarity and much less friction.',
  },
  {
    name: 'Hala Sharif',
    company: 'Sage Development',
    review: 'BONYAN brings enterprise-scale coordination to projects of every size.',
  },
];

const faqs = [
  {
    question: 'How do I start a project?',
    answer: 'Create a project brief, define your scope, and invite the right engineering office or specialist through BONYAN.',
  },
  {
    question: 'How are engineering offices selected?',
    answer: 'You can review verified offices, compare capabilities, and choose the best fit based on expertise and delivery history.',
  },
  {
    question: 'Can I track project progress?',
    answer: 'Yes. Every project includes live progress updates, milestone visibility, and communication history.',
  },
  {
    question: 'How do quotations work?',
    answer: 'Professionals can submit structured quotations, and you can compare them directly before accepting a proposal.',
  },
];

export const ProjectsPage = () => {
  const [activeCategory, setActiveCategory] = useState('All');
  const [openFaq, setOpenFaq] = useState(0);

  const filteredProjects =
    activeCategory === 'All'
      ? projectCards
      : projectCards.filter((project) => project.category === activeCategory);

  return (
    <div className="bg-[#FAFAFA] pb-16 text-slate-900">
      <section className="container-shell relative overflow-hidden py-16 md:py-24">
        <div className="absolute inset-x-0 top-0 -z-10 h-[430px] rounded-[48px] bg-[radial-gradient(circle_at_top_left,_rgba(212,166,63,0.2),_transparent_40%),radial-gradient(circle_at_top_right,_rgba(30,42,71,0.12),_transparent_35%)]" />
        <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35 }} className="max-w-3xl">
            <Badge variant="gold" className="mb-5">Enterprise project oversight</Badge>
            <h1 className="text-4xl font-semibold leading-tight text-[#1E2A47] sm:text-5xl lg:text-6xl">Engineering Projects</h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
              Track engineering projects from planning to completion while collaborating with offices and professionals through BONYAN.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to={ROUTES.projects} className="button-ripple">
                <Button className="rounded-full bg-[#D4A63F] px-7 text-[#1E2A47] hover:bg-[#c08f2f]">
                  Browse Projects
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to={ROUTES.projects} className="button-ripple">
                <Button variant="outline" className="rounded-full border-slate-300 bg-white px-7 text-slate-700 hover:bg-slate-50">
                  Start New Project
                </Button>
              </Link>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35, delay: 0.05 }} className="relative">
            <div className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-[0_30px_80px_-30px_rgba(30,42,71,0.3)]">
              <div className="rounded-[28px] border border-slate-200 bg-gradient-to-br from-[#1E2A47] to-[#304A6C] p-6 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium uppercase tracking-[0.3em] text-slate-300">Live Project Studio</p>
                    <h2 className="mt-2 text-2xl font-semibold">Construction planning dashboard</h2>
                  </div>
                  <div className="rounded-full bg-white/10 p-3">
                    <Layers3 className="h-6 w-6" />
                  </div>
                </div>
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
                    <div className="flex items-center gap-2 text-sm text-slate-200">
                      <PackageOpen className="h-4 w-4 text-[#D4A63F]" />
                      Project health
                    </div>
                    <p className="mt-3 text-3xl font-semibold">92%</p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
                    <div className="flex items-center gap-2 text-sm text-slate-200">
                      <Users className="h-4 w-4 text-[#D4A63F]" />
                      Active partners
                    </div>
                    <p className="mt-3 text-3xl font-semibold">14</p>
                  </div>
                </div>
                <div className="mt-6 rounded-[24px] bg-white/10 p-4 backdrop-blur-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-300">Blueprint review</p>
                      <p className="mt-1 text-lg font-semibold">Approval path ready</p>
                    </div>
                    <div className="rounded-full bg-[#D4A63F] p-3 text-[#1E2A47]">
                      <PencilRuler className="h-5 w-5" />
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
        <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-[0_20px_60px_-30px_rgba(15,23,42,0.15)]">
          <div className="grid gap-4 lg:grid-cols-[1.4fr_0.8fr_0.8fr_0.8fr_0.8fr]">
            <div className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
              <label className="mb-2 block text-sm font-medium text-slate-600">Search projects</label>
              <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-3">
                <Compass className="h-4 w-4 text-[#D4A63F]" />
                <input aria-label="Search projects" placeholder="Search by title or client" className="w-full bg-transparent text-sm outline-none" />
              </div>
            </div>
            <div className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
              <label className="mb-2 block text-sm font-medium text-slate-600">Project Status</label>
              <select aria-label="Project status" className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none">
                <option>All</option>
                <option>Planning</option>
                <option>In Progress</option>
                <option>Under Review</option>
                <option>Completed</option>
              </select>
            </div>
            <div className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
              <label className="mb-2 block text-sm font-medium text-slate-600">Project Type</label>
              <select aria-label="Project type" className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none">
                <option>All</option>
                <option>Residential</option>
                <option>Commercial</option>
                <option>Infrastructure</option>
              </select>
            </div>
            <div className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
              <label className="mb-2 block text-sm font-medium text-slate-600">Location</label>
              <select aria-label="Location" className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none">
                <option>All regions</option>
                <option>Dubai</option>
                <option>Abu Dhabi</option>
                <option>Riyadh</option>
              </select>
            </div>
            <div className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
              <label className="mb-2 block text-sm font-medium text-slate-600">Sort By</label>
              <select aria-label="Sort by" className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none">
                <option>Newest</option>
                <option>Oldest</option>
                <option>Budget</option>
                <option>Deadline</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      <section className="container-shell py-20">
        <div className="mb-10 max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#D4A63F]">Featured projects</p>
          <h2 className="mt-3 text-3xl font-semibold text-[#1E2A47]">High-visibility initiatives backed by professional delivery teams.</h2>
        </div>
        <div className="grid gap-6 xl:grid-cols-3">
          {featuredProjects.map((project) => (
            <motion.article key={project.title} whileHover={{ y: -6 }} className="rounded-[28px] border border-slate-200 bg-white p-7 shadow-[0_20px_60px_-30px_rgba(15,23,42,0.18)]">
              <div className="flex items-center justify-between">
                <div className="rounded-full bg-[#FFF8E8] px-3 py-1 text-sm font-semibold text-[#D4A63F]">{project.status}</div>
                <div className="text-sm font-medium text-slate-500">{project.budget}</div>
              </div>
              <h3 className="mt-6 text-2xl font-semibold text-slate-900">{project.title}</h3>
              <p className="mt-3 text-sm leading-7 text-slate-600">{project.description}</p>
              <div className="mt-6 flex flex-wrap gap-2 text-sm text-slate-500">
                <span className="rounded-full bg-slate-50 px-3 py-1">{project.client}</span>
                <span className="rounded-full bg-slate-50 px-3 py-1">{project.location}</span>
                <span className="rounded-full bg-slate-50 px-3 py-1">{project.duration}</span>
              </div>
              <div className="mt-6">
                <ProgressBar value={project.progress} label="Delivery progress" />
              </div>
              <div className="mt-6 rounded-[20px] border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-[#D4A63F]" />
                  {project.office}
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <Users className="h-4 w-4 text-[#D4A63F]" />
                  Lead: {project.lead}
                </div>
              </div>
              <Link to={ROUTES.projects} className="button-ripple mt-6 inline-flex">
                <Button className="rounded-full bg-[#1E2A47] px-5 text-white hover:bg-[#24364F]">View Details</Button>
              </Link>
            </motion.article>
          ))}
        </div>
      </section>

      <section className="container-shell py-6">
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-5">
          {stats.map((stat) => (
            <StatisticCard key={stat.label} value={stat.value} label={stat.label} />
          ))}
        </div>
      </section>

      <section className="container-shell py-20">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#D4A63F]">Active projects</p>
            <h2 className="mt-3 text-3xl font-semibold text-[#1E2A47]">Live delivery across engineering disciplines.</h2>
          </div>
          <FilterBar categories={categories} activeCategory={activeCategory} onSelect={setActiveCategory} />
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={activeCategory} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }} className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {filteredProjects.map((project) => (
              <ProjectCard key={project.title} {...project} />
            ))}
          </motion.div>
        </AnimatePresence>
      </section>

      <section className="container-shell py-6">
        <div className="rounded-[32px] border border-slate-200 bg-white p-8 shadow-[0_25px_70px_-30px_rgba(30,42,71,0.18)] lg:p-10">
          <div className="mb-10 max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#D4A63F]">Project lifecycle</p>
            <h2 className="mt-3 text-3xl font-semibold text-[#1E2A47]">Structured delivery from concept through completion.</h2>
          </div>
          <div className="grid gap-4 lg:grid-cols-6">
            {timelineSteps.map((step, index) => (
              <Timeline key={step.title} icon={step.icon} title={step.title} description={step.description} index={index} />
            ))}
          </div>
        </div>
      </section>

      <section className="container-shell py-20">
        <div className="mb-10 max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#D4A63F]">Project categories</p>
          <h2 className="mt-3 text-3xl font-semibold text-[#1E2A47]">A platform built for every engineering domain.</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {['Residential', 'Commercial', 'Industrial', 'Infrastructure', 'Healthcare', 'Education', 'Urban Development', 'Government'].map((label) => (
            <motion.article key={label} whileHover={{ y: -4 }} className="rounded-[24px] border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 inline-flex rounded-2xl bg-[#FFF8E8] p-3 text-[#D4A63F]">
                <Building2 className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900">{label}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">Professional delivery workflows tailored for this project type.</p>
            </motion.article>
          ))}
        </div>
      </section>

      <section className="container-shell py-6">
        <div className="rounded-[32px] border border-slate-200 bg-[#1E2A47] p-8 text-white shadow-[0_30px_80px_-30px_rgba(30,42,71,0.5)] lg:p-10">
          <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#D4A63F]">Collaboration</p>
              <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">BONYAN connects every contributor in one transparent workflow.</h2>
            </div>
            <div className="rounded-[24px] border border-white/10 bg-white/10 p-6">
              <ul className="space-y-3 text-sm text-slate-200">
                {collaborationItems.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#D4A63F]" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="container-shell py-20">
        <div className="mb-10 max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#D4A63F]">Success stories</p>
          <h2 className="mt-3 text-3xl font-semibold text-[#1E2A47]">Real projects, measurable outcomes, and stronger delivery confidence.</h2>
        </div>
        <div className="grid gap-6 xl:grid-cols-3">
          {caseStudies.map((study) => (
            <motion.article key={study.title} whileHover={{ y: -6 }} className="rounded-[28px] border border-slate-200 bg-white p-7 shadow-[0_20px_60px_-30px_rgba(15,23,42,0.18)]">
              <div className="rounded-[20px] bg-gradient-to-br from-[#1E2A47] to-[#4A6B91] p-6 text-white">
                <p className="text-sm font-semibold uppercase tracking-[0.25em] text-slate-300">Case Study</p>
                <h3 className="mt-3 text-xl font-semibold">{study.title}</h3>
              </div>
              <div className="mt-6 space-y-4 text-sm text-slate-600">
                <div>
                  <p className="font-semibold text-slate-900">Challenge</p>
                  <p className="mt-1 leading-7">{study.challenge}</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900">Solution</p>
                  <p className="mt-1 leading-7">{study.solution}</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900">Result</p>
                  <p className="mt-1 leading-7">{study.result}</p>
                </div>
              </div>
              <p className="mt-6 rounded-[20px] bg-slate-50 p-4 text-sm leading-7 text-slate-600">“{study.testimonial}”</p>
              <Link to={ROUTES.projects} className="button-ripple mt-6 inline-flex">
                <Button variant="outline" className="rounded-full border-slate-200 bg-white text-slate-700 hover:bg-slate-50">Read More</Button>
              </Link>
            </motion.article>
          ))}
        </div>
      </section>

      <section className="container-shell py-6">
        <div className="grid gap-6 lg:grid-cols-3">
          {testimonials.map((item) => (
            <motion.article key={item.name} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="rounded-[28px] border border-slate-200 bg-white p-7 shadow-[0_20px_60px_-30px_rgba(15,23,42,0.18)]">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF8E8] text-lg font-semibold text-[#D4A63F]">
                  {item.name
                    .split(' ')
                    .map((word) => word[0])
                    .join('')}
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900">{item.name}</h3>
                  <p className="text-sm text-slate-500">{item.company}</p>
                </div>
              </div>
              <div className="mt-5 flex gap-1 text-[#D4A63F]">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Sparkles key={index} className="h-4 w-4" />
                ))}
              </div>
              <p className="mt-4 text-sm leading-7 text-slate-600">“{item.review}”</p>
            </motion.article>
          ))}
        </div>
      </section>

      <section className="container-shell py-20">
        <div className="rounded-[32px] border border-slate-200 bg-white p-8 shadow-[0_25px_70px_-35px_rgba(30,42,71,0.25)] lg:p-10">
          <div className="mb-8 max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#D4A63F]">FAQ</p>
            <h2 className="mt-3 text-3xl font-semibold text-[#1E2A47]">Questions clients ask before launching projects.</h2>
          </div>
          <div className="space-y-3">
            {faqs.map((faq, index) => {
              const isOpen = openFaq === index;
              return (
                <div key={faq.question} className="rounded-[20px] border border-slate-200 bg-slate-50">
                  <button className="flex w-full items-center justify-between px-5 py-4 text-left" aria-expanded={isOpen} onClick={() => setOpenFaq(isOpen ? -1 : index)}>
                    <span className="text-lg font-medium text-slate-900">{faq.question}</span>
                    <span className="text-2xl text-[#D4A63F]">{isOpen ? '−' : '+'}</span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen ? (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
                        <p className="px-5 pb-5 text-sm leading-7 text-slate-600">{faq.answer}</p>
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
        <div className="rounded-[34px] border border-slate-200 bg-gradient-to-r from-[#FFF8E8] via-white to-[#F4F8FC] p-10 text-center shadow-[0_20px_70px_-30px_rgba(15,23,42,0.22)] lg:p-14">
          <Badge variant="gold" className="mb-5">Start your next project</Badge>
          <h2 className="text-3xl font-semibold text-[#1E2A47] sm:text-4xl">Ready to Launch Your Engineering Project?</h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg leading-8 text-slate-600">Bring clarity, confidence, and professional delivery to every ambitious engineering initiative.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to={ROUTES.projects} className="button-ripple">
              <Button className="rounded-full bg-[#D4A63F] px-7 text-[#1E2A47] hover:bg-[#c08f2f]">Start Project</Button>
            </Link>
            <Link to={ROUTES.register} className="button-ripple">
              <Button variant="outline" className="rounded-full border-slate-300 bg-white px-7 text-slate-700 hover:bg-slate-50">Create Account</Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
