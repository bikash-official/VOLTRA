import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MedusaError } from "@medusajs/framework/utils";
import { confirmNewsletterWorkflow } from "../../../../workflows/marketing/workflows";

export const POST = async (
  req: MedusaRequest<{ token?: string }>,
  res: MedusaResponse
) => {
  const token = String(req.body?.token || "").trim();
  if (!token) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Confirmation token is required."
    );
  }
  const { result } = await confirmNewsletterWorkflow(req.scope).run({
    input: { token },
  });
  res.json({ ok: true, subscriber: result });
};
