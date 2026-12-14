import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils";
import { updateUsersWorkflow } from "@medusajs/medusa/core-flows";
import { emitAuditableEvent } from "../../../../lib/audit-context";
import { normalizeStaffRole, StaffRole } from "../../../../lib/rbac";

export const POST = async (
  req: AuthenticatedMedusaRequest<{ user_id: string; role: StaffRole }>,
  res: MedusaResponse
) => {
  const { user_id, role } = req.validatedBody;
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const {
    data: [existing],
  } = await query.graph({
    entity: "user",
    fields: ["id", "email", "first_name", "last_name", "metadata"],
    filters: { id: user_id },
  });

  if (!existing) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Staff user ${user_id} not found.`
    );
  }

  const previousRole = normalizeStaffRole(existing.metadata?.role, {
    allowUnsetSuperAdmin: true,
  });

  const nextMetadata = {
    ...((existing.metadata as Record<string, unknown> | null) ?? {}),
    role,
  };

  const { result: updatedUsers } = await updateUsersWorkflow(req.scope).run({
    input: {
      updates: [
        {
          id: user_id,
          metadata: nextMetadata,
        },
      ],
    },
  });

  const updated = updatedUsers[0];

  await emitAuditableEvent(req.scope, "staff.role.changed", {
    id: user_id,
    user_id,
    before: { id: user_id, email: existing.email, role: previousRole },
    after: { id: user_id, email: existing.email, role },
  });

  res.json({
    user: {
      id: updated?.id ?? user_id,
      email: existing.email,
      first_name: updated?.first_name ?? existing.first_name ?? null,
      last_name: updated?.last_name ?? existing.last_name ?? null,
      role,
    },
    previous_role: previousRole,
    role,
  });
};
