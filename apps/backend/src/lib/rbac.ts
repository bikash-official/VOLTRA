export const STAFF_ROLES = [
  "super_admin",
  "catalogue_manager",
  "inventory_manager",
  "supplier_manager",
  "purchasing_manager",
  "sales_manager",
  "finance_manager",
  "fulfillment_technician",
  "qc_manager",
  "support_agent",
  "merchandiser",
  "marketing_manager",
] as const;

export type StaffRole = (typeof STAFF_ROLES)[number];

export const ADMIN_ROUTE_GROUPS = [
  "products",
  "categories",
  "collections",
  "brands",
  "orders",
  "customers",
  "companies",
  "quotes",
  "approvals",
  "inventory",
  "warehouses",
  "suppliers",
  "procurement",
  "purchase_orders",
  "assembly",
  "qc",
  "rma",
  "reviews",
  "support",
  "merchandising",
  "campaigns",
  "sections",
  "bundles",
  "announcements",
  "conditions",
  "content",
  "coupons",
  "newsletter",
  "prebuilts",
  "comparison",
  "finance",
  "refunds",
  "invoices",
  "reports",
  "roles",
  "audit",
  "settings",
] as const;

export type AdminRouteGroup = (typeof ADMIN_ROUTE_GROUPS)[number];

export interface StaffRoleDefinition {
  role: StaffRole;
  label: string;
  description: string;
  portalSummary: string;
}

export const STAFF_ROLE_DEFINITIONS: Record<StaffRole, StaffRoleDefinition> = {
  super_admin: {
    role: "super_admin",
    label: "Super Admin",
    description:
      "Unrestricted governance across catalogue, orders, B2B, workshop QC, merchandising, finance, roles, audit, and system settings.",
    portalSummary: "All Admin & Workshop Portals",
  },
  catalogue_manager: {
    role: "catalogue_manager",
    label: "Catalogue Manager",
    description:
      "Owns SKUs, pricing, specifications, categories, collections, brands, condition grades, and product review moderation.",
    portalSummary: "Products, Categories, Collections, Brands, Reviews",
  },
  inventory_manager: {
    role: "inventory_manager",
    label: "Inventory Manager",
    description:
      "Manages Sydney warehouse stock levels, inventory items, reservations, and stock transfer rules.",
    portalSummary: "Inventory & Warehouses",
  },
  supplier_manager: {
    role: "supplier_manager",
    label: "Supplier Manager",
    description:
      "Administers hardware distributors, vendor feeds, lead times, and supplier catalogue mappings.",
    portalSummary: "Suppliers & Brands",
  },
  purchasing_manager: {
    role: "purchasing_manager",
    label: "Purchasing Manager",
    description:
      "Creates and approves supplier purchase orders, replenishment runs, and inbound warehouse receiving.",
    portalSummary: "Procurement, Purchase Orders, Inventory",
  },
  sales_manager: {
    role: "sales_manager",
    label: "Sales Manager",
    description:
      "Handles B2B company accounts, spending limits, quote pricing negotiations, order approvals, and corporate orders.",
    portalSummary: "Orders, Customers, Companies, Quotes, Approvals",
  },
  finance_manager: {
    role: "finance_manager",
    label: "Finance Manager",
    description:
      "Oversees payments, refunds, B2B credit approvals, company billing controls, financial reports, and read-only audit review.",
    portalSummary: "Finance, Refunds, Approvals, Quotes, Audit Log",
  },
  fulfillment_technician: {
    role: "fulfillment_technician",
    label: "Fulfillment Technician",
    description:
      "Executes custom PC picks, component serial capture, 6-point QC bench checks, and warehouse dispatch prep.",
    portalSummary: "Workshop Assembly & QC (/admin/assembly)",
  },
  qc_manager: {
    role: "qc_manager",
    label: "QC Manager",
    description:
      "Supervises workshop assembly quality control gates, RMA diagnostics, and bench sign-off compliance.",
    portalSummary: "Assembly, QC, RMA, Inventory",
  },
  support_agent: {
    role: "support_agent",
    label: "Support Agent",
    description:
      "Assists retail and B2B customers with order lookups, returns/RMA triage, and review moderation.",
    portalSummary: "Orders, Customers, Reviews, RMA, Support",
  },
  merchandiser: {
    role: "merchandiser",
    label: "Merchandiser",
    description:
      "Curates storefront homepage layout, Flash/Combo campaigns, hardware bundles, announcement bar, and Open Box grading.",
    portalSummary: "Merchandising Studio (/app/merchandising)",
  },
  marketing_manager: {
    role: "marketing_manager",
    label: "Marketing Manager",
    description:
      "Manages promotional coupon codes, seasonal campaigns, editorial content, and newsletter subscribers.",
    portalSummary: "Campaigns, Coupons, Content, Newsletter",
  },
};

export const PERMISSION_MATRIX: Record<StaffRole, readonly AdminRouteGroup[]> = {
  super_admin: [...ADMIN_ROUTE_GROUPS],
  catalogue_manager: [
    "products",
    "categories",
    "collections",
    "brands",
    "conditions",
    "prebuilts",
    "comparison",
    "reviews",
  ],
  inventory_manager: [
    "inventory",
    "warehouses",
  ],
  supplier_manager: [
    "suppliers",
    "brands",
    "procurement",
    "inventory",
  ],
  purchasing_manager: [
    "procurement",
    "purchase_orders",
    "suppliers",
    "inventory",
    "warehouses",
  ],
  sales_manager: [
    "orders",
    "customers",
    "companies",
    "quotes",
    "approvals",
    "reports",
  ],
  finance_manager: [
    "finance",
    "refunds",
    "invoices",
    "orders",
    "customers",
    "companies",
    "quotes",
    "approvals",
    "reports",
    "audit",
  ],
  fulfillment_technician: [
    "assembly",
    "qc",
    "inventory",
    "warehouses",
  ],
  qc_manager: [
    "assembly",
    "qc",
    "rma",
    "inventory",
    "warehouses",
  ],
  support_agent: [
    "orders",
    "customers",
    "rma",
    "reviews",
    "support",
  ],
  merchandiser: [
    "merchandising",
    "campaigns",
    "sections",
    "bundles",
    "announcements",
    "conditions",
    "products",
    "categories",
    "collections",
    "brands",
    "coupons",
  ],
  marketing_manager: [
    "campaigns",
    "coupons",
    "content",
    "newsletter",
    "brands",
    "prebuilts",
    "comparison",
    "announcements",
  ],
};

const STAFF_ROLE_SET = new Set<string>(STAFF_ROLES);

/**
 * Normalizes a persisted user role value into a canonical CoreWave StaffRole.
 * Legacy CLI-created admins (`"admin"` or unset `metadata.role`) resolve to `"super_admin"`,
 * and legacy `"support"` resolves to `"support_agent"`. Explicit unknown strings fail closed (`null`).
 */
export function normalizeStaffRole(
  rawRole: unknown,
  options: { allowUnsetSuperAdmin?: boolean } = {}
): StaffRole | null {
  const { allowUnsetSuperAdmin = true } = options;

  if (rawRole === undefined || rawRole === null || rawRole === "") {
    return allowUnsetSuperAdmin ? "super_admin" : null;
  }

  if (typeof rawRole !== "string") {
    return null;
  }

  const cleaned = rawRole.trim().toLowerCase();
  if (!cleaned) {
    return allowUnsetSuperAdmin ? "super_admin" : null;
  }

  if (cleaned === "admin") {
    return "super_admin";
  }

  if (cleaned === "support") {
    return "support_agent";
  }

  return STAFF_ROLE_SET.has(cleaned) ? (cleaned as StaffRole) : null;
}

export function isValidStaffRole(role: unknown): role is StaffRole {
  return typeof role === "string" && STAFF_ROLE_SET.has(role.trim().toLowerCase());
}

export function hasRouteGroupAccess(
  role: StaffRole | null | undefined,
  group: AdminRouteGroup
): boolean {
  if (!role) return false;
  if (role === "super_admin") return true;
  return PERMISSION_MATRIX[role]?.includes(group) ?? false;
}

export function getRolesForRouteGroup(group: AdminRouteGroup): StaffRole[] {
  return STAFF_ROLES.filter((role) => hasRouteGroupAccess(role, group));
}

export function resolveAllowedRoles(
  rolesOrGroups: ReadonlyArray<StaffRole | AdminRouteGroup>
): StaffRole[] {
  const set = new Set<StaffRole>(["super_admin"]);
  for (const item of rolesOrGroups) {
    if (STAFF_ROLE_SET.has(item)) {
      set.add(item as StaffRole);
    } else if ((ADMIN_ROUTE_GROUPS as readonly string[]).includes(item)) {
      for (const r of getRolesForRouteGroup(item as AdminRouteGroup)) {
        set.add(r);
      }
    }
  }
  return Array.from(set);
}
