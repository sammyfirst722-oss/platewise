"use client";

import Image from "next/image";
import { ArrowRight, CalendarDays, Camera, ChevronLeft, ChevronRight, Search, Utensils } from "lucide-react";
import { dayKey, dayLabel, shiftDay, totals, whole, type Goals, type Meal } from "@/lib/nutrition";
import { Empty, MacroStrip } from "./ui";

export function Today({ day, meals, goals, onDay, onScan, onSearch, onGoals, onEdit }:
  { day: string; meals: Meal[]; goals: Goals; onDay: (day: string) => void; onScan: () => void;
    onSearch: () => void; onGoals: () => void; onEdit: (meal: Meal) => void }) {
  const isToday = day === dayKey();
  const entries = meals.filter((meal) => meal.day === day).sort((a, b) => a.time - b.time);
  const summary = totals(entries.flatMap((meal) => meal.items));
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
        <Image src="/meal-photo.webp" alt="" fill priority sizes="(max-width: 700px) 100vw, 600px" />
        <div className="capture-content">
          <h2 id="capture-title">Scan a meal</h2>
          <p>Get an estimate from a photo. Check the foods and portions before saving.</p>
          <button className="button scan-button" onClick={onScan}><Camera size={19} aria-hidden="true" /> Open scanner</button>
        </div>
      </section>
      <section className="nutrition-card" aria-labelledby="nutrition-title">
        <div className="section-heading"><h2 id="nutrition-title">Nutrition</h2><button className="text-button" onClick={onGoals}>Edit goals <ArrowRight size={15} aria-hidden="true" /></button></div>
        <div className="energy"><strong>{whole(summary.kcal)}</strong><div><b>kcal</b><span>{goals.kcal ? "of " + whole(goals.kcal) + " goal" : "Calories logged"}</span></div></div>
        {goals.kcal && <progress className="energy-progress" value={Math.min(summary.kcal, goals.kcal)} max={goals.kcal} aria-label="Calorie goal" />}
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
      </li>)}</ul> : <Empty title="No meals logged">Scan a meal or search for a food to start this day’s log.</Empty>}
    </section>
  </div>;
}

export function History({ meals, onDay, onLog }: { meals: Meal[]; onDay: (day: string) => void; onLog: () => void }) {
  const days = [...new Set(meals.map((meal) => meal.day))].sort().reverse();
  const week = Array.from({ length: 7 }, (_, index) => shiftDay(dayKey(), index - 6));
  const calories = week.map((day) => totals(meals.filter((meal) => meal.day === day).flatMap((meal) => meal.items)).kcal);
  const peak = Math.max(1, ...calories);
  return <section className="narrow page-section">
    <h1>History</h1><p className="lead">Open a day to see what you logged.</p>
    {days.length === 0 ? <><Empty title="No meals in history">Your meals will appear here after you save them.</Empty>
      <button className="button primary custom-button" onClick={onLog}>Back to today</button></> : <>
      <section className="history-week" aria-labelledby="week-title">
        <div className="section-heading"><h2 id="week-title">Last 7 days</h2><span className="muted">Calories</span></div>
        <div className="history-bars">{week.map((day, i) => <button key={day} onClick={() => onDay(day)}
          aria-label={dayLabel(day) + ", " + whole(calories[i]) + " calories"}>
          <strong>{whole(calories[i])}</strong><span className="bar-track" aria-hidden="true"><span style={{ height: Math.max(2, calories[i] / peak * 100) + "%" }} /></span>
          <small>{dayLabel(day, { weekday: "short" })}</small>
        </button>)}</div>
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
