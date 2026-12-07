"use client";

import { useState } from "react";
import { ShieldCheck, Trash2 } from "lucide-react";
import { labels, metrics, units, type Goals } from "@/lib/nutrition";
import { Dialog } from "./ui";

export function GoalsPage({ goals, count, onSave, onDelete }: { goals: Goals; count: number; onSave: (goals: Goals) => void; onDelete: () => void }) {
  const [confirm, setConfirm] = useState(false);
  return <section className="narrow page-section">
    <h1>Goals</h1><p className="lead">Set daily targets to compare with your meal log. Leave any field blank to skip it.</p>
    <form className="edit-form card goals-card" onSubmit={(event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      onSave(Object.fromEntries(metrics.map((metric) => [metric, form.get(metric) ? Number(form.get(metric)) : null])) as Goals);
    }}>
      <fieldset className="nutrition-fields"><legend>Daily targets</legend>
        {metrics.map((metric) => <label className="field" key={metric}><span>{labels[metric]} ({units[metric]})</span>
          <input name={metric} type="number" inputMode="numeric" min="1" max={metric === "kcal" ? "50000" : "5000"} step="1"
            defaultValue={goals[metric] ?? ""} />
        </label>)}
      </fieldset>
      <button className="button primary left" type="submit">Save goals</button>
    </form>
    <section className="settings-data" aria-labelledby="data-title">
      <h2 id="data-title"><ShieldCheck size={22} aria-hidden="true" /> Your data</h2>
      <p>Meals, drafts and goals are saved in this browser. The local model reads your photo without sending it to an outside service. Platewise keeps the photo only while you’re using it.</p>
      <button className="button danger-outline" onClick={() => setConfirm(true)}><Trash2 size={17} aria-hidden="true" /> Delete my data</button>
    </section>
    {confirm && <Dialog title="Delete all Platewise data?" onClose={() => setConfirm(false)}>
      <p>This removes {count} saved {count === 1 ? "meal" : "meals"}, your draft, and your goals from this browser. You can’t undo this.</p>
      <div className="dialog-actions"><button className="button secondary" onClick={() => setConfirm(false)}>Keep my data</button>
        <button className="button danger" onClick={() => { onDelete(); setConfirm(false); }}>Delete my data</button></div>
    </Dialog>}
  </section>;
}
