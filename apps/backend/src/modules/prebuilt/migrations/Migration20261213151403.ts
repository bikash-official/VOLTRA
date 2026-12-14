import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261213151403 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "prebuilt_recipe" drop constraint if exists "prebuilt_recipe_handle_unique";`);
    this.addSql(`create table if not exists "prebuilt_recipe" ("id" text not null, "name" text not null, "handle" text not null, "category" text check ("category" in ('gaming', 'workstation', 'office')) not null default 'gaming', "description" text null, "hero_image" text null, "base_price_aud" integer not null default 0, "assembly_service_fee" integer not null default 99, "warranty_months" integer not null default 24, "status" text check ("status" in ('draft', 'published')) not null default 'draft', "product_id" text null, "variant_id" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "prebuilt_recipe_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_prebuilt_recipe_handle_unique" ON "prebuilt_recipe" ("handle") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_prebuilt_recipe_deleted_at" ON "prebuilt_recipe" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "prebuilt_item" ("id" text not null, "recipe_id" text not null, "product_variant_id" text not null, "slot" text not null default 'component', "qty" integer not null default 1, "required" boolean not null default true, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "prebuilt_item_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_prebuilt_item_recipe_id" ON "prebuilt_item" ("recipe_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_prebuilt_item_deleted_at" ON "prebuilt_item" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`alter table if exists "prebuilt_item" add constraint "prebuilt_item_recipe_id_foreign" foreign key ("recipe_id") references "prebuilt_recipe" ("id") on update cascade;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "prebuilt_item" drop constraint if exists "prebuilt_item_recipe_id_foreign";`);

    this.addSql(`drop table if exists "prebuilt_recipe" cascade;`);

    this.addSql(`drop table if exists "prebuilt_item" cascade;`);
  }

}
