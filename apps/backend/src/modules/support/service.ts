import { MedusaError, MedusaService } from "@medusajs/framework/utils";
import {
  canTransitionTicketStatus,
  type SupportTicketStatusValue,
} from "../../utils/after-sales-logic";
import {
  SupportMessage,
  SupportMessageSenderType,
  SupportTicket,
  SupportTicketPriority,
  SupportTicketStatus,
} from "./models";

class SupportModuleService extends MedusaService({
  SupportTicket,
  SupportMessage,
}) {
  async createTicket(input: {
    ticket_number: string;
    customer_id: string;
    order_id?: string | null;
    subject: string;
    description: string;
    priority?: SupportTicketPriority;
    assigned_to?: string | null;
    sender_name?: string | null;
  }) {
    const ticket = await this.createSupportTickets({
      ticket_number: input.ticket_number,
      customer_id: input.customer_id,
      order_id: input.order_id ?? null,
      subject: input.subject,
      description: input.description,
      status: SupportTicketStatus.OPEN,
      priority: input.priority ?? SupportTicketPriority.MEDIUM,
      assigned_to: input.assigned_to ?? null,
    });

    const initialMsg = await this.createSupportMessages({
      ticket_id: ticket.id,
      sender_type: SupportMessageSenderType.CUSTOMER,
      sender_id: input.customer_id,
      sender_name: input.sender_name ?? null,
      body: input.description,
    });

    return {
      ...ticket,
      messages: [initialMsg],
    };
  }

  async addMessage(input: {
    ticket_id: string;
    sender_type: SupportMessageSenderType;
    sender_id: string;
    sender_name?: string | null;
    body: string;
  }) {
    const trimmed = input.body.trim();
    if (!trimmed) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Message body cannot be empty."
      );
    }

    await this.retrieveSupportTicket(input.ticket_id);
    return this.createSupportMessages({
      ticket_id: input.ticket_id,
      sender_type: input.sender_type,
      sender_id: input.sender_id,
      sender_name: input.sender_name ?? null,
      body: trimmed,
    });
  }

  async updateStatus(ticketId: string, nextStatus: SupportTicketStatus) {
    const ticket = await this.retrieveSupportTicket(ticketId);
    const current = ticket.status as SupportTicketStatusValue;
    if (!canTransitionTicketStatus(current, nextStatus as SupportTicketStatusValue)) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `Invalid ticket status transition: ${current} -> ${nextStatus}`
      );
    }

    return this.updateSupportTickets({
      id: ticketId,
      status: nextStatus,
    });
  }

  async assignTicket(ticketId: string, staffUserId: string | null) {
    await this.retrieveSupportTicket(ticketId);
    return this.updateSupportTickets({
      id: ticketId,
      assigned_to: staffUserId,
    });
  }
}

export default SupportModuleService;
