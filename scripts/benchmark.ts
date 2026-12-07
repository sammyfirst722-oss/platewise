import { appendFile, readFile, writeFile } from "node:fs/promises";
import { performance } from "node:perf_hooks";
import { POST } from "../app/api/scan/route";
import { defaultScanProfile } from "../lib/scan";
import { itemNutrition, totals, type Nutrients, type ScanResult } from "../lib/nutrition";

type Fixture = Nutrients & { id: string; mass: number; count: number };
type Case = { dish: string; elapsedMs: number; status: string; complete: boolean; expected: Nutrients; predicted: Nutrients | null; foods: ScanResult["items"] };
const split = process.argv.includes("--pilot") ? "train" : "test";
const limitIndex = process.argv.indexOf("--limit");
const limit = limitIndex >= 0 ? Number(process.argv[limitIndex + 1]) : undefined;

async function predict(bytes: Buffer): Promise<ScanResult | { code: string }> {
  const body = new Uint8Array(bytes);
  const response = await POST(new Request("http://127.0.0.1:3000/api/scan", { method: "POST", headers: { "Content-Type": "image/png" }, body }));
  return response.json();
}

async function main() {
  const fixtures: Fixture[] = JSON.parse(await readFile("data/nutrition5k-" + split + ".json", "utf8"));
  const cases: Case[] = [];
  const target = ".local/benchmark-" + split + "-current.jsonl";
  console.log(defaultScanProfile.model, defaultScanProfile.pixels + "px", split, fixtures.slice(0, limit).length + " plates");
  await writeFile(target, "");
  for (const fixture of fixtures.slice(0, limit)) {
    const bytes = await readFile(".local/" + split + "/" + fixture.id + ".png");
    const started = performance.now();
    const result = await predict(bytes);
    const elapsedMs = Math.round(performance.now() - started);
    const foods = "items" in result ? result.items : [];
    const complete = foods.length > 0 && foods.every((item) => !item.uncertain && itemNutrition(item));
    const hasValues = foods.some((item) => itemNutrition(item));
    const { kcal, protein, carbs, fat } = fixture;
    const record = { dish: fixture.id, elapsedMs, status: "status" in result ? result.status : result.code, complete,
      expected: { kcal, protein, carbs, fat }, predicted: hasValues ? totals(foods) : null, foods };
    cases.push(record);
    await appendFile(target, JSON.stringify(record) + "\n");
    console.log(fixture.id, record.status, elapsedMs + "ms", Math.round(kcal) + " kcal expected",
      record.predicted ? Math.round(record.predicted.kcal) + " kcal " + (complete ? "complete" : "partial") : "no estimate",
      foods.map((item) => item.name + ":" + (item.grams ?? "?") + "g").join(", "));
  }
  if (split === "test" && limit === undefined) {
    await writeFile(".local/benchmark-results.json", JSON.stringify(cases, null, 2) + "\n");
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
