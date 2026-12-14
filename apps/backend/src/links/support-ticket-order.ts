import { defineLink } from "@medusajs/framework/utils";
import OrderModule from "@medusajs/medusa/order";
import SupportModule from "../modules/support";

export default defineLink(
  OrderModule.linkable.order,
  {
    linkable: SupportModule.linkable.supportTicket,
    isList: true,
  }
);
