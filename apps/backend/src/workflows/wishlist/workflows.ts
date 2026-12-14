import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import {
  getOrCreateWishlistStep,
  syncCustomerWishlistStep,
} from "./steps/wishlist-steps";

export const getCustomerWishlistWorkflow = createWorkflow(
  "get-customer-wishlist-workflow",
  (input: { customerId: string }) => {
    const wishlist = getOrCreateWishlistStep(input);
    return new WorkflowResponse(wishlist);
  }
);

export const syncCustomerWishlistWorkflow = createWorkflow(
  "sync-customer-wishlist-workflow",
  (input: {
    customerId: string;
    mode: "add" | "remove" | "merge";
    productId?: string;
    productIds?: string[];
  }) => {
    const wishlist = syncCustomerWishlistStep(input);
    return new WorkflowResponse(wishlist);
  }
);
