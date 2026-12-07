import { metrics, validPortion, type Nutrients } from "./nutrition";

export type PortionPreset = { label: string; grams: number };

const roundPortion = (value: number) => Math.max(0.1, Math.min(5000, Math.round(value * 10) / 10));

export function scalePortion(grams: number, factor: number): number {
  return roundPortion(grams * factor);
}

export function scaleNutrients(nutrients: Nutrients, factor: number): Nutrients {
  return Object.fromEntries(
    metrics.map((key) => [key, Math.round(nutrients[key] * factor * 10) / 10]),
  ) as Nutrients;
}

export function portionPresets(name: string): PortionPreset[] {
  const lower = name.toLowerCase();
  if (/\bbacon\b/.test(lower)) {
    return [{ label: "2 slices", grams: 16 }, { label: "3 slices", grams: 24 }, { label: "4 slices", grams: 32 }];
  }
  if (/\beggs?\b/.test(lower) && !/\b(eggplant|noodles?)\b/.test(lower)) {
    return [{ label: "1 egg", grams: 50 }, { label: "2 eggs", grams: 100 }, { label: "3 eggs", grams: 150 }];
  }
  if (/\b(oil|butter|margarine|mayo|mayonnaise|dressing|syrup|honey|peanut butter|almond butter|jam|cream cheese|hummus|tapenade)s?\b/.test(lower)) {
    return [{ label: "1 tsp", grams: 5 }, { label: "1 tbsp", grams: 14 }, { label: "2 tbsp", grams: 28 }];
  }
  if (/\b(almonds?|walnuts?|pecans?|cashews?|peanuts?|pistachios?|hazelnuts?|chestnuts?|chia|flax|sunflower|pumpkin seeds?|nuts?)\b/.test(lower)) {
    return [{ label: "1 tbsp", grams: 10 }, { label: "1 oz", grams: 28 }, { label: "1/2 cup", grams: 70 }];
  }
  if (/\bpizzas?\b/.test(lower)) {
    return [{ label: "1 slice", grams: 120 }, { label: "2 slices", grams: 240 }, { label: "3 slices", grams: 360 }];
  }
  if (/\b(bread|toast|bagels?|tortillas?|roti|chappatti|naan|pita|english muffins?|buns?)\b/.test(lower)) {
    return [{ label: "1 slice", grams: 28 }, { label: "2 slices", grams: 56 }, { label: "1 roll", grams: 55 }];
  }
  if (/\b(cheese|cheddar|mozzarella|feta|parmesan|swiss|fontina|brie|gouda)s?\b/.test(lower)) {
    return [{ label: "1 oz", grams: 28 }, { label: "1/4 cup", grams: 30 }, { label: "2 oz", grams: 56 }];
  }
  if (/\b(rice|pasta|spaghetti|noodles?|quinoa|oatmeal|oats|couscous|lentils?|chickpeas?|garbanzos?|black beans?|kidney beans?|pinto beans?)\b/.test(lower)) {
    return [{ label: "1/2 cup", grams: 85 }, { label: "1 cup", grams: 170 }, { label: "1.5 cups", grams: 255 }];
  }
  if (/\b(spinach|arugula|lettuce|kale|salad greens|mixed greens|cabbage)\b/.test(lower)) {
    return [{ label: "1 cup", grams: 30 }, { label: "2 cups", grams: 60 }, { label: "Bowl", grams: 100 }];
  }
  if (/\b(berr(?:y|ies)|blueberr(?:y|ies)|strawberr(?:y|ies)|raspberr(?:y|ies)|blackberr(?:y|ies)|grapes?|olives?|cherry tomato(?:es)?|raisins?)\b/.test(lower)) {
    return [{ label: "1/4 cup", grams: 35 }, { label: "1/2 cup", grams: 75 }, { label: "1 cup", grams: 150 }];
  }
  if (/\b(apples?|bananas?|oranges?|pears?|peaches?|plums?|mangos?|mangoes|avocados?|kiwis?|cantaloupe|melon|pineapple|grapefruit)\b/.test(lower)) {
    return [{ label: "Small", grams: 100 }, { label: "Medium", grams: 150 }, { label: "Large", grams: 200 }];
  }
  if (/\b(broccoli|carrots?|tomato(?:es)?|peppers?|cucumbers?|zucchini|asparagus|brussels|cauliflower|green beans?|snap beans?|eggplant|corn|onions?|mushrooms?|potato(?:es)?)\b/.test(lower)) {
    return [{ label: "1/2 cup", grams: 75 }, { label: "1 cup", grams: 130 }, { label: "Large", grams: 200 }];
  }
  if (/\b(chicken|beef|pork|steak|turkey|salmon|fish|tuna|shrimp|tofu|tempeh|lamb|duck|meat|sausage|ham)\b/.test(lower)) {
    return [{ label: "3 oz", grams: 85 }, { label: "4 oz", grams: 113 }, { label: "6 oz", grams: 170 }];
  }
  if (/\b(milk|yogurt|kefir|smoothies?|juices?|coffee|latte)\b/.test(lower)) {
    return [{ label: "1/2 cup", grams: 120 }, { label: "1 cup", grams: 245 }, { label: "12 oz", grams: 360 }];
  }
  return [{ label: "Small", grams: 50 }, { label: "Standard", grams: 100 }, { label: "Large", grams: 150 }];
}

export function isValidScaleTarget(grams: number | null): grams is number {
  return validPortion(grams);
}
