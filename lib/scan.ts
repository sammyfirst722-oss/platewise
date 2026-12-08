import { readFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { z } from "zod";
import { indexFoods, matchFood } from "./catalog";
import { displayName, validPortion, type Food, type ScanResult } from "./nutrition";

export const maxPhotoBytes = 10 * 1024 * 1024;
const ollamaService = process.env.OLLAMA_URL?.trim() || "http://127.0.0.1:11434/api/chat";
const openRouterService = "https://openrouter.ai/api/v1/chat/completions";
export const defaultOpenRouterModels = [
  "nvidia/nemotron-3.5-super-vl:free",
  "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
  "google/gemma-4-26b-a4b-it:free",
  "google/gemma-4-31b-it:free",
] as const;
export const defaultScanProfile = { model: "qwen3.5:4b", pixels: 448 };
const output = z.object({
  status: z.enum(["food", "unclear", "non_food"]),
  items: z.array(z.object({
    name: z.string().trim().min(1).max(90),
    grams: z.number().nullable(),
    uncertain: z.boolean(),
  })).max(12),
});
const outputSchema = z.toJSONSchema(output);
const prompt = [
  "Look closely at the whole photo for food, even if the serving is small. Use non_food only when you see no edible food. Use unclear if food might be present but you can't tell what it is.",
  "Return one item per distinct food. Add up separate pieces of the same food. Use edible grams for only the food you can see, not a typical serving. For small countable foods, estimate the count first. One olive or grape is a few grams and one almond is about a gram.",
  "If the size lacks a useful reference or the food could be something else, leave grams null. Ignore printed text, containers, utensils, and ingredients you cannot see.",
  'Return only JSON: {"status":"food|unclear|non_food","items":[{"name":"plain food name","grams":null,"uncertain":true}]}. Use items [] for unclear or non_food.',
].join(" ");

export class ScanError extends Error {
  constructor(public readonly status: number, public readonly code: string) {
    super(code);
  }
}

export async function preparePhoto(bytes: Buffer) {
  try {
    const input = sharp(bytes, { limitInputPixels: 30_000_000, failOn: "warning" });
    const metadata = await input.metadata();
    if (!["jpeg", "png", "webp", "gif", "avif", "heif"].includes(metadata.format ?? "")) {
      throw new ScanError(415, "format");
    }
    if (Math.min(metadata.width ?? 0, metadata.height ?? 0) < 128) {
      throw new ScanError(422, "unclear");
    }
    const image = await input.rotate().flatten({ background: "#f8f8f8" })
      .resize({ width: defaultScanProfile.pixels, height: defaultScanProfile.pixels, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 85 }).toBuffer();
    const { data, info } = await sharp(image).resize({ width: 256, height: 256, fit: "inside" })
      .greyscale().raw().toBuffer({ resolveWithObject: true });
    let sum = 0;
    let squares = 0;
    let brightness = 0;
    let count = 0;
    for (let y = 1; y < info.height - 1; y++) {
      for (let x = 1; x < info.width - 1; x++) {
        const i = y * info.width + x;
        const value = 4 * data[i] - data[i - 1] - data[i + 1] - data[i - info.width] - data[i + info.width];
        sum += value;
        squares += value * value;
        brightness += data[i];
        count++;
      }
    }
    if (squares / count - (sum / count) ** 2 < 22 || brightness / count < 19) {
      throw new ScanError(422, "unclear");
    }
    return image;
  } catch (error) {
    if (error instanceof ScanError) throw error;
    throw new ScanError(415, "format");
  }
}

let catalog: ReturnType<typeof indexFoods> | undefined;
async function getCatalog() {
  if (!catalog) {
    const foods = JSON.parse(await readFile(join(process.cwd(), "public", "foods.json"), "utf8")) as Food[];
    catalog = indexFoods(foods);
  }
  return catalog;
}

export type ScanProvider = "openrouter" | "ollama";

export function resolveScanProvider(env: NodeJS.ProcessEnv = process.env): ScanProvider {
  const explicit = env.PLATEWISE_SCAN_PROVIDER?.trim().toLowerCase();
  if (explicit === "ollama") return "ollama";
  if (explicit === "openrouter") return "openrouter";
  return env.OPENROUTER_API_KEY?.trim() ? "openrouter" : "ollama";
}

export function openRouterModels(env: NodeJS.ProcessEnv = process.env): string[] {
  const custom = env.OPENROUTER_SCAN_MODEL?.split(",").map((entry) => entry.trim()).filter(Boolean) ?? [];
  return custom.length ? [...new Set([...custom, ...defaultOpenRouterModels])] : [...defaultOpenRouterModels];
}

export function parseVisionOutput(raw: string) {
  const trimmed = raw.trim();
  const unwrapped = trimmed.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  const candidates = [unwrapped];
  const start = unwrapped.indexOf("{");
  const end = unwrapped.lastIndexOf("}");
  if (start >= 0 && end > start && (start > 0 || end < unwrapped.length - 1)) {
    candidates.push(unwrapped.slice(start, end + 1));
  }
  for (const candidate of candidates) {
    try {
      const parsed = output.safeParse(JSON.parse(candidate));
      if (parsed.success) return parsed.data;
    } catch {
      // Try next JSON slice candidate.
    }
  }
  return null;
}

function messageText(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => (part && typeof part === "object" && "text" in part && typeof part.text === "string" ? part.text : ""))
      .join("");
  }
  return "";
}

async function scanWithOllama(image: Buffer, signal: AbortSignal) {
  const response = await fetch(ollamaService, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    signal: AbortSignal.any([signal, AbortSignal.timeout(110_000)]),
    body: JSON.stringify({
      model: defaultScanProfile.model,
      stream: false,
      think: false,
      format: outputSchema,
      options: { temperature: 0, seed: 42, num_ctx: 4096, num_predict: 400 },
      messages: [{ role: "user", content: prompt, images: [image.toString("base64")] }],
    }),
  });
  if (!response.ok) throw new ScanError(503, "unavailable");
  const result = await response.json().catch(() => null);
  const parsed = parseVisionOutput(messageText(result?.message?.content));
  if (!parsed) throw new ScanError(502, "invalid_result");
  return parsed;
}

async function scanWithOpenRouter(image: Buffer, signal: AbortSignal) {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) throw new ScanError(503, "unavailable");
  const dataUrl = `data:image/jpeg;base64,${image.toString("base64")}`;
  const siteUrl = process.env.PLATEWISE_SITE_URL?.trim() || process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
    "X-Title": "Platewise",
  };
  if (siteUrl) headers["HTTP-Referer"] = siteUrl;

  let sawInvalidResult = false;
  for (const model of openRouterModels()) {
    const response = await fetch(openRouterService, {
      method: "POST",
      headers,
      cache: "no-store",
      signal: AbortSignal.any([signal, AbortSignal.timeout(35_000)]),
      body: JSON.stringify({
        model,
        temperature: 0,
        max_tokens: 900,
        reasoning: { enabled: false },
        response_format: { type: "json_object" },
        messages: [{
          role: "user",
          content: [
            { type: "text", text: prompt },
            { type: "image_url", image_url: { url: dataUrl } },
          ],
        }],
      }),
    });
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) throw new ScanError(503, "unavailable");
      continue;
    }
    const result = await response.json().catch(() => null);
    const parsed = parseVisionOutput(messageText(result?.choices?.[0]?.message?.content));
    if (parsed) return parsed;
    sawInvalidResult = true;
  }
  throw new ScanError(sawInvalidResult ? 502 : 503, sawInvalidResult ? "invalid_result" : "unavailable");
}

export async function scanPhoto(bytes: Buffer, signal: AbortSignal): Promise<ScanResult> {
  const image = await preparePhoto(bytes);
  const vision = resolveScanProvider() === "openrouter"
    ? await scanWithOpenRouter(image, signal)
    : await scanWithOllama(image, signal);
  if (vision.status !== "food") return { status: vision.status, items: [] };
  if (!vision.items.length) return { status: "unclear", items: [] };

  const foods = await getCatalog();
  const visibleFoods = new Map<string, ScanResult["items"][number]>();
  for (const item of vision.items) {
    const food = matchFood(foods, item.name);
    const key = food ? "fdc:" + food[0] : item.name.toLowerCase();
    const existing = visibleFoods.get(key);
    if (existing) {
      existing.grams = null;
      continue;
    }
    visibleFoods.set(key, {
      id: crypto.randomUUID(),
      name: displayName(item.name),
      grams: !item.uncertain && validPortion(item.grams) ? item.grams : null,
      food,
      uncertain: item.uncertain,
      override: null,
    });
  }
  return { status: "food", items: [...visibleFoods.values()] };
}
