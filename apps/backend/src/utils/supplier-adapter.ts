import { SupplierAvailability } from "../modules/supplier/models";

export interface SupplierFeedItemInput {
  id: string;
  supplier_sku: string;
  product_variant_id: string;
  supplier_cost: number;
  supplier_availability: SupplierAvailability;
  supplier_eta_days: number | null;
}

export interface SupplierFeedSyncUpdate {
  id: string;
  supplier_availability: SupplierAvailability;
  supplier_eta_days: number | null;
  last_feed_sync_at: Date;
  is_dev_stub: true;
}

export interface SupplierFeedAdapterResult {
  adapter_id: string;
  is_live: false;
  disclaimer: string;
  synced_at: string;
  updates: SupplierFeedSyncUpdate[];
}

export interface SupplierFeedAdapter {
  readonly id: string;
  readonly isLive: false;
  readonly disclaimer: string;
  syncCatalogFeed(
    supplierCode: string,
    defaultLeadTimeDays: number,
    items: SupplierFeedItemInput[]
  ): Promise<SupplierFeedAdapterResult>;
}

/**
 * Clearly-labelled local development stub adapter.
 * Returns deterministic canned availability updates so procurement & state-machine flows
 * can be verified locally without live external distributor credentials.
 */
export const DEV_STUB_SUPPLIER_ADAPTER: SupplierFeedAdapter = {
  id: "dev_stub",
  isLive: false,
  disclaimer:
    "DEV STUB ADAPTER: Returns canned local feed data for development only. No live distributor EDI/API is connected.",
  async syncCatalogFeed(supplierCode, defaultLeadTimeDays, items) {
    const now = new Date();
    const updates: SupplierFeedSyncUpdate[] = items.map((item, idx) => {
      // Deterministic dev stub rotation preserving already configured ETAs if valid
      const resolvedAvail = item.supplier_availability || SupplierAvailability.IN_STOCK;
      const resolvedEta =
        resolvedAvail === SupplierAvailability.OUT_OF_STOCK
          ? null
          : item.supplier_eta_days ?? Math.max(1, defaultLeadTimeDays + (idx % 2));
      return {
        id: item.id,
        supplier_availability: resolvedAvail,
        supplier_eta_days: resolvedEta,
        last_feed_sync_at: now,
        is_dev_stub: true,
      };
    });

    return {
      adapter_id: `dev_stub:${supplierCode}`,
      is_live: false,
      disclaimer: this.disclaimer,
      synced_at: now.toISOString(),
      updates,
    };
  },
};

export interface ParsedSupplierCsvRow {
  supplier_code: string;
  supplier_sku: string;
  product_variant_id: string;
  supplier_cost: number;
  supplier_availability: SupplierAvailability;
  supplier_eta_days: number | null;
}

export function serializeSupplierCatalogCsv(
  rows: ParsedSupplierCsvRow[]
): string {
  const header = [
    "supplier_code",
    "supplier_sku",
    "product_variant_id",
    "supplier_cost",
    "supplier_availability",
    "supplier_eta_days",
  ].join(",");

  const escape = (v: unknown) => {
    const raw = v === null || v === undefined ? "" : String(v);
    const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
    return `"${safe.replace(/"/g, '""')}"`;
  };

  const lines = rows.map((r) =>
    [
      r.supplier_code,
      r.supplier_sku,
      r.product_variant_id,
      r.supplier_cost,
      r.supplier_availability,
      r.supplier_eta_days ?? "",
    ]
      .map(escape)
      .join(",")
  );

  return [header, ...lines].join("\n");
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"' && inQuotes && line[i + 1] === '"') {
      current += '"';
      i += 1;
    } else if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseSupplierCatalogCsv(csvText: string): ParsedSupplierCsvRow[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return [];
  }

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const idx = (name: string) => headers.indexOf(name);

  const iCode = idx("supplier_code");
  const iSku = idx("supplier_sku");
  const iVar = idx("product_variant_id");
  const iCost = idx("supplier_cost");
  const iAvail = idx("supplier_availability");
  const iEta = idx("supplier_eta_days");

  if (iCode < 0 || iSku < 0 || iVar < 0) {
    return [];
  }

  const rows: ParsedSupplierCsvRow[] = [];
  for (let r = 1; r < lines.length; r++) {
    const cols = splitCsvLine(lines[r]);
    const code = (cols[iCode] || "").trim();
    const sku = (cols[iSku] || "").trim();
    const variantId = (cols[iVar] || "").trim();
    if (!code || !sku || !variantId) continue;

    const rawAvail = (cols[iAvail] || "in_stock").toLowerCase();
    const avail =
      rawAvail === "limited"
        ? SupplierAvailability.LIMITED
        : rawAvail === "out_of_stock"
          ? SupplierAvailability.OUT_OF_STOCK
          : SupplierAvailability.IN_STOCK;

    const etaRaw = iEta >= 0 ? cols[iEta] : "";
    const etaNum =
      etaRaw !== "" && Number.isFinite(Number(etaRaw))
        ? Math.max(0, Math.round(Number(etaRaw)))
        : null;

    const costNum =
      iCost >= 0 && Number.isFinite(Number(cols[iCost]))
        ? Math.max(0, Math.round(Number(cols[iCost])))
        : 0;

    rows.push({
      supplier_code: code,
      supplier_sku: sku,
      product_variant_id: variantId,
      supplier_cost: costNum,
      supplier_availability: avail,
      supplier_eta_days: etaNum,
    });
  }

  return rows;
}
