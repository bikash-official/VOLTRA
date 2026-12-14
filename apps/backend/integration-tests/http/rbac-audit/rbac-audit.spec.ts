import { medusaIntegrationTestRunner } from "@medusajs/test-utils";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import jwt from "jsonwebtoken";
import initial_data_seed from "../../../src/migration-scripts/initial-data-seed";
import { AUDIT_MODULE } from "../../../src/modules/audit";
import AuditModuleService from "../../../src/modules/audit/service";

jest.setTimeout(120 * 1000);

async function issueBearerForEmail(
  container: any,
  email: string,
  role?: string,
  createIfMissing = false
) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const userModule = container.resolve(Modules.USER);
  const authModule = container.resolve(Modules.AUTH);

  let {
    data: [user],
  } = await query.graph({
    entity: "user",
    fields: ["id", "email", "metadata"],
    filters: { email },
  });

  if (!user && createIfMissing) {
    user = await userModule.createUsers({
      email,
      first_name: role || "Staff",
      last_name: "Tester",
      metadata: { role },
    });
  }

  const authIdentity = await authModule.createAuthIdentities({
    provider_identities: [
      {
        provider: "emailpass",
        entity_id: email,
      },
    ],
    app_metadata: {
      user_id: user.id,
    },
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

  return {
    user,
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
}

medusaIntegrationTestRunner({
  env: {
    JWT_SECRET: "supersecret",
    MEDUSA_BACKEND_URL: "http://localhost:9000",
  },
  testSuite: ({ api, getContainer }) => {
    let container: any;
    let superAdminHeaders: Record<string, string>;
    let merchHeaders: Record<string, string>;
    let techHeaders: Record<string, string>;
    let supportHeaders: Record<string, string>;

    beforeEach(async () => {
      container = getContainer();
      await initial_data_seed({ container });

      superAdminHeaders = (
        await issueBearerForEmail(container, "admin@corewave.com.au")
      ).headers;
      merchHeaders = (
        await issueBearerForEmail(container, "merch@corewave.com.au")
      ).headers;
      techHeaders = (
        await issueBearerForEmail(container, "tech@corewave.com.au")
      ).headers;
      supportHeaders = (
        await issueBearerForEmail(
          container,
          "support@corewave.com.au",
          "support_agent",
          true
        )
      ).headers;
    });

    it("enforces 12-role RBAC across merchandiser, technician, support, and super_admin", async () => {
      // 1. Merchandiser reaches merchandising, gets 403 on finance and roles
      const merchOk = await api.get("/admin/merchandising/sections", {
        headers: merchHeaders,
      });
      expect(merchOk.status).toBe(200);

      await expect(
        api.get("/admin/finance", { headers: merchHeaders })
      ).rejects.toMatchObject({ response: { status: 403 } });

      await expect(
        api.get("/admin/roles", { headers: merchHeaders })
      ).rejects.toMatchObject({ response: { status: 403 } });

      // 2. Fulfillment technician reaches assembly, gets 403 on quotes
      const techOk = await api.get("/admin/assembly", { headers: techHeaders });
      expect(techOk.status).toBe(200);

      await expect(
        api.get("/admin/quotes", { headers: techHeaders })
      ).rejects.toMatchObject({ response: { status: 403 } });

      // 3. Support agent can view reviews, gets 403 on product edit
      const supOk = await api.get("/admin/reviews", {
        headers: supportHeaders,
      });
      expect(supOk.status).toBe(200);

      await expect(
        api.post(
          "/admin/products/nonexistent",
          { title: "Blocked" },
          { headers: supportHeaders }
        )
      ).rejects.toMatchObject({ response: { status: 403 } });

      // 4. Super admin reaches everything
      const saRoles = await api.get("/admin/roles", {
        headers: superAdminHeaders,
      });
      expect(saRoles.status).toBe(200);
      expect(saRoles.data.roles.length).toBe(12);

      const saAudit = await api.get("/admin/audit", {
        headers: superAdminHeaders,
      });
      expect(saAudit.status).toBe(200);
    });

    it("enforces DB trigger immutability on audit_entry", async () => {
      const auditService: AuditModuleService = container.resolve(AUDIT_MODULE);
      const entry = await auditService.record({
        actor_id: "usr_test",
        actor_email: "admin@corewave.com.au",
        actor_role: "super_admin",
        action: "test.immutability",
        resource_type: "system",
        resource_id: "sys_1",
        request_id: "req_immutability_spec",
      });

      expect(entry.id).toBeTruthy();

      await expect(auditService.updateAuditEntries()).rejects.toThrow();
      await expect(auditService.deleteAuditEntries()).rejects.toThrow();

      const pgConn = container.resolve(
        ContainerRegistrationKeys.PG_CONNECTION
      );
      await expect(
        pgConn.raw(
          `UPDATE "audit_entry" SET "action" = 'tampered' WHERE "id" = ?`,
          [entry.id]
        )
      ).rejects.toThrow(/append-only/i);

      await expect(
        pgConn.raw(`DELETE FROM "audit_entry" WHERE "id" = ?`, [entry.id])
      ).rejects.toThrow(/append-only/i);
    });
  },
});
