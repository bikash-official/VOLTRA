import assert from "node:assert/strict";
import test from "node:test";
import {
  hasPathTraversal,
  validateCsvUploadPayload,
  validateImageUploadFile,
  validateSafeMediaUrl,
} from "../../../../backend/src/utils/upload-security";

test("C5: Upload validation blocks path traversal, disguised executables, scriptable SVGs, and oversized files", () => {
  assert.equal(hasPathTraversal("../evil.png"), true);
  assert.equal(hasPathTraversal("folder/logo.png"), true);
  assert.equal(hasPathTraversal("brand-logo.png"), false);

  const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.equal(
    validateImageUploadFile({
      originalname: "logo.png",
      mimetype: "image/png",
      size: validPng.length,
      buffer: validPng,
    }).ok,
    true
  );

  // Disguised HTML pretending to be PNG
  assert.equal(
    validateImageUploadFile({
      originalname: "evil.png",
      mimetype: "image/png",
      size: 20,
      buffer: Buffer.from("<html><script>alert(1)</script></html>"),
    }).ok,
    false
  );

  // Scriptable SVG rejected
  assert.equal(
    validateImageUploadFile({
      originalname: "icon.svg",
      mimetype: "image/svg+xml",
      size: 64,
      buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
    }).ok,
    false
  );

  // Oversized image (>5MB) rejected
  assert.equal(
    validateImageUploadFile({
      originalname: "huge.png",
      mimetype: "image/png",
      size: 6 * 1024 * 1024,
      buffer: validPng,
    }).ok,
    false
  );

  // Unsafe javascript:/data: URL rejected
  assert.equal(validateSafeMediaUrl("javascript:alert(1)").ok, false);
  assert.equal(validateSafeMediaUrl("data:text/html,<script>1</script>").ok, false);
  assert.equal(validateSafeMediaUrl("https://images.unsplash.com/photo-123").ok, true);

  // CSV null-byte rejected
  assert.equal(validateCsvUploadPayload("a,b\n1,\0bad").ok, false);
});
