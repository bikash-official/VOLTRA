import crypto from "node:crypto";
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
import { AUDIT_MODULE } from "../../modules/audit";
import AuditModuleService from "../../modules/audit/service";
import { SUPPORT_MODULE } from "../../modules/support";
import {
  SupportMessageSenderType,
  SupportTicketPriority,
  SupportTicketStatus,
} from "../../modules/support/models";
import SupportModuleService from "../../modules/support/service";

export interface CreateSupportTicketInput {
  customer_id: string;
  order_id?: string | null;
  subject: string;
  description: string;
  priority?: SupportTicketPriority;
  assigned_to?: string | null;
  sender_name?: string | null;
}

export interface AddSupportMessageInput {
  ticket_id: string;
  enforced_customer_id?: string | null;
  sender_type: SupportMessageSenderType;
  sender_id: string;
  sender_name?: string | null;
  body: string;
}

export interface UpdateSupportTicketInput {
  id: string;
  status?: SupportTicketStatus;
  priority?: SupportTicketPriority;
  assigned_to?: string | null;
}

const createSupportTicketStep = createStep(
  "create-support-ticket",
  async (input: CreateSupportTicketInput, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const link = container.resolve(ContainerRegistrationKeys.LINK);
    const support: SupportModuleService = container.resolve(SUPPORT_MODULE);
    const auditService: AuditModuleService = container.resolve(AUDIT_MODULE);

    if (input.order_id) {
      const {
        data: [order],
      } = await query.graph({
        entity: "order",
        fields: ["id", "customer_id"],
        filters: { id: input.order_id },
      });
      if (!order) {
        throw new MedusaError(
          MedusaError.Types.NOT_FOUND,
          `Order ${input.order_id} not found.`
        );
      }
      if ((order as any).customer_id !== input.customer_id) {
        throw new MedusaError(
          MedusaError.Types.NOT_ALLOWED,
          "Forbidden: cannot link another customer's order to your support ticket."
        );
      }
    }

    const ticketNumber = `SUP-${new Date().getUTCFullYear()}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    const created = await support.createTicket({
      ticket_number: ticketNumber,
      customer_id: input.customer_id,
      order_id: input.order_id ?? null,
      subject: input.subject.trim(),
      description: input.description.trim(),
      priority: input.priority ?? SupportTicketPriority.MEDIUM,
      assigned_to: input.assigned_to ?? null,
      sender_name: input.sender_name ?? null,
    });

    if (created.order_id) {
      await link
        .create({
          [Modules.ORDER]: { order_id: created.order_id },
          [SUPPORT_MODULE]: { support_ticket_id: created.id },
        })
        .catch(() => undefined);
    }

    const reqCtx = getAuditRequestContext();
    await auditService.record({
      actor_id: reqCtx?.actorId || input.customer_id,
      actor_email: reqCtx?.actorEmail || null,
      actor_role: reqCtx?.actorRole || "customer",
      action: "support.ticket.created",
      resource_type: "support_ticket",
      resource_id: created.id,
      before: null,
      after: {
        ticket_number: created.ticket_number,
        subject: created.subject,
        status: created.status,
        priority: created.priority,
      },
      ip: reqCtx?.ip || null,
      user_agent: reqCtx?.userAgent || "create-support-ticket-workflow",
      request_id: `support_create:${created.id}`,
    });

    return new StepResponse(created);
  }
);

export const createSupportTicketWorkflow = createWorkflow(
  "create-support-ticket",
  (input: CreateSupportTicketInput) =>
    new WorkflowResponse(createSupportTicketStep(input))
);

const addSupportMessageStep = createStep(
  "add-support-message",
  async (input: AddSupportMessageInput, { container }) => {
    const support: SupportModuleService = container.resolve(SUPPORT_MODULE);
    const ticket = await support
      .retrieveSupportTicket(input.ticket_id)
      .catch(() => null);
    if (!ticket) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Support ticket ${input.ticket_id} not found.`
      );
    }

    if (
      input.enforced_customer_id &&
      ticket.customer_id !== input.enforced_customer_id
    ) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "Forbidden: ticket does not belong to your account."
      );
    }

    const msg = await support.addMessage({
      ticket_id: ticket.id,
      sender_type: input.sender_type,
      sender_id: input.sender_id,
      sender_name: input.sender_name ?? null,
      body: input.body,
    });

    // If staff replies to an open ticket, advance to in_progress cleanly
    if (
      input.sender_type === SupportMessageSenderType.STAFF &&
      ticket.status === SupportTicketStatus.OPEN
    ) {
      await support.updateStatus(ticket.id, SupportTicketStatus.IN_PROGRESS);
    }

    return new StepResponse(msg);
  }
);

export const addSupportMessageWorkflow = createWorkflow(
  "add-support-message",
  (input: AddSupportMessageInput) =>
    new WorkflowResponse(addSupportMessageStep(input))
);

const updateSupportTicketStep = createStep(
  "update-support-ticket",
  async (input: UpdateSupportTicketInput, { container }) => {
    const support: SupportModuleService = container.resolve(SUPPORT_MODULE);
    const auditService: AuditModuleService = container.resolve(AUDIT_MODULE);

    const before = await support
      .retrieveSupportTicket(input.id)
      .catch(() => null);
    if (!before) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Support ticket ${input.id} not found.`
      );
    }

    if (input.status && input.status !== before.status) {
      await support.updateStatus(before.id, input.status);
    }
    if (input.assigned_to !== undefined && input.assigned_to !== before.assigned_to) {
      await support.assignTicket(before.id, input.assigned_to);
    }
    if (input.priority && input.priority !== before.priority) {
      await support.updateSupportTickets({
        id: before.id,
        priority: input.priority,
      });
    }

    const after = await support.retrieveSupportTicket(before.id, {
      relations: ["messages"],
    });

    const reqCtx = getAuditRequestContext();
    await auditService.record({
      actor_id: reqCtx?.actorId || "staff",
      actor_email: reqCtx?.actorEmail || null,
      actor_role: reqCtx?.actorRole || "support_agent",
      action:
        input.assigned_to !== undefined && input.assigned_to !== before.assigned_to
          ? "support.ticket.assigned"
          : "support.ticket.updated",
      resource_type: "support_ticket",
      resource_id: before.id,
      before: {
        status: before.status,
        priority: before.priority,
        assigned_to: before.assigned_to,
      },
      after: {
        status: after.status,
        priority: after.priority,
        assigned_to: after.assigned_to,
      },
      ip: reqCtx?.ip || null,
      user_agent: reqCtx?.userAgent || "update-support-ticket-workflow",
      request_id: reqCtx?.requestId
        ? `${reqCtx.requestId}:support_upd:${before.id}`
        : `support_upd:${before.id}:${Date.now()}`,
    });

    return new StepResponse(after);
  }
);

export const updateSupportTicketWorkflow = createWorkflow(
  "update-support-ticket",
  (input: UpdateSupportTicketInput) =>
    new WorkflowResponse(updateSupportTicketStep(input))
);

const deleteSupportTicketStep = createStep(
  "delete-support-ticket",
  async (input: { id: string }, { container }) => {
    const support: SupportModuleService = container.resolve(SUPPORT_MODULE);
    const existing = await support
      .retrieveSupportTicket(input.id)
      .catch(() => null);
    if (!existing) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Support ticket ${input.id} not found.`
      );
    }
    await support.softDeleteSupportTickets([input.id]);
    return new StepResponse({ id: input.id, deleted: true });
  }
);

export const deleteSupportTicketWorkflow = createWorkflow(
  "delete-support-ticket",
  (input: { id: string }) => new WorkflowResponse(deleteSupportTicketStep(input))
);
