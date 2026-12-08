import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { POST } from "../app/api/scan/route";
import {
  defaultOpenRouterModels,
  maxPhotoBytes,
  openRouterModels,
  parseVisionOutput,
  preparePhoto,
  resolveScanProvider,
  ScanError,
} from "../lib/scan";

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

test("resolveScanProvider prefers OpenRouter when configured unless overridden", () => {
  assert.equal(resolveScanProvider({ NODE_ENV: "production" }), "ollama");
  assert.equal(resolveScanProvider({ NODE_ENV: "production", OPENROUTER_API_KEY: "or-test-key" }), "openrouter");
  assert.equal(resolveScanProvider({ NODE_ENV: "production", OPENROUTER_API_KEY: "or-test-key", PLATEWISE_SCAN_PROVIDER: "ollama" }), "ollama");
});

test("openRouterModels puts custom models ahead of verified free fallbacks", () => {
  assert.deepEqual(openRouterModels({ NODE_ENV: "test" }), [...defaultOpenRouterModels]);
  assert.deepEqual(
    openRouterModels({ NODE_ENV: "test", OPENROUTER_SCAN_MODEL: "google/gemma-4-31b-it:free, nvidia/nemotron-3.5-super-vl:free" }),
    [
      "google/gemma-4-31b-it:free",
      "nvidia/nemotron-3.5-super-vl:free",
      "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
      "google/gemma-4-26b-a4b-it:free",
    ],
  );
});

test("parseVisionOutput handles clean JSON, fenced JSON, and invalid payloads", () => {
  const clean = parseVisionOutput('{"status":"food","items":[{"name":"salmon","grams":120,"uncertain":false}]}');
  assert.equal(clean?.status, "food");
  assert.equal(clean?.items[0]?.name, "salmon");

  const fenced = parseVisionOutput('Here is the result:\n```json\n{"status":"non_food","items":[]}\n```');
  assert.deepEqual(fenced, { status: "non_food", items: [] });

  assert.equal(parseVisionOutput('{"status":"maybe","items":[]}'), null);
  assert.equal(parseVisionOutput("not json"), null);
});
