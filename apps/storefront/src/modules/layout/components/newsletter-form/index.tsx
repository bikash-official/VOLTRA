"use client"

import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { CheckCircleSolid, Spinner } from "@medusajs/icons"
import { FormEvent, useState } from "react"

export default function NewsletterForm() {
  const [email, setEmail] = useState("")
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle")
  const [message, setMessage] = useState<string>("")

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!email.trim()) {
      setStatus("error")
      setMessage("Please enter an email address.")
      return
    }

    setStatus("submitting")
    setMessage("")

    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      })

      const data = (await res.json().catch(() => null)) as {
        ok?: boolean
        message?: string
        error?: string
      } | null

      if (!res.ok || !data?.ok) {
        setStatus("error")
        setMessage(data?.error || "Could not subscribe. Check your email.")
        return
      }

      setStatus("success")
      setMessage(data.message || "You're subscribed!")
      setEmail("")
    } catch {
      setStatus("error")
      setMessage("Network error. Please try again.")
    }
  }

  return (
    <div className="flex flex-col gap-3" data-testid="footer-newsletter">
      <form onSubmit={handleSubmit} className="flex flex-col gap-2" noValidate>
        <label htmlFor="corewave-deal-alerts-email" className="sr-only">
          Email address for Deal Alerts
        </label>
        <div className="flex items-stretch gap-2">
          <input
            id="corewave-deal-alerts-email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              if (status === "error") {
                setStatus("idle")
                setMessage("")
              }
            }}
            placeholder="you@domain.com.au"
            autoComplete="email"
            required
            className="min-w-0 flex-1 rounded-control border border-slate-700 bg-slate-900/90 px-3 py-2 text-xs text-white placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-corewave-cyan"
          />
          <button
            type="submit"
            disabled={status === "submitting"}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-control bg-corewave-cyan px-3.5 py-2 text-xs font-semibold text-corewave-graphite transition-colors hover:bg-cyan-300 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {status === "submitting" ? (
              <>
                <Spinner className="w-3.5 h-3.5 animate-spin" />
                <span>Sending</span>
              </>
            ) : (
              <span>Subscribe</span>
            )}
          </button>
        </div>
      </form>

      {status === "success" && (
        <p
          role="status"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400"
          data-testid="newsletter-success"
        >
          <CheckCircleSolid className="w-4 h-4 shrink-0" />
          <span>{message}</span>
        </p>
      )}

      {status === "error" && (
        <p
          role="alert"
          className="text-xs font-medium text-rose-400"
          data-testid="newsletter-error"
        >
          {message}
        </p>
      )}

      <p className="text-[11px] leading-relaxed text-slate-400">
        By subscribing, you agree to receive CoreWave deal alerts under our{" "}
        <LocalizedClientLink
          href="/terms"
          className="text-slate-200 underline underline-offset-2 hover:text-corewave-cyan"
        >
          Terms &amp; Conditions
        </LocalizedClientLink>{" "}
        and{" "}
        <LocalizedClientLink
          href="/privacy"
          className="text-slate-200 underline underline-offset-2 hover:text-corewave-cyan"
        >
          Privacy Policy
        </LocalizedClientLink>
        .
      </p>
    </div>
  )
}
