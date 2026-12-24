import { FIRST_ITEM, thingItem, tileItem, type Item } from "@/editor/catalog";
import { clearArea, clipRect, copyArea, fill, inside, line, paste, place, rectOf, thingAt, type Clip } from "@/editor/ops";
import { CANCEL, type Store } from "@/editor/store";
import type { Viewport } from "@/editor/viewport";
import { defaultsOf } from "@/game/elements";
import { EMPTY } from "@/game/levelDoc";
import type { Feet, TRect } from "@/game/levelTypes";
import { PAL } from "@/game/palette";

/** Herramientas del mouse: pintar, rectángulo, borrar, seleccionar y pegar. */

export type Mode = "brush" | "rect" | "erase" | "select";

type Drag =
  | { type: "paint" | "erase"; last: Feet; group: string }
  | { type: "rect" | "mark"; from: Feet; erase: boolean }
  | { type: "thing"; index: number; grab: Feet; group: string }
  | { type: "area"; clip: Clip; from: Feet; origin: TRect }
  | { type: "pan"; x: number; y: number };

type Host = {
  say: (text: string, bad?: boolean) => void;
  /** Cambió la herramienta o el elemento elegido. */
  changed: () => void;
};

export function createTools(canvas: HTMLCanvasElement, store: Store, view: Viewport, host: Host) {
  let mode: Mode = "brush";
  let item: Item = FIRST_ITEM;
  let drag: Drag | null = null;
  let clipboard: Clip | null = null;
  let space = false;
  let picking: ((at: Feet) => void) | null = null;
  let strokes = 0;

  const cellOf = (p: Feet): Feet => ({ x: Math.floor(p.x), y: Math.floor(p.y) });
  const o = view.overlay;

  function refresh() {
    o.ghost = mode === "select" || picking ? null : mode === "erase" ? "%" : item.type === "tile" ? item.ch : { kind: item.kind, x: 0, y: 0, ...defaultsOf(item.kind) };
    canvas.style.cursor = space ? "grab" : mode === "select" && !o.stamp ? "default" : "crosshair";
    host.changed();
  }

  function setMode(next: Mode) {
    mode = next;
    o.stamp = null;
    picking = null;
    if (next !== "select") store.clearSelection();
    refresh();
  }

  function eraseAt(at: Feet, group: string) {
    const i = thingAt(store.doc(), { x: at.x + 0.5, y: at.y + 0.5 });
    if (i < 0 && (store.doc().map[at.y]?.[at.x] ?? EMPTY) === EMPTY) return;
    store.clearSelection();
    store.change((d) => (i >= 0 ? d.things.splice(i, 1) : fill(d, { ...at, w: 1, h: 1 }, EMPTY)), group);
  }

  function paintLine(a: Feet, b: Feet, group: string) {
    if (item.type !== "tile") return;
    const ch = item.ch;
    const todo = line(a, b).filter((c) => view.has(c) && store.doc().map[c.y][c.x] !== ch);
    if (todo.length) store.change((d) => todo.forEach((c) => fill(d, { ...c, w: 1, h: 1 }, ch)), group);
  }

  function putThing(at: Feet) {
    if (item.type !== "thing" || !view.has(at)) return;
    const thing = { kind: item.kind, ...at, ...defaultsOf(item.kind) };
    let result: number | string = -1;
    store.change((d) => (typeof (result = place(d, thing)) === "string" ? CANCEL : null));
    if (typeof result === "string") host.say(result, true);
    else store.select({ type: "thing", index: result });
  }

  function dropStamp(at: Feet) {
    const clip = o.stamp!;
    store.change((d) => paste(d, clip, at));
    store.clearSelection();
    host.say("Pegado. Otro clic lo pega de nuevo; Esc para soltarlo.");
  }

  /** Alt + clic: toma del mapa el elemento que está ahí. */
  function sample(p: Feet) {
    const at = cellOf(p);
    const i = thingAt(store.doc(), p);
    const ch = store.doc().map[at.y]?.[at.x];
    const found = i >= 0 ? thingItem(store.doc().things[i].kind) : tileItem(ch ?? EMPTY);
    if (found) api.pick(found);
  }

  // ---------- Mouse ----------

  function down(e: PointerEvent) {
    canvas.focus();
    e.preventDefault();
    const p = view.toTiles(e.clientX, e.clientY);
    const at = cellOf(p);
    canvas.setPointerCapture(e.pointerId);
    if (e.button === 1 || space) {
      drag = { type: "pan", x: e.clientX, y: e.clientY };
      canvas.style.cursor = "grabbing";
      return;
    }
    if (picking) {
      if (e.button === 0 && view.has(at)) picking(at);
      picking = null;
      refresh();
      return;
    }
    if (o.stamp) {
      if (e.button === 0) dropStamp(at);
      else api.cancel();
      return;
    }
    if (e.altKey && e.button === 0) return sample(p);
    const group = `trazo${++strokes}`;
    if (e.button === 2 || mode === "erase") {
      if (mode === "rect") drag = { type: "rect", from: at, erase: true };
      else {
        drag = { type: "erase", last: at, group };
        eraseAt(at, group);
      }
    } else if (mode === "select") startSelect(p, at, group);
    else if (item.type === "thing") putThing(at);
    else if (mode === "rect") drag = { type: "rect", from: at, erase: false };
    else {
      drag = { type: "paint", last: at, group };
      paintLine(at, at, group);
    }
    move(e);
  }

  function startSelect(p: Feet, at: Feet, group: string) {
    const sel = store.selection();
    if (sel.type === "area" && inside(sel.rect, at)) {
      drag = { type: "area", clip: copyArea(store.doc(), sel.rect), from: at, origin: sel.rect };
      return;
    }
    const i = thingAt(store.doc(), p);
    if (i >= 0) {
      const t = store.doc().things[i];
      store.select({ type: "thing", index: i });
      drag = { type: "thing", index: i, grab: { x: at.x - t.x, y: at.y - t.y }, group };
      return;
    }
    store.clearSelection();
    drag = { type: "mark", from: at, erase: false };
  }

  function move(e: PointerEvent) {
    const at = cellOf(view.toTiles(e.clientX, e.clientY));
    o.hover = view.has(at) || o.stamp ? at : null;
    if (!drag) return;
    switch (drag.type) {
      case "pan":
        view.panBy(e.clientX - drag.x, e.clientY - drag.y);
        drag.x = e.clientX;
        drag.y = e.clientY;
        break;
      case "paint":
        paintLine(drag.last, at, drag.group);
        drag.last = at;
        break;
      case "erase":
        for (const c of line(drag.last, at)) eraseAt(c, drag.group);
        drag.last = at;
        break;
      case "rect":
      case "mark":
        o.rect = clipRect(store.doc(), rectOf(drag.from, at));
        o.rectColor = drag.erase ? PAL.rose : PAL.gold;
        if (o.rect.w <= 0 || o.rect.h <= 0) o.rect = null;
        break;
      case "thing": {
        const { index, grab, group } = drag;
        const t = store.doc().things[index];
        const to = { x: at.x - grab.x, y: at.y - grab.y };
        if (view.has(to) && (t.x !== to.x || t.y !== to.y)) store.change((d) => Object.assign(d.things[index], to), group);
        break;
      }
      case "area":
        o.rect = { ...drag.origin, x: drag.origin.x + at.x - drag.from.x, y: drag.origin.y + at.y - drag.from.y };
        o.rectColor = PAL.gold;
        break;
    }
  }

  function up() {
    const d = drag;
    drag = null;
    const rect = o.rect;
    o.rect = null;
    store.endGroup();
    if (d?.type === "rect" && rect) {
      const ch = d.erase || item.type !== "tile" ? EMPTY : item.ch;
      store.change((k) => (d.erase ? clearArea(k, rect) : fill(k, rect, ch)));
    } else if (d?.type === "mark" && rect && (rect.w > 1 || rect.h > 1)) store.select({ type: "area", rect });
    else if (d?.type === "area" && rect && (rect.x !== d.origin.x || rect.y !== d.origin.y)) {
      store.change((k) => {
        clearArea(k, d.origin);
        paste(k, d.clip, rect);
      });
      const left = clipRect(store.doc(), rect);
      if (left.w > 0 && left.h > 0) store.select({ type: "area", rect: left });
      else store.clearSelection();
    }
    refresh();
  }

  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("pointerleave", () => !drag && (o.hover = null));
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) view.stepZoom(e.deltaY < 0 ? 1 : -1, e.clientX, e.clientY);
    else {
      const k = e.deltaMode === 1 ? 30 : 1;
      view.panBy(-(e.shiftKey ? e.deltaY : e.deltaX) * k, -(e.shiftKey ? 0 : e.deltaY) * k);
    }
    host.changed();
  }, { passive: false });

  const api = {
    mode: () => mode,
    activeItem: () => (mode === "brush" || mode === "rect" ? item.id : null),
    setMode,
    pick(next: Item) {
      item = next;
      host.say(`${next.label}: ${next.tip}`);
      setMode(mode === "rect" && next.type === "tile" ? "rect" : "brush");
    },
    stamp(clip: Clip, text: string) {
      store.clearSelection();
      picking = null;
      o.stamp = clip;
      host.say(text);
      refresh();
    },
    /** El próximo clic elige una casilla. */
    pickCell(text: string, then: (at: Feet) => void) {
      o.stamp = null;
      picking = then;
      host.say(text);
      refresh();
      picking = then;
    },
    cancel() {
      o.stamp = null;
      o.rect = null;
      picking = null;
      drag = null;
      store.clearSelection();
      refresh();
    },
    holdSpace(on: boolean) {
      if (space === on) return;
      space = on;
      refresh();
    },
    copy(cut = false) {
      const sel = store.selection();
      const t = store.selectedThing();
      if (sel.type === "area") clipboard = copyArea(store.doc(), sel.rect);
      else if (t) clipboard = { w: 1, h: 1, map: [store.doc().map[t.y][t.x]], things: [{ ...t, x: 0, y: 0 }] };
      else return host.say("Marcá una zona o elegí algo con Seleccionar para copiarlo.", true);
      if (cut) api.remove();
      host.say(cut ? "Cortado. Ctrl+V para pegarlo." : "Copiado. Ctrl+V para pegarlo.");
    },
    paste() {
      if (clipboard) api.stamp(clipboard, "Hacé clic donde va. Esc para soltarlo.");
      else host.say("No hay nada copiado todavía.", true);
    },
    duplicate() {
      const t = store.selectedThing();
      if (!t) return;
      const at = { x: Math.min(store.doc().map[0].length - 1, t.x + 2), y: t.y };
      let made: number | string = -1;
      store.change((d) => {
        made = place(d, { ...t, ...at });
        return typeof made === "string" ? CANCEL : null;
      });
      if (typeof made === "string") host.say(made, true);
      else store.select({ type: "thing", index: made });
    },
    remove() {
      const sel = store.selection();
      if (sel.type === "none") return;
      store.change((d) => (sel.type === "area" ? clearArea(d, sel.rect) : void d.things.splice(sel.index, 1)));
      store.clearSelection();
    },
    refresh,
  };
  return api;
}

export type ToolApi = ReturnType<typeof createTools>;
