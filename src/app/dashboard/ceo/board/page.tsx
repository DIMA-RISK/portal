import { createClient } from '@/lib/supabase/server';
import PrintBoardButton from './PrintBoardButton';

export default async function BoardPage() {
  const supabase = await createClient();

  const { data: metrics } = await supabase.from('company_metrics').select('*');
  const { data: infra } = await supabase.from('company_financials').select('*');

  return (
    <div className="p-8 print:p-0">
      <h1 className="text-3xl font-bold">Board Snapshot</h1>
      <p className="text-sm text-muted-foreground">Printable board-ready summary</p>

      <section className="mt-6">
        <h2 className="font-semibold">Key metrics</h2>
        <pre className="mt-2 text-sm">{JSON.stringify(metrics ?? [], null, 2)}</pre>
      </section>

      <section className="mt-6">
        <h2 className="font-semibold">Financials (all)</h2>
        <pre className="mt-2 text-sm">{JSON.stringify(infra ?? [], null, 2)}</pre>
      </section>

      <div className="mt-6">
        <PrintBoardButton />
      </div>
    </div>
  );
}
