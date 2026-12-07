"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { decimal, itemNutrition, labels, metrics, sourceName, sourceUrl, units, validPortion, type FoodItem, type Metric, type Nutrients } from "@/lib/nutrition";
import { portionPresets, scaleNutrients, scalePortion } from "@/lib/portions";
import { Dialog } from "./ui";

const toOverrideFields = (nutrients: Nutrients | null): Record<Metric, string> => ({
  kcal: nutrients ? String(decimal(nutrients.kcal)) : "",
  protein: nutrients ? String(decimal(nutrients.protein)) : "",
  carbs: nutrients ? String(decimal(nutrients.carbs)) : "",
  fat: nutrients ? String(decimal(nutrients.fat)) : "",
});

export function ItemEditor({ item, onSave, onClose, onReplace }: { item: FoodItem; onSave: (item: FoodItem) => void; onClose: () => void; onReplace: (item: FoodItem) => void }) {
  const [name, setName] = useState(item.name);
  const [grams, setGrams] = useState(item.grams != null && validPortion(item.grams) ? String(item.grams) : "");
  const [custom, setCustom] = useState(Boolean(item.override) || !item.food);
  const [overrideFields, setOverrideFields] = useState<Record<Metric, string>>(() => toOverrideFields(item.override));
  const parsedGrams = grams.trim() === "" ? null : Number(grams);
  const validGrams = validPortion(parsedGrams) ? parsedGrams : null;
  const calculated = itemNutrition({ ...item, grams: validGrams, override: null });
  const presets = portionPresets(item.food?.[1] || name || item.name);

  function applyPortion(nextGrams: number) {
    if (custom && validGrams) {
      const parsed = Object.fromEntries(metrics.map((key) => [key, Number(overrideFields[key])])) as Nutrients;
      if (metrics.every((key) => overrideFields[key].trim() !== "" && Number.isFinite(parsed[key]) && parsed[key] >= 0)) {
        setOverrideFields(toOverrideFields(scaleNutrients(parsed, nextGrams / validGrams)));
      }
    }
    setGrams(String(nextGrams));
  }

  return <Dialog title={item.name ? "Edit food" : "Add food"} onClose={onClose}>
    <form className="edit-form" onSubmit={(event) => {
      event.preventDefault();
      const cleanName = name.trim();
      if (!cleanName) {
        const input = event.currentTarget.elements.namedItem("name") as HTMLInputElement;
        input.setCustomValidity("Enter a food name.");
        input.reportValidity();
        return;
      }
      const override = custom
        ? Object.fromEntries(metrics.map((key) => [key, Number(overrideFields[key])])) as Nutrients
        : null;
      onSave({ ...item, name: cleanName, grams: validGrams, override, uncertain: false });
    }}>
      <label className="field"><span>Food name</span>
        <input name="name" required maxLength={90} value={name} onChange={(event) => { event.currentTarget.setCustomValidity(""); setName(event.target.value); }} placeholder="e.g. Greek yogurt" />
      </label>
      <label className="field"><span>Portion (g)</span>
        <input name="grams" type="number" inputMode="decimal" required min="0.1" max="5000" step="0.1" value={grams} onChange={(event) => setGrams(event.target.value)} placeholder="e.g. 150" />
      </label>
      <div className="portion-helpers" aria-label="Quick portions">
        <div className="portion-chips">
          {presets.map((preset) => <button key={preset.label} type="button"
            className={"portion-chip" + (validGrams === preset.grams ? " selected" : "")}
            onClick={() => applyPortion(preset.grams)}>
            {preset.label} · {preset.grams} g
          </button>)}
        </div>
        {validGrams && <div className="portion-scales" aria-label="Scale portion">
          {([["½×", 0.5], ["1.5×", 1.5], ["2×", 2]] as const).map(([label, factor]) => (
            <button key={label} type="button" className="portion-chip" onClick={() => applyPortion(scalePortion(validGrams, factor))}>{label}</button>
          ))}
        </div>}
      </div>
      {item.food && <div className="source-details"><span>Nutrition source</span>
        <a href={sourceUrl(item.food[0])} target="_blank" rel="noreferrer">{item.food[1]} · {sourceName(item.food)}</a></div>}
      <button type="button" className="button subtle left" onClick={() => onReplace({ ...item, name, grams: validGrams })}><Search size={17} aria-hidden="true" /> {item.food ? "Change USDA match" : "Find USDA match"}</button>
      {item.food && <label className="check-field"><input type="checkbox" checked={custom} onChange={(event) => {
        if (event.target.checked && metrics.every((key) => overrideFields[key] === "") && calculated) {
          setOverrideFields(toOverrideFields(calculated));
        }
        setCustom(event.target.checked);
      }} /> Enter nutrition for this portion</label>}
      {custom && <fieldset className="nutrition-fields"><legend>Nutrition for this portion</legend>
        {metrics.map((key) => <label className="field" key={key}><span>{labels[key]} ({units[key]})</span>
          <input name={key} inputMode="decimal" type="number" min="0" max={key === "kcal" ? 50000 : 5000} step="0.1"
            required value={overrideFields[key]}
            onChange={(event) => setOverrideFields((current) => ({ ...current, [key]: event.target.value }))} />
        </label>)}
      </fieldset>}
      {!custom && calculated && <p className="fine">{decimal(calculated.kcal)} kcal · {decimal(calculated.protein)} g protein · {decimal(calculated.carbs)} g carbs · {decimal(calculated.fat)} g fat</p>}
      <div className="dialog-actions"><button type="button" className="button secondary" onClick={onClose}>Cancel</button>
        <button type="submit" className="button primary">Save food</button></div>
    </form>
  </Dialog>;
}
