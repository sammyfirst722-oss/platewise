import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { POST } from "../app/api/scan/route";
import { preparePhoto, ScanError, maxPhotoBytes } from "../lib/scan";

test("a flat or blurry photo produces no nutrient values", async () => {
  const flat = await sharp({ create: { width: 260, height: 260, channels: 3, background: "#bbb" } }).png().toBuffer();
  const blurred = await sharp("public/meal-photo.webp").resize({ width: 640 }).blur(26).png().toBuffer();
  for (const photo of [flat, blurred]) {
    await assert.rejects(preparePhoto(photo), (error) => error instanceof ScanError && error.code === "unclear");
  }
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

test("same-origin browser scans use the request host even when Next uses an internal URL", async () => {
  const response = await POST(new Request("http://localhost:3068/api/scan", {
    method: "POST", body: "x",
    headers: { "Content-Type": "image/png", Host: "127.0.0.1:3068", Origin: "http://127.0.0.1:3068" },
  }));
  assert.equal(response.status, 415);
  assert.deepEqual(await response.json(), { code: "format" });
});
