import { defineLink } from "@medusajs/framework/utils";
import ProductModule from "@medusajs/medusa/product";
import MerchandisingModule from "../modules/merchandising";

export default defineLink(
  ProductModule.linkable.productCollection,
  {
    linkable: MerchandisingModule.linkable.merchandisingHomepageSection,
    isList: true,
  }
);
