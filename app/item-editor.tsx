"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { decimal, itemNutrition, labels, metrics, sourceName, sourceUrl, units, type FoodItem, type Nutrients } from "@/lib/nutrition";
import { Dialog } from "./ui";

export function ItemEditor({ item, onSave, onClose, onReplace }: { item: FoodItem; onSave: (item: FoodItem) => void; onClose: () => void; onReplace: (item: FoodItem) => void }) {
  const [name, setName] = useState(item.name);
  const [grams, setGrams] = useState(item.grams?.toString() ?? "");
  const [custom, setCustom] = useState(Boolean(item.override) || !item.food);
  const [overrides, setOverrides] = useState(item.override);
  const selectedGrams = grams === "" ? null : Number(grams);
  const calculated = itemNutrition({ ...item, grams: selectedGrams, override: null });
  return <Dialog title={item.name ? "Edit food" : "Add food"} onClose={onClose}>
    <form className="edit-form" onSubmit={(event) => {
      event.preventDefault();
      const values = new FormData(event.currentTarget);
      const cleanName = name.trim();
      if (!cleanName) {
        const input = event.currentTarget.elements.namedItem("name") as HTMLInputElement;
        input.setCustomValidity("Enter a food name.");
        input.reportValidity();
        return;
      }
      const override = custom
        ? Object.fromEntries(metrics.map((key) => [key, Number(values.get(key))])) as Nutrients
        : null;
      onSave({ ...item, name: cleanName, grams: selectedGrams, override, uncertain: false });
    }}>
      <label className="field"><span>Food name</span>
        <input name="name" required maxLength={90} value={name} onChange={(event) => { event.currentTarget.setCustomValidity(""); setName(event.target.value); }} placeholder="e.g. Greek yogurt" />
      </label>
      <label className="field"><span>Portion (g)</span>
        <input name="grams" type="number" inputMode="decimal" required min="0.1" max="5000" step="0.1" value={grams} onChange={(event) => setGrams(event.target.value)} placeholder="e.g. 150" />
      </label>
      {item.food && <div className="source-details"><span>Nutrition source</span>
        <a href={sourceUrl(item.food[0])} target="_blank" rel="noreferrer">{item.food[1]} · {sourceName(item.food)}</a></div>}
      <button type="button" className="button subtle left" onClick={() => onReplace({ ...item, name, grams: selectedGrams })}><Search size={17} aria-hidden="true" /> {item.food ? "Change USDA match" : "Find USDA match"}</button>
      {item.food && <label className="check-field"><input type="checkbox" checked={custom} onChange={(event) => {
        if (event.target.checked && !overrides && calculated) setOverrides(calculated);
        setCustom(event.target.checked);
      }} /> Enter nutrition for this portion</label>}
      {custom && <fieldset className="nutrition-fields"><legend>Nutrition for this portion</legend>
        {metrics.map((key) => <label className="field" key={key}><span>{labels[key]} ({units[key]})</span>
          <input name={key} inputMode="decimal" type="number" min="0" max={key === "kcal" ? 50000 : 5000} step="0.1"
            required defaultValue={overrides ? decimal(overrides[key]) : undefined} />
        </label>)}
      </fieldset>}
      {!custom && calculated && <p className="fine">{decimal(calculated.kcal)} kcal · {decimal(calculated.protein)} g protein · {decimal(calculated.carbs)} g carbs · {decimal(calculated.fat)} g fat</p>}
      <div className="dialog-actions"><button type="button" className="button secondary" onClick={onClose}>Cancel</button>
        <button type="submit" className="button primary">Save food</button></div>
    </form>
  </Dialog>;
}
