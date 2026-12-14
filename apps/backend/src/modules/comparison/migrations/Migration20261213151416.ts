import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261213151416 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "comparison_attribute" ("id" text not null, "category_id" text null, "category_handle" text null, "label" text not null, "source_field" text not null, "unit" text null, "sort_order" integer not null default 10, "enabled" boolean not null default true, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "comparison_attribute_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_comparison_attribute_deleted_at" ON "comparison_attribute" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "comparison_attribute" cascade;`);
  }

}
