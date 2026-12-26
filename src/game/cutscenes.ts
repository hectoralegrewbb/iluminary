import type { CutId } from "@/game/campaign";
import { FOREST } from "@/game/decor/forest";
import { dot, rand, type Frame, type Prop } from "@/game/decor/kit";
import { NEON, PAL } from "@/game/palette";
import type { SpriteBank } from "@/game/sprites";
import { BACKDROPS } from "@/game/themes/backdrops";
import { bands } from "@/game/themes/kit";

/** Escenas de paso entre etapas. Sin una palabra: lo que se ve alcanza. */

type G = CanvasRenderingContext2D;
type Scene = { /** Segundos hasta que sigue sola. */ length: number; draw: (g: G, w: number, h: number, t: number, sprites: SpriteBank) => void };

const cache = new Map<string, HTMLCanvasElement>();

function baked(key: string, w: number, h: number, paint: (g: G) => void): HTMLCanvasElement {
  const id = `${key}:${w}x${h}`;
  let c = cache.get(id);
  if (!c) {
    c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    paint(c.getContext("2d")!);
    if (cache.size > 6) cache.clear();
    cache.set(id, c);
  }
  return c;
}

const ease = (k: number) => k * k * (3 - 2 * k);
const span = (t: number, a: number, b: number) => Math.max(0, Math.min(1, (t - a) / (b - a)));

function fade(g: G, w: number, h: number, a: number) {
  if (a <= 0) return;
  g.globalAlpha = Math.min(1, a);
  dot(g, 0, 0, PAL.void, w, h);
  g.globalAlpha = 1;
}

const frame = (g: G, w: number, h: number, t: number, powered = false): Frame => ({ g, camX: 0, camY: 0, w, h, t, powered, hero: { x: -999, y: -999 } });
const prop = (p: Partial<Prop> & Pick<Prop, "kind">): Prop => ({ x: 0, y: 0, px: 0, py: 0, fall: 0, seed: 3, bend: 0, vel: 0, cool: 0, wear: 0, lost: 0, touched: false, zap: 0, ...p });

/** Borde del banco de nubes. */
const cloud = (x: number) => Math.round(Math.sin(x * 0.07) * 5 + Math.sin(x * 0.023 + 2) * 7);

/** Sale de los escombros y la cámara sube hasta la ciudad, que se va encendiendo. */
function drawCity(g: G, w: number, h: number, t: number, sprites: SpriteBank) {
  const tall = h * 2;
  const back = baked("city", w + 60, tall, (c) => {
    bands(c, w + 60, tall, [PAL.hullVoid, "#0b1030", "#1b1746", "#3a2160", "#20122e", PAL.void]);
    c.save();
    // las torres del tema, solo en la mitad de arriba
    c.drawImage(baked("cityFar", w + 60, h, (k) => BACKDROPS.skyline.paint(k, w + 60, h, 4242, "far")), 0, 0);
    c.restore();
    // un banco de nubes separa la ciudad de lo que quedó abajo
    for (let x = 0; x < w + 60; x++) {
      const top = h - 16 + cloud(x);
      for (let y = top; y < h + 46; y++) if (y < h + 14 || (x * 7 + y * 5) % 11 > ((y - h - 14) / 32) * 11) dot(c, x, y, y < top + 2 ? "#6a4590" : "#33205a");
    }
  });
  const up = ease(span(t, 2, 6.5));
  const y = Math.round(-h * (1 - up));
  g.drawImage(back, -Math.round(up * 30), y);
  // se prenden de a tandas: hasta entonces la ciudad es una mancha
  const dark = 1 - span(t, 4.2, 7.5);
  if (dark > 0) {
    for (let x = 0; x < w; x++) {
      const own = Math.max(0, Math.min(1, dark * 1.8 - rand(Math.floor(x / 24) * 24) * 0.8));
      g.globalAlpha = own * 0.78;
      dot(g, x, y, PAL.hullVoid, 1, h - 16 + cloud(x + Math.round(up * 30)));
    }
    g.globalAlpha = 1;
  }
  // borde de escombros y el robot que asoma
  const ground = Math.round(h * 0.74 + up * h);
  for (let x = 0; x < w; x += 2) {
    const hole = Math.max(0, 1 - Math.abs(x - w / 2) / 26);
    const top = ground + Math.round(Math.sin(x * 0.11) * 5 + Math.sin(x * 0.043) * 9) + Math.round(ease(hole) * 14);
    dot(g, x, top, PAL.stoneDark, 2, h * 2);
    dot(g, x, top, PAL.stoneEdge, 2, 1);
  }
  const climb = ease(span(t, 0.6, 1.8));
  const hero = sprites.hero[t < 1.8 ? "jump" : Math.floor(t * 2) % 7 ? "idle" : "blink"];
  const hx = Math.round(w / 2 - hero.w / 2);
  const hy = ground + 14 - Math.round(climb * 12) - hero.h;
  g.drawImage(hero.right, hx, hy);
  // cruza una hilera de máquinas, sin mirarlo
  for (let i = 0; i < 4; i++) {
    const mx = ((t - 5) * 46 - i * 26) % (w + 200);
    if (t > 5) dot(g, mx, h * 0.62 + Math.sin(t * 2 + i) * 3, i % 2 ? NEON.rose[2] : PAL.bone, 3, 2);
  }
  fade(g, w, h, 1 - t);
}

/** La nave cae en pedazos; el robot también. Después, silencio, y el bosque que se enciende. */
function drawForest(g: G, w: number, h: number, t: number, sprites: SpriteBank) {
  if (t < 4.2) {
    bands(g, w, h, [PAL.hullVoid, "#0b1030", "#1b1746", "#30204a"]);
    const drop = t * 90;
    for (let i = 0; i < 24; i++) {
      const x = rand(i) * w;
      const y = ((rand(i + 9) * h * 1.6 + drop * (0.6 + rand(i + 4))) % (h * 1.4)) - 30;
      const s = 3 + Math.floor(rand(i + 2) * 12);
      dot(g, x, y, i % 3 ? PAL.hullDark : PAL.hull, s, s * 0.7);
      dot(g, x, y, PAL.hullLight, s, 1);
      for (let k = 1; k < 9; k++) dot(g, x + s / 2 + Math.sin(t * 9 + k + i) * 2, y - k * 4, k < 3 ? NEON.gold[2] : k < 6 ? NEON.ember[1] : PAL.emberDeep, 2, 3);
    }
    const hx = w / 2 + Math.sin(t * 1.4) * 14;
    const hy = h * 0.2 + ease(span(t, 0, 4)) * h * 0.35;
    const s = sprites.hero[Math.floor(t * 6) % 2 ? "fall" : "jump"];
    g.drawImage(Math.floor(t * 3) % 2 ? s.right : s.left, Math.round(hx - s.w / 2), Math.round(hy));
    fade(g, w, h, 1 - t * 1.6);
    // llega a la niebla de abajo
    fade(g, w, h, span(t, 3.3, 4.1));
    return;
  }
  const k = t - 4.2;
  g.drawImage(baked("forest", w, h, (c) => BACKDROPS.woods.paint(c, w, h, 777, "far")), 0, 0);
  const ground = h - 30;
  dot(g, 0, ground, PAL.barkDark, w, 30);
  for (let x = 0; x < w; x++) {
    const tuft = Math.floor(rand(x) * 4);
    dot(g, x, ground - tuft, PAL.mossGlowDark, 1, tuft + 2);
  }
  const f = frame(g, w, h, t);
  FOREST.glowtree(f, prop({ kind: "glowtree", h: 13, tint: "spark" }), Math.round(w * 0.17), ground);
  FOREST.glowtree(f, prop({ kind: "glowtree", h: 10, tint: "rose", flip: true, seed: 7 }), Math.round(w * 0.84), ground);
  FOREST.glowtree(f, prop({ kind: "glowtree", h: 16, tint: "life", seed: 5 }), Math.round(w * 0.62), ground);
  // la oscuridad se corre desde donde cayó
  const hx = Math.round(w * 0.4);
  const reach = ease(span(k, 1.2, 5)) * w;
  g.globalAlpha = 0.94;
  for (let y = 0; y < h; y += 2) {
    const dy = y - ground;
    const half = reach * reach > dy * dy ? Math.sqrt(reach * reach - dy * dy) : 0;
    const jag = Math.sin(y * 0.2 + t * 2) * 5;
    dot(g, 0, y, PAL.barkVoid, Math.max(0, hx - half + jag), 2);
    dot(g, hx + half + jag, y, PAL.barkVoid, w, 2);
  }
  g.globalAlpha = 1;
  const hero = sprites.hero[k < 1.8 ? "blink" : Math.floor(t * 2) % 6 ? "idle" : "blink"];
  g.drawImage(hero.right, hx - 5, ground - hero.h + 1);
  for (let i = 0; i < 18; i++) {
    const a = (t * 0.08 + rand(i)) % 1;
    if (Math.abs(rand(i + 3) * w - hx) < reach) dot(g, rand(i + 3) * w + Math.sin(t + i) * 8, ground - a * h * 0.8, i % 2 ? PAL.mossGlow : PAL.violet);
  }
  fade(g, w, h, 1 - k * 1.5);
}

/** La máquina dispara y la tapa del cielo, por fin, se abre. */
function drawSky(g: G, w: number, h: number, t: number, sprites: SpriteBank) {
  const open = ease(span(t, 4.2, 8.6));
  const ground = h - 26;
  bands(g, w, h, open > 0.35 ? [PAL.skyTop, PAL.skyMid, PAL.skyLow, PAL.skyWarm] : [PAL.skyWarm, PAL.skyWarm, PAL.skyLow]);
  const cx = Math.round(w / 2);
  const gap = Math.round(open * w * 0.62 + span(t, 3.2, 4.2) * 5);
  // la tapa: placas enormes con costillas, que se corren a los costados
  for (const s of [-1, 1]) {
    for (let y = 0; y < ground; y += 2) {
      const curve = Math.round(Math.sin((y / ground) * Math.PI) * 12);
      const jag = Math.round(rand(Math.floor(y / 6) + s) * 5);
      const edge = gap + jag - curve * open;
      const x = s < 0 ? 0 : cx + edge;
      const len = s < 0 ? Math.max(0, cx - edge) : Math.max(0, w - x);
      dot(g, x, y, y % 26 < 3 ? PAL.barkDark : PAL.barkVoid, len, 2);
      if (gap > 1) dot(g, s < 0 ? cx - edge - 2 : x, y, PAL.gold, 2, 2);
    }
  }
  if (gap > 2) {
    // el chorro de sol que entra
    g.globalAlpha = 0.18 + open * 0.25;
    for (let y = 0; y < ground; y += 2) dot(g, cx - gap * 0.7 - y * 0.25, y, PAL.sun, gap * 1.4 + y * 0.5, 1);
    g.globalAlpha = 1;
  }
  dot(g, 0, ground, open > 0.5 ? PAL.moss : PAL.barkDark, w, 26);
  for (let x = 0; x < w; x++) dot(g, x, ground - Math.floor(rand(x) * 4), open > 0.5 ? PAL.leaf : PAL.mossGlowDark, 1, 4);
  const powered = t > 1.2 && t < 9;
  const shake = powered && open < 1 ? Math.round(Math.sin(t * 50)) : 0;
  FOREST.machine(frame(g, w, h, t, powered), prop({ kind: "machine" }), cx + shake, ground);
  const hero = sprites.hero[Math.floor(t * 2) % 7 ? "idle" : "blink"];
  g.drawImage(hero.right, Math.round(w * 0.24), ground - hero.h + 1);
  fade(g, w, h, 1 - t);
  if (t > 9.2) {
    g.globalAlpha = span(t, 9.2, 10);
    dot(g, 0, 0, PAL.sun, w, h);
    g.globalAlpha = 1;
  }
}

export const CUTSCENES: Record<CutId, Scene> = {
  city: { length: 10, draw: drawCity },
  forest: { length: 11, draw: drawForest },
  sky: { length: 10, draw: drawSky },
};
