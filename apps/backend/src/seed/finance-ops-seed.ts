import { MedusaContainer } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { FINANCE_OPS_MODULE } from "../modules/finance-ops";
import FinanceOpsModuleService from "../modules/finance-ops/service";
import { DEFAULT_REFUND_REASONS } from "../utils/after-sales-logic";

export async function seedInitialFinanceOps(
  container: MedusaContainer
): Promise<void> {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const financeOps: FinanceOpsModuleService =
    container.resolve(FINANCE_OPS_MODULE);

  let createdCount = 0;
  for (const reason of DEFAULT_REFUND_REASONS) {
    const [existing] = await financeOps.listCorewaveRefundReasons({
      code: reason.code,
    });
    if (!existing) {
      await financeOps.createCorewaveRefundReasons({
        code: reason.code,
        label: reason.label,
        description: reason.description,
        requires_rma: reason.requires_rma,
        is_active: reason.is_active,
      });
      createdCount += 1;
    }
  }

  if (createdCount > 0) {
    logger.info(
      `Seeded ${createdCount} standard CoreWave AU refund reason(s).`
    );
  }
}
