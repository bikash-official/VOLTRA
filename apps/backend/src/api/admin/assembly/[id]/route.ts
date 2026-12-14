import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework";
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils";
import { ASSEMBLY_MODULE } from "../../../../modules/assembly";
import AssemblyModuleService from "../../../../modules/assembly/service";
import { updateAssemblyWorkOrderWorkflow } from "../../../../workflows/assembly/workflows/work-order-workflows";
import { WorkshopActor } from "../../../middlewares/ensure-admin-role";
import { AdminUpdateAssemblyWorkOrderType } from "../validators";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const assemblyService: AssemblyModuleService =
    req.scope.resolve(ASSEMBLY_MODULE);
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const [workOrder] = await assemblyService.listAssemblyWorkOrders({
    id: req.params.id,
  });

  if (!workOrder) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Assembly work order ${req.params.id} not found.`
    );
  }

  const { data: orders } = await query.graph({
    entity: "order",
    fields: [
      "id",
      "display_id",
      "email",
      "currency_code",
      "total",
      "created_at",
      "metadata",
      "shipping_address.*",
      "items.*",
    ],
    filters: { id: workOrder.order_id },
  });

  res.json({
    work_order: workOrder,
    order: orders[0] ?? null,
    actor: (req as any).workshopActor,
  });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<AdminUpdateAssemblyWorkOrderType>,
  res: MedusaResponse
) => {
  const actor = (req as any).workshopActor as WorkshopActor | undefined;

  const { result: workOrder } = await updateAssemblyWorkOrderWorkflow(
    req.scope
  ).run({
    input: {
      id: req.params.id,
      ...req.validatedBody,
      technician_id: actor?.id,
      technician_email: actor?.email,
    },
  });

  res.json({
    work_order: workOrder,
    actor,
  });
};
