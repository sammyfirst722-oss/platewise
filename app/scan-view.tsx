"use client";

import { useEffect, useRef, type MouseEvent } from "react";
import Image from "next/image";
import { Camera, ImagePlus, Plus, ScanLine, Search } from "lucide-react";
import { dayLabel, itemNutrition, mealKinds, sourceName, sourceUrl, totals, whole, type FoodItem } from "@/lib/nutrition";
import type { Draft } from "@/lib/journal";
import { MacroStrip, Notice } from "./ui";

export function PhotoIntake({ preview, stream, phase, error, onTake, onCapture, onChoose, onScan, onCancel, onCloseCamera, onSearch }:
  { preview: string | null; stream: MediaStream | null; phase: "idle" | "camera" | "scanning"; error: string;
    onTake: () => void; onCapture: (video: HTMLVideoElement) => void; onChoose: (file: File) => void;
    onScan: () => void; onCancel: () => void; onCloseCamera: () => void; onSearch: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const live = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (live.current) live.current.srcObject = stream;
  }, [stream]);
  return <section className="narrow page-section">
    <h1>Scan a meal</h1>
    <p className="lead">Keep the whole meal in the frame. The AI can miss foods and misjudge portions.</p>
    <div className={"photo-stage" + (preview || stream ? " has-photo" : "")} aria-busy={phase === "scanning"}>
      {stream ? <video autoPlay muted playsInline ref={live} aria-label="Camera preview" /> : preview
        ? <Image src={preview} alt="Your selected meal photo" fill unoptimized sizes="(max-width: 700px) 100vw, 660px" />
        : <div className="frame-mark"><ScanLine aria-hidden="true" size={57} strokeWidth={1.4} /></div>}
    </div>
    <input ref={input} type="file" accept="image/*" hidden onChange={(event) => {
      const file = event.currentTarget.files?.[0];
      if (file) onChoose(file);
      event.currentTarget.value = "";
    }} />
    {error && <Notice error>{error}</Notice>}
    {phase === "scanning" ? <>
      <div className="scan-status" role="status"><span className="spinner" aria-hidden="true" />
        <div><strong>Reading your photo…</strong><p>Usually finishes in a few seconds. You can leave this screen while it runs.</p></div>
      </div>
      <div className="scan-actions"><button className="button secondary" onClick={onCancel}>Cancel scan</button></div>
    </> : <div className="scan-actions">
      {stream ? <>
        <button className="button primary" onClick={() => { if (live.current) onCapture(live.current); }}><Camera size={20} aria-hidden="true" /> Capture photo</button>
        <button className="button secondary" onClick={onCloseCamera}>Close camera</button>
      </> : <>
        {preview ? <button className="button primary" onClick={onScan}><ScanLine size={20} aria-hidden="true" /> Scan photo</button>
          : <button className="button primary" onClick={onTake} disabled={phase === "camera"}><Camera size={20} aria-hidden="true" /> {phase === "camera" ? "Opening camera…" : "Take photo"}</button>}
        <button className="button secondary" onClick={() => input.current?.click()}><ImagePlus size={19} aria-hidden="true" /> {preview ? "Choose another photo" : "Choose photo"}</button>
        {preview && <button className="button subtle" onClick={onTake} disabled={phase === "camera"}><Camera size={19} aria-hidden="true" /> Take photo</button>}
      </>}
    </div>}
    <button className="text-button manual-link" onClick={onSearch}><Search size={17} aria-hidden="true" /> Search food instead</button>
    <p className="fine privacy-note">Photos are used only to identify foods for this scan and aren’t saved in your food log.</p>
  </section>;
}

export function Review({ draft, preview, onEdit, onRemove, onKind, onAdd, onSave, onDiscard, onDelete, onDuplicate }:
  { draft: Draft; preview: string | null; onEdit: (item: FoodItem) => void; onRemove: (item: FoodItem) => void;
    onKind: (kind: string) => void; onAdd: () => void; onSave: (event: MouseEvent<HTMLButtonElement>, time: number) => void; onDiscard: () => void; onDelete: () => void; onDuplicate?: () => void }) {
  const uncertain = draft.items.some((item) => item.uncertain || !itemNutrition(item));
  const hasValues = draft.items.some((item) => itemNutrition(item));
  const summary = totals(draft.items);
  const photo = draft.origin === "photo";
  return <section className="narrow page-section">
    <h1>{draft.revising ? "Edit meal" : photo ? "Review your meal" : "Add a meal"}</h1>
    <p className="lead">{photo ? "Check each food and its portion before saving. Ingredients like oil or sauce can be hard to see." : "Check your portions before saving to the log."}</p>
    {(hasValues || preview) && <section className="review-summary" aria-label="Meal nutrition">
      {preview && <div className="review-photo"><Image src={preview} alt="Meal photo for review" fill unoptimized sizes="128px" /></div>}
      <div className="review-number"><span>{uncertain ? "Known items only" : photo ? "AI estimate" : "Meal total"}</span>
        <strong>{hasValues ? whole(summary.kcal) : "—"} <small>{hasValues ? "kcal" : ""}</small></strong></div>
      {hasValues && <MacroStrip simple values={summary} />}
    </section>}
    {uncertain && <Notice>Check the foods marked below, or remove them if they don’t belong in this meal.</Notice>}
    <div className="review-foods">
      <div className="section-heading"><h2>Foods</h2><button className="button secondary" onClick={onAdd}><Plus size={18} aria-hidden="true" /> Add food</button></div>
      {!draft.items.length && <p className="muted">Add a food to start this meal.</p>}
      <ul>{draft.items.map((item) => {
        const nutrition = itemNutrition(item);
        return <li key={item.id} className="food-row">
          <div><h3>{item.name}</h3>
            <p>{item.uncertain ? "Check food and portion" : !item.grams ? "Add a portion" : !nutrition ? "Choose a nutrition match" : item.grams + " g · " + whole(nutrition.kcal) + " kcal"}</p>
            {nutrition && <p>{whole(nutrition.protein)} g protein · {whole(nutrition.carbs)} g carbs · {whole(nutrition.fat)} g fat</p>}
            {item.override ? <span className="fine">Nutrition entered by you</span> : item.food && <a href={sourceUrl(item.food[0])} target="_blank" rel="noreferrer" title={item.food[1]}>{sourceName(item.food)}</a>}
          </div>
          <div className="food-actions"><button className="button secondary" aria-label={"Edit " + item.name} onClick={() => onEdit(item)}>Edit</button>
            <button className="button subtle" aria-label={"Remove " + item.name} onClick={() => onRemove(item)}>Remove</button></div>
        </li>;
      })}</ul>
    </div>
    <p className="fine review-date">Log for {dayLabel(draft.day)}</p>
    <div className="review-save">
      <label className="field"><span>Meal type</span><select value={draft.kind} onChange={(event) => onKind(event.target.value)}>
        {mealKinds.map((kind) => <option key={kind}>{kind}</option>)}
      </select></label>
      <button className="button primary" disabled={uncertain || draft.items.length === 0} onClick={(event) => onSave(event, Date.now())}>{draft.revising ? "Save changes" : "Save to log"}</button>
    </div>
    <div className="review-other"><button className="text-button" onClick={onDiscard}>{draft.revising ? "Cancel changes" : "Discard draft"}</button>
      {draft.revising && onDuplicate && <button className="text-button" onClick={onDuplicate}>Log again today</button>}
      {draft.revising && <button className="text-button danger-text" onClick={onDelete}>Delete meal</button>}</div>
  </section>;
}
