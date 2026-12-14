import { defineLink } from "@medusajs/framework/utils";
import OrderModule from "@medusajs/medusa/order";
import FinanceOpsModule from "../modules/finance-ops";

export default defineLink(
  OrderModule.linkable.order,
  {
    linkable: FinanceOpsModule.linkable.corewaveRefundRecord,
    isList: true,
  }
);
