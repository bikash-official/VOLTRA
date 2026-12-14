import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261213121157 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "invoice_record" drop constraint if exists "invoice_record_order_id_unique";`);
    this.addSql(`alter table if exists "invoice_record" drop constraint if exists "invoice_record_invoice_number_unique";`);
    this.addSql(`alter table if exists "finance_sequence" drop constraint if exists "finance_sequence_seq_key_unique";`);
    this.addSql(`alter table if exists "corewave_refund_record" drop constraint if exists "corewave_refund_record_refund_number_unique";`);
    this.addSql(`alter table if exists "corewave_refund_reason" drop constraint if exists "corewave_refund_reason_code_unique";`);
    this.addSql(`create table if not exists "corewave_refund_reason" ("id" text not null, "code" text not null, "label" text not null, "description" text null, "requires_rma" boolean not null default false, "is_active" boolean not null default true, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "corewave_refund_reason_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_corewave_refund_reason_code_unique" ON "corewave_refund_reason" ("code") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_corewave_refund_reason_deleted_at" ON "corewave_refund_reason" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_corewave_refund_reason_is_active" ON "corewave_refund_reason" ("is_active") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "corewave_refund_record" ("id" text not null, "refund_number" text not null, "order_id" text not null, "payment_id" text not null, "payment_collection_id" text null, "rma_id" text null, "customer_id" text null, "reason_code" text not null, "reason_label" text not null, "amount_aud" real not null, "currency_code" text not null default 'aud', "status" text check ("status" in ('pending', 'captured', 'failed')) not null default 'captured', "provider_id" text not null default 'mock_corewave_refund', "notes" text null, "initiated_by" text null, "captured_at" timestamptz null, "customer_notified_at" timestamptz null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "corewave_refund_record_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_corewave_refund_record_refund_number_unique" ON "corewave_refund_record" ("refund_number") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_corewave_refund_record_deleted_at" ON "corewave_refund_record" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_corewave_refund_record_order_id_created_at" ON "corewave_refund_record" ("order_id", "created_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_corewave_refund_record_payment_id" ON "corewave_refund_record" ("payment_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_corewave_refund_record_rma_id" ON "corewave_refund_record" ("rma_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_corewave_refund_record_status" ON "corewave_refund_record" ("status") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "finance_sequence" ("id" text not null, "seq_key" text not null, "current_value" integer not null default 0, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "finance_sequence_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_finance_sequence_seq_key_unique" ON "finance_sequence" ("seq_key") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_finance_sequence_deleted_at" ON "finance_sequence" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "invoice_record" ("id" text not null, "invoice_number" text not null, "order_id" text not null, "customer_id" text null, "status" text check ("status" in ('draft', 'issued', 'paid', 'overdue', 'cancelled')) not null default 'issued', "issued_at" timestamptz not null, "due_at" timestamptz null, "line_items" jsonb not null, "tax_breakdown" jsonb not null, "subtotal_aud" real not null, "tax_total_aud" real not null, "refunded_total_aud" real not null default 0, "total_aud" real not null, "currency_code" text not null default 'aud', "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "invoice_record_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_invoice_record_invoice_number_unique" ON "invoice_record" ("invoice_number") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_invoice_record_order_id_unique" ON "invoice_record" ("order_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_invoice_record_deleted_at" ON "invoice_record" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_invoice_record_customer_id_issued_at" ON "invoice_record" ("customer_id", "issued_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_invoice_record_status_issued_at" ON "invoice_record" ("status", "issued_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "corewave_refund_reason" cascade;`);

    this.addSql(`drop table if exists "corewave_refund_record" cascade;`);

    this.addSql(`drop table if exists "finance_sequence" cascade;`);

    this.addSql(`drop table if exists "invoice_record" cascade;`);
  }

}
