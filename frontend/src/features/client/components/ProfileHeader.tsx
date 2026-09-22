import { Camera, CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui';
import type { AuthUser } from '@/types';

interface ProfileHeaderProps {
  user: AuthUser | null;
  onEditProfile: () => void;
  onChangePassword: () => void;
  onUploadAvatar: () => void;
}

export const ProfileHeader = ({ onChangePassword, onEditProfile, onUploadAvatar, user }: ProfileHeaderProps) => {
  return (
    <section className="overflow-hidden rounded-[32px] border border-slate-200 bg-white shadow-[0_24px_70px_-36px_rgba(15,23,42,0.18)]">
      <div className="h-40 bg-[linear-gradient(135deg,#1E2A47_0%,#D4A63F_100%)]" />
      <div className="px-6 pb-8 pt-0 sm:px-8 lg:px-10">
        <div className="-mt-16 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
            <div className="relative">
              <div className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-white bg-[#D4A63F]/20 text-3xl font-semibold text-[#1E2A47] shadow-xl sm:h-32 sm:w-32">
                {user?.name?.slice(0, 2).toUpperCase() ?? 'CU'}
              </div>
              <button onClick={onUploadAvatar} className="absolute bottom-1 right-1 flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-[#1E2A47] shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl">
                <Camera className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-3xl font-semibold text-[#1E2A47]">{user?.name ?? 'Client User'}</h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF7EE] px-3 py-1 text-sm font-semibold text-[#15803d]">
                  <CheckCircle2 className="h-4 w-4" /> Verified
                </span>
              </div>
              <div className="flex flex-wrap gap-2 text-sm text-slate-600">
                <span className="rounded-full bg-slate-100 px-3 py-1">Full Name: Amina Al-Sayed</span>
                <span className="rounded-full bg-slate-100 px-3 py-1">Client ID: CL-2048</span>
                <span className="rounded-full bg-slate-100 px-3 py-1">Role: Client</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button onClick={onEditProfile} className="rounded-full bg-[#D4A63F] px-5 text-[#1E2A47] hover:bg-[#c08f2f]">Edit Profile</Button>
            <Button onClick={onChangePassword} variant="outline" className="rounded-full border-slate-200 bg-white text-slate-700 hover:bg-slate-50">Change Password</Button>
          </div>
        </div>

        <div className="mt-8 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-[24px] border border-slate-200 bg-slate-50/70 p-5">
            <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
              <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 shadow-sm">
                <ShieldCheck className="h-4 w-4 text-[#D4A63F]" /> Account status: Active
              </span>
              <span className="rounded-full bg-white px-3 py-1 shadow-sm">Member since: Apr 2024</span>
              <span className="rounded-full bg-white px-3 py-1 shadow-sm">Last login: 2h ago</span>
            </div>
            <div className="mt-6 flex items-center justify-between gap-4 rounded-[20px] border border-slate-200 bg-white p-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#D4A63F]">Profile Completion</p>
                <p className="mt-2 text-2xl font-semibold text-[#1E2A47]">87%</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="h-3 w-28 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full w-[87%] rounded-full bg-[linear-gradient(90deg,#D4A63F_0%,#1E2A47_100%)]" />
                </div>
                <span className="text-sm font-semibold text-slate-500">Almost there</span>
              </div>
            </div>
          </div>

          <div className="rounded-[24px] border border-slate-200 bg-[linear-gradient(135deg,#FFF8E8_0%,#FFFFFF_100%)] p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1E2A47]">
              <Sparkles className="h-4 w-4 text-[#D4A63F]" /> Premium account overview
            </div>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              Your BONYAN client portal is fully synchronized with project updates, payments, and documents.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
