export default function StockDetailsLoading() {
  return (
    <section aria-label="Loading stock details" className="space-y-8">
      <div className="h-4 w-32 animate-pulse rounded bg-surface-raised" />
      <div className="space-y-3">
        <div className="h-10 w-64 animate-pulse rounded bg-surface-raised" />
        <div className="h-4 w-48 animate-pulse rounded bg-surface-raised" />
      </div>
      <div className="h-[420px] animate-pulse rounded-2xl bg-surface-raised sm:h-[520px]" />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-64 animate-pulse rounded-2xl bg-surface-raised" />
        <div className="h-64 animate-pulse rounded-2xl bg-surface-raised" />
      </div>
    </section>
  );
}
