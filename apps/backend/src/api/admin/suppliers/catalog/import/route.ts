import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { importSupplierCatalogCsvWorkflow } from "../../../../../workflows/supplier/workflows";

export const POST = async (
  req: AuthenticatedMedusaRequest<{ csv: string }>,
  res: MedusaResponse
) => {
  const body = (req.validatedBody ?? req.body ?? {}) as { csv: string };
  const { result } = await importSupplierCatalogCsvWorkflow(req.scope).run({
    input: { csv: body.csv },
  });

  res.status(200).json(result);
};
