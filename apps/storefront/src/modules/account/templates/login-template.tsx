"use client"

import Login from "@/modules/account/components/login"
import Register from "@/modules/account/components/register"
import LogoIcon from "@/modules/common/icons/logo"
import { HttpTypes } from "@medusajs/types"
import { CheckCircleSolid, ShieldCheck } from "@medusajs/icons"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"

export enum LOGIN_VIEW {
  LOG_IN = "log-in",
  REGISTER = "register",
}

const LoginTemplate = ({ regions }: { regions: HttpTypes.StoreRegion[] }) => {
  const route = usePathname()
  const searchParams = useSearchParams()
  const router = useRouter()

  const [currentView, setCurrentView] = useState<LOGIN_VIEW>(() => {
    const viewFromUrl = searchParams.get("view") as LOGIN_VIEW
    return viewFromUrl && Object.values(LOGIN_VIEW).includes(viewFromUrl)
      ? viewFromUrl
      : LOGIN_VIEW.LOG_IN
  })

  useEffect(() => {
    if (searchParams.has("view")) {
      const newParams = new URLSearchParams(searchParams)
      newParams.delete("view")
      router.replace(
        `${route}${newParams.toString() ? `?${newParams.toString()}` : ""}`,
        { scroll: false }
      )
    }
  }, [searchParams, route, router])

  const updateView = (view: LOGIN_VIEW) => {
    setCurrentView(view)
    router.push(`/account?view=${view}`)
  }

  return (
    <div className="content-container py-8 small:py-12">
      <div className="grid grid-cols-1 small:grid-cols-2 rounded-card overflow-hidden border border-border-subtle shadow-card-rest bg-surface-page min-h-[640px]">
        <div className="flex justify-center items-center bg-surface-subtle p-6 small:p-10 h-full">
          {currentView === LOGIN_VIEW.LOG_IN ? (
            <Login setCurrentView={updateView} />
          ) : (
            <Register setCurrentView={updateView} regions={regions} />
          )}
        </div>

        <div className="relative overflow-hidden bg-gradient-to-br from-corewave-navy via-corewave-graphite to-corewave-slate text-white p-8 small:p-12 flex flex-col justify-between">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(148,163,184,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.18) 1px, transparent 1px)",
              backgroundSize: "40px 40px",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-corewave-cyan/20 blur-3xl"
          />

          <div className="relative z-10 flex items-center gap-3">
            <LogoIcon className="w-9 h-9" />
            <div>
              <p className="font-bold text-base tracking-tight">CoreWave</p>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-corewave-cyan font-semibold">
                Commerce Australia
              </p>
            </div>
          </div>

          <div className="relative z-10 my-8 flex flex-col gap-4">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-corewave-cyan font-semibold">
              Technology. Performance. Possibility.
            </p>
            <h2 className="text-2xl small:text-3xl font-bold tracking-tight text-balance">
              Retail Speed Meets Corporate Procurement Control
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed max-w-md">
              Manage saved hardware builds, request formal B2B quotes, enforce
              team spending limits, and track Sydney warehouse dispatches.
            </p>

            <ul className="flex flex-col gap-2.5 pt-2 text-xs text-slate-200">
              <li className="flex items-center gap-2">
                <CheckCircleSolid className="text-corewave-cyan shrink-0" />
                <span>AUD tax-inclusive GST pricing &amp; corporate invoicing</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircleSolid className="text-corewave-cyan shrink-0" />
                <span>Company roles, employee limits &amp; purchase approvals</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircleSolid className="text-corewave-cyan shrink-0" />
                <span>Workshop-verified Custom PC serial tracking</span>
              </li>
            </ul>
          </div>

          <div className="relative z-10 flex items-center gap-2 rounded-control border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs text-slate-300">
            <ShieldCheck className="text-corewave-cyan shrink-0" />
            <span>Protected local authentication · CoreWave AU Sandbox</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LoginTemplate
