import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { PERMISSION_MATRIX, STAFF_ROLE_DEFINITIONS } from "../../../../lib/rbac";
import type { StaffActor } from "../../../middlewares/authorize-roles";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const actor = (req as any).staffActor as StaffActor;
  const roleDef = STAFF_ROLE_DEFINITIONS[actor.role];

  res.json({
    actor,
    role_definition: roleDef,
    route_groups: PERMISSION_MATRIX[actor.role] ?? [],
  });
};
