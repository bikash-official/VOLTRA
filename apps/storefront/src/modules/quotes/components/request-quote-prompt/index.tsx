"use client"

import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { DocumentText, XMark } from "@medusajs/icons"
import * as Dialog from "@radix-ui/react-dialog"

export const RequestQuotePrompt = ({
  children,
}: {
  children: React.ReactNode
}) => (
  <Dialog.Root>
    <Dialog.Trigger asChild>{children}</Dialog.Trigger>

    <Dialog.Portal>
      <Dialog.Overlay className="bg-surface-glass-dark backdrop-blur-sm fixed inset-0 z-[75]" />
      <Dialog.Content className="z-[100] fixed top-[50%] left-[50%] max-h-[85vh] w-[92vw] max-w-[460px] translate-x-[-50%] translate-y-[-50%] rounded-card border border-border-subtle bg-surface-page p-6 shadow-2xl focus:outline-none">
        <div className="flex items-start justify-between gap-3 border-b border-border-subtle pb-4 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-control bg-voltra-cyan/15 text-voltra-cyan-hover">
              <DocumentText className="w-5 h-5" />
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-voltra-cyan-hover font-semibold">
                B2B Corporate Purchasing
              </p>
              <Dialog.Title className="text-lg font-bold text-voltra-dark">
                Sign in to Request a Quote
              </Dialog.Title>
            </div>
          </div>

          <Dialog.Close asChild>
            <button
              type="button"
              aria-label="Close modal"
              className="rounded-control p-1.5 text-text-muted hover:text-voltra-dark hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              <XMark className="w-4 h-4" />
            </button>
          </Dialog.Close>
        </div>

        <ol className="list-decimal ml-5 space-y-2.5 text-sm text-text-secondary">
          <li>
            <Dialog.Close asChild>
              <LocalizedClientLink
                className="font-semibold text-voltra-cyan-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded"
                href="/account"
              >
                Log in
              </LocalizedClientLink>
            </Dialog.Close>
            {" or "}
            <Dialog.Close asChild>
              <LocalizedClientLink
                className="font-semibold text-voltra-cyan-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded"
                href="/account?view=register"
              >
                register a business account
              </LocalizedClientLink>
            </Dialog.Close>
          </li>
          <li>Keep your hardware items in your cart.</li>
          <li>Click &quot;Request Quote&quot; to send directly to VOLTRA Sales.</li>
        </ol>

        <div className="mt-6 flex justify-end">
          <Dialog.Close asChild>
            <LocalizedClientLink
              href="/account"
              className="h-10 px-5 rounded-control bg-voltra-cyan hover:bg-voltra-cyan-hover text-voltra-black font-semibold text-sm font-semibold inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              Go to Account Sign-In
            </LocalizedClientLink>
          </Dialog.Close>
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
)
