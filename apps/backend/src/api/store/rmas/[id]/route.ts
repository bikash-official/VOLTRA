import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MedusaError } from "@medusajs/framework/utils";
import { RMA_MODULE } from "../../../../modules/rma";
import RmaModuleService from "../../../../modules/rma/service";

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

  const rmaService: RmaModuleService = req.scope.resolve(RMA_MODULE);
  const rma = await rmaService
    .retrieveRma(req.params.id, { relations: ["items"] })
    .catch(() => null);

  if (!rma) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `RMA ${req.params.id} not found.`
    );
  }

  if (rma.customer_id !== customerId) {
    return res
      .status(403)
      .json({ message: "Forbidden: RMA does not belong to your account." });
  }

  res.status(200).json({ rma });
};
