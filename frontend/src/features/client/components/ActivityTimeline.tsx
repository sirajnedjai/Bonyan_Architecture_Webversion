import { ArrowUpRight, FileText, MessageCircleMore, ShieldCheck, Wallet } from 'lucide-react';

interface ActivityItem {
  title: string;
  date: string;
  description: string;
  link: string;
  icon: 'project' | 'quotation' | 'payment' | 'document' | 'profile' | 'security' | 'message';
}

interface ActivityTimelineProps {
  activities: ActivityItem[];
}

const iconMap = {
  project: ShieldCheck,
  quotation: FileText,
  payment: Wallet,
  document: FileText,
  profile: ShieldCheck,
  security: ShieldCheck,
  message: MessageCircleMore,
};

export const ActivityTimeline = ({ activities }: ActivityTimelineProps) => {
  return (
    <section className="rounded-[30px] border border-slate-200 bg-white p-6 shadow-[0_24px_70px_-36px_rgba(15,23,42,0.16)]">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#D4A63F]">Recent Activity</p>
          <h2 className="mt-2 text-2xl font-semibold text-[#1E2A47]">Timeline</h2>
        </div>
      </div>
      <div className="space-y-4">
        {activities.map((activity) => {
          const Icon = iconMap[activity.icon];
          return (
            <div key={activity.title} className="flex gap-4 rounded-[20px] border border-slate-200 bg-slate-50 p-4">
              <div className="rounded-2xl bg-[#FFF8E8] p-3 text-[#D4A63F]">
                <Icon className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-semibold text-[#1E2A47]">{activity.title}</p>
                  <span className="text-sm text-slate-500">{activity.date}</span>
                </div>
                <p className="mt-2 text-sm leading-7 text-slate-600">{activity.description}</p>
                <a href="#" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[#1E2A47] hover:text-[#D4A63F]">
                  {activity.link} <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
