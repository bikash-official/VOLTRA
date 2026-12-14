const SkeletonProductDetail = () => {
  return (
    <div
      aria-hidden="true"
      className="bg-surface-subtle min-h-[80vh] py-6 animate-pulse"
    >
      <div className="content-container flex flex-col gap-6">
        {/* Breadcrumb bar */}
        <div className="h-5 w-64 rounded bg-surface-muted" />

        {/* Two-column Gallery + Buy Box */}
        <div className="grid grid-cols-1 small:grid-cols-12 gap-8 items-start">
          {/* Left Gallery Skeleton */}
          <div className="small:col-span-7 flex flex-col small:flex-row gap-4">
            <div className="hidden small:flex flex-col gap-3 w-20 shrink-0">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="aspect-square w-20 rounded-control bg-surface-muted"
                />
              ))}
            </div>
            <div className="flex-1 aspect-[4/3] w-full rounded-card border border-border-subtle bg-surface-page p-4">
              <div className="h-full w-full rounded-control bg-surface-muted" />
            </div>
          </div>

          {/* Right Buy Box Skeleton */}
          <div className="small:col-span-5 rounded-card border border-border-subtle bg-surface-page p-6 flex flex-col gap-5">
            <div className="h-4 w-28 rounded bg-surface-muted" />
            <div className="space-y-2">
              <div className="h-8 w-full rounded bg-surface-muted" />
              <div className="h-8 w-3/4 rounded bg-surface-muted" />
            </div>
            <div className="h-4 w-44 rounded bg-surface-muted" />
            <div className="h-10 w-36 rounded bg-surface-muted" />
            <div className="h-7 w-40 rounded-full bg-surface-muted" />
            <div className="flex gap-3 pt-2">
              <div className="h-12 w-32 rounded-control bg-surface-muted" />
              <div className="h-12 flex-1 rounded-control bg-surface-muted" />
              <div className="h-12 w-12 rounded-control bg-surface-muted" />
            </div>
            <div className="h-16 w-full rounded-control bg-surface-muted" />
          </div>
        </div>

        {/* Info Tabs / Spec Table Skeleton */}
        <div className="rounded-card border border-border-subtle bg-surface-page p-6">
          <div className="flex gap-3 border-b border-border-subtle pb-4 mb-4">
            <div className="h-9 w-32 rounded-control bg-surface-muted" />
            <div className="h-9 w-28 rounded-control bg-surface-muted" />
            <div className="h-9 w-24 rounded-control bg-surface-muted" />
          </div>
          <div className="space-y-2.5">
            {[0, 1, 2, 3, 4].map((row) => (
              <div
                key={row}
                className="h-10 w-full rounded bg-surface-muted"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default SkeletonProductDetail
