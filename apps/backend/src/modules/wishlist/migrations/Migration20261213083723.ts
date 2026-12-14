import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261213083723 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "customer_wishlist" drop constraint if exists "customer_wishlist_customer_id_unique";`);
    this.addSql(`create table if not exists "customer_wishlist" ("id" text not null, "customer_id" text not null, "product_ids" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "customer_wishlist_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_customer_wishlist_customer_id_unique" ON "customer_wishlist" ("customer_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_customer_wishlist_deleted_at" ON "customer_wishlist" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "customer_wishlist" cascade;`);
  }

}
