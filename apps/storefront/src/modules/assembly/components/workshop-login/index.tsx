"use client"

import { MotionScaleButton, PageTransition } from "@/lib/motion"
import Spinner from "@/modules/common/icons/spinner"
import { LockClosedSolid, ShieldCheck } from "@medusajs/icons"
import { useRouter } from "next/navigation"
import React, { useState } from "react"

export function WorkshopLogin() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    setIsSubmitting(true)

    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        setError(data?.message || "Invalid staff credentials or missing role.")
        return
      }

      router.refresh()
    } catch {
      setError("Network error while signing into Workshop Dashboard.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <PageTransition className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-card border border-slate-800 bg-slate-900 p-7 shadow-2xl">
        <div className="flex items-center gap-3 mb-5 border-b border-slate-800 pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-control bg-corewave-cyan/15 text-corewave-cyan">
            <LockClosedSolid />
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-corewave-cyan font-semibold">
              CoreWave Internal Operations
            </p>
            <h1 className="text-xl font-bold text-white">
              Workshop Assembly &amp; QC
            </h1>
          </div>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed mb-5">
          Restricted internal portal. Sign in with a CoreWave staff user
          carrying the <span className="font-mono text-corewave-cyan">admin</span>{" "}
          or{" "}
          <span className="font-mono text-corewave-cyan">
            fulfillment_technician
          </span>{" "}
          role.
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label
              htmlFor="workshop-email"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-300 mb-1.5"
            >
              Staff Email
            </label>
            <input
              id="workshop-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@corewave.com.au"
              className="h-11 w-full rounded-control border border-slate-700 bg-slate-950 px-3.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-corewave-cyan focus-visible:ring-2 focus-visible:ring-corewave-cyan"
            />
          </div>

          <div>
            <label
              htmlFor="workshop-password"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-300 mb-1.5"
            >
              Password
            </label>
            <input
              id="workshop-password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-11 w-full rounded-control border border-slate-700 bg-slate-950 px-3.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-corewave-cyan focus-visible:ring-2 focus-visible:ring-corewave-cyan"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-control border border-red-500/40 bg-red-950/60 px-3 py-2 text-xs font-medium text-red-200"
            >
              {error}
            </p>
          )}

          <MotionScaleButton
            type="submit"
            disabled={isSubmitting}
            className="mt-1 h-11 w-full rounded-control bg-corewave-cyan hover:bg-corewave-cyan-hover text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {isSubmitting ? (
              <>
                <Spinner />
                <span>Verifying role...</span>
              </>
            ) : (
              "Sign In to Workshop"
            )}
          </MotionScaleButton>
        </form>

        <div className="mt-5 pt-4 border-t border-slate-800 flex items-start gap-2 text-[11px] text-slate-400">
          <ShieldCheck className="w-4 h-4 text-corewave-cyan shrink-0 mt-0.5" />
          <span>
            Need a local staff account? Create one via{" "}
            <code className="font-mono text-slate-200">
              docker compose exec backend ./node_modules/.bin/medusa user -e
              &lt;email&gt; -p &lt;password&gt;
            </code>
          </span>
        </div>
      </div>
    </PageTransition>
  )
}
