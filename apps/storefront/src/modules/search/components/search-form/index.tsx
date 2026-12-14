import { clx } from "@medusajs/ui"

type SearchFormProps = {
  countryCode: string
  defaultValue?: string
  className?: string
}

/** Plain GET form so search works without JavaScript and for browser agents. */
const SearchForm = ({
  countryCode,
  defaultValue,
  className,
}: SearchFormProps) => (
  <form
    role="search"
    method="get"
    action={`/${countryCode}/search`}
    className={clx("flex gap-2", className)}
    {...{
      toolname: "search_products",
      tooldescription: "Search the store's products by keyword",
    }}
  >
    <label htmlFor="search-q" className="sr-only">
      Search products
    </label>
    <input
      id="search-q"
      type="search"
      name="q"
      defaultValue={defaultValue}
      placeholder="Search GPUs, CPUs, SKUs, MPNs..."
      className="flex-1 h-10 px-4 border rounded-control border-border-subtle bg-surface-page text-sm text-voltra-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
    />
    <button
      type="submit"
      className="h-10 px-5 rounded-control bg-voltra-cyan hover:bg-voltra-cyan-hover text-voltra-black font-semibold font-semibold text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
    >
      Search
    </button>
  </form>
)

export default SearchForm
