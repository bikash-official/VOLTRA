import { defineLink } from "@medusajs/framework/utils";
import CmsModule from "../modules/cms";
import MerchandisingModule from "../modules/merchandising";

export default defineLink(
  CmsModule.linkable.cmsContentBlock,
  {
    linkable: MerchandisingModule.linkable.merchandisingHomepageSection,
    isList: true,
  }
);
