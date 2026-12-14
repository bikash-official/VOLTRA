import { Badge } from "@medusajs/ui"

const PaymentTest = ({ className }: { className?: string }) => {
  return (
    <Badge color="orange" className={className}>
      <span className="font-semibold">Local Dev:</span> Invoice / test order
      only (live card gateways disabled).
    </Badge>
  )
}

export default PaymentTest
