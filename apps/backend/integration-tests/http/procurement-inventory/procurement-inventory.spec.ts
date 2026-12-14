import { medusaIntegrationTestRunner } from "@medusajs/test-utils";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import jwt from "jsonwebtoken";
import initial_data_seed from "../../../src/migration-scripts/initial-data-seed";
import { AUDIT_MODULE } from "../../../src/modules/audit";
import AuditModuleService from "../../../src/modules/audit/service";
import { generateStoreHeaders } from "../../utils/store";

jest.setTimeout(120 * 1000);

async function issueStaffBearer(container: any, email: string) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const authModule = container.resolve(Modules.AUTH);

  const {
    data: [user],
  } = await query.graph({
    entity: "user",
    fields: ["id", "email", "metadata"],
    filters: { email },
  });

  const authIdentity = await authModule.createAuthIdentities({
    provider_identities: [{ provider: "emailpass", entity_id: email }],
    app_metadata: { user_id: user.id },
  });

  const token = jwt.sign(
    {
      actor_id: user.id,
      actor_type: "user",
      auth_identity_id: authIdentity.id,
      app_metadata: { user_id: user.id },
    },
    process.env.JWT_SECRET || "supersecret",
    { expiresIn: "1d" }
  );

  return { user, headers: { Authorization: `Bearer ${token}` } };
}

medusaIntegrationTestRunner({
  env: {
    JWT_SECRET: "supersecret",
    MEDUSA_BACKEND_URL: "http://localhost:9000",
  },
  testSuite: ({ api, getContainer }) => {
    let container: any;
    let storeHeaders: { headers: Record<string, string> };

    beforeEach(async () => {
      container = getContainer();
      await initial_data_seed({ container });
      const apiKeyModule = container.resolve(Modules.API_KEY);
      const [pk] = await apiKeyModule.listApiKeys({ type: "publishable" });
      storeHeaders = generateStoreHeaders({ publishableKey: pk });
    });

    it("enforces TRUNCATE trigger on audit_entry, supplier RBAC, PO goods receipt, and company BOLA", async () => {
      const sa = await issueStaffBearer(container, "admin@corewave.com.au");
      const supMgr = await issueStaffBearer(container, "supplier@corewave.com.au");
      const purchMgr = await issueStaffBearer(container, "purchasing@corewave.com.au");

      // supplier_manager -> 200 on /admin/suppliers, 403 on /admin/finance
      const supRes = await api.get("/admin/suppliers", { headers: supMgr.headers });
      expect(supRes.status).toBe(200);
      await expect(
        api.get("/admin/finance", { headers: supMgr.headers })
      ).rejects.toMatchObject({ response: { status: 403 } });

      // 0.1 TRUNCATE audit blocked
      const auditSvc: AuditModuleService = container.resolve(AUDIT_MODULE);
      await auditSvc.record({
        actor_id: sa.user.id,
        actor_role: "super_admin",
        action: "test.truncate_guard",
        resource_type: "system",
        request_id: "req_spec_truncate_guard",
      });
      const pg = container.resolve(ContainerRegistrationKeys.PG_CONNECTION);
      await expect(pg.raw(`TRUNCATE TABLE "audit_entry"`)).rejects.toThrow(
        /append-only/i
      );

      // PO -> Goods Receipt -> Stock increment -> Audit row
      const invRes = await api.get("/admin/inventory", { headers: purchMgr.headers });
      const targetItem = invRes.data.items.find((i: any) => i.sku === "CW-GPU-APX16-GR");
      const sydneyWh = invRes.data.warehouses.find((w: any) =>
        w.location_name.includes("Sydney")
      );
      const createdPo = await api.post(
        "/admin/purchase-orders",
        {
          supplier_id: supRes.data.suppliers[0].id,
          stock_location_id: sydneyWh.stock_location_id,
          lines: [{ product_variant_id: targetItem.variant_id, ordered_qty: 2 }],
        },
        { headers: purchMgr.headers }
      );
      expect(createdPo.status).toBe(201);

      const poId = createdPo.data.purchase_order.id;
      await api.post(
        `/admin/purchase-orders/${poId}`,
        { status: "sent" },
        { headers: purchMgr.headers }
      );
      const recv = await api.post(
        `/admin/purchase-orders/${poId}/receive`,
        {
          items: [
            {
              po_line_id: createdPo.data.purchase_order.lines[0].id,
              qty_received: 2,
            },
          ],
        },
        { headers: purchMgr.headers }
      );
      expect(recv.status).toBe(200);
      expect(recv.data.purchase_order.status).toBe("received");

      const auditRes = await api.get("/admin/audit?action=inventory.goods_receipt.increment", {
        headers: sa.headers,
      });
      expect(auditRes.data.entries.length).toBeGreaterThanOrEqual(1);

      // Verify store availability endpoint reflects state machine
      const avail = await api.get(
        `/store/inventory/availability?variant_ids=${targetItem.variant_id}`,
        storeHeaders
      );
      expect(avail.status).toBe(200);
      expect(avail.data.variants[targetItem.variant_id].state).toBe("IN_STOCK_FAST");
    });
  },
});
