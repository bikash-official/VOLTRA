import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261212185633 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "assembly_work_order" drop constraint if exists "assembly_work_order_order_id_unique";`);
    this.addSql(`create table if not exists "assembly_work_order" ("id" text not null, "order_id" text not null, "order_display_id" integer null, "customer_name" text null, "customer_email" text null, "assembly_status" text check ("assembly_status" in ('pending', 'allocating_parts', 'in_assembly', 'testing', 'qc_approved', 'ready_for_dispatch')) not null default 'pending', "expected_dispatch_at" timestamptz null, "manifest" jsonb null, "serial_numbers" jsonb null, "qc_checklist" jsonb null, "technician_notes" text null, "qc_approved_by" text null, "qc_approved_at" timestamptz null, "dispatch_notified_at" timestamptz null, "dispatch_notification_log" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "assembly_work_order_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_assembly_work_order_order_id_unique" ON "assembly_work_order" ("order_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_assembly_work_order_deleted_at" ON "assembly_work_order" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "assembly_work_order" cascade;`);
  }

}
