import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261213104830 extends Migration {
  override async up(): Promise<void> {
    // Additive backfill from existing product_variant.metadata and merchandising_condition_grading
    // into the indexed variant_inventory_profile columns.
    this.addSql(`
      DO $$
      BEGIN
        IF to_regclass('public.product_variant') IS NOT NULL
           AND to_regclass('public.product_variant_inventory_item') IS NOT NULL
           AND to_regclass('public.merchandising_condition_grading') IS NOT NULL
           AND to_regclass('public.variant_inventory_profile') IS NOT NULL THEN
          INSERT INTO "variant_inventory_profile" (
            "id",
            "product_variant_id",
            "inventory_item_id",
            "condition_category",
            "open_box_grade",
            "refurb_grade",
            "condition_note",
            "warranty_months",
            "is_preorder",
            "is_discontinued"
          )
          SELECT
            'vip_' || substr(md5(pv.id), 1, 20),
            pv.id,
            (
              SELECT pvii.inventory_item_id
              FROM "product_variant_inventory_item" pvii
              WHERE pvii.variant_id = pv.id
                AND pvii.deleted_at IS NULL
              LIMIT 1
            ),
            CASE
              WHEN COALESCE(mcg.grade, pv.metadata->>'condition_grade', '') LIKE 'open_box%' THEN 'open_box'
              WHEN COALESCE(mcg.grade, pv.metadata->>'condition_grade', '') LIKE 'refurb%' THEN 'refurbished'
              ELSE 'new'
            END,
            CASE COALESCE(mcg.grade, pv.metadata->>'condition_grade', '')
              WHEN 'open_box_grade_a' THEN 'A'
              WHEN 'open_box_grade_b' THEN 'B'
              WHEN 'open_box_grade_c' THEN 'C'
              ELSE NULL
            END,
            CASE COALESCE(mcg.grade, pv.metadata->>'condition_grade', '')
              WHEN 'refurb_grade_a' THEN 'A'
              WHEN 'refurb_grade_b' THEN 'B'
              ELSE NULL
            END,
            COALESCE(mcg.condition_note, NULLIF(pv.metadata->>'condition_note', '')),
            COALESCE(
              mcg.warranty_months,
              CASE
                WHEN (pv.metadata->>'warranty_months') ~ '^[0-9]+$'
                THEN (pv.metadata->>'warranty_months')::integer
                ELSE 12
              END
            ),
            COALESCE((pv.metadata->>'preorder')::boolean, false),
            COALESCE((pv.metadata->>'discontinued')::boolean, false)
          FROM "product_variant" pv
          LEFT JOIN "merchandising_condition_grading" mcg
            ON mcg.product_variant_id = pv.id AND mcg.deleted_at IS NULL
          WHERE pv.deleted_at IS NULL
          ON CONFLICT ("product_variant_id") WHERE deleted_at IS NULL
          DO UPDATE SET
            "condition_category" = EXCLUDED."condition_category",
            "open_box_grade" = EXCLUDED."open_box_grade",
            "refurb_grade" = EXCLUDED."refurb_grade",
            "condition_note" = EXCLUDED."condition_note",
            "warranty_months" = EXCLUDED."warranty_months",
            "is_preorder" = EXCLUDED."is_preorder",
            "is_discontinued" = EXCLUDED."is_discontinued",
            "updated_at" = now();
        END IF;
      END $$;
    `);
  }

  override async down(): Promise<void> {
    // Backfill migration preserves profile rows cleanly on down unless dropped by Migration20261213104754.
  }
}
