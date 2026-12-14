import { defineLink } from "@medusajs/framework/utils";
import ProductModule from "@medusajs/medusa/product";
import PrebuiltModule from "../modules/prebuilt";

export default defineLink(
  PrebuiltModule.linkable.prebuiltRecipe,
  ProductModule.linkable.product
);
