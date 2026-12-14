import { defineWidgetConfig } from "@medusajs/admin-sdk";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { sdk } from "../lib/client";
import { installCoreWaveAdminBranding } from "../lib/brand-shell";
import "../styles/admin-brand.css";

interface MePermissionsResponse {
  actor: {
    id: string;
    email: string;
    name: string;
    role: string;
  };
  route_groups: string[];
}

const ROUTE_PATH_REQUIRED_GROUP: Array<{ prefix: string; group: string }> = [
  { prefix: "/app/roles", group: "roles" },
  { prefix: "/app/audit", group: "audit" },
  { prefix: "/app/reports", group: "reports" },
  { prefix: "/app/content", group: "content" },
  { prefix: "/app/coupons", group: "coupons" },
  { prefix: "/app/newsletter", group: "newsletter" },
  { prefix: "/app/brands", group: "brands" },
  { prefix: "/app/prebuilts", group: "prebuilts" },
  { prefix: "/app/comparison", group: "comparison" },
  { prefix: "/app/finance/tax-report", group: "finance" },
  { prefix: "/app/finance", group: "finance" },
  { prefix: "/app/refunds", group: "refunds" },
  { prefix: "/app/invoices", group: "invoices" },
  { prefix: "/app/rmas", group: "rma" },
  { prefix: "/app/support", group: "support" },
  { prefix: "/app/merchandising", group: "merchandising" },
  { prefix: "/app/assembly", group: "assembly" },
  { prefix: "/app/reviews", group: "reviews" },
  { prefix: "/app/quotes", group: "quotes" },
  { prefix: "/app/approvals", group: "approvals" },
  { prefix: "/app/companies", group: "companies" },
  { prefix: "/app/orders", group: "orders" },
  { prefix: "/app/customers", group: "customers" },
  { prefix: "/app/inventory-ops", group: "inventory" },
  { prefix: "/app/inventory", group: "inventory" },
  { prefix: "/app/warehouses", group: "warehouses" },
  { prefix: "/app/dispatch-rules", group: "inventory" },
  { prefix: "/app/suppliers", group: "suppliers" },
  { prefix: "/app/purchase-orders", group: "purchase_orders" },
  { prefix: "/app/promotions", group: "campaigns" },
  { prefix: "/app/campaigns", group: "campaigns" },
  { prefix: "/app/settings", group: "settings" },
];

function applySidebarRoleVisibility(
  role: string,
  routeGroups: string[]
): void {
  if (typeof document === "undefined") return;
  const allowed = new Set(routeGroups);
  const links = Array.from(
    document.querySelectorAll<HTMLAnchorElement>('nav a[href^="/app"]')
  );

  for (const link of links) {
    const href = link.getAttribute("href") || "";
    const rule = ROUTE_PATH_REQUIRED_GROUP.find(
      (r) => href === r.prefix || href.startsWith(`${r.prefix}/`)
    );
    if (!rule) continue;

    const isAllowed =
      role === "super_admin" || allowed.has(rule.group);

    if (!isAllowed) {
      link.style.display = "none";
      link.setAttribute("data-corewave-rbac-hidden", "true");
    } else if (link.getAttribute("data-corewave-rbac-hidden") === "true") {
      link.style.display = "";
      link.removeAttribute("data-corewave-rbac-hidden");
    }
  }
}

const CoreWaveSidebarBrandWidget = () => {
  const { data } = useQuery({
    queryKey: ["admin-me-permissions"],
    retry: false,
    queryFn: () =>
      sdk.client.fetch<MePermissionsResponse>("/admin/me/permissions", {
        method: "GET",
      }),
  });

  useEffect(() => {
    installCoreWaveAdminBranding();
  }, []);

  useEffect(() => {
    if (!data?.actor?.role) return;
    applySidebarRoleVisibility(data.actor.role, data.route_groups ?? []);
    const observer = new MutationObserver(() => {
      applySidebarRoleVisibility(data.actor.role, data.route_groups ?? []);
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [data]);

  const role = data?.actor?.role;
  const canOpenWorkshop =
    role === "super_admin" ||
    role === "fulfillment_technician" ||
    role === "qc_manager";

  return (
    <div className="px-3 pb-2">
      <div
        className="rounded-lg border px-3 py-2.5 text-white"
        style={{
          background: "linear-gradient(135deg, #0F172A 0%, #111827 100%)",
          borderColor: "rgba(6, 182, 212, 0.35)",
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="inline-block h-2 w-2 rounded-full shrink-0"
              style={{ backgroundColor: "#06B6D4" }}
              aria-hidden="true"
            />
            <span className="truncate text-xs font-semibold tracking-tight text-white">
              CoreWave AU
            </span>
          </div>
          <span
            className="font-mono text-[10px] font-semibold uppercase"
            style={{ color: "#22D3EE" }}
          >
            AUD
          </span>
        </div>

        {role && (
          <div
            className="mt-1 truncate font-mono text-[10px] uppercase tracking-wider"
            style={{ color: "#38BDF8" }}
            data-testid="sidebar-staff-role"
          >
            Role: {role}
          </div>
        )}

        {canOpenWorkshop && (
          <a
            href="http://localhost:8000/admin/assembly"
            target="_blank"
            rel="noreferrer"
            className="mt-1.5 inline-block text-[11px] font-medium hover:underline"
            style={{ color: "#94A3B8" }}
          >
            Workshop QC Portal ↗
          </a>
        )}
      </div>
    </div>
  );
};

export const config = defineWidgetConfig({
  zone: "sidebar.settings.before",
  id: "corewave-sidebar-brand",
});

export default CoreWaveSidebarBrandWidget;
