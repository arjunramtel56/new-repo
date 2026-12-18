export default function Loading() {
  return (
    <div className="flex min-h-[40svh] items-center justify-center p-6">
      <div className="flex items-center gap-3 text-sm text-slate-600">
        <span className="size-4 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
        Loading…
      </div>
    </div>
  );
}
