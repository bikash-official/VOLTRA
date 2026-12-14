import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261213151328 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "corewave_brand" drop constraint if exists "corewave_brand_handle_unique";`);
    this.addSql(`create table if not exists "corewave_brand" ("id" text not null, "name" text not null, "handle" text not null, "logo_url" text null, "description" text null, "featured" boolean not null default false, "sort_order" integer not null default 100, "seo" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "corewave_brand_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_corewave_brand_handle_unique" ON "corewave_brand" ("handle") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_corewave_brand_deleted_at" ON "corewave_brand" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "corewave_brand" cascade;`);
  }

}
