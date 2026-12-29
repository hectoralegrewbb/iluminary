import { drawFlyer } from "@/game/cast/flyerArt";
import { ease, fade, mix, span, zoomed } from "@/game/cutKit";
import { dot, rand } from "@/game/decor/kit";
import { ACTS, TIMES, type Beat, type Shot } from "@/game/finale/acts";
import { CLEARING, clearingPlace, pitPlace } from "@/game/finale/grounds";
import { drawHeaven } from "@/game/finale/heaven";
import { drawMemory, prepareMemory } from "@/game/finale/memories";
import type { Ending } from "@/game/finale/outcome";
import { drawPlace, stepPlace } from "@/game/finale/place";
import { drawTextCentered } from "@/game/font";
import { drawEmote, stretchArm } from "@/game/hero/heroDraw";
import type { Eye, Stance } from "@/game/hero/suit";
import { keptCanvas } from "@/game/keptCanvas";
import type { Light } from "@/game/lighting";
import { HEART, drawMachine, drawRay, machineLights, wholeMachine, type MachineState } from "@/game/machine/machineArt";
import { PAL } from "@/game/palette";
import type { View } from "@/game/render";
import type { SpriteBank } from "@/game/sprites";
import { shaft } from "@/game/themes/backdrops/kit";

/**
 * Los finales, dibujados como el juego: un nivel de verdad con su luz y los mismos sprites. Para ver de
 * cerca se dibuja menos lugar y se muestra al doble, así todos los píxeles del cuadro miden lo mismo.
 */

type G = CanvasRenderingContext2D;
type Spot = { x: number; y: number };

/** Franjas negras de cine. */
const BAR = 13;
const groundOf = (w: number, h: number) => (h > w ? Math.round(h * 0.7) : h - 34);

const machineOf = (b: Beat): MachineState => wholeMachine({ charge: b.charge, failing: b.failing, powered: b.powered, bloom: b.bloom });

// ---------- quienes están ----------

const eyeOf = ({ hero }: Beat, t: number): Eye => {
  const { mood, look } = hero;
  if (mood === "closed" || hero.stand === "off") return "closed";
  if (mood === "happy") return "happy";
  if (mood === "open" && (t * 0.37) % 1 < 0.045) return "closed";
  return look.y < -0.5 ? (look.x < -0.4 ? "backUp" : "up") : look.x < -0.4 ? "back" : "front";
};
const stanceOf = ({ hero }: Beat, t: number): Stance =>
  hero.stand === "run" ? (["runA", "runB", "runC", "runB"] as const)[Math.floor(t * 11) % 4] : hero.stand === "stand" ? (hero.mood === "half" ? "sunk" : "stand") : "sit";

const dims = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
/** El mismo dibujo, sin luz. */
function unlit(img: HTMLCanvasElement): HTMLCanvasElement {
  let c = dims.get(img);
  if (!c) {
    c = keptCanvas();
    Object.assign(c, { width: img.width, height: img.height });
    const g = c.getContext("2d")!;
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = "source-atop";
    g.globalAlpha = 0.6;
    dot(g, 0, 0, PAL.night, c.width, c.height);
    dims.set(img, c);
  }
  return c;
}

/** b10s en su lugar. Devuelve de dónde sale su luz: la mano, si la levanta, o el pecho. */
function drawHero(v: View, b: Beat, x: number, ground: number): Spot {
  const { g, t } = v;
  const { hero } = b;
  const s = v.sprites.body.pose(eyeOf(b, t), stanceOf(b, t));
  const [left, top] = [Math.round(x) - Math.floor(s.w / 2), ground - s.h + 1];
  g.drawImage(s.right, left, top);
  if (hero.light < 1) {
    // se apaga de a poco, parpadeando al final
    g.globalAlpha = hero.light < 0.2 && hero.light > 0 && Math.floor(t * 12) % 2 ? 0.5 : 1 - hero.light;
    g.drawImage(unlit(s.right), left, top);
    g.globalAlpha = 1;
  }
  const reach = Math.round(Math.abs(hero.reach?.y ?? 0));
  if (reach < 1) return { x, y: ground - 6 };
  return stretchArm(v, Math.round(x) - 1, ground, 1, reach, 1.15);
}

/** La energía va en gotas, en arco, hasta el corazón de la máquina. */
function drawStream(g: G, a: Spot, b: Spot, k: number, t: number, [soft, strong]: [string, string]) {
  if (k <= 0) return;
  for (let i = 0; i < 22; i++) {
    if (rand(i) > k) continue;
    const u = (t * (0.55 + rand(i + 3) * 0.3) + i / 22) % 1;
    const sway = Math.sin(u * Math.PI * 2 + i) * 5 * (1 - u);
    dot(g, a.x + (b.x - a.x) * u + sway, a.y + (b.y - a.y) * u - Math.sin(u * Math.PI) * 5, i % 3 ? soft : strong, i % 3 ? 1 : 2, i % 3 ? 1 : 2);
  }
}

const drawFly = (g: G, sprites: SpriteBank, x: number, y: number, t: number) => g.drawImage(sprites.firefly[Math.floor(t * 8) % 2].right, Math.round(x - 1), Math.round(y - 1));

function drawFlies(v: View, b: Beat, x: number, y: number, heart: Spot) {
  const { g, t, sprites } = v;
  for (let i = 0; i < b.flies; i++) {
    const a = t * (0.9 + (i % 4) * 0.2) + i * 2.4;
    drawFly(g, sprites, x + Math.cos(a) * (10 + (i % 5) * 3), y + Math.sin(a * 1.3) * (6 + (i % 3) * 3), t + i);
  }
  // las que suben a dar lo suyo
  for (let i = 0; i < b.sent; i++) {
    const u = (t * 0.45 + i / b.sent) % 1;
    const a = u * 7 + i * 2;
    drawFly(g, sprites, mix(x, heart.x, ease(u)) + Math.cos(a) * 14 * (1 - u), mix(y, heart.y, ease(u)) + Math.sin(a) * 5 * (1 - u), t + i);
  }
}

/** Donde se apagó uno, crecen flores: las mismas que despiertan al paso de b10s. */
function growFlowers(v: View, b: Beat, at: (x: number) => number, ground: number) {
  if (b.flowers <= 0) return;
  const spots = [...(b.hero.light < 0.1 ? [b.hero.x] : []), ...(b.d33 && b.d33.light < 0.1 ? [b.d33.x] : [])];
  for (const s of spots) for (let i = 0; i < 6; i++) {
    const grow = Math.max(0, Math.min(1, (b.flowers - rand(i + s) * 0.5) * 2.4));
    const art = v.sprites.life.flower.awake[(i % 3) * 2 + (grow < 1 ? 1 : 0)];
    const shown = Math.round(art.h * grow);
    if (shown) v.g.drawImage(art.right, 0, art.h - shown, art.w, shown, Math.round(at(s) - 14 + i * 5), ground + 1 - shown, art.w, shown);
  }
}

// ---------- el claro ----------

type Cam = { x: number; up: number; zoom: Shot["zoom"] };

/** Todo lo que hay en escena, visto desde `cam`. `w` y `h` son los de la pantalla entera. */
function drawClearing(g: G, w: number, h: number, t: number, sprites: SpriteBank, b: Beat, cam: Cam) {
  const z = cam.zoom;
  const [vw, vh] = [Math.ceil(w / z), Math.ceil(h / z)];
  const ground = groundOf(w, h);
  const base = { x: Math.round(CLEARING.x - w / 2), y: CLEARING.y - ground };
  const kick = t > TIMES.fire && t < TIMES.fire + 1.4 ? 1 - (t - TIMES.fire) / 1.4 : t > TIMES.opens && t < TIMES.opened ? 0.35 : 0;
  const shake = { x: Math.round(Math.sin(t * 61) * 3 * kick), y: Math.round(Math.sin(t * 47) * 2 * kick) };
  const camX = (z === 1 ? base.x : Math.round(CLEARING.x + cam.x - vw / 2)) + shake.x;
  const camY = (z === 1 ? base.y : Math.round(CLEARING.y - cam.up - vh / 2)) + shake.y;
  const v: View = { g, w: vw, h: vh, camX, camY, t, sprites };
  const place = clearingPlace();
  stepPlace(place, t, [{ x: CLEARING.x + b.hero.x, reach: 34 * b.hero.light }, { x: CLEARING.x, reach: b.sweep * w * 0.7 }]);
  const at = (x: number, up: number): Spot => ({ x: CLEARING.x + x - camX, y: CLEARING.y - up - camY });
  const floor = CLEARING.y - camY;
  const mid = at(0, 0).x;
  const heart = at(0, HEART);
  const hero = at(b.hero.x, 0);
  let hand: Spot = hero;
  const m = machineOf(b);
  drawPlace(v, place, {
    ambient: b.ambient,
    lights: lightsOf(b, m, t),
    behind: () => {
      drawHeaven(g, w, h, ground, t, b.open, base.x - camX, base.y - camY);
      if (b.powered) drawRay(g, mid, floor, t, Math.min(1, (t - TIMES.fire) * 3) * (1 - 0.55 * b.open));
      drawMachine(g, mid, floor, t, m);
    },
    among: () => {
      growFlowers(v, b, (x) => at(x, 0).x, floor);
      if (b.d33) drawMate(v, b, at(b.d33.x, b.d33.up));
      hand = drawHero(v, b, hero.x, floor);
    },
  });
  // lo que brilla va por encima de la oscuridad
  drawStream(g, hand, heart, b.hero.gives, t, b.failing ? [PAL.rose, PAL.bone] : [PAL.emberLight, PAL.emberHot]);
  if (b.d33) drawStream(g, at(b.d33.x, b.d33.up), heart, b.d33.gives, t, [PAL.spark, PAL.sparkLight]);
  drawFlies(v, b, hero.x, hero.y - 12, heart);
  if (b.hero.emote) drawEmote(v, hero.x, floor - sprites.body.crown.up, b.hero.emote);
  daylight(v, mid, floor, b);
}

function drawMate({ g, t }: View, b: Beat, at: Spot) {
  const d33 = b.d33!;
  drawFlyer(g, { ...at, lookX: d33.look.x, lookY: d33.look.y, eye: d33.mood === "half" ? "open" : d33.mood, light: d33.light, drag: b.hero.stand === "run" ? 1 : 0, rotors: d33.light > 0.05 && d33.up > 7 }, t);
  if (!d33.smoke) return;
  for (let i = 0; i < 6; i++) {
    const k = (t * 0.9 + i / 6) % 1;
    dot(g, at.x - k * 16 + Math.sin(i * 3) * 2, at.y - 5 - k * 14, k < 0.5 ? PAL.ash : PAL.ashDark, k < 0.4 ? 1 : 2, k < 0.4 ? 1 : 2);
  }
}

const lightsOf = (b: Beat, m: MachineState, t: number): Light[] => [
  ...machineLights(CLEARING.x, CLEARING.y, t, m),
  { x: CLEARING.x + b.hero.x, y: CLEARING.y - 8, r: 26 + b.hero.light * 44, a: 0.4 + b.hero.light * 0.55, tint: "ember" },
  ...(b.d33 ? [{ x: CLEARING.x + b.d33.x, y: CLEARING.y - b.d33.up, r: 20 + b.d33.light * 24, a: 0.4 + b.d33.light * 0.5, tint: "ember" as const }] : []),
  ...(b.flies ? [{ x: CLEARING.x + b.hero.x, y: CLEARING.y - 12, r: 40, a: 0.5, tint: "life" as const }] : []),
  ...(b.powered ? [{ x: CLEARING.x, y: CLEARING.y - 130, r: 90 + b.sweep * 360, a: 0.95, tint: "gold" as const }] : []),
];

/** Haces de sol y polen que cae de la flor. */
function daylight({ g, w, h, t }: View, x: number, floor: number, b: Beat) {
  if (b.open <= 0) return;
  for (let i = 0; i < 5; i++) shaft(g, x - 120 + i * 62, -4, Math.min(h, floor + 4), 8, 40, -46, i % 2 ? PAL.sun : PAL.skyWarm, b.open * (0.09 + 0.04 * Math.sin(t * 0.8 + i * 2)));
  for (let i = 0; i < 34; i++) {
    if (rand(i + 90) > b.sweep) continue;
    const a = (t * (0.05 + rand(i) * 0.06) + rand(i + 4)) % 1;
    dot(g, (rand(i + 8) * w + a * 50 + Math.sin(t * 1.2 + i) * 7) % w, a * floor, i % 3 ? PAL.sun : PAL.gold);
  }
}

// ---------- la película ----------

/** Entre dos planos cercanos la cámara se corre; no salta. */
const GLIDE = 1.2;
function camOf(shots: Shot[], n: number, t: number): Cam {
  const s = shots[n];
  const until = shots[n + 1]?.from ?? TIMES.end;
  const k = ease(span(t, s.from, until));
  const own = { x: mix(s.a.x, s.b.x, k), up: mix(s.a.up, s.b.up, k) };
  const last = shots[n - 1];
  if (!last || s.zoom === 1 || last.zoom !== s.zoom || t > s.from + GLIDE) return { ...own, zoom: s.zoom };
  const g = ease((t - s.from) / GLIDE);
  return { x: mix(last.b.x, own.x, g), up: mix(last.b.up, own.up, g), zoom: s.zoom };
}

export function drawFinale(g: G, w: number, h: number, t: number, sprites: SpriteBank, ending: Ending) {
  const { shots, beat } = ACTS[ending];
  const b = beat(t);
  const n = shots.reduce((last, s, i) => (t >= s.from ? i : last), 0);
  const shot = shots[n];
  if (shot.memory !== undefined) drawMemory(g, w, h, shot.memory, span(t, shot.from, shots[n + 1]?.from ?? TIMES.end), t, sprites);
  else {
    const cam = camOf(shots, n, t);
    zoomed(g, w, h, cam.zoom, (c) => drawClearing(c, w, h, t, sprites, b, cam));
  }
  // los lugares que vienen se arman en la oscuridad, de a uno
  if (t > TIMES.dark + 0.7 && t < TIMES.fire) pitPlace();
  for (let i = 0; i < 4; i++) if (t > TIMES.dark + 0.9 + i * 0.35 && t < TIMES.fire) prepareMemory(i);
  fade(g, w, h, 1 - t / 1.2);
  fade(g, w, h, b.white, PAL.sun);
  dot(g, 0, 0, PAL.void, w, BAR);
  dot(g, 0, h - BAR, PAL.void, w, BAR);
  // en la franja, para no tapar a nadie
  if (b.say) drawTextCentered(g, b.say, w / 2, h - BAR + 4, PAL.emberHot);
}

/** Cómo quedan los que quedan, mirando salir el sol: el último cuadro, para los créditos. */
export function drawFarewell(g: G, w: number, h: number, t: number, sprites: SpriteBank, ending: Ending) {
  const b: Beat = { ...ACTS[ending].beat(TIMES.wide), flowers: 1, white: 0, powered: false };
  drawClearing(g, w, h, TIMES.wide + t, sprites, b, { x: 0, up: 0, zoom: 1 });
}

