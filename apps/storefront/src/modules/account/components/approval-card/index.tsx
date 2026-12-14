import { retrieveCart } from "@/lib/data/cart"
import { convertToLocale } from "@/lib/util/money"
import ApprovalCardActions from "@/modules/account/components/approval-card-actions"
import CalendarIcon from "@/modules/common/icons/calendar"
import DocumentIcon from "@/modules/common/icons/document"
import { ApprovalStatusType } from "@/types/approval"
import { B2BCart } from "@/types/global"
import { CheckMini, XMarkMini } from "@medusajs/icons"
import { clx, Container, Text } from "@medusajs/ui"
import Image from "next/image"

type ApprovalCardProps = {
  cartWithApprovals: B2BCart
  type?: "admin" | "customer"
}

export default async function ApprovalCard({
  cartWithApprovals,
  type = "customer",
}: ApprovalCardProps) {
  const cart = await retrieveCart(cartWithApprovals.id)

  if (!cart) {
    return null
  }

  const createdAt = new Date(cart.created_at!)
  const updatedAt = new Date(cart.updated_at!)

  const numberOfLines = cart.items?.length ?? 0

  return (
    <Container className="bg-surface-page border border-border-subtle flex small:flex-row flex-col p-4 rounded-card shadow-card-rest small:justify-between small:items-center gap-y-3 items-start">
      <div className="flex flex-wrap gap-x-4 gap-y-2 items-center pl-1">
        <div className="flex min-w-10">
          {cart.items?.slice(0, 3).map((i, index) => {
            const numItems = cart.items?.length ?? 0

            return (
              <div
                key={i.id}
                className={clx(
                  "block w-8 h-8 border border-white bg-surface-subtle p-1 rounded-control ml-[-5px] overflow-hidden",
                  {
                    "-rotate-3": index === 0 && numItems > 1,
                    "rotate-0": index === 0 && numItems === 1,
                    "rotate-3":
                      (index === 1 && numItems === 2) ||
                      (index === 2 && numItems > 2),
                  }
                )}
              >
                {i.thumbnail ? (
                  <Image
                    src={i.thumbnail}
                    alt={i.title || "Approval cart item"}
                    className="h-full w-full object-contain"
                    draggable={false}
                    quality={50}
                    width={24}
                    height={24}
                    sizes="28px"
                  />
                ) : null}
              </div>
            )
          })}
        </div>

        <div
          className="flex pr-2 text-xs font-mono text-text-secondary items-center"
          data-testid="order-created-at"
        >
          <CalendarIcon className="inline-block mr-1" />
          {createdAt.toLocaleDateString("en-AU", {
            year: "numeric",
            month: "short",
            day: "numeric",
            timeZone: "Australia/Sydney",
          })}
        </div>

        <div className="flex items-center text-xs font-mono font-semibold text-corewave-graphite">
          <DocumentIcon className="inline-block mr-1" />
          <span data-testid="order-display-id">#{cart.id.slice(-4)}</span>
        </div>
        {cartWithApprovals.approval_status?.status ===
        ApprovalStatusType.APPROVED ? (
          cartWithApprovals.completed_at ? (
            <Text className="flex items-center gap-x-1 text-xs text-status-stock font-medium">
              <CheckMini className="inline-block" />
              Order completed at{" "}
              {updatedAt.toLocaleDateString("en-AU", {
                year: "numeric",
                month: "short",
                day: "numeric",
                timeZone: "Australia/Sydney",
              })}
            </Text>
          ) : (
            <Text className="flex items-center gap-x-1 text-xs text-status-stock font-medium">
              Approved at{" "}
              {updatedAt.toLocaleDateString("en-AU", {
                year: "numeric",
                month: "short",
                day: "numeric",
                timeZone: "Australia/Sydney",
              })}
              <CheckMini className="inline-block" />
            </Text>
          )
        ) : null}

        {cartWithApprovals.approval_status?.status ===
          ApprovalStatusType.REJECTED && (
          <div className="flex items-center text-xs text-status-oos font-medium">
            <XMarkMini className="inline-block mr-1" />
            <span data-testid="order-display-id">
              Rejected at{" "}
              {updatedAt.toLocaleDateString("en-AU", {
                year: "numeric",
                month: "short",
                day: "numeric",
                timeZone: "Australia/Sydney",
              })}
            </span>
          </div>
        )}
      </div>

      <div className="flex gap-x-4 divide-border-subtle small:justify-normal justify-between w-full small:w-auto">
        <div className="flex items-center text-sm text-corewave-graphite">
          <span
            className="px-2 font-mono font-bold tabular-nums"
            data-testid="order-amount"
          >
            {convertToLocale({
              amount: cart.total,
              currency_code: cart.currency_code,
            })}
          </span>
          {"·"}
          <span className="px-2 font-mono text-xs text-text-secondary tabular-nums">{`${numberOfLines} ${
            numberOfLines > 1 ? "items" : "item"
          }`}</span>
          {type === "admin" && (
            <ApprovalCardActions cartWithApprovals={cartWithApprovals} />
          )}
        </div>
      </div>
    </Container>
  )
}
