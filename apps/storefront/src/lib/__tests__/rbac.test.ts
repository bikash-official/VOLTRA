import assert from "node:assert/strict";
import test from "node:test";
import {
  ADMIN_ROUTE_GROUPS,
  getRolesForRouteGroup,
  hasRouteGroupAccess,
  normalizeStaffRole,
  PERMISSION_MATRIX,
  resolveAllowedRoles,
  STAFF_ROLES,
} from "../../../../backend/src/lib/rbac";

test("STAFF_ROLES defines all 12 canonical roles and super_admin covers all 37 route groups", () => {
  assert.equal(STAFF_ROLES.length, 12);
  assert.equal(ADMIN_ROUTE_GROUPS.length, 37);

  for (const group of ADMIN_ROUTE_GROUPS) {
    assert.equal(
      hasRouteGroupAccess("super_admin", group),
      true,
      `super_admin must have access to ${group}`
    );
  }
});

test("role-to-permission matrix enforces least privilege across merchandiser, technician, support, and finance", () => {
  // merchandiser can access merchandising/campaigns/products, NOT finance/roles/audit
  assert.equal(hasRouteGroupAccess("merchandiser", "merchandising"), true);
  assert.equal(hasRouteGroupAccess("merchandiser", "campaigns"), true);
  assert.equal(hasRouteGroupAccess("merchandiser", "products"), true);
  assert.equal(hasRouteGroupAccess("merchandiser", "finance"), false);
  assert.equal(hasRouteGroupAccess("merchandiser", "roles"), false);
  assert.equal(hasRouteGroupAccess("merchandiser", "audit"), false);

  // fulfillment_technician can access assembly/qc/inventory, NOT quotes/approvals/finance/roles
  assert.equal(
    hasRouteGroupAccess("fulfillment_technician", "assembly"),
    true
  );
  assert.equal(hasRouteGroupAccess("fulfillment_technician", "qc"), true);
  assert.equal(hasRouteGroupAccess("fulfillment_technician", "quotes"), false);
  assert.equal(
    hasRouteGroupAccess("fulfillment_technician", "approvals"),
    false
  );

  // support_agent can access orders/customers/rma/support, NOT products/finance/refunds/invoices/roles
  assert.equal(hasRouteGroupAccess("support_agent", "orders"), true);
  assert.equal(hasRouteGroupAccess("support_agent", "rma"), true);
  assert.equal(hasRouteGroupAccess("support_agent", "support"), true);
  assert.equal(hasRouteGroupAccess("support_agent", "products"), false);
  assert.equal(hasRouteGroupAccess("support_agent", "finance"), false);
  assert.equal(hasRouteGroupAccess("support_agent", "refunds"), false);
  assert.equal(hasRouteGroupAccess("support_agent", "invoices"), false);

  // finance_manager can access finance/refunds/invoices/quotes/approvals/audit (read), NOT rma/support/roles/merchandising
  assert.equal(hasRouteGroupAccess("finance_manager", "finance"), true);
  assert.equal(hasRouteGroupAccess("finance_manager", "refunds"), true);
  assert.equal(hasRouteGroupAccess("finance_manager", "invoices"), true);
  assert.equal(hasRouteGroupAccess("finance_manager", "audit"), true);
  assert.equal(hasRouteGroupAccess("finance_manager", "quotes"), true);
  assert.equal(hasRouteGroupAccess("finance_manager", "rma"), false);
  assert.equal(hasRouteGroupAccess("finance_manager", "support"), false);
  assert.equal(hasRouteGroupAccess("finance_manager", "roles"), false);
  assert.equal(hasRouteGroupAccess("finance_manager", "merchandising"), false);
});

test("normalizeStaffRole normalizes legacy admin/support aliases and fails closed on unknown strings", () => {
  assert.equal(normalizeStaffRole("admin"), "super_admin");
  assert.equal(normalizeStaffRole("SUPER_ADMIN"), "super_admin");
  assert.equal(normalizeStaffRole("support"), "support_agent");
  assert.equal(normalizeStaffRole("merchandiser"), "merchandiser");
  assert.equal(normalizeStaffRole(undefined), "super_admin");
  assert.equal(
    normalizeStaffRole(undefined, { allowUnsetSuperAdmin: false }),
    null
  );
  assert.equal(normalizeStaffRole("viewer"), null);
  assert.equal(normalizeStaffRole("guest_hacker"), null);
});

test("resolveAllowedRoles always preserves super_admin and expands route groups", () => {
  const quoteRoles = getRolesForRouteGroup("quotes");
  assert.ok(quoteRoles.includes("super_admin"));
  assert.ok(quoteRoles.includes("sales_manager"));
  assert.ok(quoteRoles.includes("finance_manager"));
  assert.ok(!quoteRoles.includes("fulfillment_technician"));

  const merchAllowed = resolveAllowedRoles(["merchandising"]);
  assert.ok(merchAllowed.includes("super_admin"));
  assert.ok(merchAllowed.includes("merchandiser"));
  assert.ok(!merchAllowed.includes("support_agent"));
  assert.equal(PERMISSION_MATRIX.merchandiser.includes("finance"), false);
  assert.equal(hasRouteGroupAccess("marketing_manager", "content"), true);
  assert.equal(hasRouteGroupAccess("marketing_manager", "coupons"), true);
  assert.equal(hasRouteGroupAccess("marketing_manager", "brands"), true);
  assert.equal(hasRouteGroupAccess("marketing_manager", "prebuilts"), true);
  assert.equal(hasRouteGroupAccess("marketing_manager", "comparison"), true);
  assert.equal(hasRouteGroupAccess("marketing_manager", "reports"), false);
  assert.equal(hasRouteGroupAccess("finance_manager", "reports"), true);
  assert.equal(hasRouteGroupAccess("finance_manager", "content"), false);
  assert.equal(hasRouteGroupAccess("catalogue_manager", "reviews"), true);
  assert.equal(hasRouteGroupAccess("catalogue_manager", "support"), false);
  assert.equal(hasRouteGroupAccess("support_agent", "reviews"), true);
  assert.equal(hasRouteGroupAccess("inventory_manager", "inventory"), true);
  assert.equal(hasRouteGroupAccess("inventory_manager", "products"), false);
  assert.equal(hasRouteGroupAccess("inventory_manager", "reports"), false);
});
