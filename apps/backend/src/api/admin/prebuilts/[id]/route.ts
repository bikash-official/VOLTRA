import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MedusaError } from "@medusajs/framework/utils";
import { PREBUILT_MODULE } from "../../../../modules/prebuilt";
import PrebuiltModuleService from "../../../../modules/prebuilt/service";
import {
  deletePrebuiltRecipeWorkflow,
  upsertPrebuiltRecipeWorkflow,
} from "../../../../workflows/prebuilt/workflows";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const prebuilt: PrebuiltModuleService = req.scope.resolve(PREBUILT_MODULE);
  const recipe = await prebuilt
    .retrievePrebuiltRecipe(req.params.id, { relations: ["items"] })
    .catch(() => null);
  if (!recipe) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Prebuilt recipe ${req.params.id} not found.`
    );
  }
  res.json({ recipe });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<any>,
  res: MedusaResponse
) => {
  const { result } = await upsertPrebuiltRecipeWorkflow(req.scope).run({
    input: { ...req.body, id: req.params.id },
  });
  res.json({ recipe: result });
};

export const DELETE = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const { result } = await deletePrebuiltRecipeWorkflow(req.scope).run({
    input: { id: req.params.id },
  });
  res.json(result);
};
