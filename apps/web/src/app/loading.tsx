export default function Loading() {
  return (
    <div className="ns-container flex min-h-[60vh] items-center justify-center py-16" aria-busy="true">
      <div className="flex flex-col items-center gap-4">
        <div
          className="h-10 w-10 animate-spin rounded-full border-2 border-border border-t-primary"
          aria-hidden="true"
        />
        <span className="sr-only">در حال بارگذاری…</span>
        <span className="text-xs text-text-muted">در حال بارگذاری…</span>
      </div>
    </div>
  );
}