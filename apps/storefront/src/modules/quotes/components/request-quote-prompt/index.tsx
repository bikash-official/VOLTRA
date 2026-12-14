"use client"

import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { DocumentText, XMark } from "@medusajs/icons"
import * as Dialog from "@radix-ui/react-dialog"

export const RequestQuotePrompt = ({
  children,
  isSignedInEmptyCart = false,
}: {
  children: React.ReactNode
  isSignedInEmptyCart?: boolean
}) => (
  <Dialog.Root>
    <Dialog.Trigger asChild>{children}</Dialog.Trigger>

    <Dialog.Portal>
      <Dialog.Overlay className="bg-voltra-black/75 backdrop-blur-sm fixed inset-0 z-[90]" />
      <Dialog.Content
        data-testid="request-quote-dialog"
        className="z-[100] fixed top-[50%] left-[50%] max-h-[85vh] w-[92vw] max-w-[460px] translate-x-[-50%] translate-y-[-50%] rounded-card border border-border-subtle bg-surface-page p-6 shadow-2xl focus:outline-none"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border-subtle pb-4 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-control bg-voltra-cyan/15 text-voltra-cyan-text">
              <DocumentText className="w-5 h-5" />
            </div>
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-voltra-cyan-text font-semibold">
                B2B Corporate Purchasing
              </p>
              <Dialog.Title className="font-display text-lg font-semibold text-voltra-dark">
                {isSignedInEmptyCart
                  ? "Add Hardware to Request a Quote"
                  : "Sign in to Request a Corporate Quote"}
              </Dialog.Title>
            </div>
          </div>

          <Dialog.Close asChild>
            <button
              type="button"
              aria-label="Close modal"
              className="rounded-control p-1.5 text-text-muted hover:text-voltra-dark hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan"
            >
              <XMark className="w-4 h-4" />
            </button>
          </Dialog.Close>
        </div>

        {isSignedInEmptyCart ? (
          <>
            <p className="text-sm text-text-secondary leading-relaxed">
              Your B2B account is signed in, but your cart currently has no hardware
              items. Add components or a Custom PC Build to your cart first, then
              submit a corporate quote to VOLTRA Sales.
            </p>
            <div className="mt-6 flex flex-wrap justify-end gap-2.5">
              <Dialog.Close asChild>
                <LocalizedClientLink
                  href="/pc-builder"
                  className="h-10 px-4 rounded-control border border-border-subtle bg-surface-page hover:bg-surface-subtle text-voltra-dark text-sm font-semibold inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan"
                >
                  Open PC Builder
                </LocalizedClientLink>
              </Dialog.Close>
              <Dialog.Close asChild>
                <LocalizedClientLink
                  href="/store"
                  className="h-10 px-5 rounded-control bg-voltra-cyan hover:bg-voltra-cyan-hover text-voltra-black font-semibold text-sm inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan"
                >
                  Browse Hardware
                </LocalizedClientLink>
              </Dialog.Close>
            </div>
          </>
        ) : (
          <>
            <ol className="list-decimal ml-5 space-y-2.5 text-sm text-text-secondary">
              <li>
                <Dialog.Close asChild>
                  <LocalizedClientLink
                    className="font-semibold text-voltra-cyan-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan rounded"
                    href="/account?reason=quote"
                  >
                    Log in
                  </LocalizedClientLink>
                </Dialog.Close>
                {" or "}
                <Dialog.Close asChild>
                  <LocalizedClientLink
                    className="font-semibold text-voltra-cyan-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan rounded"
                    href="/account?view=register&reason=quote"
                  >
                    register a business account
                  </LocalizedClientLink>
                </Dialog.Close>
              </li>
              <li>Add hardware components or a custom rig to your cart.</li>
              <li>Click &quot;Quote&quot; to submit directly to VOLTRA Sales.</li>
            </ol>

            <div className="mt-6 flex justify-end">
              <Dialog.Close asChild>
                <LocalizedClientLink
                  href="/account?reason=quote"
                  className="h-10 px-5 rounded-control bg-voltra-cyan hover:bg-voltra-cyan-hover text-voltra-black font-semibold text-sm inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan"
                >
                  Go to Account Sign-In
                </LocalizedClientLink>
              </Dialog.Close>
            </div>
          </>
        )}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
)
