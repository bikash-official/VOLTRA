import { Module } from "@medusajs/framework/utils";
import AssemblyModuleService from "./service";

export const ASSEMBLY_MODULE = "assembly";

export default Module(ASSEMBLY_MODULE, {
  service: AssemblyModuleService,
});
