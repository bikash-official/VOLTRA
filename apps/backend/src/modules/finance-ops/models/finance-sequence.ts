import { model } from "@medusajs/framework/utils";

export const FinanceSequence = model.define("finance_sequence", {
  id: model.id({ prefix: "fseq" }).primaryKey(),
  seq_key: model.text().unique(),
  current_value: model.number().default(0),
});
