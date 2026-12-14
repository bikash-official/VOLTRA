import { defineLink } from "@medusajs/framework/utils";
import ProductModule from "@medusajs/medusa/product";
import MerchandisingModule from "../modules/merchandising";

export default defineLink(
  ProductModule.linkable.productVariant,
  {
    linkable: MerchandisingModule.linkable.merchandisingBundleItem,
    isList: true,
  }
);
