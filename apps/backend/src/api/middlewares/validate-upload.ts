import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework";
import {
  validateImageUploadFile,
  validateSafeMediaUrl,
} from "../../utils/upload-security";

const MAX_UPLOAD_REQUEST_BYTES = 10 * 1024 * 1024; // 10MB request envelope

export function validateAdminUploadMiddleware(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  const contentLen = Number(req.headers["content-length"] || 0);
  if (Number.isFinite(contentLen) && contentLen > MAX_UPLOAD_REQUEST_BYTES) {
    return res.status(413).json({
      type: "invalid_data",
      message: "Upload payload exceeds 10MB maximum request limit.",
    });
  }

  // Presigned URL JSON check
  if (req.originalUrl?.includes("/presigned-urls")) {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const check = validateImageUploadFile({
      originalname: String(body.originalname || ""),
      mimetype: String(body.mime_type || ""),
      size: Number(body.size || 0),
    });
    if (!check.ok) {
      return res.status(400).json({ type: "invalid_data", message: check.error });
    }
    return next();
  }

  // Multipart files populated by multer (when present)
  const files = (req as any).files;
  if (Array.isArray(files) && files.length > 0) {
    if (files.length > 10) {
      return res.status(400).json({
        type: "invalid_data",
        message: "At most 10 files may be uploaded per request.",
      });
    }
    for (const file of files) {
      const check = validateImageUploadFile({
        originalname: file.originalname,
        mimetype: file.mimetype,
        size: file.size,
        buffer: file.buffer,
      });
      if (!check.ok) {
        return res.status(400).json({ type: "invalid_data", message: check.error });
      }
    }
  }

  return next();
}

export function validateMediaUrlsBodyMiddleware(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const candidates = [body.logo_url, body.hero_image_url, body.image_url, body.banner_image_url];
  for (const url of candidates) {
    const check = validateSafeMediaUrl(url);
    if (!check.ok) {
      return res.status(400).json({ type: "invalid_data", message: check.error });
    }
  }
  return next();
}
