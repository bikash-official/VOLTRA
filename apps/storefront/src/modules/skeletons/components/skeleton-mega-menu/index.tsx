export default function SkeletonMegaMenu() {
  return (
    <div className="flex items-center gap-2">
      <div className="h-9 w-9 small:hidden rounded-control bg-surface-muted" />
      <div className="hidden small:flex items-center gap-1">
        <div className="h-9 w-28 rounded-control bg-surface-muted" />
        <div className="h-9 w-16 rounded-control bg-surface-muted" />
        <div className="h-9 w-24 rounded-control bg-surface-muted" />
      </div>
    </div>
  )
}
