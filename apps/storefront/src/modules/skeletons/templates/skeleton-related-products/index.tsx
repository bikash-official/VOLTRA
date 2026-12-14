import repeat from "@/lib/util/repeat"
import SkeletonProductPreview from "@/modules/skeletons/components/skeleton-product-preview"

const SkeletonRelatedProducts = () => {
  return (
    <div
      aria-hidden="true"
      className="rounded-card border border-border-subtle bg-surface-page p-5 small:p-6 shadow-card-rest"
    >
      <div className="flex items-center justify-between mb-5">
        <div className="space-y-2">
          <div className="h-3 w-24 rounded bg-surface-muted animate-pulse" />
          <div className="h-6 w-56 rounded bg-surface-muted animate-pulse" />
        </div>
      </div>
      <ul className="flex gap-4 overflow-hidden">
        {repeat(4).map((index) => (
          <li key={index} className="w-[250px] tablet:w-[272px] shrink-0">
            <SkeletonProductPreview />
          </li>
        ))}
      </ul>
    </div>
  )
}

export default SkeletonRelatedProducts
