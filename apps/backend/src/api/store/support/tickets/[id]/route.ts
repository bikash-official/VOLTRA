import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MedusaError } from "@medusajs/framework/utils";
import { SUPPORT_MODULE } from "../../../../../modules/support";
import SupportModuleService from "../../../../../modules/support/service";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const customerId = req.auth_context?.actor_id;
  if (!customerId) {
    throw new MedusaError(
      MedusaError.Types.UNAUTHORIZED,
      "Customer authentication required."
    );
  }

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

  if (ticket.customer_id !== customerId) {
    return res
      .status(403)
      .json({ message: "Forbidden: ticket does not belong to your account." });
  }

  res.status(200).json({ ticket });
};
