import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261213104754 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "warehouse_rule" drop constraint if exists "warehouse_rule_stock_location_id_unique";`);
    this.addSql(`alter table if exists "variant_inventory_profile" drop constraint if exists "variant_inventory_profile_product_variant_id_unique";`);
    this.addSql(`create table if not exists "stock_reservation" ("id" text not null, "cart_id" text not null, "line_item_id" text null, "order_id" text null, "product_variant_id" text not null, "inventory_item_id" text not null, "stock_location_id" text not null, "quantity" integer not null, "status" text check ("status" in ('active', 'committed', 'released', 'expired')) not null default 'active', "expires_at" timestamptz not null, "bundle_id" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "stock_reservation_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_stock_reservation_deleted_at" ON "stock_reservation" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_stock_reservation_cart_id_status" ON "stock_reservation" ("cart_id", "status") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_stock_reservation_product_variant_id_status" ON "stock_reservation" ("product_variant_id", "status") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_stock_reservation_expires_at_status" ON "stock_reservation" ("expires_at", "status") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "variant_inventory_profile" ("id" text not null, "product_variant_id" text not null, "inventory_item_id" text null, "condition_category" text check ("condition_category" in ('new', 'open_box', 'refurbished')) not null default 'new', "open_box_grade" text check ("open_box_grade" in ('A', 'B', 'C')) null, "refurb_grade" text check ("refurb_grade" in ('A', 'B', 'C')) null, "condition_note" text null, "warranty_months" integer not null default 12, "is_preorder" boolean not null default false, "is_discontinued" boolean not null default false, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "variant_inventory_profile_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_variant_inventory_profile_deleted_at" ON "variant_inventory_profile" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_variant_inventory_profile_product_variant_id_unique" ON "variant_inventory_profile" ("product_variant_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_variant_inventory_profile_condition_category_warranty_months" ON "variant_inventory_profile" ("condition_category", "warranty_months") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_variant_inventory_profile_open_box_grade" ON "variant_inventory_profile" ("open_box_grade") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_variant_inventory_profile_refurb_grade" ON "variant_inventory_profile" ("refurb_grade") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_variant_inventory_profile_is_preorder_is_discontinued" ON "variant_inventory_profile" ("is_preorder", "is_discontinued") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "warehouse_rule" ("id" text not null, "stock_location_id" text not null, "location_name" text not null, "location_kind" text check ("location_kind" in ('corewave_hub', 'partner_hub')) not null default 'corewave_hub', "processing_days" integer not null default 1, "low_stock_threshold" integer not null default 5, "pickup_enabled" boolean not null default false, "pickup_postcodes" jsonb null, "carrier_transit_days_metro" integer not null default 2, "carrier_transit_days_regional" integer not null default 5, "carrier_transit_days_remote" integer not null default 7, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "warehouse_rule_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_warehouse_rule_stock_location_id_unique" ON "warehouse_rule" ("stock_location_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_warehouse_rule_deleted_at" ON "warehouse_rule" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "stock_reservation" cascade;`);

    this.addSql(`drop table if exists "variant_inventory_profile" cascade;`);

    this.addSql(`drop table if exists "warehouse_rule" cascade;`);
  }

}
