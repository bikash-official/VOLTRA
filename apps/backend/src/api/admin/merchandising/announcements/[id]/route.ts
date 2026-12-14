import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MedusaError } from "@medusajs/framework/utils";
import { MERCHANDISING_MODULE } from "../../../../../modules/merchandising";
import MerchandisingModuleService from "../../../../../modules/merchandising/service";
import { UpsertAnnouncementInput } from "../../../../../workflows/merchandising/steps/merchandising-steps";
import {
  deleteAnnouncementWorkflow,
  upsertAnnouncementWorkflow,
} from "../../../../../workflows/merchandising/workflows";

async function updateAnnouncement(req: MedusaRequest, res: MedusaResponse) {
  const { id } = req.params;
  const merchandisingService: MerchandisingModuleService =
    req.scope.resolve(MERCHANDISING_MODULE);
  const existing = await merchandisingService
    .retrieveAnnouncementSlide(id)
    .catch(() => null);
  if (!existing) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "Announcement slide not found."
    );
  }

  const patch = (req.validatedBody ??
    req.body) as Partial<UpsertAnnouncementInput>;
  const { result } = await upsertAnnouncementWorkflow(req.scope).run({
    input: {
      id,
      message: patch.message ?? existing.message,
      link_href:
        patch.link_href !== undefined ? patch.link_href : existing.link_href,
      cta_label:
        patch.cta_label !== undefined ? patch.cta_label : existing.cta_label,
      enabled: patch.enabled !== undefined ? patch.enabled : existing.enabled,
      position: patch.position !== undefined ? patch.position : existing.position,
      starts_at: patch.starts_at !== undefined ? patch.starts_at : existing.starts_at,
      ends_at: patch.ends_at !== undefined ? patch.ends_at : existing.ends_at,
    },
  });

  res.status(200).json({ announcement: result });
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  return updateAnnouncement(req, res);
}

export async function PATCH(req: MedusaRequest, res: MedusaResponse) {
  return updateAnnouncement(req, res);
}

export async function DELETE(req: MedusaRequest, res: MedusaResponse) {
  const { id } = req.params;
  const { result } = await deleteAnnouncementWorkflow(req.scope).run({
    input: { id },
  });
  res.status(200).json(result);
}
