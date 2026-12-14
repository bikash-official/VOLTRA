import { STAFF_ROLES, StaffRole } from "../../lib/rbac";
import {
  authorizeRoles,
  type StaffActor,
} from "./authorize-roles";

export type WorkshopActor = StaffActor;

/**
 * Backwards-compatible wrapper around authorizeRoles() so legacy call sites keep working
 * without duplicating role parsing logic.
 */
export const ensureAdminRole = (allowedRoles: string[] = []) => {
  const validSet = new Set<string>(STAFF_ROLES);
  const resolved: StaffRole[] = [];

  for (const r of allowedRoles) {
    const normalized = r.trim().toLowerCase();
    if (normalized === "admin") {
      resolved.push("super_admin");
    } else if (normalized === "support") {
      resolved.push("support_agent");
    } else if (validSet.has(normalized)) {
      resolved.push(normalized as StaffRole);
    }
  }

  return authorizeRoles(
    resolved.length > 0 ? resolved : ["fulfillment_technician", "qc_manager", "super_admin"]
  );
};
