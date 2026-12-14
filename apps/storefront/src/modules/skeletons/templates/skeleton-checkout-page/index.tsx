import repeat from "@/lib/util/repeat"

const SkeletonCheckoutPage = () => {
  return (
    <div className="content-container py-6 small:py-10 animate-pulse">
      <div className="grid grid-cols-1 small:grid-cols-[1fr_416px] gap-6 items-start">
        <div className="flex flex-col gap-y-4">
          <div className="h-9 w-44 rounded-control bg-neutral-200" />
          {repeat(4).map((index) => (
            <div
              key={index}
              className="rounded-card border border-border-subtle bg-surface-page p-6 shadow-card-rest"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="h-6 w-44 rounded bg-neutral-200" />
                <div className="h-5 w-12 rounded bg-neutral-200" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="h-10 rounded-control bg-neutral-100" />
                <div className="h-10 rounded-control bg-neutral-100" />
                <div className="col-span-2 h-10 rounded-control bg-neutral-100" />
              </div>
            </div>
          ))}
        </div>
        <div className="rounded-card border border-border-subtle bg-surface-page p-6 shadow-card-rest">
          <div className="h-6 w-36 rounded bg-neutral-200 mb-4" />
          <div className="flex flex-col gap-y-3 pb-4 border-b border-border-subtle">
            {repeat(2).map((index) => (
              <div key={index} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-control bg-neutral-200" />
                  <div className="flex flex-col gap-1.5">
                    <div className="h-4 w-36 rounded bg-neutral-200" />
                    <div className="h-3 w-20 rounded bg-neutral-100" />
                  </div>
                </div>
                <div className="h-4 w-16 rounded bg-neutral-200" />
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-2.5 py-4 border-b border-border-subtle">
            <div className="h-4 w-full rounded bg-neutral-100" />
            <div className="h-4 w-full rounded bg-neutral-100" />
            <div className="h-4 w-full rounded bg-neutral-100" />
          </div>
          <div className="h-11 w-full rounded-control bg-neutral-200 mt-4" />
        </div>
      </div>
    </div>
  )
}

export default SkeletonCheckoutPage
