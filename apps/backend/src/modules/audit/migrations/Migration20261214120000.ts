import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261214120000 extends Migration {
  override async up(): Promise<void> {
    this.addSql(`
      ALTER FUNCTION "corewave_prevent_audit_mutation"()
      RENAME TO "voltra_prevent_audit_mutation";
    `);

    this.addSql(`
      DROP TRIGGER IF EXISTS "trg_audit_entry_immutable" ON "audit_entry";
      CREATE TRIGGER "trg_voltra_audit_immutable"
      BEFORE UPDATE OR DELETE ON "audit_entry"
      FOR EACH ROW
      EXECUTE FUNCTION "voltra_prevent_audit_mutation"();
    `);

    this.addSql(`
      DROP TRIGGER IF EXISTS "trg_audit_entry_no_truncate" ON "audit_entry";
      CREATE TRIGGER "trg_voltra_audit_no_truncate"
      BEFORE TRUNCATE ON "audit_entry"
      FOR EACH STATEMENT
      EXECUTE FUNCTION "voltra_prevent_audit_mutation"();
    `);
  }

  override async down(): Promise<void> {
    this.addSql(`
      ALTER FUNCTION "voltra_prevent_audit_mutation"()
      RENAME TO "corewave_prevent_audit_mutation";
    `);

    this.addSql(`
      DROP TRIGGER IF EXISTS "trg_voltra_audit_immutable" ON "audit_entry";
      CREATE TRIGGER "trg_audit_entry_immutable"
      BEFORE UPDATE OR DELETE ON "audit_entry"
      FOR EACH ROW
      EXECUTE FUNCTION "corewave_prevent_audit_mutation"();
    `);

    this.addSql(`
      DROP TRIGGER IF EXISTS "trg_voltra_audit_no_truncate" ON "audit_entry";
      CREATE TRIGGER "trg_audit_entry_no_truncate"
      BEFORE TRUNCATE ON "audit_entry"
      FOR EACH STATEMENT
      EXECUTE FUNCTION "corewave_prevent_audit_mutation"();
    `);
  }
}
