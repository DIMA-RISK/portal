import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';

type Profile = { id: string; email?: string; full_name?: string; role?: string };

export default async function CEODashboard({ profile }: { profile: Profile }) {
  const supabase = await createClient();

  // Pull runway months and basic metrics
  const { data: runwayRes } = await supabase.from('company_metrics').select('key, value').eq('key', 'runway_months').limit(1).single();
  const runwayMonths = runwayRes?.value ?? null;

  const { data: cashRes } = await supabase.from('company_metrics').select('key, value').eq('key', 'cash_position').limit(1).single();
  const cashPosition = cashRes?.value ?? null;

  const { data: burnRes } = await supabase.from('company_metrics').select('key, value').eq('key', 'burn_rate').limit(1).single();
  const burnRateMetric = Number(burnRes?.value ?? 0);

  // Pull CTO infra burn total
  const { data: infra } = await supabase.from('company_financials').select('amount, frequency').eq('category', 'infra');
  const infraMonthly = (infra ?? []).reduce((sum: number, r: any) => {
    const amt = Number(r.amount ?? 0);
    const freq = (r.frequency ?? 'monthly').toLowerCase();
    return sum + (freq === 'annual' ? amt / 12 : amt);
  }, 0);

  // Other financials (payroll, tools, misc) — read from company_financials
  const { data: other } = await supabase.from('company_financials').select('category, amount').in('category', ['payroll','tools','misc']);
  const othersTotal = (other ?? []).reduce((s: number, r: any) => s + Number(r.amount ?? 0), 0);

  const totalBurn = infraMonthly + othersTotal + burnRateMetric;

  // Headcount and beta users
  const { data: headcountRes } = await supabase.from('company_metrics').select('key, value').eq('key', 'headcount').limit(1).single();
  const headcount = headcountRes?.value ?? null;

  const { data: betaRes } = await supabase.from('company_metrics').select('key, value').eq('key', 'beta_user_count').limit(1).single();
  const betaCount = betaRes?.value ?? null;

  // Known issues counts
  const { data: openIssues } = await supabase.from('known_issues').select('id', { count: 'exact' }).eq('status', 'open');
  const { data: resolvedIssues } = await supabase.from('known_issues').select('id', { count: 'exact' }).eq('status', 'resolved');

  return (
    <div className="p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">CEO Dashboard</h1>
          <p className="text-sm text-muted-foreground">{profile?.full_name ?? profile?.email}</p>
        </div>
        <div className="flex gap-2">
          <Link href="/dashboard/ceo/board" className="rounded bg-brand px-3 py-2 text-white">Board-ready PDF</Link>
        </div>
      </div>

      <section className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded border p-4">
          <div className="text-sm text-muted-foreground">Runway (months)</div>
          <div className="text-xl font-semibold">{runwayMonths ?? '—'}</div>
        </div>

        <div className="rounded border p-4">
          <div className="text-sm text-muted-foreground">Cash position</div>
          <div className="text-xl font-semibold">{cashPosition ?? '—'}</div>
        </div>

        <div className="rounded border p-4">
          <div className="text-sm text-muted-foreground">Overall burn</div>
          <div className="text-xl font-semibold">${totalBurn.toFixed ? totalBurn.toFixed(2) : totalBurn}</div>
        </div>
      </section>

      <section className="mt-6">
        <h2 className="font-semibold">CTO infra contribution</h2>
        <div className="mt-2">Infra monthly burn: ${infraMonthly.toFixed(2)}</div>
        <div className="mt-1 text-sm text-muted-foreground">Payroll/Tools/Misc (editable in Finance)</div>
      </section>

      <section className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded border p-4">
          <h3 className="font-medium">Budget vs Actual</h3>
          <p className="text-sm text-muted-foreground">(aggregated across categories)</p>
        </div>

        <div className="rounded border p-4">
          <h3 className="font-medium">Equity / Cap Table (snapshot)</h3>
          <pre className="mt-2 text-sm">Founder: 60%\nInvestors: 30%\nOption Pool: 10%</pre>
        </div>
      </section>

      <section className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded border p-4">
          <div className="text-sm text-muted-foreground">Headcount</div>
          <div className="text-xl font-semibold">{headcount ?? '—'}</div>
        </div>

        <div className="rounded border p-4">
          <div className="text-sm text-muted-foreground">Beta users</div>
          <div className="text-xl font-semibold">{betaCount ?? '—'}</div>
        </div>

        <div className="rounded border p-4">
          <div className="text-sm text-muted-foreground">Known issues (open / resolved)</div>
          <div className="text-xl font-semibold">{(openIssues ?? []).length} / {(resolvedIssues ?? []).length}</div>
        </div>
      </section>
    </div>
  );
}
