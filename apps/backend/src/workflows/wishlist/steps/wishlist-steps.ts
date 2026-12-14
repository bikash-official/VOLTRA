import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
} from "@medusajs/framework/utils";
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { WISHLIST_MODULE } from "../../../modules/wishlist";
import WishlistModuleService from "../../../modules/wishlist/service";
import {
  addWishlistProductId,
  mergeWishlistIds,
  removeWishlistProductId,
  sanitizeProductIds,
} from "../../../utils/wishlist-helpers";

async function ensureCustomerWishlistRecord(
  container: any,
  customerId: string
) {
  const link = container.resolve(ContainerRegistrationKeys.LINK);
  const wishlistService: WishlistModuleService =
    container.resolve(WISHLIST_MODULE);

  const [existing] = await wishlistService.listCustomerWishlists({
    customer_id: customerId,
  });

  if (existing) {
    return existing;
  }

  const created = await wishlistService.createCustomerWishlists({
    customer_id: customerId,
    product_ids: [] as unknown as Record<string, unknown>,
  });

  await link
    .create({
      [Modules.CUSTOMER]: {
        customer_id: customerId,
      },
      [WISHLIST_MODULE]: {
        customer_wishlist_id: created.id,
      },
    })
    .catch(() => undefined);

  return created;
}

export const getOrCreateWishlistStep = createStep(
  "get-or-create-wishlist",
  async ({ customerId }: { customerId: string }, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const { data: customers } = await query.graph({
      entity: "customer",
      fields: ["id"],
      filters: { id: customerId },
    });
    if (!customers?.length) {
      throw new MedusaError(
        MedusaError.Types.UNAUTHORIZED,
        "Customer authentication required."
      );
    }

    const record = await ensureCustomerWishlistRecord(container, customerId);
    return new StepResponse({
      id: record.id,
      customer_id: record.customer_id,
      product_ids: sanitizeProductIds(record.product_ids),
      updated_at: (record as any).updated_at ?? null,
    });
  }
);

export const syncCustomerWishlistStep = createStep(
  "sync-customer-wishlist",
  async (
    input: {
      customerId: string;
      mode: "add" | "remove" | "merge";
      productId?: string;
      productIds?: string[];
    },
    { container }
  ) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const wishlistService: WishlistModuleService =
      container.resolve(WISHLIST_MODULE);

    const { data: customers } = await query.graph({
      entity: "customer",
      fields: ["id"],
      filters: { id: input.customerId },
    });
    if (!customers?.length) {
      throw new MedusaError(
        MedusaError.Types.UNAUTHORIZED,
        "Customer authentication required."
      );
    }

    const record = await ensureCustomerWishlistRecord(
      container,
      input.customerId
    );
    const previousIds = sanitizeProductIds(record.product_ids);

    let nextIds: string[] = previousIds;
    if (input.mode === "add") {
      if (!input.productId?.trim()) {
        throw new MedusaError(
          MedusaError.Types.INVALID_DATA,
          "product_id is required."
        );
      }
      const { data: products } = await query.graph({
        entity: "product",
        fields: ["id"],
        filters: { id: input.productId.trim() },
      });
      if (!products?.length) {
        throw new MedusaError(
          MedusaError.Types.NOT_FOUND,
          "Product not found."
        );
      }
      nextIds = addWishlistProductId(previousIds, input.productId);
    } else if (input.mode === "remove") {
      if (!input.productId?.trim()) {
        throw new MedusaError(
          MedusaError.Types.INVALID_DATA,
          "product_id is required."
        );
      }
      nextIds = removeWishlistProductId(previousIds, input.productId);
    } else if (input.mode === "merge") {
      nextIds = mergeWishlistIds(previousIds, input.productIds ?? []);
    }

    const updated = await wishlistService.updateCustomerWishlists({
      id: record.id,
      product_ids: nextIds as unknown as Record<string, unknown>,
    });

    return new StepResponse(
      {
        id: updated.id,
        customer_id: updated.customer_id,
        product_ids: sanitizeProductIds(updated.product_ids),
        updated_at: (updated as any).updated_at ?? null,
      },
      {
        wishlistId: record.id,
        previousIds,
      }
    );
  },
  async (comp, { container }) => {
    if (!comp?.wishlistId) return;
    const wishlistService: WishlistModuleService =
      container.resolve(WISHLIST_MODULE);
    await wishlistService
      .updateCustomerWishlists({
        id: comp.wishlistId,
        product_ids: comp.previousIds as unknown as Record<string, unknown>,
      })
      .catch(() => undefined);
  }
);
