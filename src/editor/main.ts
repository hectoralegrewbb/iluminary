import { levelNumber } from "@/game/campaign";
import { createDialogs } from "@/editor/dialogs";
import { button, byId, el } from "@/editor/dom";
import { createDrafts } from "@/editor/drafts";
import { buildPalette, buildProps } from "@/editor/panels";
import { createPreview } from "@/editor/preview";
import { createReport } from "@/editor/report";
import { createStore } from "@/editor/store";
import { createTools, type Mode } from "@/editor/tools";
import { createViewport, type ViewOptions } from "@/editor/viewport";
import { blankDoc, docProblems, docToDef } from "@/game/levelDoc";
import { staticGrid, type Feet } from "@/game/levelTypes";
import { spawnLife } from "@/game/life";
import { applyTexts } from "@/game/texts/store";
import { storeTrial, type TrialMessage } from "@/game/trial";

/** Arranque del editor: une el nivel abierto, la vista, las herramientas y los paneles. */

const SAVE_DELAY = 400;
// los niveles se abren con los textos ya corregidos
applyTexts();

const canvas = byId<HTMLCanvasElement>("map");
const drafts = createDrafts();
const store = createStore(drafts.last() ?? blankDoc());
const preview = createPreview();
preview.update(store.doc());
const view = createViewport(canvas, store, preview);

function say(text: string, bad = false) {
  const n = byId("message");
  n.textContent = text;
  n.classList.toggle("bad", bad);
}

// ---------- Guardado ----------

let saveTimer = 0;

function saveNow() {
  clearTimeout(saveTimer);
  saveTimer = 0;
  if (!drafts.save(store.doc())) say("El navegador no deja guardar borradores: bajá el archivo antes de cerrar.", true);
}

/** Guarda de verdad: queda en el juego de este navegador. */
function saveToGame() {
  const missing = docProblems(store.doc());
  if (missing.length) {
    saveNow();
    return say(`Quedó como borrador. Para que se juegue: ${missing.join(" ")}`, true);
  }
  // sin lugar elegido, entra como nivel nuevo al final
  if (store.doc().slot === undefined) store.change((d) => (d.slot = 0));
  clearTimeout(saveTimer);
  saveTimer = 0;
  const doc = store.doc();
  if (!drafts.publish(doc)) return say("El navegador no deja guardar. Bajá el archivo desde Exportar para no perderlo.", true);
  void navigator.storage?.persist?.();
  syncSave();
  say(doc.slot ? `Guardado. En este navegador ya reemplaza al nivel ${levelNumber(doc.slot)}.` : "Guardado. En este navegador ya está en el juego: Niveles, Nuevos.");
}

const saveButton = button("Guardar", saveToGame, { title: "Guarda el nivel y lo pasa al juego en este navegador (Ctrl+S)" });

function syncSave() {
  const done = drafts.state(store.doc()) === "saved";
  saveButton.textContent = done ? "Guardado" : "Guardar";
  saveButton.classList.toggle("done", done);
}

// ---------- Prueba ----------

const trial = byId("trial");

function closeTrial() {
  if (trial.hidden) return;
  trial.hidden = true;
  trial.replaceChildren();
  view.start();
  canvas.focus();
}

function tryLevel(from?: Feet) {
  const missing = docProblems(store.doc());
  if (missing.length) return say(missing.join(" "), true);
  try {
    storeTrial(store.doc(), from && { x: from.x, y: from.y + 1 });
  } catch {
    return say("El navegador no deja guardar datos, así que no se puede probar acá.", true);
  }
  view.stop();
  const frame = el("iframe", { title: "Prueba del nivel" });
  frame.src = "./index.html?prueba";
  frame.addEventListener("load", () => frame.contentWindow?.focus());
  trial.replaceChildren(el("div", {}, el("span", { text: `Probando: ${store.doc().name}` }), button("Volver al editor (E)", closeTrial, { class: "primary" })), frame);
  trial.hidden = false;
}

window.addEventListener("message", (e: MessageEvent<TrialMessage>) => {
  if (e.origin === location.origin && e.data?.from === "iluminary" && e.data.type === "exit") closeTrial();
});

// ---------- Paneles ----------

const report = createReport(view);
const tools = createTools(canvas, store, view, { say, changed: () => syncBar() });
const dialogs = createDialogs({ open: (d) => store.open(d), current: store.doc, drafts, say });

const MODES: [Mode, string, string][] = [["brush", "Pincel", "B"], ["rect", "Rectángulo", "R"], ["erase", "Borrar", "E"], ["select", "Seleccionar", "V"]];
const TOGGLES: [keyof ViewOptions, string, string][] = [["grid", "Grilla", "Muestra las casillas"], ["dark", "Oscuridad", "Muestra el nivel como se ve jugando, con tu luz en el mouse"], ["animate", "Animar", "Mueve chapas, enemigos y efectos"]];

const modeButtons = MODES.map(([m, label, key]) => button(label, () => tools.setMode(m), { title: `${label} (${key})`, pressed: false }));
const toggleButtons = TOGGLES.map(([k, label, title]) => button(label, () => {
  view.options[k] = !view.options[k];
  syncBar();
}, { title, pressed: false }));
const undoButton = button("↶", store.undo, { title: "Deshacer (Ctrl+Z)", label: "Deshacer" });
const redoButton = button("↷", store.redo, { title: "Rehacer (Ctrl+Y)", label: "Rehacer" });
const title = el("span", { class: "title" });
const zoom = el("span", { class: "zoom" });
const setZoom = (dir: 1 | -1) => {
  view.stepZoom(dir);
  syncBar();
};

byId("bar").append(
  button("Niveles", dialogs.levels),
  title,
  el("span", { class: "sep" }),
  ...modeButtons,
  el("span", { class: "sep" }),
  undoButton,
  redoButton,
  el("span", { class: "sep" }),
  button("−", () => setZoom(-1), { label: "Alejar" }),
  zoom,
  button("+", () => setZoom(1), { label: "Acercar" }),
  ...toggleButtons,
  el("span", { class: "gap" }),
  button("Textos", () => window.open("./?textos", "_blank"), { title: "Abre el editor de textos del juego" }),
  button("?", dialogs.help, { label: "Atajos", title: "Atajos" }),
  saveButton,
  button("Exportar", dialogs.exportar),
  button("Comprobar", () => report.run(store.doc()), { title: "Juega el nivel solo y avisa si algo no se alcanza" }),
  button("Probar", () => tryLevel(), { class: "primary", title: "Jugar el nivel (P)" }),
);

const markItem = buildPalette(tools);
buildProps(store, {
  tryFrom: tryLevel,
  remove: () => tools.remove(),
  duplicate: () => tools.duplicate(),
  copy: () => tools.copy(),
  cut: () => tools.copy(true),
  say,
  wildLife: () => {
    const def = docToDef({ ...store.doc(), things: store.doc().things.filter((t) => ["start", "goal", "lamp"].includes(t.kind)) });
    return spawnLife(def, staticGrid(def));
  },
});

function syncBar() {
  modeButtons.forEach((b, i) => b.setAttribute("aria-pressed", String(MODES[i][0] === tools.mode())));
  toggleButtons.forEach((b, i) => b.setAttribute("aria-pressed", String(view.options[TOGGLES[i][0]])));
  undoButton.disabled = !store.canUndo();
  redoButton.disabled = !store.canRedo();
  syncSave();
  title.textContent = store.doc().name;
  title.title = store.doc().name;
  zoom.textContent = view.zoomLabel();
  markItem(tools.activeItem());
}

store.onChange((what) => {
  if (what === "selection") return;
  preview.update(store.doc());
  view.clampCam();
  if (what === "open") {
    tools.cancel();
    view.home();
    // mirar un nivel sin tocarlo no deja un borrador
    if (drafts.has(store.doc().key)) saveNow();
    saveNow();
    say("");
  } else {
    clearTimeout(saveTimer);
    saveTimer = window.setTimeout(saveNow, SAVE_DELAY);
  }
  report.close();
  syncBar();
});

// ---------- Teclado ----------

const ARROWS: Record<string, Feet> = { ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 }, ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 } };

function pickStart() {
  tools.pickCell("Hacé clic en la casilla donde querés empezar.", (at) => tryLevel(at));
}

function nudge(d: Feet) {
  const sel = store.selection();
  const t = store.selectedThing();
  if (!t || sel.type !== "thing") return view.panBy(-d.x * 60, -d.y * 60);
  const to = { x: t.x + d.x, y: t.y + d.y };
  if (view.has(to)) store.change((k) => Object.assign(k.things[sel.index], to), `mover:${sel.index}`);
}

window.addEventListener("keydown", (e) => {
  const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement;
  if (typing || byId<HTMLDialogElement>("dialog").open || !trial.hidden) return;
  const key = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey) {
    const run: Record<string, () => void> = { z: e.shiftKey ? store.redo : store.undo, y: store.redo, c: () => tools.copy(), x: () => tools.copy(true), v: () => tools.paste(), d: () => tools.duplicate(), s: saveToGame };
    if (!run[key]) return;
    e.preventDefault();
    run[key]();
    return;
  }
  if (ARROWS[e.key]) {
    e.preventDefault();
    return nudge(ARROWS[e.key]);
  }
  if (e.code === "Space") {
    // en un botón, la barra lo aprieta
    if (e.target instanceof HTMLButtonElement || (e.target as HTMLElement).tagName === "SUMMARY") return;
    e.preventDefault();
    return tools.holdSpace(true);
  }
  const run: Record<string, () => void> = {
    b: () => tools.setMode("brush"), r: () => tools.setMode("rect"), e: () => tools.setMode("erase"), v: () => tools.setMode("select"),
    p: () => tryLevel(), o: pickStart, delete: () => tools.remove(), backspace: () => tools.remove(), escape: () => tools.cancel(),
    "+": () => setZoom(1), "-": () => setZoom(-1), "?": dialogs.help,
  };
  if (run[key]) {
    e.preventDefault();
    run[key]();
  }
});
window.addEventListener("keyup", (e) => e.code === "Space" && tools.holdSpace(false));
window.addEventListener("blur", () => tools.holdSpace(false));
window.addEventListener("pagehide", () => saveTimer && saveNow());

canvas.addEventListener("pointermove", () => {
  const at = view.overlay.hover;
  byId("where").textContent = at ? `Columna ${at.x}, fila ${at.y}` : "";
});

new ResizeObserver(() => view.resize()).observe(canvas);
view.resize();
view.home();
view.start();
tools.refresh();
say(drafts.last() ? "Se abrió tu último nivel." : "Elegí un elemento a la izquierda y hacé clic en el nivel. En Niveles podés abrir los del juego.");
