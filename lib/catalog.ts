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
};

const ignored = new Set(["a", "and", "in", "of", "or", "the", "with"]);
const qualifiers = new Set(["dry", "dried", "dehydrated", "breaded", "fried", "frozen", "candied", "canned", "powder", "syrup", "infant", "baby", "commercial", "imitation", "uncooked", "undiluted", "flour", "recipe", "salad", "sandwich", "soup", "oil", "butter", "sauce", "dressing", "cake", "cookie", "topping", "juice", "spread", "substitute", "lowfat", "low", "fatfree", "reduced", "split", "pudding", "chip", "nectar"]);
const normalize = (text: string) => text.normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const inflections: Record<string, string> = { tomatoes: "tomato", potatoes: "potato", leaves: "leaf" };
const tokens = (text: string) => text.split(" ").filter((word) => word && !ignored.has(word)).map((word) =>
  inflections[word] ?? (word.length > 3 && word.endsWith("s") && !word.endsWith("ss") && word !== "nfs" ? word.slice(0, -1) : word));
type Entry = { food: Food; name: string; tokens: Set<string>; first: string };

export function indexFoods(foods: Food[]): Entry[] {
  return foods.map((food) => {
    const name = normalize(food[1]);
    return { food, name, tokens: new Set(tokens(name)), first: tokens(name)[0] };
  });
}

function rank(index: Entry[], input: string, strict: boolean) {
  const raw = normalize(input);
  const query = synonyms[raw] ?? raw;
  const words = [...new Set(tokens(query))];
  if (!words.length) return [];
  const anchor = words.find((word) => !["cooked", "raw", "grilled", "baked", "roasted", "steamed", "sliced", "chopped", "whole", "white", "brown", "red", "green", "yellow"].includes(word)) ?? words[0];
  const wordSet = new Set(words);
  return index.flatMap((entry) => {
    let hits = 0;
    for (const word of words) if (entry.tokens.has(word)) hits++;
    const phrase = (" " + entry.name + " ").includes(" " + query + " ") || (!strict && words.length === 1 && entry.first === anchor);
    const piece = !strict && words.length === 1 && (" " + entry.name).includes(" " + query);
    if (strict && (hits !== words.length || !entry.tokens.has(anchor))) return [];
    if (!hits && !piece) return [];
    const extra = [...entry.tokens].filter((word) => !wordSet.has(word));
    const modifiers = extra.filter((word) => qualifiers.has(word)).length;
    const served = entry.tokens.has("cooked") || entry.tokens.has("roasted");
    const needsCooking = words.some((word) => ["rice", "chicken", "pasta", "bean", "lentil", "quinoa", "beef", "pork", "potato", "noodle"].includes(word));
    const score = hits * 24 + (phrase ? 20 : 0) + (entry.name === query ? 35 : 0)
      + (entry.first === anchor ? 11 : 0) + (piece ? 3 : 0)
      + (served && needsCooking ? 11 : 0) + (!needsCooking && entry.tokens.has("raw") && modifiers === 0 ? 13 : 0)
      - (needsCooking && entry.tokens.has("raw") && !wordSet.has("raw") ? 35 : 0)
      - extra.length * 2 - modifiers * (strict ? 28 : 13);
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
