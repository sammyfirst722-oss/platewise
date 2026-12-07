"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Camera, ChartNoAxesColumnIncreasing, House, SlidersHorizontal } from "lucide-react";
import { changeJournal, clearJournal, setDraftItems, useJournal, type Draft, type Journal } from "@/lib/journal";
import { dayKey, displayName, itemNutrition, newItem, type Food, type FoodItem, type Meal, type ScanResult } from "@/lib/nutrition";
import { cloneMealItems, latestMealBefore, recentFoods } from "@/lib/recent";
import { GoalsPage } from "./goals";
import { ItemEditor } from "./item-editor";
import { PhotoIntake, Review } from "./scan-view";
import { FoodSearch, loadFoods } from "./search";
import { History, Today } from "./today";
import { Brand, Dialog, Notice, Toast } from "./ui";

type View = "Today" | "Scan" | "History" | "Goals";
const navigation = [
  { name: "Today", icon: House }, { name: "Scan", icon: Camera },
  { name: "History", icon: ChartNoAxesColumnIncreasing }, { name: "Goals", icon: SlidersHorizontal },
] as const;
const uploadErrors: Record<string, string> = {
  size: "This photo is bigger than 10 MB. Choose a smaller photo.",
  format: "This photo couldn’t be opened. Choose a JPG, PNG, or WebP photo.",
  unclear: "The meal is hard to see. Use more light, hold still, and take another photo or search for the food.",
  non_food: "No food was found. Frame a meal or search for the food.",
  busy: "Another scan is running. Try again in a moment or search for the food.",
  unavailable: "The local scanner is unavailable. Check that Ollama is running, then try again or search for the food.",
  invalid_result: "The scanner couldn’t read this meal. Try another photo or search for the food.",
  timeout: "The scan took too long. Try a simpler photo or search for the food.",
  offline: "The scanner can’t be reached. Check your connection to Platewise or search for the food.",
  origin: "The scan was blocked. Reopen Platewise and try again.",
};
const blankItem = (): FoodItem => ({ id: crypto.randomUUID(), name: "", grams: null, food: null, override: null, uncertain: false });

function createDraft(day: string, origin: Draft["origin"], items: FoodItem[] = []): Draft {
  const hour = new Date().getHours();
  const kind = hour < 10 ? "Breakfast" : hour < 15 ? "Lunch" : hour < 22 ? "Dinner" : "Snack";
  return { id: crypto.randomUUID(), day, kind, origin, items, revising: false };
}

function warmOffline() {
  if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
  void navigator.serviceWorker.register("/offline.js").then(() => navigator.serviceWorker.ready).then((registration) => {
    const assets = performance.getEntriesByType("resource").map((entry) => entry.name).filter((name) => new URL(name).origin === location.origin);
    registration.active?.postMessage({ assets });
  }).catch(() => {});
}

export function Platewise() {
  const journal = useJournal();
  const draft = journal?.draft ?? null;
  const [view, setView] = useState<View>("Today");
  const [day, setDay] = useState(() => dayKey());
  const [selected, setSelected] = useState<{ file: File; url: string } | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const cameraSequence = useRef(0);
  const [phase, setPhase] = useState<"idle" | "camera" | "scanning">("idle");
  const request = useRef<AbortController | null>(null);
  const [scanError, setScanError] = useState("");
  const [storageError, setStorageError] = useState("");
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [search, setSearch] = useState<{ item: FoodItem | null } | null>(null);
  const [foods, setFoods] = useState<Food[] | null>(null);
  const [catalogError, setCatalogError] = useState(false);
  const [editor, setEditor] = useState<FoodItem | null>(null);
  const [confirm, setConfirm] = useState<"discard" | "delete" | Meal | null>(null);
  const main = useRef<HTMLElement>(null);
  const saveClick = useRef<{ time: number; x: number; y: number } | null>(null);

  useEffect(warmOffline, []);
  useEffect(() => () => { if (selected) URL.revokeObjectURL(selected.url); }, [selected]);
  useEffect(() => () => {
    request.current?.abort();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  function notify(message: string, undo?: () => void) {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ message, undo });
    toastTimer.current = setTimeout(() => setToast(null), 8500);
  }

  function write(update: (current: Journal) => Journal) {
    try {
      changeJournal(update);
      setStorageError("");
      return true;
    } catch {
      setStorageError("This browser couldn’t save your changes. Allow site storage or free some space, then try again.");
      return false;
    }
  }

  function focusPage() {
    requestAnimationFrame(() => { window.scrollTo(0, 0); main.current?.focus({ preventScroll: true }); });
  }

  function closeCamera() {
    cameraSequence.current++;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setStream(null);
    setPhase((current) => current === "camera" ? "idle" : current);
  }

  function navigate(next: View, date?: string) {
    if (next !== "Scan") {
      closeCamera();
      if (draft && draft.items.length === 0 && !draft.revising) {
        write((current) => current.draft?.id === draft.id && !current.draft.items.length && !current.draft.revising
          ? { ...current, draft: null }
          : current);
      }
    }
    if (next === "Today") setDay(date ?? dayKey());
    setSearch(null);
    setEditor(null);
    setView(next);
    focusPage();
  }

  function cancelScan(announce = true) {
    request.current?.abort();
    request.current = null;
    setPhase("idle");
    if (announce) notify("Scan canceled");
  }

  function choosePhoto(file: File) {
    closeCamera();
    setScanError("");
    if (file.size > 10 * 1024 * 1024) { setScanError(uploadErrors.size); return; }
    if (!file.size || (file.type && !file.type.startsWith("image/"))) { setScanError(uploadErrors.format); return; }
    setSelected({ file, url: URL.createObjectURL(file) });
  }

  async function openCamera() {
    closeCamera();
    setScanError("");
    const sequence = cameraSequence.current;
    setPhase("camera");
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new DOMException("Camera unavailable", "NotFoundError");
      const camera = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" } } });
      if (sequence !== cameraSequence.current) { camera.getTracks().forEach((track) => track.stop()); return; }
      streamRef.current = camera;
      setStream(camera);
    } catch (error) {
      if (sequence !== cameraSequence.current) return;
      setScanError(error instanceof DOMException && error.name === "NotAllowedError"
        ? "Camera access was blocked. Allow it in your browser or choose a photo."
        : "The camera couldn’t open. Choose a photo or search for the food.");
    } finally {
      if (sequence === cameraSequence.current) setPhase("idle");
    }
  }

  function capturePhoto(video: HTMLVideoElement) {
    if (!video.videoWidth || !video.videoHeight) { setScanError("The camera is still opening. Try again in a moment."); return; }
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 1440 / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
    const sequence = cameraSequence.current;
    canvas.toBlob((blob) => {
      if (sequence !== cameraSequence.current) return;
      if (blob) choosePhoto(new File([blob], "meal.jpg", { type: "image/jpeg" }));
      else setScanError("The camera photo couldn’t be read. Take another photo or choose one.");
    }, "image/jpeg", 0.88);
  }

  async function startScan() {
    if (!selected || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setScanError("");
    setPhase("scanning");
    try {
      const response = await fetch("/api/scan", {
        method: "POST", headers: { "Content-Type": selected.file.type || "application/octet-stream" },
        body: selected.file, signal: controller.signal,
      });
      const result = await response.json() as ScanResult | { code: string };
      if (controller.signal.aborted) return;
      if (!response.ok || !("status" in result) || result.status !== "food") {
        const code = "status" in result ? result.status : result.code;
        setScanError(uploadErrors[code] ?? uploadErrors.unavailable);
        return;
      }
      const photoDraft = createDraft(day, "photo", result.items);
      let saved = false;
      const wrote = write((current) => {
        if (current.draft) return current;
        saved = true;
        return { ...current, draft: photoDraft };
      });
      if (wrote) notify(saved ? "Scan ready to review" : "Finish the open draft, then scan again.");
    } catch {
      if (!controller.signal.aborted) setScanError(navigator.onLine ? uploadErrors.unavailable : uploadErrors.offline);
    } finally {
      if (request.current === controller) { request.current = null; setPhase("idle"); }
    }
  }

  function fetchCatalog() {
    setCatalogError(false);
    void loadFoods().then(setFoods).catch(() => setCatalogError(true));
  }

  function startSearch(item: FoodItem | null = null) {
    closeCamera();
    if (request.current) cancelScan(false);
    if (!draft && !write((current) => current.draft ? current : { ...current, draft: createDraft(day, "manual") })) return;
    setSearch({ item });
    setEditor(null);
    setView("Scan");
    if (!foods) fetchCatalog();
    window.scrollTo(0, 0);
  }

  function endSearch() {
    const previous = search?.item;
    setSearch(null);
    if (previous) {
      setEditor(previous);
      return;
    }
    if (draft && draft.items.length === 0 && !draft.revising) {
      write((current) => current.draft?.id === draft.id && !current.draft.items.length && !current.draft.revising
        ? { ...current, draft: null }
        : current);
    }
    focusPage();
  }

  function selectFood(food: Food | null) {
    if (!search) return;
    const base = search.item;
    const item = food ? newItem(food) : blankItem();
    const replaced = base ? { ...item, id: base.id, grams: base.grams, name: food ? displayName(food[1]) : base.name } : item;
    setSearch(null);
    setEditor(replaced);
  }

  function selectRecent(item: FoodItem) {
    if (!search) return;
    const base = search.item;
    const copied: FoodItem = {
      ...item,
      id: base ? base.id : crypto.randomUUID(),
      override: item.override ? { ...item.override } : null,
      uncertain: false,
    };
    setSearch(null);
    setEditor(copied);
  }

  function changeItems(update: (items: FoodItem[]) => FoodItem[]) {
    if (!draft) return false;
    try {
      setDraftItems(draft.id, update);
      setStorageError("");
      return true;
    } catch {
      setStorageError("This browser couldn’t save your draft. Free some space and try again.");
      return false;
    }
  }

  function saveFood(item: FoodItem) {
    if (!changeItems((items) => items.some((entry) => entry.id === item.id)
      ? items.map((entry) => entry.id === item.id ? item : entry) : [...items, item])) return;
    setEditor(null);
    notify("Food updated");
  }

  function removeFood(item: FoodItem) {
    const index = draft?.items.findIndex((entry) => entry.id === item.id) ?? -1;
    if (!changeItems((items) => items.filter((entry) => entry.id !== item.id))) return;
    notify("Food removed", () => {
      changeItems((items) => items.some((entry) => entry.id === item.id) ? items : [...items.slice(0, index), item, ...items.slice(index)]);
      setToast(null);
    });
  }

  function saveMeal(event: MouseEvent<HTMLButtonElement>, time: number) {
    if (!draft) return;
    const expectedId = draft.id;
    let saved = false;
    let savedDraft: Draft = draft;
    let previous: Meal | undefined;
    let savedVersion = "";
    const updated = write((current) => {
      const latest = current.draft;
      if (latest?.id !== expectedId || !latest.items.length || latest.items.some((item) => item.uncertain || !itemNutrition(item))) return current;
      previous = current.meals.find((meal) => meal.id === expectedId);
      savedDraft = latest;
      const meal: Meal = { id: latest.id, day: latest.day, kind: latest.kind, items: latest.items, time: previous?.time ?? time, origin: latest.origin };
      savedVersion = JSON.stringify(meal);
      saved = true;
      return { ...current, meals: [...current.meals.filter((entry) => entry.id !== meal.id), meal], draft: null };
    });
    if (!updated || !saved) return;
    saveClick.current = event.detail > 0 ? { time: event.timeStamp, x: event.clientX, y: event.clientY } : null;
    setSelected(null);
    setScanError("");
    navigate("Today", savedDraft.day);
    notify("Saved to your meal log", () => {
      let undone = false;
      let blockedByDraft = false;
      const updated = write((current) => {
        if (JSON.stringify(current.meals.find((meal) => meal.id === expectedId)) !== savedVersion) return current;
        if (current.draft && current.draft.id !== expectedId && current.draft.items.length > 0) {
          blockedByDraft = true;
          return current;
        }
        undone = true;
        return { ...current, meals: [...current.meals.filter((meal) => meal.id !== expectedId), ...(previous ? [previous] : [])],
          draft: savedDraft };
      });
      if (!updated) return;
      if (undone) navigate("Scan");
      notify(undone ? "Save undone" : blockedByDraft ? "Finish your open draft before undoing." : "This meal has already changed.");
    });
  }

  function editMeal(meal: Meal) {
    if (draft && (draft.revising || draft.items.length > 0) && (!draft.revising || draft.id !== meal.id)) { setConfirm(meal); return; }
    if ((!draft || (!draft.revising && draft.items.length === 0)) && !write((current) => ({ ...current, draft: { ...meal, revising: true } }))) return;
    setSelected(null);
    navigate("Scan");
  }

  function duplicateMeal(meal: Meal) {
    const today = dayKey();
    const copy: Draft = { id: crypto.randomUUID(), day: today, kind: meal.kind, origin: "manual", items: cloneMealItems(meal.items), revising: false };
    if (!write((current) => ({ ...current, draft: copy }))) return;
    setSelected(null);
    setSearch(null);
    setEditor(null);
    setDay(today);
    setView("Scan");
    focusPage();
    notify("Meal copied to draft");
  }

  function confirmDraftAction() {
    if (!confirm) return;
    const replacing = typeof confirm === "object";
    if (!write((current) => ({ ...current,
      draft: replacing ? { ...confirm, revising: true } : null,
      meals: confirm === "delete" && draft ? current.meals.filter((entry) => entry.id !== draft.id) : current.meals,
    }))) return;
    setConfirm(null);
    setSelected(null);
    setScanError("");
    if (replacing) navigate("Scan");
    else if (confirm === "delete") { navigate("Today", draft?.day); notify("Meal deleted"); }
    else if (draft?.revising) navigate("Today", draft.day);
    else notify("Draft discarded");
  }

  function deleteData() {
    try { clearJournal(); } catch {
      setStorageError("This browser didn’t let Platewise delete the data. Check browser storage settings and try again.");
      return;
    }
    cancelScan(false);
    closeCamera();
    setSelected(null);
    setScanError("");
    setStorageError("");
    navigate("Today");
    notify("Your Platewise data was deleted");
  }

  return <div className="app-shell" onClickCapture={(event) => {
    const saved = saveClick.current;
    if (!saved || event.detail === 0) return;
    const elapsed = event.timeStamp - saved.time;
    const distance = Math.max(Math.abs(event.clientX - saved.x), Math.abs(event.clientY - saved.y));
    if (elapsed >= 0 && elapsed < 280 && distance <= 12) {
      event.preventDefault();
      event.stopPropagation();
    }
  }}>
    <a className="skip-link" href="#main">Skip to content</a>
    <header className="topbar"><div className="topbar-inner"><Brand /></div></header>
    <nav className="navigation" aria-label="Main navigation"><div className="nav-inner">
      {navigation.map(({ name, icon: Icon }) => <button key={name} className={"nav-item" + (view === name ? " selected" : "")}
        aria-current={view === name ? "page" : undefined} onClick={() => navigate(name)}>
        <Icon size={22} aria-hidden="true" strokeWidth={view === name ? 2.3 : 1.8} />
        <span>{name}{name === "Scan" && view !== "Scan" && phase === "scanning" && <span className="sr-only"> (scan in progress)</span>}</span>
      </button>)}
    </div></nav>
    <main className="main" id="main" ref={main} tabIndex={-1}>
      {storageError && <Notice error>{storageError}</Notice>}
      {!journal ? <p role="status">Opening your food log…</p> : <>
        {view === "Today" && <Today day={day} meals={journal.meals} goals={journal.goals}
          repeatMeal={!draft || draft.items.length === 0 ? latestMealBefore(journal.meals, day) : null}
          onDay={setDay} onScan={() => navigate("Scan")} onSearch={() => startSearch()} onGoals={() => navigate("Goals")}
          onEdit={editMeal} onRepeat={duplicateMeal} />}
        {view === "History" && <History meals={journal.meals} onDay={(date) => navigate("Today", date)} onLog={() => navigate("Today")} />}
        {view === "Goals" && <GoalsPage goals={journal.goals} count={journal.meals.length} onDelete={deleteData}
          onSave={(goals) => { if (write((current) => ({ ...current, goals }))) notify("Goals saved"); }} />}
        {view === "Scan" && (search
          ? <FoodSearch foods={foods} unavailable={catalogError} retry={fetchCatalog} initial={search.item?.name ?? ""}
            replacement={Boolean(search.item)} recent={recentFoods(journal.meals)} onSelect={selectFood} onRecent={selectRecent} onCustom={() => selectFood(null)} onClose={endSearch} />
          : draft ? <Review draft={draft} preview={draft.origin === "photo" && !draft.revising ? selected?.url ?? null : null}
            onEdit={setEditor} onRemove={removeFood} onKind={(kind) => write((current) => current.draft?.id === draft.id ? { ...current, draft: { ...current.draft, kind } } : current)}
            onAdd={() => startSearch()} onSave={saveMeal} onDiscard={() => setConfirm("discard")} onDelete={() => setConfirm("delete")}
            onDuplicate={() => duplicateMeal({ id: draft.id, day: draft.day, time: Date.now(), kind: draft.kind, items: draft.items, origin: draft.origin })} />
          : <PhotoIntake preview={selected?.url ?? null} stream={stream} phase={phase} error={scanError}
            onTake={() => void openCamera()} onCapture={capturePhoto} onChoose={choosePhoto} onScan={() => void startScan()}
            onCancel={() => cancelScan()} onCloseCamera={closeCamera} onSearch={() => startSearch()} />)}
      </>}
    </main>
    {editor && view === "Scan" && !search && <ItemEditor item={editor} onSave={saveFood} onClose={() => setEditor(null)} onReplace={startSearch} />}
    {confirm && <Dialog title={confirm === "delete" ? "Delete this meal?" : draft?.revising ? "Discard changes?" : "Discard this draft?"} onClose={() => setConfirm(null)}>
      <p>{confirm === "delete" ? "This removes the meal from your daily log. You can’t undo this."
        : draft?.revising ? "Your edits to this meal will be lost." : "The foods and changes in this draft will be lost."}</p>
      <div className="dialog-actions"><button className="button secondary" onClick={() => setConfirm(null)}>{confirm === "delete" ? "Keep meal" : "Keep draft"}</button>
        <button className="button danger" onClick={confirmDraftAction}>{confirm === "delete" ? "Delete meal" : typeof confirm === "object" ? "Discard and edit meal" : "Discard draft"}</button></div>
    </Dialog>}
    <Toast message={toast?.message ?? ""} undo={toast?.undo} onDismiss={() => setToast(null)} />
  </div>;
}
