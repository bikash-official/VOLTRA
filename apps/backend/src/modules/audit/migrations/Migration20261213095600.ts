import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261213095600 extends Migration {
  override async up(): Promise<void> {
    this.addSql(`
      CREATE OR REPLACE FUNCTION "corewave_prevent_audit_mutation"()
      RETURNS trigger
      LANGUAGE plpgsql
      AS $$
      BEGIN
        RAISE EXCEPTION 'audit log is append-only: % on audit_entry is forbidden', TG_OP;
      END;
      $$;
    `);

    this.addSql(`
      DROP TRIGGER IF EXISTS "trg_audit_entry_immutable" ON "audit_entry";
      CREATE TRIGGER "trg_audit_entry_immutable"
      BEFORE UPDATE OR DELETE ON "audit_entry"
      FOR EACH ROW
      EXECUTE FUNCTION "corewave_prevent_audit_mutation"();
    `);
  }

  override async down(): Promise<void> {
    this.addSql(
      `DROP TRIGGER IF EXISTS "trg_audit_entry_immutable" ON "audit_entry";`
    );
    this.addSql(
      `DROP FUNCTION IF EXISTS "corewave_prevent_audit_mutation"();`
    );
  }
}
