export interface UploadFileLike {
  originalname?: string;
  mimetype?: string;
  size?: number;
  buffer?: Buffer | Uint8Array;
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_CSV_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_CSV_ROWS = 2000;

const ALLOWED_IMAGE_EXT_MIME: Record<string, string[]> = {
  ".png": ["image/png"],
  ".jpg": ["image/jpeg", "image/jpg"],
  ".jpeg": ["image/jpeg", "image/jpg"],
  ".webp": ["image/webp"],
  ".gif": ["image/gif"],
  ".svg": ["image/svg+xml"],
};

export function hasPathTraversal(filename: string): boolean {
  if (!filename || typeof filename !== "string") return true;
  if (filename.includes("\0")) return true;
  if (filename.includes("..")) return true;
  if (filename.includes("/") || filename.includes("\\")) return true;
  return false;
}

export function extractSafeExtension(filename: string): string {
  const lower = filename.trim().toLowerCase();
  const idx = lower.lastIndexOf(".");
  return idx >= 0 ? lower.slice(idx) : "";
}

function matchesMagicBytes(ext: string, buf: Buffer | Uint8Array): boolean {
  if (!buf || buf.length < 4) return false;
  if (ext === ".png") {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (ext === ".jpg" || ext === ".jpeg") {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (ext === ".gif") {
    return (
      buf[0] === 0x47 &&
      buf[1] === 0x49 &&
      buf[2] === 0x46 &&
      buf[3] === 0x38
    );
  }
  if (ext === ".webp") {
    if (buf.length < 12) return false;
    return (
      buf[0] === 0x52 &&
      buf[1] === 0x49 &&
      buf[2] === 0x46 &&
      buf[3] === 0x46 &&
      buf[8] === 0x57 &&
      buf[9] === 0x45 &&
      buf[10] === 0x42 &&
      buf[11] === 0x50
    );
  }
  if (ext === ".svg") {
    const text = Buffer.from(buf).toString("utf8");
    if (!/<svg[\s>]/i.test(text)) return false;
    if (/<script\b|javascript:|on\w+\s*=|<foreignObject/i.test(text)) {
      return false;
    }
    return true;
  }
  return false;
}

export function validateImageUploadFile(
  file: UploadFileLike
): { ok: true } | { ok: false; error: string } {
  const name = String(file?.originalname || "").trim();
  if (!name || hasPathTraversal(name)) {
    return {
      ok: false,
      error: "Invalid filename: path separators and traversal sequences are forbidden.",
    };
  }

  const ext = extractSafeExtension(name);
  const allowedMimes = ALLOWED_IMAGE_EXT_MIME[ext];
  if (!allowedMimes) {
    return {
      ok: false,
      error: `Unsupported file extension '${ext || "none"}'. Only PNG, JPG, WEBP, GIF, and sanitized SVG images are allowed.`,
    };
  }

  const mime = String(file?.mimetype || "").trim().toLowerCase();
  if (!allowedMimes.includes(mime)) {
    return {
      ok: false,
      error: `Invalid MIME type '${mime}' for extension '${ext}'.`,
    };
  }

  const byteLen = Number(file?.size ?? file?.buffer?.length ?? 0);
  if (!Number.isFinite(byteLen) || byteLen <= 0) {
    return { ok: false, error: "Uploaded file is empty." };
  }
  if (byteLen > MAX_IMAGE_BYTES) {
    return {
      ok: false,
      error: `Uploaded file exceeds maximum allowed size (${MAX_IMAGE_BYTES / (1024 * 1024)}MB).`,
    };
  }

  if (file?.buffer && file.buffer.length > 0 && !matchesMagicBytes(ext, file.buffer)) {
    return {
      ok: false,
      error: `File signature or content does not match '${ext}' image format or contains unsafe SVG script content.`,
    };
  }

  return { ok: true };
}

export function validateSafeMediaUrl(
  raw: unknown
): { ok: true } | { ok: false; error: string } {
  if (raw === null || raw === undefined || raw === "") return { ok: true };
  if (typeof raw !== "string") {
    return { ok: false, error: "Image URL must be a string." };
  }
  const url = raw.trim();
  if (!url) return { ok: true };
  if (url.length > 2048 || url.includes("\0") || url.includes("..")) {
    return { ok: false, error: "Image URL is malformed or contains traversal." };
  }
  if (/^(javascript|vbscript|data):/i.test(url)) {
    return { ok: false, error: "Unsafe URL scheme is not allowed for media URLs." };
  }
  if (
    url.startsWith("/") ||
    /^https?:\/\//i.test(url)
  ) {
    return { ok: true };
  }
  return {
    ok: false,
    error: "Media URL must be a root-relative path ('/...') or http(s) URL.",
  };
}

export function validateCsvUploadPayload(
  csv: unknown
): { ok: true } | { ok: false; error: string } {
  if (typeof csv !== "string" || !csv.trim()) {
    return { ok: false, error: "CSV payload must be a non-empty string." };
  }
  if (csv.includes("\0")) {
    return { ok: false, error: "CSV payload contains invalid null bytes." };
  }
  if (Buffer.byteLength(csv, "utf8") > MAX_CSV_BYTES) {
    return { ok: false, error: "CSV payload exceeds 2MB maximum limit." };
  }
  const lines = csv.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length > MAX_CSV_ROWS + 1) {
    return {
      ok: false,
      error: `CSV exceeds maximum of ${MAX_CSV_ROWS} data rows per import.`,
    };
  }
  return { ok: true };
}
