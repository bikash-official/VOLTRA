import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import {
  deleteAnnouncementStep,
  deleteBundleStep,
  deleteCampaignStep,
  deleteHomepageSectionStep,
  reorderHomepageSectionsStep,
  UpsertAnnouncementInput,
  upsertAnnouncementStep,
  UpsertBundleInput,
  upsertBundleStep,
  UpsertCampaignInput,
  upsertCampaignStep,
  UpsertConditionGradingInput,
  upsertConditionGradingStep,
  UpsertHomepageSectionInput,
  upsertHomepageSectionStep,
} from "./steps/merchandising-steps";

export const upsertCampaignWorkflow = createWorkflow(
  "upsert-campaign",
  (input: UpsertCampaignInput) => {
    const campaign = upsertCampaignStep(input);
    return new WorkflowResponse(campaign);
  }
);

export const deleteCampaignWorkflow = createWorkflow(
  "delete-campaign",
  (input: { id: string }) => {
    const res = deleteCampaignStep(input);
    return new WorkflowResponse(res);
  }
);

export const upsertHomepageSectionWorkflow = createWorkflow(
  "upsert-homepage-section",
  (input: UpsertHomepageSectionInput) => {
    const section = upsertHomepageSectionStep(input);
    return new WorkflowResponse(section);
  }
);

export const reorderHomepageSectionsWorkflow = createWorkflow(
  "reorder-homepage-sections",
  (input: { orderedIds: string[] }) => {
    const sections = reorderHomepageSectionsStep(input);
    return new WorkflowResponse(sections);
  }
);

export const deleteHomepageSectionWorkflow = createWorkflow(
  "delete-homepage-section",
  (input: { id: string }) => {
    const res = deleteHomepageSectionStep(input);
    return new WorkflowResponse(res);
  }
);

export const upsertBundleWorkflow = createWorkflow(
  "upsert-bundle",
  (input: UpsertBundleInput) => {
    const bundle = upsertBundleStep(input);
    return new WorkflowResponse(bundle);
  }
);

export const deleteBundleWorkflow = createWorkflow(
  "delete-bundle",
  (input: { id: string }) => {
    const res = deleteBundleStep(input);
    return new WorkflowResponse(res);
  }
);

export const upsertAnnouncementWorkflow = createWorkflow(
  "upsert-announcement",
  (input: UpsertAnnouncementInput) => {
    const slide = upsertAnnouncementStep(input);
    return new WorkflowResponse(slide);
  }
);

export const deleteAnnouncementWorkflow = createWorkflow(
  "delete-announcement",
  (input: { id: string }) => {
    const res = deleteAnnouncementStep(input);
    return new WorkflowResponse(res);
  }
);

export const upsertConditionGradingWorkflow = createWorkflow(
  "upsert-condition-grading",
  (input: UpsertConditionGradingInput) => {
    const grading = upsertConditionGradingStep(input);
    return new WorkflowResponse(grading);
  }
);
