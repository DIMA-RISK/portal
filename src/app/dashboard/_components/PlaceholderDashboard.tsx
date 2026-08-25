export default function PlaceholderDashboard({ message }: { message?: string }) {
  return (
    <div className="p-8">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <p className="mt-4 text-muted-foreground">{message ?? 'Dashboard coming soon.'}</p>
    </div>
  );
}
