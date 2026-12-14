import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261213151307 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "marketing_newsletter_subscriber" drop constraint if exists "marketing_newsletter_subscriber_email_unique";`);
    this.addSql(`alter table if exists "marketing_coupon_rule" drop constraint if exists "marketing_coupon_rule_code_unique";`);
    this.addSql(`create table if not exists "marketing_coupon_rule" ("id" text not null, "code" text not null, "description" text null, "type" text check ("type" in ('percent', 'fixed', 'free_shipping', 'buy_n_get')) not null default 'percent', "value" integer not null default 10, "scope" text check ("scope" in ('all', 'collection', 'brand', 'product', 'order_min')) not null default 'all', "scope_target_ids" jsonb null, "min_order_aud" integer not null default 0, "buy_qty" integer null, "get_qty" integer null, "usage_limit" integer null, "per_customer_limit" integer null, "used_count" integer not null default 0, "starts_at" timestamptz null, "ends_at" timestamptz null, "status" text check ("status" in ('active', 'paused', 'draft')) not null default 'active', "medusa_promotion_id" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "marketing_coupon_rule_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_marketing_coupon_rule_code_unique" ON "marketing_coupon_rule" ("code") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_marketing_coupon_rule_deleted_at" ON "marketing_coupon_rule" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "marketing_coupon_usage" ("id" text not null, "coupon_id" text not null, "code" text not null, "order_id" text not null, "customer_id" text null, "customer_email" text null, "discount_amount_aud" integer not null default 0, "redeemed_at" timestamptz not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "marketing_coupon_usage_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_marketing_coupon_usage_deleted_at" ON "marketing_coupon_usage" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "marketing_newsletter_subscriber" ("id" text not null, "email" text not null, "status" text check ("status" in ('pending', 'subscribed', 'unsubscribed')) not null default 'subscribed', "source" text not null default 'footer', "double_opt_in_token" text null, "confirmed_at" timestamptz null, "unsubscribed_at" timestamptz null, "metadata" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "marketing_newsletter_subscriber_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_marketing_newsletter_subscriber_email_unique" ON "marketing_newsletter_subscriber" ("email") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_marketing_newsletter_subscriber_deleted_at" ON "marketing_newsletter_subscriber" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "marketing_coupon_rule" cascade;`);

    this.addSql(`drop table if exists "marketing_coupon_usage" cascade;`);

    this.addSql(`drop table if exists "marketing_newsletter_subscriber" cascade;`);
  }

}
