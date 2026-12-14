import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils";
import { SUPPORT_MODULE } from "../../../../modules/support";
import { SupportTicketPriority } from "../../../../modules/support/models";
import SupportModuleService from "../../../../modules/support/service";
import { createSupportTicketWorkflow } from "../../../../workflows/support/workflows";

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
  const tickets = await support.listSupportTickets(
    { customer_id: customerId },
    { relations: ["messages"], order: { created_at: "DESC" } }
  );

  res.status(200).json({ tickets });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<any>,
  res: MedusaResponse
) => {
  const customerId = req.auth_context?.actor_id;
  if (!customerId) {
    throw new MedusaError(
      MedusaError.Types.UNAUTHORIZED,
      "Customer authentication required."
    );
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const {
    data: [customer],
  } = await query.graph({
    entity: "customer",
    fields: ["id", "email", "first_name", "last_name"],
    filters: { id: customerId },
  });

  const senderName = customer
    ? `${customer.first_name || ""} ${customer.last_name || ""}`.trim() ||
      customer.email
    : customerId;

  const body = (req.validatedBody ?? req.body ?? {}) as Record<string, any>;
  try {
    const { result } = await createSupportTicketWorkflow(req.scope).run({
      input: {
        customer_id: customerId,
        order_id: body.order_id ?? null,
        subject: body.subject,
        description: body.description,
        priority: (body.priority || SupportTicketPriority.MEDIUM) as SupportTicketPriority,
        sender_name: senderName,
      },
    });

    res.status(201).json({ ticket: result });
  } catch (err: any) {
    if (String(err?.message || "").toLowerCase().includes("forbidden")) {
      return res.status(403).json({ message: err.message });
    }
    throw err;
  }
};
