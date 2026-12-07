import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { findFoods, indexFoods, matchFood } from "../lib/catalog";
import { dayKey, itemNutrition, shiftDay, totals, validPortion, type Food, type FoodItem, type Meal } from "../lib/nutrition";
import { portionPresets, scaleNutrients, scalePortion } from "../lib/portions";
import { cloneMealItems, latestMealBefore, recentFoods } from "../lib/recent";

const apple: Food = [171688, "Apples, raw, with skin", 52, 0.26, 13.81, 0.17, "sr"];
const row: FoodItem = { id: "apple", name: "Apple", grams: 150, food: apple, override: null, uncertain: false };
const catalog = JSON.parse(readFileSync("public/foods.json", "utf8")) as Food[];
const index = indexFoods(catalog);

test("USDA nutrition scales by edible grams and totals use unrounded values", () => {
  assert.equal(itemNutrition(row)?.kcal, 78);
  assert.equal(totals([row, row]).kcal, 156);
  assert.equal(totals([row, row]).carbs, 13.81 * 3);
});

test("unresolved portions or matches do not produce nutrition", () => {
  assert.equal(itemNutrition({ ...row, grams: null }), null);
  assert.equal(itemNutrition({ ...row, food: null }), null);
  for (const value of [null, 0, -1, Infinity, NaN, "100", 6000]) assert.equal(validPortion(value), false);
});

test("label values are used for the stated portion", () => {
  const override = { kcal: 123, protein: 1, carbs: 29, fat: 0 };
  assert.deepEqual(itemNutrition({ ...row, food: null, override }), override);
});

test("catalog contains unique USDA source records with four real nonnegative nutrients", () => {
  assert.equal(new Set(catalog.map((food) => food[0])).size, catalog.length);
  assert.ok(catalog.length > 13000);
  assert.ok(catalog.every((food) => food.slice(2, 6).every((x) => typeof x === "number" && Number.isFinite(x) && x >= 0)));
});

test("search accepts prefixes and automated matching requires the food words", () => {
  assert.match(findFoods(index, "banan")[0][1].toLowerCase(), /banana/);
  const bananas = findFoods(index, "banana");
  assert.match(bananas[0][1], /^bananas?, raw/i);
  assert.match(bananas[1][1], /^bananas?, raw/i);
  assert.match(matchFood(index, "brown rice")?.[1].toLowerCase() ?? "", /rice/);
  assert.equal(matchFood(index, "unidentifiable alien soup"), null);
  assert.deepEqual(findFoods(index, "zzqzzq"), []);
});

test("date navigation uses local days across year and leap boundaries", () => {
  assert.equal(dayKey(new Date(2026, 11, 7, 23, 55)), "2026-12-07");
  assert.equal(shiftDay("2026-12-31", 1), "2027-01-01");
  assert.equal(shiftDay("2024-03-01", -1), "2024-02-29");
});

test("catalog matching handles inflections, FNDDS plain foods, and non-plain qualifiers", () => {
  assert.match(matchFood(index, "Tomato")?.[1] ?? "", /^Tomatoes, raw$/);
  assert.match(matchFood(index, "Olive")?.[1] ?? "", /^Olives, NFS$/);
  assert.match(matchFood(index, "Almond")?.[1] ?? "", /^Almonds, NFS$/);
  assert.match(matchFood(index, "Grape")?.[1] ?? "", /^Grapes, raw$/);
  assert.match(matchFood(index, "Rice")?.[1] ?? "", /^Rice, cooked/);
  assert.match(matchFood(index, "Bacon")?.[1] ?? "", /^Bacon,/);
  assert.doesNotMatch(matchFood(index, "Bacon")?.[1] ?? "", /meatless/i);
  assert.match(matchFood(index, "Asparagus")?.[1] ?? "", /^Asparagus, raw$/);
  assert.match(matchFood(index, "Strawberries")?.[1] ?? "", /^Strawberries, raw$/);
});

test("portion presets and scaling respect food categories and safe bounds", () => {
  assert.equal(portionPresets("Eggs, scrambled")[0].grams, 50);
  assert.equal(portionPresets("Bananas, raw")[1].grams, 150);
  assert.equal(portionPresets("Olive oil")[1].grams, 14);
  assert.equal(portionPresets("Pizza, cheese")[0].grams, 120);
  assert.equal(scalePortion(125, 2), 250);
  assert.equal(scalePortion(4000, 2), 5000);
  assert.deepEqual(scaleNutrients({ kcal: 100, protein: 10, carbs: 12, fat: 3 }, 1.5), {
    kcal: 150, protein: 15, carbs: 18, fat: 4.5,
  });
});

test("recent foods deduplicate newest portions and clone meal items cleanly", () => {
  const older: Meal = { id: "m1", day: "2026-12-05", time: 1000, kind: "Breakfast", origin: "manual", items: [row] };
  const newerRow: FoodItem = { ...row, id: "apple-2", grams: 180 };
  const newer: Meal = { id: "m2", day: "2026-12-06", time: 2000, kind: "Snack", origin: "manual", items: [newerRow] };
  const recent = recentFoods([older, newer]);
  assert.equal(recent.length, 1);
  assert.equal(recent[0].item.grams, 180);
  assert.equal(recent[0].count, 2);
  assert.equal(latestMealBefore([older, newer], "2026-12-07")?.id, "m2");
  const cloned = cloneMealItems(newer.items);
  assert.notEqual(cloned[0].id, newer.items[0].id);
  assert.equal(cloned[0].grams, 180);
});
