import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261213121128 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "rma" drop constraint if exists "rma_rma_number_unique";`);
    this.addSql(`create table if not exists "rma" ("id" text not null, "rma_number" text not null, "order_id" text not null, "customer_id" text not null, "type" text check ("type" in ('return', 'repair', 'warranty_claim')) not null default 'return', "status" text check ("status" in ('requested', 'approved', 'in_progress', 'completed', 'rejected')) not null default 'requested', "reason" text not null, "description" text null, "serial_number" text null, "refund_amount" real null, "refund_record_id" text null, "replacement_product_variant_id" text null, "technician_notes" text null, "timeline" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "rma_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_rma_rma_number_unique" ON "rma" ("rma_number") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_rma_deleted_at" ON "rma" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_rma_order_id" ON "rma" ("order_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_rma_customer_id_created_at" ON "rma" ("customer_id", "created_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_rma_status" ON "rma" ("status") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_rma_serial_number" ON "rma" ("serial_number") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "rma_item" ("id" text not null, "rma_id" text not null, "product_variant_id" text not null, "sku" text null, "title" text null, "quantity" integer not null default 1, "condition_received" text null, "notes" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "rma_item_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_rma_item_rma_id" ON "rma_item" ("rma_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_rma_item_deleted_at" ON "rma_item" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_rma_item_product_variant_id" ON "rma_item" ("product_variant_id") WHERE deleted_at IS NULL;`);

    this.addSql(`alter table if exists "rma_item" add constraint "rma_item_rma_id_foreign" foreign key ("rma_id") references "rma" ("id") on update cascade;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "rma_item" drop constraint if exists "rma_item_rma_id_foreign";`);

    this.addSql(`drop table if exists "rma" cascade;`);

    this.addSql(`drop table if exists "rma_item" cascade;`);
  }

}
