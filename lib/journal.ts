import { useSyncExternalStore } from "react";
import { noGoals, type FoodItem, type Goals, type Meal } from "./nutrition";

export type Draft = Omit<Meal, "time"> & { revising: boolean };
export type Journal = { meals: Meal[]; goals: Goals; draft: Draft | null };
const key = "platewise.journal.v1";
const emptyJournal: Journal = { meals: [], goals: noGoals, draft: null };
const listeners = new Set<() => void>();
let previousRaw: string | null | undefined;
let previousValue: Journal = emptyJournal;

function read() {
  try {
    const raw = localStorage.getItem(key);
    if (raw === previousRaw) return previousValue;
    const value = raw ? JSON.parse(raw) : emptyJournal;
    const valid = Array.isArray(value?.meals) && value?.goals && typeof value.goals === "object";
    previousValue = valid ? value as Journal : emptyJournal;
    previousRaw = raw;
    return previousValue;
  } catch {
    return emptyJournal;
  }
}

function announce() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const refresh = (event: StorageEvent) => { if (event.key === key || event.key === null) listener(); };
  window.addEventListener("storage", refresh);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", refresh);
  };
}

export function useJournal() {
  return useSyncExternalStore(subscribe, read, () => null);
}

export function changeJournal(change: (current: Journal) => Journal) {
  const updated = change(read());
  localStorage.setItem(key, JSON.stringify(updated));
  announce();
}

export function clearJournal() {
  localStorage.removeItem(key);
  announce();
}

export function setDraftItems(draftId: string, update: (items: FoodItem[]) => FoodItem[]) {
  changeJournal((current) => current.draft?.id === draftId
    ? { ...current, draft: { ...current.draft, items: update(current.draft.items) } }
    : current);
}
