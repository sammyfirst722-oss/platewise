import type { Food } from "./nutrition";

const synonyms: Record<string, string> = {
  chickpeas: "garbanzo beans",
  cilantro: "coriander leaves",
  fries: "french fries",
  scallions: "spring onions",
  arugula: "arugula",
  edamame: "edamame",
  courgette: "zucchini",
  capsicum: "sweet pepper",
  garbanzo: "garbanzo",
  "cherry tomatoes": "tomatoes raw",
  "cherry tomato": "tomatoes raw",
  "grape tomatoes": "tomatoes raw",
  "grape tomato": "tomatoes raw",
  pizza: "pizza cheese",
  "pizza slice": "pizza cheese",
};

const ignored = new Set(["a", "and", "in", "of", "or", "the", "with"]);
const boilerplate = new Set(["ns", "as", "to", "type", "method", "cooking", "nfs", "regular", "enriched", "unenriched", "includes", "distribution", "program", "usda", "broiler", "fryer", "specified", "medium", "long", "short", "grain", "from"]);
const servingWords = new Set(["slice", "piece", "bowl", "cup", "serving", "wedge", "chunk", "strip", "plate"]);
const qualifiers = new Set([
  "dry", "dried", "dehydrated", "breaded", "fried", "frozen", "candied", "canned", "powder", "syrup",
  "infant", "baby", "babyfood", "commercial", "imitation", "uncooked", "undiluted", "flour", "recipe",
  "salad", "sandwich", "soup", "oil", "butter", "sauce", "dressing", "cake", "cookie", "topping",
  "juice", "spread", "substitute", "lowfat", "low", "fatfree", "reduced", "split", "pudding", "chip",
  "nectar", "meatless", "extender", "noodle", "tapenade", "leaf", "pickled", "roll", "curd", "drink",
  "milk", "mix", "gravy", "broth", "stock", "paste", "extract", "flavor", "flavored",
  "seasoning", "cracker", "pretzel", "cereal", "vegetarian", "vegan", "snack", "bar", "jerky",
  "bologna", "taco", "empanada", "curry", "bit", "tender", "deli", "prepackaged", "rendered",
  "feet", "neck", "gizzard", "giblet", "liver", "heart", "microwaved", "turkey", "fat", "free", "sliced",
  "coated", "breadstick", "hut", "stuffed", "dessert", "mexican", "stick", "restaurant", "fast",
]);
const normalize = (text: string) => text.normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const inflections: Record<string, string> = { tomatoes: "tomato", potatoes: "potato", leaves: "leaf", berries: "berry" };
const stem = (word: string) => {
  if (inflections[word]) return inflections[word];
  if (word.length > 4 && word.endsWith("ies")) return word.slice(0, -3) + "y";
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss") && !word.endsWith("us") && !word.endsWith("is") && word !== "nfs") {
    return word.slice(0, -1);
  }
  return word;
};
const tokens = (text: string) => text.split(" ").filter((word) => word && !ignored.has(word)).map(stem);
type Entry = { food: Food; name: string; stemmed: string; tokens: Set<string>; first: string };

export function indexFoods(foods: Food[]): Entry[] {
  return foods.map((food) => {
    const name = normalize(food[1]);
    const list = tokens(name);
    return { food, name, stemmed: list.join(" "), tokens: new Set(list), first: list[0] ?? "" };
  });
}

function rank(index: Entry[], input: string, strict: boolean) {
  const raw = normalize(input);
  const query = synonyms[raw] ?? raw;
  let words = [...new Set(tokens(query))];
  if (strict && words.length > 1) {
    const filtered = words.filter((word) => !servingWords.has(word));
    if (filtered.length) words = filtered;
  }
  if (!words.length) return [];
  const anchor = words.find((word) => !["cooked", "raw", "grilled", "baked", "roasted", "steamed", "sliced", "chopped", "whole", "white", "brown", "red", "green", "yellow"].includes(word)) ?? words[0];
  const wordSet = new Set(words);
  const stemmedQuery = words.join(" ");
  const queryHasCombo = /\b(and|with)\b/.test(raw);
  return index.flatMap((entry) => {
    let hits = 0;
    for (const word of words) if (entry.tokens.has(word)) hits++;
    const inverted = words.length > 1 && entry.first === words[words.length - 1] && hits === words.length;
    const phrase = (" " + entry.name + " ").includes(" " + query + " ")
      || (" " + entry.stemmed + " ").includes(" " + stemmedQuery + " ")
      || inverted
      || (!strict && words.length === 1 && entry.first === anchor);
    const piece = !strict && words.length === 1 && (" " + entry.name).includes(" " + query);
    if (strict && (hits !== words.length || !entry.tokens.has(anchor))) return [];
    if (!hits && !piece) return [];
    const extra = [...entry.tokens].filter((word) => !wordSet.has(word) && !boilerplate.has(word));
    const modifiers = extra.filter((word) => qualifiers.has(word)).length;
    const comboPenalty = !queryHasCombo && /\band\b/.test(entry.name) ? (strict ? 24 : 10) : 0;
    const served = entry.tokens.has("cooked") || entry.tokens.has("roasted") || entry.tokens.has("baked") || entry.tokens.has("boiled");
    const needsCooking = words.some((word) => ["rice", "chicken", "pasta", "bean", "lentil", "quinoa", "beef", "pork", "potato", "noodle", "bacon", "fish", "turkey"].includes(word));
    const score = hits * 24 + (phrase ? 20 : 0) + (entry.name === query || entry.stemmed === stemmedQuery ? 35 : 0)
      + (entry.first === anchor ? 11 : 0) + (piece ? 3 : 0)
      + (served && needsCooking ? 11 : 0) + (!needsCooking && entry.tokens.has("raw") && modifiers === 0 ? 13 : 0)
      - (needsCooking && entry.tokens.has("raw") && !wordSet.has("raw") ? 35 : 0)
      - extra.length * 2 - modifiers * (strict ? 28 : 13) - comboPenalty;
    return [{ food: entry.food, score, modifiers }];
  }).sort((a, b) => b.score - a.score);
}

export function findFoods(index: Entry[], query: string, limit = 8) {
  return rank(index, query, false).slice(0, limit).map(({ food }) => food);
}

export function matchFood(index: Entry[], query: string) {
  const best = rank(index, query, true)[0];
  if (!best || best.modifiers > 0) return null;
  return best.food;
}
