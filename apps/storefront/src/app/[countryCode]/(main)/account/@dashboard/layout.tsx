import { retrieveCustomer } from "@/lib/data/customer"
import AccountLayout from "@/modules/account/templates/account-layout"
import LogoIcon from "@/modules/common/icons/logo"

export default async function AccountPageLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const customer = await retrieveCustomer().catch(() => null)

  return (
    <div className="flex flex-col gap-4 bg-surface-subtle min-h-[75vh] pb-8">
      {customer && (
        <div className="relative overflow-hidden bg-gradient-to-r from-corewave-navy via-corewave-graphite to-corewave-slate border-b border-white/10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-15"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(148,163,184,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.2) 1px, transparent 1px)",
              backgroundSize: "36px 36px",
            }}
          />
          <div className="content-container relative z-10 py-6 small:py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-white">
            <div className="flex items-center gap-3">
              <LogoIcon className="w-9 h-9" />
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-corewave-cyan font-semibold">
                  CoreWave Account &amp; Corporate Portal
                </p>
                <h1 className="text-lg small:text-xl font-bold tracking-tight">
                  Welcome back, {customer.first_name || customer.email}
                </h1>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-300 font-mono">
              <span
                className="h-2 w-2 rounded-full bg-corewave-cyan"
                aria-hidden="true"
              />
              <span>AU Region · B2B &amp; Retail Enabled</span>
            </div>
          </div>
        </div>
      )}
      <div className="px-2 small:px-0">
        <AccountLayout customer={customer}>{children}</AccountLayout>
      </div>
    </div>
  )
}
