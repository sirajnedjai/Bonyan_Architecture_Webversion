import { CheckCircle2, ChevronRight, ShieldCheck, BellRing, Palette, Languages, Lock, FolderKanban, FileText, Wallet, Plug2, CreditCard, Info, AlertTriangle } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface NavItem {
  label: string;
  icon: LucideIcon;
  active?: boolean;
}

const items: NavItem[] = [
  { label: 'General', icon: CheckCircle2, active: true },
  { label: 'Security', icon: Lock },
  { label: 'Notifications', icon: BellRing },
  { label: 'Appearance', icon: Palette },
  { label: 'Language & Region', icon: Languages },
  { label: 'Privacy', icon: ShieldCheck },
  { label: 'Project Preferences', icon: FolderKanban },
  { label: 'Documents', icon: FileText },
  { label: 'Payments', icon: Wallet },
  { label: 'Connected Accounts', icon: Plug2 },
  { label: 'API & Integrations', icon: Plug2 },
  { label: 'Billing', icon: CreditCard },
  { label: 'About', icon: Info },
  { label: 'Danger Zone', icon: AlertTriangle },
];

export const SettingsSidebar = () => {
  return (
    <div className="rounded-[24px] border border-slate-200 bg-slate-50/70 p-4">
      <div className="mb-4 rounded-[18px] border border-slate-200 bg-white p-4">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#D4A63F]">Workspace settings</p>
        <h2 className="mt-2 text-lg font-semibold text-[#1E2A47]">Control center</h2>
      </div>
      <nav className="space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button key={item.label} className={`flex w-full items-center justify-between rounded-[16px] px-3 py-3 text-left text-sm font-medium transition ${item.active ? 'bg-[#1E2A47] text-white shadow-md' : 'text-slate-600 hover:bg-white hover:text-[#1E2A47]'}`}>
              <span className="flex items-center gap-3">
                <Icon className="h-4 w-4" />
                {item.label}
              </span>
              <ChevronRight className="h-4 w-4" />
            </button>
          );
        })}
      </nav>
    </div>
  );
};
