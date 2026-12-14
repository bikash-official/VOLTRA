import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils";
import { SupportMessageSenderType } from "../../../../../../modules/support/models";
import { addSupportMessageWorkflow } from "../../../../../../workflows/support/workflows";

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
    const { result } = await addSupportMessageWorkflow(req.scope).run({
      input: {
        ticket_id: req.params.id,
        enforced_customer_id: customerId,
        sender_type: SupportMessageSenderType.CUSTOMER,
        sender_id: customerId,
        sender_name: senderName,
        body: body.body,
      },
    });

    res.status(201).json({ message: result });
  } catch (err: any) {
    if (String(err?.message || "").toLowerCase().includes("forbidden")) {
      return res.status(403).json({ message: err.message });
    }
    throw err;
  }
};
