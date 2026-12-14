import { MedusaError, MedusaService } from "@medusajs/framework/utils";
import { canTransitionRmaStatus, type RmaStatusValue } from "../../utils/after-sales-logic";
import { Rma, RmaItem, RmaStatus, RmaType } from "./models";

export interface RmaTimelineEntry {
  status: string;
  at: string;
  actor: string;
  note?: string | null;
}

class RmaModuleService extends MedusaService({
  Rma,
  RmaItem,
}) {
  async createRMA(input: {
    rma_number: string;
    order_id: string;
    customer_id: string;
    type: RmaType;
    reason: string;
    description?: string | null;
    serial_number?: string | null;
    refund_amount?: number | null;
    replacement_product_variant_id?: string | null;
    actor?: string;
    items: Array<{
      product_variant_id: string;
      sku?: string | null;
      title?: string | null;
      quantity: number;
      condition_received?: string | null;
      notes?: string | null;
    }>;
  }) {
    const timeline: RmaTimelineEntry[] = [
      {
        status: RmaStatus.REQUESTED,
        at: new Date().toISOString(),
        actor: input.actor || input.customer_id,
        note: input.reason,
      },
    ];

    const created = await this.createRmas({
      rma_number: input.rma_number,
      order_id: input.order_id,
      customer_id: input.customer_id,
      type: input.type,
      status: RmaStatus.REQUESTED,
      reason: input.reason,
      description: input.description ?? null,
      serial_number: input.serial_number ?? null,
      refund_amount: input.refund_amount ?? null,
      replacement_product_variant_id: input.replacement_product_variant_id ?? null,
      timeline: timeline as unknown as Record<string, unknown>,
    });

    const items =
      input.items.length > 0
        ? await this.createRmaItems(
            input.items.map((it) => ({
              rma_id: created.id,
              product_variant_id: it.product_variant_id,
              sku: it.sku ?? null,
              title: it.title ?? null,
              quantity: Math.max(1, Math.round(Number(it.quantity || 1))),
              condition_received: it.condition_received ?? null,
              notes: it.notes ?? null,
            }))
          )
        : [];

    return {
      ...created,
      items: Array.isArray(items) ? items : [items],
    };
  }

  private async transitionRma(
    id: string,
    nextStatus: RmaStatus,
    actor: string,
    extras: {
      note?: string | null;
      refund_amount?: number | null;
      refund_record_id?: string | null;
      replacement_product_variant_id?: string | null;
      technician_notes?: string | null;
    } = {}
  ) {
    const current = await this.retrieveRma(id, { relations: ["items"] });
    const currentStatus = current.status as RmaStatusValue;

    if (!canTransitionRmaStatus(currentStatus, nextStatus as RmaStatusValue)) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `Invalid RMA status transition: ${currentStatus} -> ${nextStatus}`
      );
    }

    const prevTimeline = Array.isArray(current.timeline)
      ? (current.timeline as unknown as RmaTimelineEntry[])
      : [];
    const nextTimeline: RmaTimelineEntry[] = [
      ...prevTimeline,
      {
        status: nextStatus,
        at: new Date().toISOString(),
        actor,
        note: extras.note ?? null,
      },
    ];

    const updated = await this.updateRmas({
      id,
      status: nextStatus,
      timeline: nextTimeline as unknown as Record<string, unknown>,
      ...(extras.refund_amount !== undefined
        ? { refund_amount: extras.refund_amount }
        : {}),
      ...(extras.refund_record_id !== undefined
        ? { refund_record_id: extras.refund_record_id }
        : {}),
      ...(extras.replacement_product_variant_id !== undefined
        ? { replacement_product_variant_id: extras.replacement_product_variant_id }
        : {}),
      ...(extras.technician_notes !== undefined
        ? { technician_notes: extras.technician_notes }
        : {}),
    });

    return {
      ...updated,
      items: current.items ?? [],
    };
  }

  async approveRMA(
    id: string,
    actor: string,
    extras: { note?: string | null; technician_notes?: string | null } = {}
  ) {
    return this.transitionRma(id, RmaStatus.APPROVED, actor, extras);
  }

  async startRMAProgress(
    id: string,
    actor: string,
    extras: { note?: string | null; technician_notes?: string | null } = {}
  ) {
    return this.transitionRma(id, RmaStatus.IN_PROGRESS, actor, extras);
  }

  async rejectRMA(
    id: string,
    actor: string,
    extras: { note?: string | null; technician_notes?: string | null } = {}
  ) {
    return this.transitionRma(id, RmaStatus.REJECTED, actor, extras);
  }

  async completeRMA(
    id: string,
    actor: string,
    extras: {
      note?: string | null;
      refund_amount?: number | null;
      refund_record_id?: string | null;
      replacement_product_variant_id?: string | null;
      technician_notes?: string | null;
    } = {}
  ) {
    return this.transitionRma(id, RmaStatus.COMPLETED, actor, extras);
  }
}

export default RmaModuleService;
