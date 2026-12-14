import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261213151253 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "cms_content_page" drop constraint if exists "cms_content_page_slug_unique";`);
    this.addSql(`alter table if exists "cms_content_block" drop constraint if exists "cms_content_block_key_unique";`);
    this.addSql(`create table if not exists "cms_content_block" ("id" text not null, "name" text not null, "key" text not null, "kind" text check ("kind" in ('promo_strip', 'editorial_callout', 'hero_callout', 'html_markdown')) not null default 'editorial_callout', "title" text not null, "body" text null, "config" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "cms_content_block_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_cms_content_block_key_unique" ON "cms_content_block" ("key") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_cms_content_block_deleted_at" ON "cms_content_block" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "cms_content_page" ("id" text not null, "type" text check ("type" in ('blog', 'guide', 'page_block')) not null default 'blog', "title" text not null, "slug" text not null, "excerpt" text null, "body" text not null default '', "hero_image_url" text null, "author" text not null default 'CoreWave Editorial Team', "category_label" text null, "read_time" text null, "status" text check ("status" in ('draft', 'scheduled', 'published')) not null default 'draft', "published_at" timestamptz null, "seo" jsonb null, "tags" jsonb null, "highlights" jsonb null, "cta_href" text null, "featured" boolean not null default false, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "cms_content_page_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_cms_content_page_slug_unique" ON "cms_content_page" ("slug") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_cms_content_page_deleted_at" ON "cms_content_page" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "cms_content_block" cascade;`);

    this.addSql(`drop table if exists "cms_content_page" cascade;`);
  }

}
