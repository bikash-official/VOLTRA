import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { HttpTypes } from "@medusajs/types"

const CollectionBreadcrumbItem = ({
  title,
  handle,
}: {
  title: string
  handle?: string
}) => {
  return (
    <li className="text-neutral-500">
      <LocalizedClientLink
        className="hover:text-neutral-900"
        href={handle ? `/collections/${handle}` : "/deals"}
      >
        {title}
      </LocalizedClientLink>
    </li>
  )
}

const CollectionBreadcrumb = ({
  collection,
}: {
  collection: HttpTypes.StoreCollection
}) => {
  return (
    <ul className="flex items-center gap-x-2 text-sm">
      <CollectionBreadcrumbItem title="Deals" handle={undefined} key="base" />
      <li className="text-neutral-400" aria-hidden="true">
        /
      </li>
      <CollectionBreadcrumbItem
        title={collection.title}
        handle={collection.handle}
        key={collection.id || collection.handle}
      />
    </ul>
  )
}

export default CollectionBreadcrumb
