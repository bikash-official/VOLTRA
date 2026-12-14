import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import {
  deleteNewsletterSubscriberWorkflow,
  unsubscribeNewsletterWorkflow,
} from "../../../../workflows/marketing/workflows";

export const POST = async (
  req: AuthenticatedMedusaRequest<any>,
  res: MedusaResponse
) => {
  const { result } = await unsubscribeNewsletterWorkflow(req.scope).run({
    input: { id: req.params.id },
  });
  res.json({ subscriber: result });
};

export const DELETE = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const { result } = await deleteNewsletterSubscriberWorkflow(req.scope).run({
    input: { id: req.params.id },
  });
  res.json(result);
};
