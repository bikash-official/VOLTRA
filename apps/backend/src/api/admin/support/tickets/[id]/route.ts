import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MedusaError } from "@medusajs/framework/utils";
import { SUPPORT_MODULE } from "../../../../../modules/support";
import {
  SupportTicketPriority,
  SupportTicketStatus,
} from "../../../../../modules/support/models";
import SupportModuleService from "../../../../../modules/support/service";
import {
  deleteSupportTicketWorkflow,
  updateSupportTicketWorkflow,
} from "../../../../../workflows/support/workflows";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const support: SupportModuleService = req.scope.resolve(SUPPORT_MODULE);
  const ticket = await support
    .retrieveSupportTicket(req.params.id, { relations: ["messages"] })
    .catch(() => null);
  if (!ticket) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Support ticket ${req.params.id} not found.`
    );
  }
  res.json({ ticket });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<any>,
  res: MedusaResponse
) => {
  const body = (req.validatedBody ?? req.body ?? {}) as Record<string, any>;
  const { result } = await updateSupportTicketWorkflow(req.scope).run({
    input: {
      id: req.params.id,
      status: body.status as SupportTicketStatus | undefined,
      priority: body.priority as SupportTicketPriority | undefined,
      assigned_to:
        body.assigned_to !== undefined ? body.assigned_to : undefined,
    },
  });
  res.json({ ticket: result });
};

export const DELETE = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const { result } = await deleteSupportTicketWorkflow(req.scope).run({
    input: { id: req.params.id },
  });
  res.json(result);
};
