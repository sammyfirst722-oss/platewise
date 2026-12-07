import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { findFoods, indexFoods, matchFood } from "../lib/catalog";
import { dayKey, itemNutrition, shiftDay, totals, validPortion, type Food, type FoodItem } from "../lib/nutrition";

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
