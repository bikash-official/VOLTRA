import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261213103000 extends Migration {
  override async up(): Promise<void> {
    this.addSql(`
      DROP TRIGGER IF EXISTS "trg_audit_entry_no_truncate" ON "audit_entry";
      CREATE TRIGGER "trg_audit_entry_no_truncate"
      BEFORE TRUNCATE ON "audit_entry"
      FOR EACH STATEMENT
      EXECUTE FUNCTION "corewave_prevent_audit_mutation"();
    `);
  }

  override async down(): Promise<void> {
    this.addSql(
      `DROP TRIGGER IF EXISTS "trg_audit_entry_no_truncate" ON "audit_entry";`
    );
  }
}
