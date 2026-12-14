import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { normalizeStaffRole } from "../../../../lib/rbac";
import { SUPPORT_MODULE } from "../../../../modules/support";
import { SupportTicketPriority } from "../../../../modules/support/models";
import SupportModuleService from "../../../../modules/support/service";
import { createSupportTicketWorkflow } from "../../../../workflows/support/workflows";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const support: SupportModuleService = req.scope.resolve(SUPPORT_MODULE);
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const [tickets, { data: users }] = await Promise.all([
    support.listSupportTickets(
      {},
      { relations: ["messages"], order: { created_at: "DESC" } }
    ),
    query.graph({
      entity: "user",
      fields: ["id", "email", "first_name", "last_name", "metadata"],
    }),
  ]);

  const customerIds: string[] = Array.from(
    new Set(
      tickets
        .map((t) => t.customer_id)
        .filter((id): id is string => typeof id === "string" && Boolean(id))
    )
  );
  const { data: customers } =
    customerIds.length > 0
      ? await query.graph({
          entity: "customer",
          fields: ["id", "email", "first_name", "last_name"],
          filters: { id: customerIds },
        })
      : { data: [] as any[] };

  const custMap = new Map((customers as any[]).map((c) => [c.id, c]));
  const staffMap = new Map((users as any[]).map((u) => [u.id, u]));

  const staffAgents = (users as any[])
    .filter((u) => {
      const r = normalizeStaffRole(u?.metadata?.role, {
        allowUnsetSuperAdmin: true,
      });
      return r === "support_agent" || r === "super_admin";
    })
    .map((u) => ({
      id: u.id,
      email: u.email,
      name: `${u.first_name || ""} ${u.last_name || ""}`.trim() || u.email,
      role: normalizeStaffRole(u?.metadata?.role, { allowUnsetSuperAdmin: true }),
    }));

  res.json({
    tickets: tickets.map((t) => {
      const c = custMap.get(t.customer_id);
      const staff = t.assigned_to ? staffMap.get(t.assigned_to) : null;
      return {
        ...t,
        customer_email: c?.email ?? null,
        customer_name: c
          ? `${c.first_name || ""} ${c.last_name || ""}`.trim() || c.email
          : null,
        assigned_staff_email: staff?.email ?? null,
      };
    }),
    staff_agents: staffAgents,
  });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<any>,
  res: MedusaResponse
) => {
  const body = (req.validatedBody ?? req.body ?? {}) as Record<string, any>;
  const { result } = await createSupportTicketWorkflow(req.scope).run({
    input: {
      customer_id: body.customer_id,
      order_id: body.order_id ?? null,
      subject: body.subject,
      description: body.description,
      priority: (body.priority || SupportTicketPriority.MEDIUM) as SupportTicketPriority,
      assigned_to: body.assigned_to ?? null,
    },
  });

  res.status(201).json({ ticket: result });
};
