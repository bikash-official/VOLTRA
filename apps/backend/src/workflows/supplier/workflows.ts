import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
} from "@medusajs/framework/utils";
import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import { getAuditRequestContext } from "../../lib/audit-context";
import { SUPPLIER_MODULE } from "../../modules/supplier";
import { validateCsvUploadPayload } from "../../utils/upload-security";
import {
  SupplierAvailability,
  SupplierStatus,
} from "../../modules/supplier/models";
import SupplierModuleService from "../../modules/supplier/service";
import {
  DEV_STUB_SUPPLIER_ADAPTER,
  parseSupplierCatalogCsv,
} from "../../utils/supplier-adapter";

export interface UpsertSupplierInput {
  id?: string;
  name: string;
  code: string;
  contacts?: Record<string, unknown> | null;
  currency?: string;
  lead_time_days?: number;
  status?: SupplierStatus;
  api_adapter?: string;
}

export interface UpsertSupplierProductInput {
  id?: string;
  supplier_id: string;
  product_variant_id: string;
  supplier_sku: string;
  supplier_cost: number;
  supplier_availability: SupplierAvailability;
  supplier_eta_days?: number | null;
}

const upsertSupplierStep = createStep(
  "upsert-supplier",
  async (input: UpsertSupplierInput, { container }) => {
    const svc: SupplierModuleService = container.resolve(SUPPLIER_MODULE);
    const payload = {
      name: input.name.trim(),
      code: input.code.trim().toUpperCase(),
      contacts: input.contacts ?? null,
      currency: (input.currency || "aud").trim().toLowerCase(),
      lead_time_days: Math.max(0, Math.round(Number(input.lead_time_days ?? 3))),
      status: input.status ?? SupplierStatus.ACTIVE,
      api_adapter: input.api_adapter || "dev_stub",
    };

    if (input.id) {
      const existing = await svc.retrieveSupplier(input.id).catch(() => null);
      if (!existing) {
        throw new MedusaError(MedusaError.Types.NOT_FOUND, "Supplier not found.");
      }
      const updated = await svc.updateSuppliers({ id: input.id, ...payload });
      return new StepResponse(updated);
    }

    const [byCode] = await svc.listSuppliers({ code: payload.code });
    if (byCode) {
      const updated = await svc.updateSuppliers({ id: byCode.id, ...payload });
      return new StepResponse(updated);
    }

    const created = await svc.createSuppliers(payload);
    return new StepResponse(created);
  }
);

const upsertSupplierProductStep = createStep(
  "upsert-supplier-product",
  async (input: UpsertSupplierProductInput, { container }) => {
    const svc: SupplierModuleService = container.resolve(SUPPLIER_MODULE);
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const link = container.resolve(ContainerRegistrationKeys.LINK);

    const supplier = await svc
      .retrieveSupplier(input.supplier_id)
      .catch(() => null);
    if (!supplier) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "Supplier not found.");
    }

    const {
      data: [variant],
    } = await query.graph({
      entity: "product_variant",
      fields: ["id"],
      filters: { id: input.product_variant_id },
    });
    if (!variant) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Product variant ${input.product_variant_id} not found.`
      );
    }

    const payload = {
      supplier_id: input.supplier_id,
      product_variant_id: input.product_variant_id,
      supplier_sku: input.supplier_sku.trim(),
      supplier_cost: Math.max(0, Math.round(Number(input.supplier_cost ?? 0))),
      supplier_availability: input.supplier_availability,
      supplier_eta_days:
        input.supplier_eta_days === null || input.supplier_eta_days === undefined
          ? null
          : Math.max(0, Math.round(Number(input.supplier_eta_days))),
      is_dev_stub: true,
    };

    const existingList = await svc.listSupplierProducts({
      supplier_id: input.supplier_id,
      product_variant_id: input.product_variant_id,
    });
    const existing = input.id
      ? await svc.retrieveSupplierProduct(input.id).catch(() => null)
      : existingList[0] ?? null;

    if (existing) {
      const updated = await svc.updateSupplierProducts({
        id: existing.id,
        ...payload,
      });
      return new StepResponse(updated);
    }

    const created = await svc.createSupplierProducts(payload);
    await link
      .create({
        [Modules.PRODUCT]: { product_variant_id: input.product_variant_id },
        [SUPPLIER_MODULE]: { supplier_product_id: created.id },
      })
      .catch(() => undefined);

    return new StepResponse(created);
  }
);

const importSupplierCatalogCsvStep = createStep(
  "import-supplier-catalog-csv",
  async ({ csv }: { csv: string }, { container }) => {
    const csvCheck = validateCsvUploadPayload(csv);
    if (!csvCheck.ok) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, csvCheck.error);
    }
    const svc: SupplierModuleService = container.resolve(SUPPLIER_MODULE);
    const parsed = parseSupplierCatalogCsv(csv);
    if (parsed.length === 0) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "CSV contains no valid rows (required columns: supplier_code, supplier_sku, product_variant_id)."
      );
    }

    const suppliers = await svc.listSuppliers({});
    const byCode = new Map(suppliers.map((s) => [s.code.toUpperCase(), s]));

    const upserted: any[] = [];
    for (const row of parsed) {
      const sup = byCode.get(row.supplier_code.toUpperCase());
      if (!sup) {
        throw new MedusaError(
          MedusaError.Types.NOT_FOUND,
          `Unknown supplier_code '${row.supplier_code}' in CSV.`
        );
      }

      const [existing] = await svc.listSupplierProducts({
        supplier_id: sup.id,
        product_variant_id: row.product_variant_id,
      });

      if (existing) {
        const u = await svc.updateSupplierProducts({
          id: existing.id,
          supplier_sku: row.supplier_sku,
          supplier_cost: row.supplier_cost,
          supplier_availability: row.supplier_availability,
          supplier_eta_days: row.supplier_eta_days,
          is_dev_stub: true,
        });
        upserted.push(u);
      } else {
        const c = await svc.createSupplierProducts({
          supplier_id: sup.id,
          product_variant_id: row.product_variant_id,
          supplier_sku: row.supplier_sku,
          supplier_cost: row.supplier_cost,
          supplier_availability: row.supplier_availability,
          supplier_eta_days: row.supplier_eta_days,
          is_dev_stub: true,
        });
        upserted.push(c);
      }
    }

    return new StepResponse({ count: upserted.length, items: upserted });
  }
);

const syncSupplierStubFeedStep = createStep(
  "sync-supplier-stub-feed",
  async ({ supplier_id }: { supplier_id: string }, { container }) => {
    const svc: SupplierModuleService = container.resolve(SUPPLIER_MODULE);
    const supplier = await svc.retrieveSupplier(supplier_id).catch(() => null);
    if (!supplier) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "Supplier not found.");
    }

    const items = await svc.listSupplierProducts({ supplier_id });
    const feed = await DEV_STUB_SUPPLIER_ADAPTER.syncCatalogFeed(
      supplier.code,
      supplier.lead_time_days,
      items.map((it) => ({
        id: it.id,
        supplier_sku: it.supplier_sku,
        product_variant_id: it.product_variant_id,
        supplier_cost: it.supplier_cost,
        supplier_availability: it.supplier_availability as SupplierAvailability,
        supplier_eta_days: it.supplier_eta_days,
      }))
    );

    if (feed.updates.length > 0) {
      await svc.updateSupplierProducts(
        feed.updates.map((u) => ({
          id: u.id,
          supplier_availability: u.supplier_availability,
          supplier_eta_days: u.supplier_eta_days,
          last_feed_sync_at: u.last_feed_sync_at,
          is_dev_stub: true,
        }))
      );
    }

    const ctx = getAuditRequestContext();
    return new StepResponse({
      ...feed,
      supplier_id,
      updated_count: feed.updates.length,
      request_id: ctx?.requestId ?? null,
    });
  }
);

const archiveSupplierStep = createStep(
  "archive-supplier",
  async ({ id }: { id: string }, { container }) => {
    const svc: SupplierModuleService = container.resolve(SUPPLIER_MODULE);
    const existing = await svc.retrieveSupplier(id).catch(() => null);
    if (!existing) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "Supplier not found.");
    }
    const archived = await svc.updateSuppliers({
      id: existing.id,
      status: SupplierStatus.ARCHIVED,
    });
    return new StepResponse(archived);
  }
);

export const archiveSupplierWorkflow = createWorkflow(
  "archive-supplier",
  (input: { id: string }) =>
    new WorkflowResponse(archiveSupplierStep(input))
);

export const upsertSupplierWorkflow = createWorkflow(
  "upsert-supplier",
  (input: UpsertSupplierInput) =>
    new WorkflowResponse(upsertSupplierStep(input))
);

export const upsertSupplierProductWorkflow = createWorkflow(
  "upsert-supplier-product",
  (input: UpsertSupplierProductInput) =>
    new WorkflowResponse(upsertSupplierProductStep(input))
);

export const importSupplierCatalogCsvWorkflow = createWorkflow(
  "import-supplier-catalog-csv",
  (input: { csv: string }) =>
    new WorkflowResponse(importSupplierCatalogCsvStep(input))
);

export const syncSupplierStubFeedWorkflow = createWorkflow(
  "sync-supplier-stub-feed",
  (input: { supplier_id: string }) =>
    new WorkflowResponse(syncSupplierStubFeedStep(input))
);
