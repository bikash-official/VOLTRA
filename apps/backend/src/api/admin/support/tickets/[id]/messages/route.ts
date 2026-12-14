import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { SupportMessageSenderType } from "../../../../../../modules/support/models";
import { addSupportMessageWorkflow } from "../../../../../../workflows/support/workflows";
import type { StaffActor } from "../../../../../middlewares/authorize-roles";

export const POST = async (
  req: AuthenticatedMedusaRequest<any>,
  res: MedusaResponse
) => {
  const actor = (req as any).staffActor as StaffActor | undefined;
  const body = (req.validatedBody ?? req.body ?? {}) as Record<string, any>;

  const { result } = await addSupportMessageWorkflow(req.scope).run({
    input: {
      ticket_id: req.params.id,
      sender_type: SupportMessageSenderType.STAFF,
      sender_id: actor?.id || actor?.email || "support-staff",
      sender_name: actor?.email || "CoreWave Support",
      body: body.body,
    },
  });

  res.status(201).json({ message: result });
};
