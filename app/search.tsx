"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, History, Search as SearchIcon } from "lucide-react";
import { findFoods, indexFoods } from "@/lib/catalog";
import { itemNutrition, sourceName, whole, type Food, type FoodItem } from "@/lib/nutrition";
import type { RecentFood } from "@/lib/recent";
import { Notice } from "./ui";

let catalog: Promise<Food[]> | undefined;
let cachedFoods: Food[] | null = null;
let cachedIndex: ReturnType<typeof indexFoods> | null = null;

function getIndex(foods: Food[]) {
  if (foods !== cachedFoods || !cachedIndex) {
    cachedFoods = foods;
    cachedIndex = indexFoods(foods);
  }
  return cachedIndex;
}

export function loadFoods() {
  catalog ??= fetch("/foods.json").then((response) => {
    if (!response.ok) throw new Error("Catalog unavailable");
    return response.json() as Promise<Food[]>;
  }).catch((error) => { catalog = undefined; throw error; });
  return catalog;
}

export function FoodSearch({ foods, unavailable, retry, initial, replacement, recent, onSelect, onRecent, onCustom, onClose }:
  { foods: Food[] | null; unavailable: boolean; retry: () => void; initial: string; replacement: boolean; recent: RecentFood[];
    onSelect: (food: Food) => void; onRecent: (item: FoodItem) => void; onCustom: () => void; onClose: () => void }) {
  const [query, setQuery] = useState(initial);
  const index = useMemo(() => foods ? getIndex(foods) : null, [foods]);
  const matches = useMemo(() => index ? findFoods(index, query, 9) : [], [index, query]);
  return <section className="narrow page-section">
    <button className="button subtle back" onClick={onClose}><ArrowLeft aria-hidden="true" size={18} /> Back to meal</button>
    <h1>{replacement ? "Find a match" : "Search foods"}</h1>
    <p className="lead">Look up foods in USDA FoodData Central.</p>
    <label className="field search-field">
      <span>Food name</span><span className="search-box"><SearchIcon aria-hidden="true" size={20} />
      <input autoFocus type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Try chicken breast" maxLength={80} /></span>
    </label>
    {!query.trim() && <>
      <div className="suggestions" aria-label="Example searches">
        {["Banana", "Brown rice", "Chicken breast"].map((name) => <button className="button secondary" key={name} onClick={() => setQuery(name)}>{name}</button>)}
      </div>
      {recent.length > 0 && <div className="search-results" aria-labelledby="recent-title">
        <p id="recent-title" className="search-state recent-heading"><History size={16} aria-hidden="true" /> Recent foods</p>
        <ul>
          {recent.map(({ key, item }) => {
            const nutrition = itemNutrition(item);
            if (!nutrition) return null;
            return <li key={key}><button className="search-result" onClick={() => onRecent(item)}>
              <span><strong>{item.name}</strong><small>{item.grams} g · {whole(nutrition.kcal)} kcal</small></span>
              <ArrowRight aria-hidden="true" size={18} />
            </button></li>;
          })}
        </ul>
      </div>}
    </>}
    {!foods && (unavailable
      ? <Notice error>The food catalog couldn’t load. <button className="text-button" onClick={retry}>Try again</button> or enter nutrition from a label.</Notice>
      : <p role="status" className="search-state">Loading the food catalog…</p>)}
    {foods && query.trim() && <div className="search-results">
      <p role="status" className="search-state">{matches.length ? "Top matches" : "No matches for “" + query.trim() + "”. Try a shorter name or enter nutrition from a label."}</p>
      <ul>
        {matches.map((food) => <li key={food[0]}><button className="search-result" onClick={() => onSelect(food)}>
          <span><strong>{food[1]}</strong><small>{sourceName(food)} · {whole(food[2])} kcal per 100 g</small></span>
          <ArrowRight aria-hidden="true" size={18} />
        </button></li>)}
      </ul>
    </div>}
    <button className="button secondary custom-button" onClick={onCustom}>Enter nutrition from a label</button>
  </section>;
}
