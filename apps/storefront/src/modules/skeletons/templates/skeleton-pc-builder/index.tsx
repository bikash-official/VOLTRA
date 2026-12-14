import repeat from "@/lib/util/repeat"

export function PCBuilderSkeleton() {
  return (
    <div className="bg-surface-subtle min-h-[75vh] py-6 small:py-10 animate-pulse">
      <div className="content-container flex flex-col gap-6">
        <div className="rounded-card border border-border-subtle bg-surface-page p-6">
          <div className="h-4 w-36 rounded bg-neutral-200 mb-2" />
          <div className="h-8 w-80 rounded bg-neutral-200 mb-2" />
          <div className="h-4 w-96 max-w-full rounded bg-neutral-100" />
        </div>

        <div className="grid grid-cols-2 mobile:grid-cols-4 small:grid-cols-8 gap-2">
          {repeat(8).map((idx) => (
            <div
              key={idx}
              className="h-14 rounded-control border border-border-subtle bg-surface-page"
            />
          ))}
        </div>

        <div className="grid grid-cols-1 small:grid-cols-[1fr_380px] gap-6 items-start">
          <div className="grid grid-cols-1 tablet:grid-cols-2 desktop:grid-cols-3 gap-4">
            {repeat(6).map((idx) => (
              <div
                key={idx}
                className="h-80 rounded-card border border-border-subtle bg-surface-page p-4"
              >
                <div className="aspect-[4/3] w-full rounded-control bg-neutral-100 mb-3" />
                <div className="h-3 w-20 rounded bg-neutral-200 mb-2" />
                <div className="h-5 w-44 rounded bg-neutral-200 mb-4" />
                <div className="h-6 w-24 rounded bg-neutral-200" />
              </div>
            ))}
          </div>

          <div className="min-h-[540px] rounded-card border border-border-subtle bg-surface-page p-5">
            <div className="h-6 w-40 rounded bg-neutral-200 mb-4" />
            <div className="h-12 w-full rounded-control bg-neutral-100 mb-4" />
            <div className="flex flex-col gap-2.5 mb-6">
              {repeat(8).map((idx) => (
                <div key={idx} className="h-10 rounded-control bg-neutral-100" />
              ))}
            </div>
            <div className="h-11 w-full rounded-control bg-neutral-200" />
          </div>
        </div>
      </div>
    </div>
  )
}

export default PCBuilderSkeleton
