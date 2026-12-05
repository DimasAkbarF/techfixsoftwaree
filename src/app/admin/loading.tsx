export default function AdminLoading() {
  return (
    <div
      className="space-y-5 animate-pulse"
      aria-busy="true"
      aria-label="Memuat halaman admin"
    >
      {/* 4 Studio Admin KPI Card Skeletons */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-32 rounded-xl border border-[#dbe7e4] bg-white p-5"
          >
            <div className="flex items-center justify-between">
              <div className="h-3 w-24 rounded bg-slate-200" />
              <div className="h-5 w-16 rounded-full bg-slate-100" />
            </div>
            <div className="mt-3 h-7 w-28 rounded bg-slate-200" />
            <div className="mt-4 space-y-1.5">
              <div className="h-3 w-36 rounded bg-slate-100" />
              <div className="h-2.5 w-44 rounded bg-slate-100" />
            </div>
          </div>
        ))}
      </div>

      {/* Dual-Layer Area Chart Skeleton */}
      <div className="h-64 rounded-xl border border-[#dbe7e4] bg-white p-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="space-y-1.5">
            <div className="h-4 w-48 rounded bg-slate-200" />
            <div className="h-3 w-64 rounded bg-slate-100" />
          </div>
          <div className="h-7 w-40 rounded-lg bg-slate-100" />
        </div>
        <div className="mt-6 h-36 w-full rounded-lg bg-slate-100/70" />
      </div>

      {/* Tabbed DataTable Skeleton */}
      <div className="overflow-hidden rounded-xl border border-[#dbe7e4] bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <div className="h-8 w-72 rounded-lg bg-slate-100" />
          <div className="h-8 w-44 rounded-lg bg-slate-100" />
        </div>
        <div className="divide-y divide-slate-100">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between gap-4 px-5 py-3.5">
              <div className="flex-1 space-y-1.5">
                <div className="h-3.5 w-48 max-w-[65%] rounded bg-slate-200" />
                <div className="h-2.5 w-32 rounded bg-slate-100" />
              </div>
              <div className="h-6 w-20 rounded-full bg-slate-100" />
              <div className="h-7 w-16 rounded-md bg-slate-100" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
