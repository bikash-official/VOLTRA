import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import {
  CreateProductReviewInput,
  createProductReviewStep,
  ModerateProductReviewInput,
  moderateProductReviewStep,
} from "./steps/review-steps";

export const createProductReviewWorkflow = createWorkflow(
  "create-product-review-workflow",
  (input: CreateProductReviewInput) => {
    const review = createProductReviewStep(input);
    return new WorkflowResponse(review);
  }
);

export const moderateProductReviewWorkflow = createWorkflow(
  "moderate-product-review-workflow",
  (input: ModerateProductReviewInput) => {
    const review = moderateProductReviewStep(input);
    return new WorkflowResponse(review);
  }
);
