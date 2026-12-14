import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import User from "@/modules/common/icons/user"
import { B2BCustomer } from "@/types/global"

export default function AccountButton({
  customer,
}: {
  customer: B2BCustomer | null
}) {
  return (
    <LocalizedClientLink
      href="/account"
      className="inline-flex h-9 items-center gap-1.5 rounded-control px-2.5 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-voltra-cyan active:scale-[0.98] transition-[background-color,color,transform] duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan"
    >
      <User />
      <span className="sr-only small:not-sr-only truncate max-w-[100px]">
        {customer ? customer.first_name : "Account"}
      </span>
    </LocalizedClientLink>
  )
}
