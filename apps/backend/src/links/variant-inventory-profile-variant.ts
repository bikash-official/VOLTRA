import { defineLink } from "@medusajs/framework/utils";
import ProductModule from "@medusajs/medusa/product";
import InventoryOpsModule from "../modules/inventory-ops";

export default defineLink(
  ProductModule.linkable.productVariant,
  InventoryOpsModule.linkable.variantInventoryProfile
);
