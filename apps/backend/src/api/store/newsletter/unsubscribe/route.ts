import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MedusaError } from "@medusajs/framework/utils";
import { unsubscribeNewsletterWorkflow } from "../../../../workflows/marketing/workflows";

export const POST = async (
  req: MedusaRequest<{ email?: string; id?: string }>,
  res: MedusaResponse
) => {
  if (!req.body?.email && !req.body?.id) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Email or subscriber id is required to unsubscribe."
    );
  }
  const { result } = await unsubscribeNewsletterWorkflow(req.scope).run({
    input: { email: req.body?.email, id: req.body?.id },
  });
  res.json({ ok: true, subscriber: result });
};
