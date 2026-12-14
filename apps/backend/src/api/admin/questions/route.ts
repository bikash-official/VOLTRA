import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { REVIEW_MODULE } from "../../../modules/review";
import ReviewModuleService from "../../../modules/review/service";

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const reviewService: ReviewModuleService = req.scope.resolve(REVIEW_MODULE);
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const statusParam =
    typeof req.query.status === "string" ? req.query.status.trim() : "pending";
  const filters: Record<string, unknown> = {};
  if (
    statusParam === "pending" ||
    statusParam === "approved" ||
    statusParam === "rejected"
  ) {
    filters.status = statusParam;
  }

  const rows = await reviewService.listProductQuestions(filters, {
    order: { created_at: "DESC" },
  });

  const productIds = Array.from(
    new Set(rows.map((q: any) => q.product_id).filter(Boolean))
  );

  const productMap = new Map<string, { title: string; handle: string }>();
  if (productIds.length > 0) {
    const { data: products } = await query.graph({
      entity: "product",
      fields: ["id", "title", "handle"],
      filters: { id: productIds },
    });
    for (const p of products ?? []) {
      productMap.set(p.id, { title: p.title, handle: p.handle });
    }
  }

  const questions = rows.map((q: any) => ({
    ...q,
    product_title: productMap.get(q.product_id)?.title ?? q.product_id,
    product_handle: productMap.get(q.product_id)?.handle ?? null,
  }));

  res.status(200).json({
    questions,
    count: questions.length,
  });
}
