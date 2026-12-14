import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261213104712 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "supplier_product" drop constraint if exists "supplier_product_supplier_id_product_variant_id_unique";`);
    this.addSql(`alter table if exists "supplier" drop constraint if exists "supplier_code_unique";`);
    this.addSql(`create table if not exists "supplier" ("id" text not null, "name" text not null, "code" text not null, "contacts" jsonb null, "currency" text not null default 'aud', "lead_time_days" integer not null default 3, "status" text check ("status" in ('active', 'paused', 'archived')) not null default 'active', "api_adapter" text not null default 'dev_stub', "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "supplier_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_supplier_code_unique" ON "supplier" ("code") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_supplier_deleted_at" ON "supplier" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "supplier_product" ("id" text not null, "supplier_id" text not null, "product_variant_id" text not null, "supplier_sku" text not null, "supplier_cost" integer not null default 0, "supplier_availability" text check ("supplier_availability" in ('in_stock', 'limited', 'out_of_stock')) not null default 'in_stock', "supplier_eta_days" integer null, "last_feed_sync_at" timestamptz null, "is_dev_stub" boolean not null default true, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "supplier_product_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_supplier_product_deleted_at" ON "supplier_product" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_supplier_product_supplier_id_product_variant_id_unique" ON "supplier_product" ("supplier_id", "product_variant_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_supplier_product_product_variant_id" ON "supplier_product" ("product_variant_id") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "supplier" cascade;`);

    this.addSql(`drop table if exists "supplier_product" cascade;`);
  }

}
