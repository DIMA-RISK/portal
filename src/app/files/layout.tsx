import Link from 'next/link';
import { LogOut, ShieldCheck } from "lucide-react";
import { requireUser } from "@/lib/dal";
import { logout } from "@/app/login/actions";
import ToastProvider from "./_components/ToastProvider";

export default async function FilesLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const initials = (user.email ?? "?").slice(0, 2).toUpperCase();

  return (
    <ToastProvider>
      <div className="flex min-h-screen flex-col bg-canvas">
        <header className="sticky top-0 z-40 flex h-[60px] items-center justify-between border-b border-brand/18 bg-chrome px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-ctrl bg-brand/12 text-brand-2">
              <ShieldCheck size={17} strokeWidth={2} />
            </div>
            <span className="text-[0.95rem] font-semibold text-text">DIMA Internal Portal</span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="rounded-ctrl border border-slate-700/80 bg-slate-900/60 px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
            >
              Dashboard
            </Link>
            <Link
              href="/email"
              className="rounded-ctrl border border-slate-700/80 bg-slate-900/60 px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
            >
              Email
            </Link>
            <span className="text-[0.8rem] text-text/60">{user.email}</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-2 text-[0.7rem] font-semibold text-white">
              {initials}
            </div>
            <form action={logout}>
              <button
                type="submit"
                title="Log out"
                className="flex h-8 w-8 items-center justify-center rounded-ctrl text-text/50 transition-colors hover:bg-brand/10 hover:text-text"
              >
                <LogOut size={16} />
              </button>
            </form>
          </div>
        </header>

        <main className="flex-1 px-6 py-7 sm:px-8">{children}</main>
      </div>
    </ToastProvider>
  );
}
