import { defineLink } from "@medusajs/framework/utils";
import OrderModule from "@medusajs/medusa/order";
import AssemblyModule from "../modules/assembly";

export default defineLink(
  OrderModule.linkable.order,
  AssemblyModule.linkable.assemblyWorkOrder
);
