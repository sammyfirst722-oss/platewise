import { itemNutrition, type FoodItem, type Meal } from "./nutrition";

export type RecentFood = {
  key: string;
  item: FoodItem;
  count: number;
  lastTime: number;
};

export function recentFoods(meals: Meal[], limit = 5): RecentFood[] {
  const ordered = [...meals].sort((a, b) => b.time - a.time);
  const byKey = new Map<string, RecentFood>();
  for (const meal of ordered) {
    for (const item of meal.items) {
      if (!itemNutrition(item)) continue;
      const key = item.food ? "fdc:" + item.food[0] : "custom:" + item.name.trim().toLowerCase();
      const existing = byKey.get(key);
      if (existing) {
        existing.count++;
      } else {
        byKey.set(key, { key, item, count: 1, lastTime: meal.time });
      }
    }
  }
  return [...byKey.values()].slice(0, limit);
}

export function latestMealBefore(meals: Meal[], day: string): Meal | null {
  const prior = meals.filter((meal) => meal.day < day && meal.items.length > 0).sort((a, b) => b.time - a.time);
  return prior[0] ?? null;
}

export function cloneMealItems(items: FoodItem[]): FoodItem[] {
  return items.map((item) => ({
    ...item,
    id: crypto.randomUUID(),
    override: item.override ? { ...item.override } : null,
  }));
}
