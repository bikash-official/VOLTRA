import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MedusaError } from "@medusajs/framework/utils";
import { uploadFilesWorkflow } from "@medusajs/medusa/core-flows";
import { validateImageUploadFile } from "../../../utils/upload-security";

export const POST = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const input = (req as any).files as Array<{
    originalname: string;
    mimetype: string;
    size: number;
    buffer: Buffer;
  }>;

  if (!input?.length) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "No files were uploaded."
    );
  }

  if (input.length > 10) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "At most 10 files may be uploaded per request."
    );
  }

  const sanitizedFiles = input.map((f) => {
    const check = validateImageUploadFile({
      originalname: f.originalname,
      mimetype: f.mimetype,
      size: f.size,
      buffer: f.buffer,
    });
    if (!check.ok) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, check.error);
    }
    const cleanName = f.originalname.trim().replace(/[^a-zA-Z0-9._-]/g, "_");
    return {
      filename: cleanName,
      mimeType: f.mimetype,
      content: f.buffer.toString("base64"),
      access: "public" as const,
    };
  });

  const { result } = await uploadFilesWorkflow(req.scope).run({
    input: {
      files: sanitizedFiles,
    },
  });

  res.status(200).json({ files: result });
};
