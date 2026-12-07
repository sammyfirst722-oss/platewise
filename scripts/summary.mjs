import { readFileSync } from "node:fs";

const path = process.argv[2] ?? "data/benchmark-results.json";
const contents = readFileSync(path, "utf8").trim();
const cases = path.endsWith(".jsonl") ? contents.split(/\r?\n/).map(JSON.parse) : JSON.parse(contents);
const metrics = ["kcal", "protein", "carbs", "fat"];
const sum = (values) => values.reduce((a, b) => a + b, 0);
const round = (value) => Math.round(value * 100) / 100;
const covered = cases.filter((record) => record.predicted);
const complete = covered.filter((record) => record.complete);

function errors(records) {
  if (!records.length) return {};
  return Object.fromEntries(metrics.map((metric) => {
    const signed = records.map((record) => record.predicted[metric] - record.expected[metric]);
    const absolute = signed.map(Math.abs);
    const expected = records.map((record) => record.expected[metric]);
    return [metric, {
      mae: round(sum(absolute) / records.length),
      bias: round(sum(signed) / records.length),
      normalizedMaePct: sum(expected) > 0 ? round(100 * sum(absolute) / sum(expected)) : null,
    }];
  }));
}

const durations = cases.map((record) => record.elapsedMs).sort((a, b) => a - b);
const percentile = (p) => durations[Math.max(0, Math.ceil(durations.length * p) - 1)];
const near = complete.filter((record) => Math.abs(record.predicted.kcal - record.expected.kcal) <= 0.2 * record.expected.kcal);
console.log(JSON.stringify({
  count: cases.length,
  complete: complete.length,
  partial: covered.length - complete.length,
  absent: cases.length - covered.length,
  status: Object.fromEntries([...new Set(cases.map((record) => record.status))]
    .map((status) => [status, cases.filter((record) => record.status === status).length])),
  within20Percent: near.length,
  accuracyScore: round(100 * near.length / cases.length),
  elapsedMs: { median: percentile(0.5), p95: percentile(0.95), max: percentile(1) },
  completeError: errors(complete),
  allWithValuesError: errors(covered),
  highErrors: covered.map((record) => ({
    id: record.dish, expected: round(record.expected.kcal), predicted: round(record.predicted.kcal),
    complete: record.complete, foods: record.foods.map((food) => food.name),
    error: round(Math.abs(record.expected.kcal - record.predicted.kcal)),
  })).sort((a, b) => b.error - a.error).slice(0, 5),
}, null, 2));
