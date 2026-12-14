import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MedusaError } from "@medusajs/framework/utils";
import {
  getCustomerWishlistWorkflow,
  syncCustomerWishlistWorkflow,
} from "../../../workflows/wishlist/workflows";

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) {
  const customerId = req.auth_context?.actor_id;
  if (!customerId) {
    throw new MedusaError(
      MedusaError.Types.UNAUTHORIZED,
      "Customer authentication required."
    );
  }

  const { result } = await getCustomerWishlistWorkflow(req.scope).run({
    input: { customerId },
  });

  res.status(200).json({
    product_ids: result.product_ids,
    updated_at: result.updated_at,
  });
}

export async function POST(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) {
  const customerId = req.auth_context?.actor_id;
  if (!customerId) {
    throw new MedusaError(
      MedusaError.Types.UNAUTHORIZED,
      "Customer authentication required."
    );
  }

  const body = (req.validatedBody ?? req.body ?? {}) as {
    product_id?: string;
    merge_product_ids?: string[];
  };

  if (Array.isArray(body.merge_product_ids)) {
    const { result } = await syncCustomerWishlistWorkflow(req.scope).run({
      input: {
        customerId,
        mode: "merge",
        productIds: body.merge_product_ids,
      },
    });
    res.status(200).json({
      product_ids: result.product_ids,
      updated_at: result.updated_at,
    });
    return;
  }

  if (!body.product_id || typeof body.product_id !== "string") {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Either product_id or merge_product_ids must be provided."
    );
  }

  const { result } = await syncCustomerWishlistWorkflow(req.scope).run({
    input: {
      customerId,
      mode: "add",
      productId: body.product_id,
    },
  });

  res.status(200).json({
    product_ids: result.product_ids,
    updated_at: result.updated_at,
  });
}

export async function DELETE(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) {
  const customerId = req.auth_context?.actor_id;
  if (!customerId) {
    throw new MedusaError(
      MedusaError.Types.UNAUTHORIZED,
      "Customer authentication required."
    );
  }

  const body = (req.body ?? {}) as { product_id?: string };
  const productId =
    typeof req.query.product_id === "string"
      ? req.query.product_id
      : body.product_id;

  if (!productId || !productId.trim()) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "product_id is required to remove an item from the wishlist."
    );
  }

  const { result } = await syncCustomerWishlistWorkflow(req.scope).run({
    input: {
      customerId,
      mode: "remove",
      productId: productId.trim(),
    },
  });

  res.status(200).json({
    product_ids: result.product_ids,
    updated_at: result.updated_at,
  });
}
