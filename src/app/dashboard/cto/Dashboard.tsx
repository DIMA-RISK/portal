"use server";

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

type Profile = { id: string; email?: string; full_name?: string; role?: string };

export default async function CTODashboard({ profile }: { profile: Profile }) {
  const supabase = await createClient();

  // Active infra services
  const { data: infra } = await supabase
    .from('company_financials')
    .select('*')
    .eq('category', 'infra')
    .order('name', { ascending: true });

  // Compute monthly normalized costs
  const infraWithMonthly = (infra ?? []).map((row: any) => {
    const frequency = (row.frequency ?? 'monthly').toLowerCase();
    const amount = Number(row.amount ?? 0);
    const monthly = frequency === 'annual' ? amount / 12 : amount;
    return { ...row, monthly };
  });

  const monthlyTotal = infraWithMonthly.reduce((s: number, r: any) => s + r.monthly, 0);

  // Upcoming renewals within 90 days
  const { data: renewals } = await supabase
    .from('company_financials')
    .select('*')
    .eq('category', 'infra')
    .order('next_renewal_date', { ascending: true });

  // Technical health
  const { data: queue } = await supabase.from('software_queue').select('id, name, depth');
  const { data: issues } = await supabase.from('known_issues').select('*').order('created_at', { ascending: false });

  // Budget vs actual simple aggregates (assumes columns exist)
  const { data: budgets } = await supabase.from('company_financials').select('category, budget_amount, amount');

  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold">CTO Dashboard</h1>
      <p className="text-sm text-muted-foreground">Welcome back, {profile?.full_name ?? profile?.email}</p>

      <section className="mt-6">
        <h2 className="font-semibold">Infra — Active services</h2>
        <div className="mt-3 space-y-2">
          {infraWithMonthly.map((s: any) => (
            <div key={s.id} className="flex items-center justify-between rounded border p-3">
              <div>
                <div className="font-medium">{s.name}</div>
                <div className="text-sm text-muted-foreground">{s.description}</div>
                <div className="text-sm text-muted-foreground">Monthly: ${s.monthly.toFixed(2)}</div>
              </div>
              <div className="flex gap-2">
                <form action={async (formData: FormData) => await deleteInfra(String(s.id))}>
                  <button className="text-sm text-red-600">Delete</button>
                </form>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4">
          <h3 className="font-medium">Monthly infra burn</h3>
          <div className="text-xl font-semibold">${monthlyTotal.toFixed(2)} / month</div>
        </div>
      </section>

      <section className="mt-6">
        <h2 className="font-semibold">Upcoming renewals (next 90 days)</h2>
        <ul className="mt-2 space-y-2">
          {(renewals ?? [])
            .filter((r: any) => r.next_renewal_date)
            .filter((r: any) => {
              const d = new Date(r.next_renewal_date);
              const diff = (d.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
              return diff >= 0 && diff <= 90;
            })
            .sort((a: any, b: any) => new Date(a.next_renewal_date).getTime() - new Date(b.next_renewal_date).getTime())
            .map((r: any) => (
              <li key={r.id} className="flex justify-between rounded border p-2">
                <div>
                  <div className="font-medium">{r.name}</div>
                  <div className="text-sm text-muted-foreground">Renewal: {new Date(r.next_renewal_date).toLocaleDateString()}</div>
                </div>
                <div className="text-sm">${r.amount}</div>
              </li>
            ))}
        </ul>
      </section>

      <section className="mt-6">
        <h2 className="font-semibold">Technical health</h2>
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded border p-3">
            <div className="font-medium">Droplet uptime (endpoint)</div>
            <div className="text-sm text-muted-foreground">Last check: placeholder</div>
          </div>

          <div className="rounded border p-3">
            <div className="font-medium">EWNAF scan queue depth</div>
            <div className="text-sm">{(queue ?? []).reduce((s: number, q: any) => s + Number(q.depth ?? 0), 0)}</div>
          </div>

          <div className="rounded border p-3">
            <div className="font-medium">Known issues</div>
            <div className="text-sm">{(issues ?? []).length} issues</div>
          </div>
        </div>

        <div className="mt-4">
          <h3 className="font-medium">Known issues</h3>
          <ul className="mt-2 space-y-1">
            {(issues ?? []).slice(0, 10).map((it: any) => (
              <li key={it.id} className="rounded border p-2">
                <div className="font-medium">{it.title}</div>
                <div className="text-sm text-muted-foreground">{it.status} — {it.priority}</div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}

// Server actions
async function getSupabase() {
  return await createClient();
}

export async function addInfra(formData: FormData) {
  'use server';
  const name = String(formData.get('name') ?? '').trim();
  const amount = Number(formData.get('amount') ?? 0);
  const frequency = String(formData.get('frequency') ?? 'monthly');
  const next_renewal_date = String(formData.get('next_renewal_date') ?? null) || null;

  const supabase = await getSupabase();
  await supabase.from('company_financials').insert([{ name, amount, frequency, next_renewal_date, category: 'infra' }]);
  revalidatePath('/dashboard');
}

export async function deleteInfra(id: string) {
  'use server';
  const supabase = await getSupabase();
  await supabase.from('company_financials').delete().eq('id', id);
  revalidatePath('/dashboard');
}
