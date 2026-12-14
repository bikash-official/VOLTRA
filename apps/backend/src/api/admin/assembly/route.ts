import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework";
import { ASSEMBLY_MODULE } from "../../../modules/assembly";
import AssemblyModuleService from "../../../modules/assembly/service";
import { AssemblyStatus } from "../../../types/assembly";
import { AdminGetAssemblyWorkOrdersType } from "./validators";

export const GET = async (
  req: AuthenticatedMedusaRequest<AdminGetAssemblyWorkOrdersType>,
  res: MedusaResponse
) => {
  const assemblyService: AssemblyModuleService =
    req.scope.resolve(ASSEMBLY_MODULE);

  const { status, q } = req.validatedQuery || {};
  const allWorkOrders = await assemblyService.listAssemblyWorkOrders(
    {},
    {
      order: { created_at: "DESC" },
    }
  );

  let filtered = allWorkOrders;

  if (status && status !== "all") {
    if (status === "awaiting_qc") {
      filtered = filtered.filter(
        (wo) =>
          wo.assembly_status === AssemblyStatus.IN_ASSEMBLY ||
          wo.assembly_status === AssemblyStatus.TESTING
      );
    } else {
      filtered = filtered.filter((wo) => wo.assembly_status === status);
    }
  }

  if (typeof q === "string" && q.trim()) {
    const needle = q.trim().toLowerCase();
    filtered = filtered.filter((wo) => {
      const displayStr = wo.order_display_id ? `#${wo.order_display_id}` : "";
      return (
        wo.id.toLowerCase().includes(needle) ||
        wo.order_id.toLowerCase().includes(needle) ||
        displayStr.toLowerCase().includes(needle) ||
        (wo.customer_name || "").toLowerCase().includes(needle) ||
        (wo.customer_email || "").toLowerCase().includes(needle)
      );
    });
  }

  res.json({
    work_orders: filtered,
    count: filtered.length,
    actor: (req as any).workshopActor,
  });
};
