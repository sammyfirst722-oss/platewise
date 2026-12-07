"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Search as SearchIcon } from "lucide-react";
import { findFoods, indexFoods } from "@/lib/catalog";
import { sourceName, whole, type Food } from "@/lib/nutrition";
import { Notice } from "./ui";

let catalog: Promise<Food[]> | undefined;
export function loadFoods() {
  catalog ??= fetch("/foods.json").then((response) => {
    if (!response.ok) throw new Error("Catalog unavailable");
    return response.json() as Promise<Food[]>;
  }).catch((error) => { catalog = undefined; throw error; });
  return catalog;
}

export function FoodSearch({ foods, unavailable, retry, initial, replacement, onSelect, onCustom, onClose }:
  { foods: Food[] | null; unavailable: boolean; retry: () => void; initial: string; replacement: boolean;
    onSelect: (food: Food) => void; onCustom: () => void; onClose: () => void }) {
  const [query, setQuery] = useState(initial);
  const index = useMemo(() => foods && indexFoods(foods), [foods]);
  const matches = useMemo(() => index ? findFoods(index, query, 9) : [], [index, query]);
  return <section className="narrow page-section">
    <button className="button subtle back" onClick={onClose}><ArrowLeft aria-hidden="true" size={18} /> Back to meal</button>
    <h1>{replacement ? "Find a match" : "Search foods"}</h1>
    <p className="lead">Look up foods in USDA FoodData Central.</p>
    <label className="field search-field">
      <span>Food name</span><span className="search-box"><SearchIcon aria-hidden="true" size={20} />
      <input autoFocus type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Try chicken breast" maxLength={80} /></span>
    </label>
    {!query.trim() && <div className="suggestions" aria-label="Example searches">
      {["Banana", "Brown rice", "Chicken breast"].map((name) => <button className="button secondary" key={name} onClick={() => setQuery(name)}>{name}</button>)}
    </div>}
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
