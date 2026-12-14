import { Module } from "@medusajs/framework/utils";
import PrebuiltModuleService from "./service";

export const PREBUILT_MODULE = "prebuilt";

export default Module(PREBUILT_MODULE, {
  service: PrebuiltModuleService,
});
