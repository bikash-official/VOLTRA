import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { reorderHomepageSectionsWorkflow } from "../../../../../workflows/merchandising/workflows";

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const body = (req.validatedBody ?? req.body) as { orderedIds: string[] };
  const { result } = await reorderHomepageSectionsWorkflow(req.scope).run({
    input: { orderedIds: body.orderedIds },
  });
  res.status(200).json({ sections: result });
}
