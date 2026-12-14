import repeat from "@/lib/util/repeat"

export function WorkOrderSkeleton() {
  return (
    <div
      className="min-h-screen bg-slate-950 text-white p-4 small:p-6 animate-pulse"
      data-testid="work-order-skeleton"
    >
      <div className="max-w-[1440px] mx-auto flex flex-col gap-5">
        <div className="h-16 rounded-card border border-slate-800 bg-slate-900 px-5 flex items-center justify-between">
          <div className="h-6 w-64 rounded bg-slate-800" />
          <div className="h-8 w-36 rounded bg-slate-800" />
        </div>

        <div className="grid grid-cols-1 large:grid-cols-[360px_1fr] gap-5 items-start">
          <div className="rounded-card border border-slate-800 bg-slate-900 p-4 flex flex-col gap-3 min-h-[560px]">
            <div className="h-10 w-full rounded-control bg-slate-800" />
            <div className="flex gap-2">
              <div className="h-8 w-20 rounded-control bg-slate-800" />
              <div className="h-8 w-24 rounded-control bg-slate-800" />
              <div className="h-8 w-20 rounded-control bg-slate-800" />
            </div>
            {repeat(5).map((idx) => (
              <div
                key={idx}
                className="h-24 rounded-control border border-slate-800 bg-slate-950/60 p-3"
              >
                <div className="h-4 w-28 rounded bg-slate-800 mb-2" />
                <div className="h-4 w-44 rounded bg-slate-800 mb-2" />
                <div className="h-3 w-32 rounded bg-slate-800" />
              </div>
            ))}
          </div>

          <div className="rounded-card border border-slate-800 bg-slate-900 p-6 flex flex-col gap-5 min-h-[560px]">
            <div className="flex justify-between items-center border-b border-slate-800 pb-4">
              <div className="h-7 w-72 rounded bg-slate-800" />
              <div className="h-9 w-44 rounded-control bg-slate-800" />
            </div>
            <div className="grid grid-cols-1 tablet:grid-cols-2 gap-4">
              {repeat(4).map((idx) => (
                <div key={idx} className="h-14 rounded-control bg-slate-800" />
              ))}
            </div>
            <div className="h-56 rounded-control bg-slate-800/70" />
            <div className="h-48 rounded-control bg-slate-800/70" />
          </div>
        </div>
      </div>
    </div>
  )
}

export default WorkOrderSkeleton
