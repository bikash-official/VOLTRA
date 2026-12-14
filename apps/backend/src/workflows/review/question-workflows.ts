import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import {
  CreateProductQuestionInput,
  createProductQuestionStep,
  ModerateProductQuestionInput,
  moderateProductQuestionStep,
} from "./steps/question-steps";

export const createProductQuestion = createWorkflow(
  "create-product-question",
  (input: CreateProductQuestionInput) => {
    const question = createProductQuestionStep(input);
    return new WorkflowResponse(question);
  }
);

export const moderateProductQuestion = createWorkflow(
  "moderate-product-question",
  (input: ModerateProductQuestionInput) => {
    const question = moderateProductQuestionStep(input);
    return new WorkflowResponse(question);
  }
);
