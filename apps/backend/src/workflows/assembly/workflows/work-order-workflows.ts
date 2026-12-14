import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import {
  createWorkOrderStep,
  updateWorkOrderStep,
  UpdateWorkOrderStepInput,
} from "../steps/work-order-steps";

export const createAssemblyWorkOrderWorkflow = createWorkflow(
  "create-assembly-work-order",
  function (input: { orderId: string }) {
    const workOrder = createWorkOrderStep(input);
    return new WorkflowResponse(workOrder);
  }
);

export const updateAssemblyWorkOrderWorkflow = createWorkflow(
  "update-assembly-work-order",
  function (input: UpdateWorkOrderStepInput) {
    const updated = updateWorkOrderStep(input);
    return new WorkflowResponse(updated);
  }
);
