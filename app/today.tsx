"use client";

import Image from "next/image";
import { ArrowRight, CalendarDays, Camera, ChevronLeft, ChevronRight, CircleAlert, RotateCcw, Search, Utensils } from "lucide-react";
import { dayKey, dayLabel, decimal, shiftDay, totals, whole, type Goals, type Meal } from "@/lib/nutrition";
import { Empty, MacroStrip } from "./ui";

export function Today({ day, meals, goals, repeatMeal, onDay, onScan, onSearch, onGoals, onEdit, onRepeat }:
  { day: string; meals: Meal[]; goals: Goals; repeatMeal?: Meal | null; onDay: (day: string) => void; onScan: () => void;
    onSearch: () => void; onGoals: () => void; onEdit: (meal: Meal) => void; onRepeat?: (meal: Meal) => void }) {
  const isToday = day === dayKey();
  const entries = meals.filter((meal) => meal.day === day).sort((a, b) => a.time - b.time);
  const summary = totals(entries.flatMap((meal) => meal.items));
  const hasKcalGoal = goals.kcal != null && goals.kcal > 0;
  const kcalDiff = hasKcalGoal ? Math.round(goals.kcal! - summary.kcal) : 0;
  return <div className="today">
    <header className="page-heading">
      <div><h1>{isToday ? "Today" : "Daily log"}</h1><p className="date"><CalendarDays size={15} aria-hidden="true" />{dayLabel(day)}</p></div>
      <div className="day-controls" aria-label="Browse dates">
        <button className="icon-button" onClick={() => onDay(shiftDay(day, -1))} aria-label="Previous day"><ChevronLeft aria-hidden="true" size={19} /></button>
        <button className="icon-button" onClick={() => onDay(shiftDay(day, 1))} aria-label="Next day" disabled={isToday}><ChevronRight aria-hidden="true" size={19} /></button>
      </div>
    </header>
    <div className="today-grid">
      <section className="capture-card" aria-labelledby="capture-title">
        <Image src="/meal-photo.webp" alt="" fill unoptimized preload />
        <div className="capture-content">
          <h2 id="capture-title">Scan a meal</h2>
          <p>Get an estimate from a photo. Check the foods and portions before saving.</p>
          <button className="button scan-button" onClick={onScan}><Camera size={19} aria-hidden="true" /> Open scanner</button>
        </div>
      </section>
      <section className="nutrition-card" aria-labelledby="nutrition-title">
        <div className="section-heading"><h2 id="nutrition-title">Nutrition</h2><button className="text-button" onClick={onGoals}>Edit goals <ArrowRight size={15} aria-hidden="true" /></button></div>
        <div className="energy"><strong>{whole(summary.kcal)}</strong><div><b>kcal</b><span>{hasKcalGoal
          ? (kcalDiff >= 0
            ? whole(kcalDiff) + " left of " + whole(goals.kcal!) + " goal"
            : <span className="over-goal"><CircleAlert size={14} aria-hidden="true" /> {whole(-kcalDiff)} over {whole(goals.kcal!)} goal</span>)
          : "Calories logged"}</span></div></div>
        {hasKcalGoal && <progress className="energy-progress" value={Math.min(summary.kcal, goals.kcal!)} max={goals.kcal!} aria-label="Calorie goal" />}
        <MacroStrip values={summary} goals={goals} />
      </section>
    </div>
    <section className="log-section" aria-labelledby="log-title">
      <div className="section-heading"><h2 id="log-title">Meal log</h2><button className="button secondary" onClick={onSearch}><Search size={17} aria-hidden="true" /> Search food</button></div>
      {entries.length ? <ul className="meal-list">{entries.map((meal) => <li key={meal.id}>
        <button className="meal-row" onClick={() => onEdit(meal)}>
          <span className="meal-icon"><Utensils size={18} aria-hidden="true" /></span>
          <span className="meal-text"><strong>{meal.kind}</strong><small>{meal.items.map((item) => item.name).join(", ")}</small></span>
          <span className="meal-kcal">{whole(totals(meal.items).kcal)} <small>kcal</small></span><ChevronRight size={17} aria-hidden="true" />
        </button>
      </li>)}</ul> : <div className="empty-stack">
        <Empty title="No meals logged">Scan a meal or search for a food to start this day’s log.</Empty>
        {isToday && repeatMeal && onRepeat && <button className="button secondary left" onClick={() => onRepeat(repeatMeal)}>
          <RotateCcw size={17} aria-hidden="true" /> Repeat {repeatMeal.kind.toLowerCase()} ({whole(totals(repeatMeal.items).kcal)} kcal)
        </button>}
      </div>}
    </section>
  </div>;
}

export function History({ meals, onDay, onLog }: { meals: Meal[]; onDay: (day: string) => void; onLog: () => void }) {
  const days = [...new Set(meals.map((meal) => meal.day))].sort().reverse();
  const week = Array.from({ length: 7 }, (_, index) => shiftDay(dayKey(), index - 6));
  const dayTotals = week.map((day) => totals(meals.filter((meal) => meal.day === day).flatMap((meal) => meal.items)));
  const calories = dayTotals.map((entry) => entry.kcal);
  const loggedDays = dayTotals.filter((entry) => entry.kcal > 0);
  const avg = loggedDays.length ? {
    kcal: loggedDays.reduce((sum, entry) => sum + entry.kcal, 0) / loggedDays.length,
    protein: loggedDays.reduce((sum, entry) => sum + entry.protein, 0) / loggedDays.length,
    carbs: loggedDays.reduce((sum, entry) => sum + entry.carbs, 0) / loggedDays.length,
    fat: loggedDays.reduce((sum, entry) => sum + entry.fat, 0) / loggedDays.length,
  } : null;
  const peak = Math.max(1, ...calories);
  return <section className="narrow page-section">
    <h1>History</h1><p className="lead">Open a day to see what you logged.</p>
    {days.length === 0 ? <><Empty title="No meals in history">Your meals will appear here after you save them.</Empty>
      <button className="button primary custom-button" onClick={onLog}>Back to today</button></> : <>
      <section className="history-week" aria-labelledby="week-title">
        <div className="section-heading"><h2 id="week-title">Last 7 days</h2><span className="muted">{avg ? "Avg " + whole(avg.kcal) + " kcal/day" : "Calories"}</span></div>
        <div className="history-bars">{week.map((day, i) => <button key={day} onClick={() => onDay(day)}
          aria-label={dayLabel(day) + ", " + whole(calories[i]) + " calories"}>
          <strong>{whole(calories[i])}</strong><span className="bar-track" aria-hidden="true"><span style={{ height: Math.max(2, calories[i] / peak * 100) + "%" }} /></span>
          <small>{dayLabel(day, { weekday: "short" })}</small>
        </button>)}</div>
        {avg && <p className="fine history-avg">7-day avg: {decimal(avg.protein)} g protein · {decimal(avg.carbs)} g carbs · {decimal(avg.fat)} g fat</p>}
      </section>
      <h2 className="history-heading">Logged days</h2>
      <ul className="meal-list">{days.map((day) => {
        const entries = meals.filter((meal) => meal.day === day);
        return <li key={day}><button className="meal-row" onClick={() => onDay(day)}>
          <span className="meal-icon"><CalendarDays aria-hidden="true" size={18} /></span>
          <span className="meal-text"><strong>{dayLabel(day, { weekday: "short", month: "short", day: "numeric", year: "numeric" })}</strong><small>{entries.length} {entries.length === 1 ? "meal" : "meals"}</small></span>
          <span className="meal-kcal">{whole(totals(entries.flatMap((meal) => meal.items)).kcal)} <small>kcal</small></span><ChevronRight size={17} aria-hidden="true" />
        </button></li>;
      })}</ul>
    </>}
  </section>;
}
