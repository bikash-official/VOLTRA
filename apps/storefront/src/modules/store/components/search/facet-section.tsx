"use client"

import { ChevronDown } from "@medusajs/icons"
import * as AccordionPrimitive from "@radix-ui/react-accordion"
import { PropsWithChildren } from "react"

const FacetSection = ({
  value,
  title,
  children,
}: PropsWithChildren<{ value: string; title: string }>) => (
  <AccordionPrimitive.Item value={value} className="px-4 py-3.5">
    <AccordionPrimitive.Header>
      <AccordionPrimitive.Trigger className="group flex w-full items-center justify-between text-left rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus">
        <span className="text-sm font-semibold text-corewave-graphite">
          {title}
        </span>
        <ChevronDown className="text-neutral-500 transition-transform duration-ui group-data-[state=open]:rotate-180" />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
    <AccordionPrimitive.Content className="overflow-hidden radix-state-closed:animate-accordion-close">
      <div className="pt-3">{children}</div>
    </AccordionPrimitive.Content>
  </AccordionPrimitive.Item>
)

export default FacetSection
