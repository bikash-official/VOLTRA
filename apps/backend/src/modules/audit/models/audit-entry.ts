import { model } from "@medusajs/framework/utils";

export const AuditEntry = model
  .define("audit_entry", {
    id: model
      .id({
        prefix: "aud",
      })
      .primaryKey(),
    actor_id: model.text(),
    actor_email: model.text().nullable(),
    actor_role: model.text(),
    action: model.text(),
    resource_type: model.text(),
    resource_id: model.text().nullable(),
    before: model.json().nullable(),
    after: model.json().nullable(),
    ip: model.text().nullable(),
    user_agent: model.text().nullable(),
    request_id: model.text().nullable(),
  })
  .indexes([
    {
      on: ["actor_id", "created_at"],
    },
    {
      on: ["resource_type", "resource_id"],
    },
    {
      on: ["action"],
    },
    {
      on: ["request_id"],
      unique: true,
      where: "request_id IS NOT NULL",
    },
  ]);
