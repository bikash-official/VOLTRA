import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MERCHANDISING_MODULE } from "../../../../modules/merchandising";
import MerchandisingModuleService from "../../../../modules/merchandising/service";
import { getActiveAnnouncements } from "../../../../utils/merchandising-helpers";

export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  const merchandisingService: MerchandisingModuleService =
    _req.scope.resolve(MERCHANDISING_MODULE);
  const now = new Date();

  const slides = await merchandisingService.listAnnouncementSlides(
    {},
    { order: { position: "ASC" } }
  );
  const announcements = getActiveAnnouncements(slides, now);

  res.status(200).json({
    server_time: now.toISOString(),
    announcements,
  });
}
