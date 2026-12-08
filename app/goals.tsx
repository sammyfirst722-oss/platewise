"use client";

import { useState } from "react";
import Link from "next/link";
import { ShieldCheck, Trash2 } from "lucide-react";
import { labels, metrics, units, type Goals } from "@/lib/nutrition";
import { Dialog } from "./ui";

export function GoalsPage({ goals, count, onSave, onDelete }: { goals: Goals; count: number; onSave: (goals: Goals) => void; onDelete: () => void }) {
  const [confirm, setConfirm] = useState(false);
  const [draftGoals, setDraftGoals] = useState<Record<(typeof metrics)[number], string>>(() =>
    Object.fromEntries(metrics.map((metric) => [metric, goals[metric]?.toString() ?? ""])) as Record<(typeof metrics)[number], string>);
  const [prevGoals, setPrevGoals] = useState(goals);
  if (goals !== prevGoals) {
    setPrevGoals(goals);
    setDraftGoals(Object.fromEntries(metrics.map((metric) => [metric, goals[metric]?.toString() ?? ""])) as Record<(typeof metrics)[number], string>);
  }
  return <section className="narrow page-section">
    <h1>Goals</h1><p className="lead">Set daily targets to compare with your meal log. Leave any field blank to skip it.</p>
    <form className="edit-form card goals-card" onSubmit={(event) => {
      event.preventDefault();
      onSave(Object.fromEntries(metrics.map((metric) => {
        const raw = draftGoals[metric].trim();
        const num = raw ? Number(raw) : null;
        return [metric, num && Number.isFinite(num) && num > 0 ? num : null];
      })) as Goals);
    }}>
      <fieldset className="nutrition-fields"><legend>Daily targets</legend>
        {metrics.map((metric) => <label className="field" key={metric}><span>{labels[metric]} ({units[metric]})</span>
          <input name={metric} type="number" inputMode="numeric" min="1" max={metric === "kcal" ? "50000" : "5000"} step="1"
            value={draftGoals[metric]} onChange={(event) => setDraftGoals((current) => ({ ...current, [metric]: event.target.value }))} />
        </label>)}
      </fieldset>
      <button className="button primary left" type="submit">Save goals</button>
    </form>
    <section className="settings-data" aria-labelledby="data-title">
      <h2 id="data-title"><ShieldCheck size={22} aria-hidden="true" /> Your data</h2>
      <p>Meals, drafts and goals are saved on this device in your browser. Meal photos are sent only when you tap Scan photo to identify foods, and aren’t stored by Platewise. <Link href="/privacy">Privacy Policy</Link></p>
      <button className="button danger-outline" onClick={() => setConfirm(true)}><Trash2 size={17} aria-hidden="true" /> Delete my data</button>
    </section>
    {confirm && <Dialog title="Delete all Platewise data?" onClose={() => setConfirm(false)}>
      <p>This removes {count} saved {count === 1 ? "meal" : "meals"}, your draft, and your goals from this browser. You can’t undo this.</p>
      <div className="dialog-actions"><button className="button secondary" onClick={() => setConfirm(false)}>Keep my data</button>
        <button className="button danger" onClick={() => { onDelete(); setConfirm(false); }}>Delete my data</button></div>
    </Dialog>}
  </section>;
}
