import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261213091806 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "merchandising_condition_grading" drop constraint if exists "merchandising_condition_grading_product_variant_id_unique";`);
    this.addSql(`create table if not exists "merchandising_announcement_slide" ("id" text not null, "message" text not null, "link_href" text null, "cta_label" text null, "enabled" boolean not null default true, "position" integer not null default 0, "starts_at" timestamptz null, "ends_at" timestamptz null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "merchandising_announcement_slide_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_merchandising_announcement_slide_deleted_at" ON "merchandising_announcement_slide" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "merchandising_bundle" ("id" text not null, "name" text not null, "description" text null, "bundle_price_mode" text check ("bundle_price_mode" in ('fixed', 'percent_off')) not null default 'percent_off', "bundle_price" integer not null, "image_url" text null, "enabled" boolean not null default true, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "merchandising_bundle_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_merchandising_bundle_deleted_at" ON "merchandising_bundle" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "merchandising_bundle_item" ("id" text not null, "bundle_id" text not null, "product_variant_id" text not null, "qty" integer not null default 1, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "merchandising_bundle_item_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_merchandising_bundle_item_bundle_id" ON "merchandising_bundle_item" ("bundle_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_merchandising_bundle_item_deleted_at" ON "merchandising_bundle_item" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "merchandising_campaign" ("id" text not null, "name" text not null, "type" text check ("type" in ('flash_deal', 'combo_deal', 'bundle', 'open_box', 'refurbished', 'new_arrivals', 'seasonal')) not null default 'flash_deal', "status" text check ("status" in ('draft', 'scheduled', 'active', 'expired')) not null default 'draft', "starts_at" timestamptz null, "ends_at" timestamptz null, "priority" integer not null default 10, "badge_label" text null, "headline" text null, "subcopy" text null, "cta_label" text null, "cta_href" text null, "banner_image_url" text null, "promo_code" text null, "discount_rule" jsonb null, "collection_id" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "merchandising_campaign_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_merchandising_campaign_deleted_at" ON "merchandising_campaign" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "merchandising_condition_grading" ("id" text not null, "product_variant_id" text not null, "grade" text check ("grade" in ('new', 'open_box_grade_a', 'open_box_grade_b', 'open_box_grade_c', 'refurb_grade_a', 'refurb_grade_b')) not null default 'new', "grade_label" text not null, "condition_note" text null, "warranty_months" integer not null default 12, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "merchandising_condition_grading_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_merchandising_condition_grading_product_variant_id_unique" ON "merchandising_condition_grading" ("product_variant_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_merchandising_condition_grading_deleted_at" ON "merchandising_condition_grading" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "merchandising_homepage_section" ("id" text not null, "kind" text check ("kind" in ('announcement', 'hero_spotlight', 'hero_banner', 'promo_tile', 'deals_tile', 'brand_strip', 'about_blurb', 'product_rail')) not null, "title" text not null, "subtitle" text null, "image_url" text null, "cta_label" text null, "cta_href" text null, "position" integer not null default 0, "enabled" boolean not null default true, "starts_at" timestamptz null, "ends_at" timestamptz null, "config" jsonb null, "linked_collection_id" text null, "linked_product_ids" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "merchandising_homepage_section_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_merchandising_homepage_section_deleted_at" ON "merchandising_homepage_section" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`alter table if exists "merchandising_bundle_item" add constraint "merchandising_bundle_item_bundle_id_foreign" foreign key ("bundle_id") references "merchandising_bundle" ("id") on update cascade;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "merchandising_bundle_item" drop constraint if exists "merchandising_bundle_item_bundle_id_foreign";`);

    this.addSql(`drop table if exists "merchandising_announcement_slide" cascade;`);

    this.addSql(`drop table if exists "merchandising_bundle" cascade;`);

    this.addSql(`drop table if exists "merchandising_bundle_item" cascade;`);

    this.addSql(`drop table if exists "merchandising_campaign" cascade;`);

    this.addSql(`drop table if exists "merchandising_condition_grading" cascade;`);

    this.addSql(`drop table if exists "merchandising_homepage_section" cascade;`);
  }

}
