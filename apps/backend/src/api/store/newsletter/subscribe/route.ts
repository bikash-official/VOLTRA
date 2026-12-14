import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { subscribeNewsletterWorkflow } from "../../../../workflows/marketing/workflows";

export const POST = async (
  req: MedusaRequest<{
    email?: string;
    source?: string;
    double_opt_in?: boolean;
  }>,
  res: MedusaResponse
) => {
  const { result } = await subscribeNewsletterWorkflow(req.scope).run({
    input: {
      email: String(req.body?.email || ""),
      source: req.body?.source || "footer",
      double_opt_in: Boolean(req.body?.double_opt_in),
    },
  });

  const pending = (result as any).subscriber?.status === "pending";
  res.json({
    ok: true,
    status: (result as any).subscriber?.status,
    already_subscribed: (result as any).already_subscribed,
    message: pending
      ? "Please confirm your subscription (local dev double-opt-in stub logged)."
      : "You're subscribed!",
    dev_opt_in_token: (result as any).dev_opt_in_token,
    subscriber: (result as any).subscriber,
  });
};
