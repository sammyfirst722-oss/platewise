export const metrics = ["kcal", "protein", "carbs", "fat"] as const;
export type Metric = (typeof metrics)[number];
export type Nutrients = Record<Metric, number>;
export type Food = [id: number, name: string, kcal: number, protein: number, carbs: number, fat: number, source: "sr" | "survey"];
export type FoodItem = {
  id: string;
  name: string;
  grams: number | null;
  food: Food | null;
  override: Nutrients | null;
  uncertain: boolean;
};
export type ScanStatus = "food" | "unclear" | "non_food";
export type ScanResult = { status: ScanStatus; items: FoodItem[] };
export type Meal = { id: string; day: string; time: number; kind: string; items: FoodItem[]; origin: "photo" | "manual" };
export type Goals = Record<Metric, number | null>;
export const noGoals: Goals = { kcal: null, protein: null, carbs: null, fat: null };
export const emptyNutrients: Nutrients = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
export const labels: Record<Metric, string> = { kcal: "Calories", protein: "Protein", carbs: "Carbs", fat: "Fat" };
export const units: Record<Metric, string> = { kcal: "kcal", protein: "g", carbs: "g", fat: "g" };

export const whole = (value: number) => Math.round(value).toLocaleString("en-US");
export const decimal = (value: number) => Math.round(value * 10) / 10;
export const mealKinds = ["Breakfast", "Lunch", "Dinner", "Snack"];
export const sourceUrl = (id: number) => "https://fdc.nal.usda.gov/food-details/" + id + "/nutrients";
export const sourceName = (food: Food) => food[6] === "sr" ? "USDA SR Legacy" : "USDA FNDDS";
export const validPortion = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value > 0 && value <= 5000;

export function dayKey(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

export function shiftDay(day: string, offset: number) {
  const date = new Date(day + "T12:00:00");
  date.setDate(date.getDate() + offset);
  return dayKey(date);
}

export function dayLabel(day: string, options: Intl.DateTimeFormatOptions = { weekday: "long", month: "short", day: "numeric" }) {
  return new Date(day + "T12:00:00").toLocaleDateString("en-US", options);
}

export function itemNutrition(item: FoodItem): Nutrients | null {
  if (!validPortion(item.grams)) return null;
  if (item.override) return item.override;
  if (!item.food) return null;
  const factor = item.grams / 100;
  const [, , kcal, protein, carbs, fat] = item.food;
  return { kcal: kcal * factor, protein: protein * factor, carbs: carbs * factor, fat: fat * factor };
}

export function totals(items: FoodItem[]): Nutrients {
  const total = { ...emptyNutrients };
  for (const item of items) {
    const values = itemNutrition(item);
    if (values) for (const metric of metrics) total[metric] += values[metric];
  }
  return total;
}

export function newItem(food: Food): FoodItem {
  return { id: crypto.randomUUID(), name: displayName(food[1]), grams: null, food, override: null, uncertain: false };
}

export function displayName(name: string) {
  return name.charAt(0).toUpperCase() + name.slice(1);
}
