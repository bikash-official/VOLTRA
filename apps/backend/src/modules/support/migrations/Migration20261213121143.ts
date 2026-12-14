import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261213121143 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "support_ticket" drop constraint if exists "support_ticket_ticket_number_unique";`);
    this.addSql(`create table if not exists "support_ticket" ("id" text not null, "ticket_number" text not null, "customer_id" text not null, "order_id" text null, "subject" text not null, "description" text not null, "status" text check ("status" in ('open', 'in_progress', 'resolved', 'closed')) not null default 'open', "priority" text check ("priority" in ('low', 'medium', 'high')) not null default 'medium', "assigned_to" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "support_ticket_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_support_ticket_ticket_number_unique" ON "support_ticket" ("ticket_number") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_support_ticket_deleted_at" ON "support_ticket" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_support_ticket_customer_id_created_at" ON "support_ticket" ("customer_id", "created_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_support_ticket_status_priority" ON "support_ticket" ("status", "priority") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_support_ticket_assigned_to" ON "support_ticket" ("assigned_to") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "support_message" ("id" text not null, "ticket_id" text not null, "sender_type" text check ("sender_type" in ('customer', 'staff')) not null, "sender_id" text not null, "sender_name" text null, "body" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "support_message_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_support_message_ticket_id" ON "support_message" ("ticket_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_support_message_deleted_at" ON "support_message" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_support_message_created_at" ON "support_message" ("created_at") WHERE deleted_at IS NULL;`);

    this.addSql(`alter table if exists "support_message" add constraint "support_message_ticket_id_foreign" foreign key ("ticket_id") references "support_ticket" ("id") on update cascade;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "support_message" drop constraint if exists "support_message_ticket_id_foreign";`);

    this.addSql(`drop table if exists "support_ticket" cascade;`);

    this.addSql(`drop table if exists "support_message" cascade;`);
  }

}
