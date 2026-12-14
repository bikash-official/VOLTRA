const SkeletonProductPreview = () => {
  return (
    <div
      aria-hidden="true"
      className="flex h-full min-h-[398px] small:min-h-[416px] flex-col justify-between rounded-card border border-border-subtle bg-surface-page p-4 shadow-card-rest animate-pulse"
    >
      <div>
        <div className="mb-3 aspect-[4/3] w-full rounded-control bg-surface-muted" />
        <div className="mb-1 h-4 w-24 rounded bg-surface-muted" />
        <div className="min-h-[2.5rem] flex flex-col gap-1.5">
          <div className="h-4 w-full rounded bg-surface-muted" />
          <div className="h-4 w-3/4 rounded bg-surface-muted" />
        </div>
        <div className="mt-1 h-4 w-20 rounded bg-surface-muted" />
      </div>

      <div className="mt-3 flex flex-col gap-3">
        <div className="min-h-[3rem] flex flex-col justify-end gap-1">
          <div className="h-6 w-24 rounded bg-surface-muted" />
          <div className="h-3.5 w-16 rounded bg-surface-muted" />
        </div>
        <div className="flex items-center justify-between border-t border-border-subtle pt-3">
          <div className="h-5 w-24 rounded-full bg-surface-muted" />
          <div className="h-8 w-24 rounded-control bg-surface-muted" />
        </div>
      </div>
    </div>
  )
}

export default SkeletonProductPreview
