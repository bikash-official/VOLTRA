"use client"

import { createQuote } from "@/lib/data/quotes"
import { MotionScaleButton } from "@/lib/motion"
import Spinner from "@/modules/common/icons/spinner"
import { DocumentText, XMark } from "@medusajs/icons"
import { toast } from "@medusajs/ui"
import * as Dialog from "@radix-ui/react-dialog"
import { useParams, useRouter } from "next/navigation"
import { useState } from "react"

export const RequestQuoteConfirmation = ({
  children,
}: {
  children: React.ReactNode
}) => {
  const [requesting, setRequesting] = useState(false)
  const [open, setOpen] = useState(false)
  const { countryCode } = useParams<{ countryCode?: string }>()
  const router = useRouter()

  const handleCreateQuoteRequest = async () => {
    setRequesting(true)

    try {
      const { quote } = await createQuote()
      setOpen(false)
      router.push(`/${countryCode || "au"}/account/quotes/details/${quote.id}`)
    } catch {
      toast.error("Failed to create quote request")
    } finally {
      setRequesting(false)
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>{children}</Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="bg-surface-glass-dark backdrop-blur-sm fixed inset-0 z-[75]" />
        <Dialog.Content className="z-[100] fixed top-[50%] left-[50%] max-h-[85vh] w-[92vw] max-w-[460px] translate-x-[-50%] translate-y-[-50%] rounded-card border border-border-subtle bg-surface-page p-6 shadow-2xl focus:outline-none">
          <div className="flex items-start justify-between gap-3 border-b border-border-subtle pb-4 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-control bg-corewave-cyan/15 text-corewave-cyan-hover">
                <DocumentText className="w-5 h-5" />
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-corewave-cyan-hover font-semibold">
                  B2B Corporate Quote
                </p>
                <Dialog.Title className="text-lg font-bold text-corewave-graphite">
                  Submit Request for Quote
                </Dialog.Title>
              </div>
            </div>

            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close modal"
                className="rounded-control p-1.5 text-text-muted hover:text-corewave-graphite hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                <XMark className="w-4 h-4" />
              </button>
            </Dialog.Close>
          </div>

          <Dialog.Description className="text-sm text-text-secondary leading-relaxed">
            Your active hardware cart will be submitted as a formal corporate
            quote request to our sales team for negotiated pricing and manager
            review.
          </Dialog.Description>

          <div className="mt-6 flex justify-end gap-2.5">
            <Dialog.Close asChild>
              <button
                type="button"
                disabled={requesting}
                className="h-10 px-4 rounded-control border border-border-subtle bg-surface-page hover:bg-surface-subtle text-sm font-semibold text-corewave-graphite focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                Cancel
              </button>
            </Dialog.Close>

            <MotionScaleButton
              type="button"
              onClick={handleCreateQuoteRequest}
              disabled={requesting}
              className="h-10 px-5 rounded-control bg-corewave-blue hover:bg-corewave-blue-hover text-white text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              {requesting ? (
                <>
                  <Spinner />
                  <span>Submitting Quote...</span>
                </>
              ) : (
                "Submit Quote Request"
              )}
            </MotionScaleButton>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
