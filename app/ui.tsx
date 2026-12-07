"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ArrowDownRight, Check, CircleAlert, Leaf, Utensils, X } from "lucide-react";
import { decimal, labels, metrics, units, whole, type Goals, type Nutrients } from "@/lib/nutrition";

export function Brand() {
  return <span className="brand"><span className="brand-mark"><Leaf aria-hidden="true" size={21} strokeWidth={2.5} /></span>Platewise</span>;
}

export function MacroStrip({ values, goals, simple = false }: { values: Nutrients; goals?: Goals; simple?: boolean }) {
  return <div className={"macro-strip" + (simple ? " simple" : "")}>
    {metrics.slice(1).map((metric) => {
      const target = goals?.[metric];
      const hasTarget = target != null && target > 0;
      const diff = hasTarget ? Math.round(target - values[metric]) : 0;
      return <div className={"macro " + metric} key={metric}>
        <span className="macro-label"><span aria-hidden="true" />{labels[metric]}</span>
        <strong>{decimal(values[metric])}<small> {units[metric]}</small></strong>
        {hasTarget && <><progress value={Math.min(values[metric], target)} max={target} aria-label={labels[metric] + " goal"} />
          <small className="muted">{diff >= 0 ? whole(diff) + " g left" : whole(-diff) + " g over"} · {whole(target)} g</small></>}
      </div>;
    })}
  </div>;
}

export function Empty({ title, children }: { title: string; children: ReactNode }) {
  return <div className="empty"><span className="empty-icon"><Utensils aria-hidden="true" size={22} /></span>
    <div><h3>{title}</h3><p>{children}</p></div></div>;
}

export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog?.showModal();
    titleRef.current?.focus();
    return () => {
      dialog?.close();
      if (opener?.isConnected) opener.focus();
      else document.querySelector<HTMLElement>("#main")?.focus();
    };
  }, []);
  return <dialog className="dialog" ref={ref} aria-labelledby="dialog-title" onCancel={(event) => { event.preventDefault(); onClose(); }}>
    <h2 id="dialog-title" ref={titleRef} tabIndex={-1}>{title}</h2>
    {children}
  </dialog>;
}

export function Notice({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return <div className={"notice" + (error ? " notice-error" : "")} role={error ? "alert" : "status"}>
    {error ? <CircleAlert aria-hidden="true" size={18} /> : <ArrowDownRight aria-hidden="true" size={18} />}<div>{children}</div>
  </div>;
}

export function Toast({ message, undo, onDismiss }: { message: string; undo?: () => void; onDismiss?: () => void }) {
  if (!message) return null;
  return <div className="toast"><span role="status"><Check aria-hidden="true" size={17} />{message}</span>
    {undo && <button className="undo" type="button" onClick={undo}>Undo</button>}
    {onDismiss && <button className="toast-close" type="button" onClick={onDismiss} aria-label="Dismiss message"><X aria-hidden="true" size={16} /></button>}</div>;
}
