import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import CTO from './cto/Dashboard';
import CEO from './ceo/Dashboard';
import PlaceholderDashboard from './_components/PlaceholderDashboard';



export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: userRes } = await supabase.auth.getUser();
  const user = userRes?.user;

  if (!user) {
    return (
      <div className="min-h-screen bg-canvas">
        <header className="sticky top-0 z-40 flex items-center justify-between border-b border-brand/18 bg-chrome px-6 py-4">
          <span className="text-[0.95rem] font-semibold text-text">DIMA Internal Portal</span>
          <Link
            href="/files"
            className="rounded-ctrl border border-slate-700/80 bg-slate-900/60 px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
          >
            Files
          </Link>
        </header>
        <main className="px-6 py-7">
          <PlaceholderDashboard message="Please log in to view the dashboard." />
        </main>
      </div>
    );
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, email, full_name, role')
    .eq('id', user.id)
    .single();

  const safeProfile = profile ?? {
    id: user.id,
    email: user.email,
    full_name: user.email,
    role: 'Employee',
  };

  const roleRaw = safeProfile.role?.toString();
  const role = roleRaw?.toLowerCase();

  const content = !roleRaw ? (
    <PlaceholderDashboard
      message={`Welcome, ${safeProfile.full_name ?? safeProfile.email}. Your role is not set yet. Please contact your administrator to complete your profile.`}
    />
  ) : role === 'cto' ? (
    <CTO profile={safeProfile} />
  ) : role === 'ceo' || role === 'chief executive officer' ? (
    <CEO profile={safeProfile} />
  ) : (
    <PlaceholderDashboard
      message={`Welcome, ${safeProfile.full_name ?? safeProfile.email}. Current role: ${safeProfile.role}.`}
    />
  );

  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-brand/18 bg-chrome px-6 py-4">
        <div className="flex items-center gap-2.5">
          <span className="text-[0.95rem] font-semibold text-text">DIMA Internal Portal</span>
          <span className="text-[0.8rem] text-text/60">{safeProfile.role ? safeProfile.role : 'Role unavailable'}</span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/files"
            className="rounded-ctrl border border-slate-700/80 bg-slate-900/60 px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
          >
            Files
          </Link>
        </div>
      </header>
      <main className="px-6 py-7">{content}</main>
    </div>
  );
}
