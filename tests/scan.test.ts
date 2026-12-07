import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { POST } from "../app/api/scan/route";
import { preparePhoto, ScanError, maxPhotoBytes } from "../lib/scan";

test("a flat or blurry photo produces no nutrient values", async () => {
  const bytes = await sharp({ create: { width: 260, height: 260, channels: 3, background: "#bbb" } }).png().toBuffer();
  await assert.rejects(preparePhoto(bytes), (error) => error instanceof ScanError && error.code === "unclear");
});

test("invalid data and oversized requests are rejected before AI inference", async () => {
  await assert.rejects(preparePhoto(Buffer.from("not a photo")), (error) => error instanceof ScanError && error.code === "format");
  const response = await POST(new Request("http://127.0.0.1:3000/api/scan", {
    method: "POST", body: "x", headers: { "Content-Type": "image/png", "Content-Length": String(maxPhotoBytes + 1) },
  }));
  assert.equal(response.status, 413);
});

test("cross-origin scans are rejected", async () => {
  const response = await POST(new Request("http://127.0.0.1:3000/api/scan", {
    method: "POST", body: "x", headers: { "Content-Type": "image/png", Origin: "https://example.org" },
  }));
  assert.equal(response.status, 403);
});
