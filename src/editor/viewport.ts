import type { LegResult } from "@/editor/check";
import { inside, thingBox, type Clip } from "@/editor/ops";
import type { Preview } from "@/editor/preview";
import type { Store } from "@/editor/store";
import { isRole } from "@/game/elements";
import { drawGiantMark } from "@/game/giant/giantMarks";
import { lampsInOrder, type Thing } from "@/game/levelDoc";
import { TILES } from "@/game/tiles";
import { walkSpan } from "@/game/foes";
import { TILE, type Feet, type TRect } from "@/game/levelTypes";
import { createLighting } from "@/game/lighting";
import { PAL, TINT_COLOR } from "@/game/palette";
import { drawBackground, type View } from "@/game/render";
import { drawCastSpots } from "@/game/cast/castDraw";
import { drawScene, drawSceneFront, drawSceneGlow, sceneLights } from "@/game/scene";
import { buildSprites } from "@/game/sprites";
import { updateMovers } from "@/game/stage";

/** La ventana sobre el nivel: cámara, zoom y todo lo que se dibuja encima del juego. */

const ZOOMS = [0.5, 1, 2, 3, 4, 5, 6, 8];
const MARGIN = 48;

export type Overlay = {
  /** Casilla bajo el mouse. */
  hover: Feet | null;
  /** Zona que se está por pintar o marcar. */
  rect: TRect | null;
  rectColor: string;
  /** Trozo copiado o sala que sigue al mouse. */
  stamp: Clip | null;
  /** Lo que se pondría al hacer clic. */
  ghost: Thing | string | null;
  legs: LegResult[];
};

export type ViewOptions = { grid: boolean; dark: boolean; animate: boolean };

export function createViewport(canvas: HTMLCanvasElement, store: Store, preview: Preview) {
  const ctx = canvas.getContext("2d")!;
  const off = document.createElement("canvas");
  const og = off.getContext("2d")!;
  const lighting = createLighting();
  const sprites = buildSprites();
  const options: ViewOptions = { grid: true, dark: false, animate: true };
  const overlay: Overlay = { hover: null, rect: null, rectColor: PAL.gold, stamp: null, ghost: null, legs: [] };
  /** Esquina de la vista, en píxeles del juego. */
  const cam = { x: 0, y: 0 };
  let zoom = 3;
  let dpr = 1;
  let t = 0;
  let last = performance.now();
  let raf = 0;

  const size = () => ({ w: canvas.width / zoom, h: canvas.height / zoom });

  function clampCam() {
    const { w, h } = size();
    const s = preview.stage();
    const fit = (v: number, len: number, view: number) => (len + MARGIN * 2 <= view ? (len - view) / 2 : Math.max(-MARGIN, Math.min(len + MARGIN - view, v)));
    cam.x = fit(cam.x, s.pxW, w);
    cam.y = fit(cam.y, s.pxH, h);
  }

  function resize() {
    dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
    clampCam();
  }

  /** Punto de la pantalla en casillas, con decimales. */
  function toTiles(clientX: number, clientY: number): Feet {
    const r = canvas.getBoundingClientRect();
    return { x: (((clientX - r.left) * dpr) / zoom + cam.x) / TILE, y: (((clientY - r.top) * dpr) / zoom + cam.y) / TILE };
  }

  function setZoom(next: number, clientX?: number, clientY?: number) {
    const r = canvas.getBoundingClientRect();
    const px = ((clientX ?? r.left + r.width / 2) - r.left) * dpr;
    const py = ((clientY ?? r.top + r.height / 2) - r.top) * dpr;
    const at = { x: px / zoom + cam.x, y: py / zoom + cam.y };
    zoom = next;
    cam.x = at.x - px / zoom;
    cam.y = at.y - py / zoom;
    clampCam();
  }

  const stepZoom = (dir: 1 | -1, x?: number, y?: number) => {
    const i = ZOOMS.indexOf(zoom) + dir;
    if (i >= 0 && i < ZOOMS.length) setZoom(ZOOMS[i], x, y);
  };

  function centerOn(p: Feet) {
    const { w, h } = size();
    cam.x = p.x * TILE - w / 2;
    cam.y = p.y * TILE - h / 2;
    clampCam();
  }

  /** Elige el zoom más grande con el que se ve el alto del nivel y va al inicio. */
  function home() {
    const s = preview.stage();
    zoom = [...ZOOMS].reverse().find((z) => (s.pxH + 24) * z <= canvas.height && z <= 4) ?? 2;
    zoom = Math.max(2, zoom);
    const start = store.doc().things.find((k) => k.kind === "start");
    centerOn(start ?? { x: 0, y: s.def.h });
  }

  // ---------- Dibujo ----------

  const sx = (tx: number) => (tx * TILE - cam.x) * zoom;
  const sy = (ty: number) => (ty * TILE - cam.y) * zoom;

  function box(r: TRect, color: string, fillAlpha = 0, dash = false) {
    const [x, y, w, h] = [sx(r.x), sy(r.y), r.w * TILE * zoom, r.h * TILE * zoom];
    if (fillAlpha) {
      ctx.globalAlpha = fillAlpha;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, dpr);
    ctx.setLineDash(dash ? [5 * dpr, 4 * dpr] : []);
    ctx.strokeRect(x, y, w, h);
    ctx.setLineDash([]);
  }

  function label(text: string, x: number, y: number, color: string) {
    ctx.font = `600 ${11 * dpr}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    const w = ctx.measureText(text).width + 8 * dpr;
    ctx.fillStyle = PAL.void;
    ctx.fillRect(x - w / 2, y - 15 * dpr, w, 15 * dpr);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y - dpr);
  }

  function drawGrid() {
    const s = preview.stage();
    if (!options.grid || zoom * TILE < 12) return;
    const lines = (every: number, alpha: number) => {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = PAL.stoneEdge;
      for (let x = 0; x <= s.def.w; x += every) ctx.fillRect(Math.round(sx(x)), sy(0), 1, s.pxH * zoom);
      for (let y = 0; y <= s.def.h; y += every) ctx.fillRect(sx(0), Math.round(sy(y)), s.pxW * zoom, 1);
      ctx.globalAlpha = 1;
    };
    lines(1, 0.14);
    lines(5, 0.2);
  }

  /** Hasta dónde llega lo elegido: recorridos, zonas y luces. Se deduce de los datos que tiene. */
  function drawReach(thing: Thing) {
    const s = preview.stage();
    const b = thingBox(thing);
    const foe = isRole(thing.kind, "foe");
    if (thing.axis && thing.amp) {
      const far = thing.axis === "y" ? { x: b.x, y: b.y - thing.amp, w: b.w, h: b.h + thing.amp * 2 } : { x: b.x - thing.amp, y: b.y, w: b.w + thing.amp * 2, h: b.h };
      box(far, foe ? PAL.rose : PAL.sparkLight, 0.1, true);
    } else if (foe) {
      const { from, to } = walkSpan(thing, thing.amp ?? 4, s.grid);
      box({ x: from - 0.3, y: b.y, w: to - from + 1.6, h: b.h }, PAL.rose, 0.1, true);
    }
    if (isRole(thing.kind, "effect") && thing.w && thing.h) box({ x: thing.x, y: thing.y + 1 - thing.h, w: thing.w, h: thing.h }, PAL.ember, 0.06, true);
    // desde dónde empieza a caer
    if (thing.kind === "fist") box({ x: b.x + b.w / 2 - (thing.amp ?? 9), y: b.y, w: (thing.amp ?? 9) + b.w / 2, h: b.h }, PAL.rose, 0.08, true);
    if (thing.r) {
      ctx.strokeStyle = TINT_COLOR[thing.tint ?? "gold"];
      ctx.setLineDash([5 * dpr, 4 * dpr]);
      ctx.beginPath();
      ctx.arc(sx(thing.x + 0.5), sy(thing.y + 0.5), thing.r * TILE * zoom, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  /** Número de circuito, para ver qué interruptor abre qué compuerta. */
  function drawCircuits() {
    for (const thing of store.doc().things) if (thing.channel) label(`⚡${thing.channel}`, sx(thing.x + 0.5), sy(thingBox(thing).y - 0.1), PAL.sparkLight);
  }

  /** Lo que en el juego no tiene cuerpo necesita una marca para poder agarrarlo. */
  function drawMarkers() {
    for (const thing of store.doc().things) {
      if (thing.kind === "rise") box(thingBox(thing), PAL.rose, 0.05, true);
      if (thing.kind === "abyss") box({ x: thing.x, y: thing.y - 4, w: 0.1, h: 12 }, PAL.rose, 0, true);
      if (isRole(thing.kind, "effect")) {
        const color = thing.kind === "glow" ? TINT_COLOR[thing.tint ?? "gold"] : PAL.sparkLight;
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        const [x, y, r] = [sx(thing.x + 0.5), sy(thing.y + 0.5), 0.36 * TILE * zoom];
        ctx.moveTo(x, y - r);
        ctx.lineTo(x + r, y);
        ctx.lineTo(x, y + r);
        ctx.lineTo(x - r, y);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    if (zoom < 2) return;
    drawCircuits();
    lampsInOrder(store.doc()).forEach((l, i) => label(`${i + 1}`, sx(l.x + 0.5), sy(l.y - 1.4), PAL.gold));
    const start = store.doc().things.find((k) => k.kind === "start");
    if (start) label("INICIO", sx(start.x + 0.5), sy(start.y - 0.9), PAL.emberLight);
  }

  function drawStamp(clip: Clip, at: Feet) {
    ctx.globalAlpha = 0.75;
    clip.map.forEach((row, y) => [...row].forEach((ch, x) => {
      if (!TILES[ch]) return;
      ctx.fillStyle = TILES[ch].mini;
      ctx.fillRect(sx(at.x + x), sy(at.y + y), TILE * zoom, TILE * zoom);
    }));
    ctx.globalAlpha = 1;
    for (const thing of clip.things) box(thingBox({ ...thing, x: thing.x + at.x, y: thing.y + at.y }), PAL.gold, 0.35);
    box({ ...at, w: clip.w, h: clip.h }, PAL.gold, 0, true);
  }

  function drawLegs() {
    for (const leg of overlay.legs) {
      ctx.strokeStyle = leg.mark ? PAL.leaf : PAL.rose;
      ctx.lineWidth = 2 * dpr;
      ctx.setLineDash(leg.mark ? [] : [8 * dpr, 6 * dpr]);
      ctx.beginPath();
      leg.path.forEach((p, i) => (i ? ctx.lineTo(sx(p.x / TILE), sy(p.y / TILE)) : ctx.moveTo(sx(p.x / TILE), sy(p.y / TILE))));
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  function drawOverlay() {
    const s = preview.stage();
    box({ x: 0, y: 0, w: s.def.w, h: s.def.h }, PAL.stoneEdge);
    drawGrid();
    drawMarkers();
    drawLegs();
    const sel = store.selection();
    const thing = store.selectedThing();
    if (thing) {
      drawReach(thing);
      box(thingBox(thing), PAL.gold, 0.12);
    }
    if (sel.type === "area") box(sel.rect, PAL.gold, 0.1, true);
    if (overlay.rect) box(overlay.rect, overlay.rectColor, 0.22);
    const at = overlay.hover;
    if (!at) return;
    if (overlay.stamp) drawStamp(overlay.stamp, at);
    else if (overlay.ghost && !overlay.rect) {
      if (typeof overlay.ghost === "string") box({ ...at, w: 1, h: 1 }, TILES[overlay.ghost]?.mini ?? PAL.rose, 0.45);
      else {
        const ghost = { ...overlay.ghost, ...at };
        box(thingBox(ghost), PAL.gold, 0.2);
        drawReach(ghost);
      }
    }
  }

  function draw() {
    const s = preview.stage();
    const w = Math.ceil(canvas.width / zoom) + 1;
    const h = Math.ceil(canvas.height / zoom) + 1;
    if (off.width !== w || off.height !== h) {
      off.width = w;
      off.height = h;
      og.imageSmoothingEnabled = false;
    }
    // la vista del juego usa píxeles enteros: lo que sobra se corre al agrandar
    const camX = Math.floor(cam.x);
    const camY = Math.floor(cam.y);
    const view: View = { g: og, w, h, camX, camY, t, sprites };
    og.fillStyle = PAL.void;
    og.fillRect(0, 0, w, h);
    og.save();
    og.beginPath();
    og.rect(-camX, -camY, s.pxW, s.pxH);
    og.clip();
    drawBackground(view, s);
    drawScene(view, s);
    drawCastSpots(view, s.cast);
    drawSceneFront(view, s);
    if (options.dark) {
      lighting.resize(w, h);
      const lights = sceneLights(s, t, camX, camY, w, h);
      if (overlay.hover) lights.push({ x: overlay.hover.x * TILE + 4, y: overlay.hover.y * TILE + 4, r: 74, a: 1, tint: "ember" });
      og.drawImage(lighting.render(lights, camX, camY, 0), 0, 0);
    }
    drawSceneGlow(view, s);
    for (const k of store.doc().things) drawGiantMark(og, k.kind, (k.x + 0.5) * TILE - camX, (k.y + 1) * TILE - camY, k.kind === "fist" ? (k.w ?? 4) * TILE : 0);
    og.restore();
    const start = store.doc().things.find((k) => k.kind === "start");
    if (start) {
      const robot = sprites.hero.idle;
      og.drawImage(robot.right, (start.x + 0.5) * TILE - robot.w / 2 - camX, (start.y + 1) * TILE - robot.h - camY);
    }
    ctx.imageSmoothingEnabled = zoom < 1;
    ctx.fillStyle = "#020205";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(off, -(cam.x - camX) * zoom, -(cam.y - camY) * zoom, w * zoom, h * zoom);
    drawOverlay();
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
    last = now;
    if (document.hidden || !canvas.width) return;
    if (options.animate) {
      t += dt;
      updateMovers(preview.stage(), dt);
    }
    draw();
  }

  return {
    options,
    overlay,
    resize,
    toTiles,
    stepZoom,
    centerOn,
    home,
    clampCam,
    zoomLabel: () => `${Math.round((zoom / dpr) * 100)}%`,
    panBy(dx: number, dy: number) {
      cam.x -= (dx * dpr) / zoom;
      cam.y -= (dy * dpr) / zoom;
      clampCam();
    },
    /** ¿La casilla está dentro del nivel? */
    has: (p: Feet) => inside({ x: 0, y: 0, w: preview.stage().def.w, h: preview.stage().def.h }, p),
    start() {
      cancelAnimationFrame(raf);
      last = performance.now();
      raf = requestAnimationFrame(frame);
    },
    stop: () => cancelAnimationFrame(raf),
  };
}

export type Viewport = ReturnType<typeof createViewport>;
