import assert from "node:assert/strict";
import test from "node:test";
import {
  AuditEntryRecord,
  computeBeforeAfterDiff,
  formatAuditEntriesCsv,
  NormalizedAuditEntryInput,
  recordIdempotentAuditEntry,
} from "../../../../backend/src/utils/audit-helpers";

test("recordIdempotentAuditEntry deduplicates repeated calls and concurrent conflicts by request_id", async () => {
  const store: AuditEntryRecord[] = [];

  const repo = {
    findByRequestId: async (requestId: string) =>
      store.find((item) => item.request_id === requestId) ?? null,
    insert: async (normalized: NormalizedAuditEntryInput) => {
      const existing = store.find(
        (item) =>
          normalized.request_id && item.request_id === normalized.request_id
      );
      if (existing) {
        throw new Error("duplicate key value violates unique constraint");
      }
      const created: AuditEntryRecord = {
        id: `aud_${store.length + 1}`,
        created_at: new Date("2026-12-13T10:00:00.000Z"),
        ...normalized,
      };
      store.push(created);
      return created;
    },
  };

  // Call 1: Layer B admin middleware records HTTP mutation
  const first = await recordIdempotentAuditEntry(
    {
      actor_id: "usr_admin",
      actor_email: "admin@corewave.com.au",
      actor_role: "super_admin",
      action: "product.price.update",
      resource_type: "product",
      resource_id: "prod_gpu_1",
      before: { amount: 1299 },
      after: { amount: 1199 },
      request_id: "req_price_drop_1",
    },
    repo
  );

  // Call 2: Layer A domain subscriber fires with same request_id -> must NOT create a second row
  const second = await recordIdempotentAuditEntry(
    {
      actor_id: "system",
      actor_role: "system",
      action: "product.updated",
      resource_type: "product",
      resource_id: "prod_gpu_1",
      after: { amount: 1199 },
      request_id: "req_price_drop_1",
    },
    repo
  );

  assert.equal(store.length, 1);
  assert.equal(second.id, first.id);
  assert.equal(second.actor_role, "super_admin");
  assert.equal(second.action, "product.price.update");

  // Call 3: Simulated race where findByRequestId returns null but unique insert throws
  const racing = await recordIdempotentAuditEntry(
    {
      actor_id: "system",
      actor_role: "system",
      action: "product.updated",
      resource_type: "product",
      resource_id: "prod_gpu_1",
      request_id: "req_price_drop_1",
    },
    {
      findByRequestId: (() => {
        let calls = 0;
        return async (reqId: string) => {
          calls += 1;
          return calls === 1 ? null : repo.findByRequestId(reqId);
        };
      })(),
      insert: repo.insert,
    }
  );
  assert.equal(store.length, 1);
  assert.equal(racing.id, first.id);
});

test("computeBeforeAfterDiff detects price change and formats safe CSV export", () => {
  const diff = computeBeforeAfterDiff(
    {
      id: "prod_1",
      variants: [{ sku: "CW-GPU", prices: [{ currency_code: "aud", amount: 1299 }] }],
    },
    {
      id: "prod_1",
      variants: [{ sku: "CW-GPU", prices: [{ currency_code: "aud", amount: 1199 }] }],
    }
  );

  const priceRow = diff.find((d) =>
    d.path.endsWith("prices[0].amount")
  );
  assert.ok(priceRow);
  assert.equal(priceRow.before, 1299);
  assert.equal(priceRow.after, 1199);
  assert.equal(priceRow.changed, true);

  const csv = formatAuditEntriesCsv([
    {
      id: "aud_1",
      actor_id: "usr_1",
      actor_email: "admin@corewave.com.au",
      actor_role: "super_admin",
      action: "product.price.update",
      resource_type: "product",
      resource_id: "=1+1",
      before: { amount: 1299 },
      after: { amount: 1199 },
      ip: "127.0.0.1",
      user_agent: "playwright",
      request_id: "req_1",
      created_at: new Date("2026-12-13T10:00:00.000Z"),
    },
  ]);

  assert.ok(csv.includes("actor_email"));
  assert.ok(csv.includes("'=1+1"));
  assert.ok(csv.includes("1199"));
});
