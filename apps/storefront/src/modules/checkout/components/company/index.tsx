"use client"

import CompanyForm from "@/modules/checkout/components/company-form"
import Divider from "@/modules/common/components/divider"
import { B2BCart } from "@/types"
import { Buildings } from "@medusajs/icons"
import { Container, Heading } from "@medusajs/ui"

const Company = ({ cart }: { cart: B2BCart }) => {
  return (
    <Container className="rounded-card border border-border-subtle bg-surface-page p-5 small:p-6 shadow-card-rest">
      <div className="flex flex-col gap-y-3">
        <div className="flex flex-row items-center justify-between w-full">
          <Heading
            level="h2"
            className="text-lg small:text-xl font-bold text-corewave-graphite flex items-center gap-2.5"
          >
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-corewave-blue/10 text-corewave-blue">
              <Buildings className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
            <span>Company Account</span>
          </Heading>
        </div>
        <Divider />
        <div className="flex flex-col gap-y-2 pt-1">
          <form>
            <CompanyForm cart={cart} />
          </form>
        </div>
      </div>
    </Container>
  )
}

export default Company
