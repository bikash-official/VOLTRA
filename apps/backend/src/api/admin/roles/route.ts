import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import {
  ADMIN_ROUTE_GROUPS,
  normalizeStaffRole,
  PERMISSION_MATRIX,
  STAFF_ROLE_DEFINITIONS,
  STAFF_ROLES,
} from "../../../lib/rbac";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const { data: users } = await query.graph({
    entity: "user",
    fields: ["id", "email", "first_name", "last_name", "metadata", "created_at"],
  });

  const staffUsers = (users ?? []).map((u: any) => ({
    id: u.id,
    email: u.email,
    first_name: u.first_name ?? null,
    last_name: u.last_name ?? null,
    role: normalizeStaffRole(u.metadata?.role, {
      allowUnsetSuperAdmin: true,
    }),
    raw_role: u.metadata?.role ?? null,
    created_at: u.created_at ?? null,
  }));

  const roles = STAFF_ROLES.map((role) => ({
    ...STAFF_ROLE_DEFINITIONS[role],
    route_groups: PERMISSION_MATRIX[role],
  }));

  res.json({
    roles,
    route_groups: ADMIN_ROUTE_GROUPS,
    users: staffUsers,
  });
};
