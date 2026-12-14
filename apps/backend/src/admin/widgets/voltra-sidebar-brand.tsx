import { defineWidgetConfig } from "@medusajs/admin-sdk";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { sdk } from "../lib/client";
import { installVOLTRAAdminBranding } from "../lib/brand-shell";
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
      link.setAttribute("data-voltra-rbac-hidden", "true");
    } else if (link.getAttribute("data-voltra-rbac-hidden") === "true") {
      link.style.display = "";
      link.removeAttribute("data-voltra-rbac-hidden");
    }
  }
}

const VOLTRASidebarBrandWidget = () => {
  const { data } = useQuery({
    queryKey: ["admin-me-permissions"],
    retry: false,
    queryFn: () =>
      sdk.client.fetch<MePermissionsResponse>("/admin/me/permissions", {
        method: "GET",
      }),
  });

  useEffect(() => {
    installVOLTRAAdminBranding();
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

  const workshopUrl =
    typeof window !== "undefined" &&
    window.location.hostname !== "localhost" &&
    window.location.hostname !== "127.0.0.1"
      ? "https://voltra-new.vercel.app/admin/assembly"
      : "http://localhost:8000/admin/assembly";

  return (
    <div className="px-3 pb-2">
      <div
        className="rounded-lg border px-3 py-2.5 text-white"
        data-testid="sidebar-voltra-brand-logo"
        style={{
          background: "linear-gradient(135deg, #000000 0%, #0A0A0A 100%)",
          borderColor: "rgba(0, 229, 255, 0.45)",
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <svg
              width="18"
              height="18"
              viewBox="0 0 64 64"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="shrink-0"
            >
              <path
                d="M10 15H27L34 39L49 15H56L37 51H23L15 22L8 15H10Z"
                fill="#00E5FF"
              />
            </svg>
            <span className="truncate text-xs font-bold italic tracking-[0.04em] text-white">
              VOLTRA AU
            </span>
          </div>
          <span
            className="font-mono text-[10px] font-semibold uppercase"
            style={{ color: "#00E5FF" }}
          >
            AUD
          </span>
        </div>

        {role && (
          <div
            className="mt-1 truncate font-mono text-[10px] uppercase tracking-wider"
            style={{ color: "#33E8FF" }}
            data-testid="sidebar-staff-role"
          >
            Role: {role}
          </div>
        )}

        {canOpenWorkshop && (
          <a
            href={workshopUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-1.5 inline-block text-[11px] font-medium hover:underline"
            style={{ color: "#9CA3AF" }}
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
  id: "voltra-sidebar-brand",
});

export default VOLTRASidebarBrandWidget;
