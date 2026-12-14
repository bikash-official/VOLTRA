import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { FINANCE_OPS_MODULE } from "../../../modules/finance-ops";
import { RefundRecordStatus } from "../../../modules/finance-ops/models";
import FinanceOpsModuleService from "../../../modules/finance-ops/service";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const financeOps: FinanceOpsModuleService =
    req.scope.resolve(FINANCE_OPS_MODULE);

  const [{ data: orders }, capturedRefundRecords] = await Promise.all([
    query.graph({
      entity: "order",
      fields: [
        "id",
        "display_id",
        "status",
        "currency_code",
        "total",
        "subtotal",
        "tax_total",
        "created_at",
        "items.id",
        "items.subtotal",
        "items.tax_total",
        "items.tax_lines.id",
        "items.tax_lines.code",
        "items.tax_lines.rate",
        "items.tax_lines.total",
        "shipping_methods.id",
        "shipping_methods.subtotal",
        "shipping_methods.tax_total",
        "shipping_methods.tax_lines.id",
        "shipping_methods.tax_lines.code",
        "shipping_methods.tax_lines.rate",
        "shipping_methods.tax_lines.total",
        "payment_collections.id",
        "payment_collections.status",
        "payment_collections.amount",
        "payment_collections.captured_amount",
        "payment_collections.refunded_amount",
        "payment_collections.payments.id",
        "payment_collections.payments.amount",
        "payment_collections.payments.captured_at",
        "payment_collections.payments.refunds.id",
        "payment_collections.payments.refunds.amount",
      ],
    }),
    financeOps.listCorewaveRefundRecords({ status: RefundRecordStatus.CAPTURED }),
  ]);

  const corewaveRefundsByOrder = new Map<string, number>();
  for (const rf of capturedRefundRecords) {
    const prev = corewaveRefundsByOrder.get(rf.order_id) ?? 0;
    corewaveRefundsByOrder.set(rf.order_id, prev + Number(rf.amount_aud ?? 0));
  }

  const orderList = (orders ?? []) as any[];
  let grossCapturedRevenueAud: number | null = null;
  let capturedPaymentCount = 0;
  let authorizedUnpaidAud = 0;
  let refundedTotalAud = 0;
  let canceledCount = 0;
  let pendingPaymentCount = 0;

  let gst10TaxableSubtotalAud = 0;
  let gst10TaxCollectedAud = 0;
  let gstExemptSubtotalAud = 0;
  let hasAnyTaxLineData = false;

  for (const order of orderList) {
    if (order.status === "canceled") {
      canceledCount += 1;
      continue;
    }

    // Aggregate tax lines strictly from real item & shipping tax lines
    const allLines = [
      ...(Array.isArray(order.items) ? order.items : []),
      ...(Array.isArray(order.shipping_methods) ? order.shipping_methods : []),
    ];

    for (const line of allLines) {
      const lineSub = Number(line?.subtotal ?? 0);
      const taxLines = Array.isArray(line?.tax_lines) ? line.tax_lines : [];

      if (taxLines.length > 0) {
        hasAnyTaxLineData = true;
        const totalLineRate = taxLines.reduce(
          (acc: number, tl: any) => acc + Number(tl?.rate ?? 0),
          0
        );
        const totalLineTax = Number(line?.tax_total ?? 0);
        if (totalLineRate > 0) {
          gst10TaxableSubtotalAud += lineSub;
          gst10TaxCollectedAud += totalLineTax;
        } else {
          gstExemptSubtotalAud += lineSub;
        }
      } else if (Number(line?.tax_total ?? 0) > 0) {
        hasAnyTaxLineData = true;
        gst10TaxableSubtotalAud += lineSub;
        gst10TaxCollectedAud += Number(line.tax_total);
      } else if (lineSub > 0 && Number(order.tax_total ?? 0) === 0) {
        hasAnyTaxLineData = true;
        gstExemptSubtotalAud += lineSub;
      }
    }

    // Aggregate payment captures & refunds strictly from payment collections / payments
    const collections = Array.isArray(order.payment_collections)
      ? order.payment_collections
      : [];
    let orderCaptured = 0;
    let orderNativeRefunded = 0;
    let orderHasUnpaid = false;

    for (const pc of collections) {
      const pcCaptured = Number(pc?.captured_amount ?? 0);
      const pcRefunded = Number(pc?.refunded_amount ?? 0);
      orderNativeRefunded += pcRefunded;

      const payments = Array.isArray(pc?.payments) ? pc.payments : [];
      let paymentCapturedSum = 0;
      for (const p of payments) {
        if (p?.captured_at) {
          capturedPaymentCount += 1;
          paymentCapturedSum += Number(p?.amount ?? 0);
        }
        const refunds = Array.isArray(p?.refunds) ? p.refunds : [];
        for (const rf of refunds) {
          if (!pcRefunded) {
            orderNativeRefunded += Number(rf?.amount ?? 0);
          }
        }
      }

      const effectiveCaptured = Math.max(pcCaptured, paymentCapturedSum);
      if (effectiveCaptured > 0) {
        orderCaptured += effectiveCaptured;
      }

      if (pc?.status === "not_paid" || pc?.status === "authorized") {
        orderHasUnpaid = true;
        authorizedUnpaidAud += Math.max(
          0,
          Number(pc?.amount ?? order.total ?? 0) - effectiveCaptured
        );
      }
    }

    const orderCwRefunded = corewaveRefundsByOrder.get(order.id) ?? 0;
    refundedTotalAud += Math.max(orderNativeRefunded, orderCwRefunded);

    if (orderCaptured > 0) {
      grossCapturedRevenueAud = (grossCapturedRevenueAud ?? 0) + orderCaptured;
    }

    if (orderHasUnpaid || collections.length === 0) {
      pendingPaymentCount += 1;
      if (collections.length === 0) {
        authorizedUnpaidAud += Number(order.total ?? 0);
      }
    }
  }

  const netCapturedAud =
    grossCapturedRevenueAud !== null
      ? Math.max(0, Math.round((grossCapturedRevenueAud - refundedTotalAud) * 100) / 100)
      : null;

  res.json({
    currency_code: "aud",
    order_count: orderList.length,
    canceled_count: canceledCount,
    pending_payment_count: pendingPaymentCount,
    captured_payment_count: capturedPaymentCount,
    refund_count: capturedRefundRecords.length,
    gross_captured_revenue_aud:
      grossCapturedRevenueAud !== null
        ? Math.round(grossCapturedRevenueAud * 100) / 100
        : null,
    captured_revenue_aud: netCapturedAud,
    net_captured_revenue_aud: netCapturedAud,
    authorized_unpaid_aud: Math.round(authorizedUnpaidAud * 100) / 100,
    refunded_total_aud: Math.round(refundedTotalAud * 100) / 100,
    gst_collected_aud: hasAnyTaxLineData
      ? Math.round(gst10TaxCollectedAud * 100) / 100
      : null,
    gst_10_taxable_subtotal_aud: hasAnyTaxLineData
      ? Math.round(gst10TaxableSubtotalAud * 100) / 100
      : null,
    gst_exempt_subtotal_aud: hasAnyTaxLineData
      ? Math.round(gstExemptSubtotalAud * 100) / 100
      : null,
    recent_orders: orderList.slice(0, 10).map((o) => {
      const pcs = Array.isArray(o.payment_collections)
        ? o.payment_collections
        : [];
      const capturedForOrder = pcs.reduce(
        (sum: number, pc: any) => sum + Number(pc?.captured_amount ?? 0),
        0
      );
      return {
        id: o.id,
        display_id: o.display_id,
        status: o.status,
        currency_code: o.currency_code,
        total: Number(o.total ?? 0),
        tax_total: Number(o.tax_total ?? 0),
        captured_amount: capturedForOrder,
        payment_status: pcs[0]?.status ?? "unknown",
        created_at: o.created_at,
      };
    }),
  });
};
