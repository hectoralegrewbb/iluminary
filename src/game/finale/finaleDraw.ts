import { drawFlyer } from "@/game/cast/flyerArt";
import { dot, rand } from "@/game/decor/kit";
import { ACTS, TIMES, ease, mix, type Beat, type Shot } from "@/game/finale/acts";
import { drawFlyerClose, drawHeroClose, type Zoom } from "@/game/finale/closeArt";
import { enlarge } from "@/game/finale/enlarge";
import { COUNT, drawMemory, prepareMemory } from "@/game/finale/memories";
import type { Ending } from "@/game/finale/outcome";
import { drawFlower, drawNear, drawShafts, drawTurf, drawValley } from "@/game/finale/valley";
import { drawTextCentered } from "@/game/font";
import type { Eye, Stance } from "@/game/hero/suit";
import { createLighting, type Light } from "@/game/lighting";
import { HEART, drawBigHeart, drawMachine, drawRay, machineLights, wholeMachine, type MachineState } from "@/game/machine/machineArt";
import { PAL } from "@/game/palette";
import type { SpriteBank } from "@/game/sprites";

/** Dibujo de los finales. Cada plano tiene su propio dibujo: nada se agranda a los cuadraditos. */

type G = CanvasRenderingContext2D;
type Spot = { x: number; y: number };

const GROUND = 24;
/** Franjas negras de cine. */
const BAR = 13;
const groundOf = (w: number, h: number) => (h > w ? Math.round(h * 0.74) : h - GROUND);
const lighting = createLighting();

const machineOf = (b: Beat): MachineState => wholeMachine({ charge: b.charge, failing: b.failing, powered: b.powered, bloom: b.bloom });
const stanceOf = (b: Beat, t: number): Stance => (b.hero.stand === "run" ? (["runA", "runB", "runC", "runB"] as const)[Math.floor(t * 11) % 4] : b.hero.stand === "off" ? "sit" : b.hero.stand);

/** La energía va en gotas, en arco, de una mano a la otra punta. */
function drawStream(g: G, a: Spot, b: Spot, k: number, t: number, z: number, [soft, strong]: [string, string]) {
  if (k <= 0) return;
  for (let i = 0; i < 26; i++) {
    if (rand(i) > k) continue;
    const u = (t * (0.55 + rand(i + 3) * 0.3) + i / 26) % 1;
    const sway = Math.sin(u * Math.PI * 2 + i) * 5 * z * (1 - u);
    const s = Math.max(1, Math.round((i % 3 ? 0.6 : 1) * z * (1 - u * 0.4)));
    dot(g, a.x + (b.x - a.x) * u + sway - s / 2, a.y + (b.y - a.y) * u - Math.sin(u * Math.PI) * 5 * z, i % 3 ? soft : strong, s, s);
  }
}

const streamColors = (b: Beat): [string, string] => (b.failing ? [PAL.rose, PAL.bone] : [PAL.emberLight, PAL.emberHot]);

function drawFlies(g: G, sprites: SpriteBank, b: Beat, x: number, y: number, z: number, t: number) {
  for (let i = 0; i < b.flies; i++) {
    const a = t * (0.9 + (i % 4) * 0.2) + i * 2.4;
    drawFly(g, sprites, x + Math.cos(a) * (10 + (i % 5) * 3) * z, y + Math.sin(a * 1.3) * (6 + (i % 3) * 3) * z, z, t + i);
  }
}

function drawFly(g: G, sprites: SpriteBank, x: number, y: number, z: number, t: number) {
  if (z === 1) return void g.drawImage(sprites.firefly[Math.floor(t * 8) % 2].right, Math.round(x - 1), Math.round(y - 1));
  const r = z * (0.3 + Math.max(0, Math.sin(t * 6)) * 0.2);
  g.globalAlpha = 0.35;
  dot(g, x - r * 2, y - r, PAL.fireflyDark, r * 4, r * 2);
  dot(g, x - r, y - r * 2, PAL.fireflyDark, r * 2, r * 4);
  g.globalAlpha = 1;
  dot(g, x - r, y - r, PAL.firefly, r * 2, r * 2);
}

/** Las luciérnagas que suben a dar lo suyo. */
function drawSent(g: G, sprites: SpriteBank, b: Beat, from: Spot, to: Spot, z: number, t: number) {
  for (let i = 0; i < b.sent; i++) {
    const u = (t * 0.45 + i / Math.max(1, b.sent)) % 1;
    const a = u * 7 + i * 2;
    drawFly(g, sprites, mix(from.x, to.x, ease(u)) + Math.cos(a) * 14 * z * (1 - u), mix(from.y, to.y, ease(u)) + Math.sin(a) * 5 * z * (1 - u), z, t + i);
  }
}

function drawSmoke(g: G, x: number, y: number, z: number, t: number) {
  for (let i = 0; i < 7; i++) {
    const k = (t * 0.8 + i / 7) % 1;
    const s = z * (0.6 + k * 1.6);
    g.globalAlpha = 0.7 * (1 - k);
    dot(g, x - k * 12 * z + Math.sin(i * 3) * z, y - (4 + k * 12) * z, k < 0.4 ? PAL.ash : PAL.ashDark, s, s);
  }
  g.globalAlpha = 1;
}

// ---------- plano general ----------

const eyeOf = (b: Beat): Eye => {
  const { mood, look } = b.hero;
  if (mood === "closed" || b.hero.stand === "off") return "closed";
  if (mood === "happy") return "happy";
  return look.y < -0.5 ? (look.x < -0.4 ? "backUp" : "up") : look.x < -0.4 ? "back" : "front";
};

function drawWide(g: G, w: number, h: number, t: number, sprites: SpriteBank, b: Beat) {
  const ground = groundOf(w, h);
  const cx = Math.round(w / 2);
  const kick = t > TIMES.fire && t < TIMES.fire + 1.4 ? 1 - (t - TIMES.fire) / 1.4 : t > TIMES.opens && t < TIMES.opened ? 0.35 : 0;
  g.save();
  g.translate(Math.round(Math.sin(t * 61) * 3 * kick), Math.round(Math.sin(t * 47) * 2 * kick));
  drawValley(g, w, h, ground, t, b);
  if (b.powered) drawRay(g, cx, ground, t, Math.min(1, (t - TIMES.fire) * 3) * (1 - 0.55 * b.open));
  drawMachine(g, cx, ground, t, machineOf(b));
  drawShafts(g, w, ground, t, b.open);
  const heart = { x: cx, y: ground - HEART };
  const hx = Math.round(cx + b.hero.x);
  // detrás del pasto
  growFlowers(g, b, cx, ground, 1);
  const s = sprites.body.pose(eyeOf(b), stanceOf(b, t));
  g.drawImage(s.right, hx - Math.floor(s.w / 2), ground - s.h + 1);
  if (b.hero.light < 0.1) {
    g.globalAlpha = 0.45;
    dot(g, hx - 4, ground - 9, PAL.night, 8, 8);
    g.globalAlpha = 1;
  }
  drawStream(g, { x: hx + 2, y: ground - 9 }, heart, b.hero.gives, t, 1, streamColors(b));
  drawFlies(g, sprites, b, hx, ground - 12, 1, t);
  drawSent(g, sprites, b, { x: hx, y: ground - 12 }, heart, 1, t);
  if (b.d33) {
    const { d33 } = b;
    const at = { x: cx + d33.x, y: ground - d33.up };
    drawFlyer(g, { ...at, lookX: d33.look.x, lookY: d33.look.y, eye: d33.mood === "half" ? "open" : d33.mood, light: d33.light, drag: b.hero.stand === "run" ? 1 : 0, rotors: d33.light > 0.05 && d33.up > 7 }, t);
    drawStream(g, at, heart, d33.gives, t, 1, [PAL.spark, PAL.sparkLight]);
    if (d33.smoke) drawSmoke(g, at.x, at.y, 1, t);
  }
  drawBirds(g, w, ground, t);
  drawPetals(g, w, ground, t, b.sweep);
  if (b.ambient < 0.97) {
    const m = machineLights(cx, ground, t, machineOf(b));
    const lights: Light[] = [...m, ...bodyLights(b, (x, up) => ({ x: cx + x, y: ground - up }), 1)];
    if (b.powered) lights.push({ x: cx, y: ground - 120, r: 190, a: 0.95, tint: "gold" }, { x: cx, y: 0, r: 160, a: 0.9, tint: "gold" });
    shade(g, w, h, lights, b.ambient);
  }
  g.restore();
}

/** De a poco vuelve a haber pájaros. */
function drawBirds(g: G, w: number, ground: number, t: number) {
  const since = t - TIMES.wide - 0.2;
  if (since < 0) return;
  for (let i = 0; i < 9; i++) {
    const x = -30 - i * 13 + since * (58 + (i % 3) * 5);
    if (x > w + 10) continue;
    const y = ground * 0.42 - i * 3 + Math.sin(since * 1.4 + i) * 6 - since * 5;
    const up = Math.floor(since * 9 + i) % 2;
    dot(g, x, y, PAL.night, 3, 1);
    dot(g, x - 2, y + (up ? -2 : 1), PAL.night, 2, 1);
    dot(g, x + 3, y + (up ? -2 : 1), PAL.night, 2, 1);
    dot(g, x - 1, y + (up ? -1 : 0), PAL.night, 5, 1);
  }
}

/** Pétalos y polen dorados que caen de la flor. */
function drawPetals(g: G, w: number, ground: number, t: number, k: number) {
  if (k <= 0) return;
  for (let i = 0; i < 40; i++) {
    if (rand(i + 90) > k) continue;
    const a = (t * (0.05 + rand(i) * 0.06) + rand(i + 4)) % 1;
    dot(g, (rand(i + 8) * w + a * 50 + Math.sin(t * 1.2 + i) * 7) % w, a * ground, i % 3 ? PAL.sun : PAL.gold, i % 4 ? 1 : 2, 1);
  }
}

/** Donde se apagó uno, crece algo. */
function growFlowers(g: G, b: Beat, cx: number, ground: number, z: number) {
  if (b.flowers <= 0) return;
  const spots = [...(b.hero.light < 0.1 ? [b.hero.x] : []), ...(b.d33 && b.d33.light < 0.1 ? [b.d33.x] : [])];
  for (const s of spots) for (let i = 0; i < 9; i++) {
    const grow = Math.max(0, Math.min(1, (b.flowers - rand(i + s) * 0.5) * 2.4));
    drawFlower(g, cx + (s - 11 + i * 2.7) * z, ground + (z > 1 ? z * 0.4 : 0), z, grow, i + Math.round(Math.abs(s)));
  }
}

const bodyLights = (b: Beat, at: (x: number, up: number) => Spot, z: number): Light[] => [
  { ...at(b.hero.x, 8), r: (24 + b.hero.light * 26) * z, a: 0.15 + b.hero.light * 0.75, tint: "ember" },
  ...(b.d33 ? [{ ...at(b.d33.x, b.d33.up), r: (18 + b.d33.light * 22) * z, a: 0.12 + b.d33.light * 0.7, tint: "ember" as const }] : []),
  ...(b.flies ? [{ ...at(b.hero.x, 12), r: 34 * z, a: 0.5, tint: "life" as const }] : []),
];

function shade(g: G, w: number, h: number, lights: Light[], ambient: number) {
  lighting.resize(w, h);
  g.drawImage(lighting.render(lights, 0, 0, ambient), 0, 0);
}

// ---------- planos cercanos ----------

let small: HTMLCanvasElement | null = null;
let last: { key: string; t: number; img: HTMLCanvasElement } | null = null;
/** Agrandar cuesta: con la cámara quieta alcanza con hacerlo veinte veces por segundo. */
const REFRESH = 0.05;
/** El pedazo de máquina que se ve, agrandado. */
function drawMachineClose(g: G, w: number, h: number, z: Zoom, cam: Spot, t: number, b: Beat) {
  small ??= document.createElement("canvas");
  const [vw, vh] = [Math.ceil(w / z) + 2, Math.ceil(h / z) + 2];
  const left = Math.floor(cam.x - w / z / 2);
  const top = Math.floor(-cam.y - h / z / 2);
  const key = `${vw},${vh},${left},${top}`;
  if (!last || last.key !== key || t < last.t || t - last.t > REFRESH) {
    Object.assign(small, { width: vw, height: vh });
    drawMachine(small.getContext("2d")!, -left, -top, t, machineOf(b));
    last = { key, t, img: enlarge(small, z === 3 ? [3] : [3, 2]) };
  }
  g.drawImage(last.img, Math.round((left - cam.x + w / z / 2) * z), Math.round((top + cam.y + h / z / 2) * z));
}

function drawCloseUp(g: G, w: number, h: number, z: Zoom, cam: Spot, t: number, sprites: SpriteBank, b: Beat) {
  const mid = h * 0.5;
  const at = (x: number, up: number): Spot => ({ x: w / 2 + (x - cam.x) * z, y: mid + (cam.y - up) * z });
  const ground = Math.round(at(0, 0).y);
  const day = b.sweep;
  const sees = ground < h + 6 * z;
  drawNear(g, w, h, Math.min(h, Math.max(1, ground)), z, cam.x * z, day, t);
  if (sees) drawTurf(g, w, h, ground, z, cam.x * z + 4000, day, false);
  const heart = at(0, HEART);
  if (z === 6 && cam.y > HEART - 22) drawBigHeart(g, heart.x, heart.y, z, machineOf(b), t);
  else {
    g.save();
    g.translate(0, Math.round(mid - h / 2));
    drawMachineClose(g, w, h, z, cam, t, b);
    g.restore();
  }
  const hero = at(b.hero.x, 0);
  growFlowers(g, b, at(0, 0).x, ground, z);
  const { suit } = sprites.body;
  const chest = drawHeroClose(g, suit, z, hero.x, hero.y, { stance: stanceOf(b, t), mood: blink(b, t), look: b.hero.look, light: b.hero.light, reach: b.hero.reach ?? undefined, t });
  const hand = b.hero.reach ? { x: chest.x + (1.6 + b.hero.reach.x) * z, y: chest.y + b.hero.reach.y * z } : chest;
  drawStream(g, hand, heart, b.hero.gives, t, z, streamColors(b));
  drawSent(g, sprites, b, chest, heart, z, t);
  if (b.d33) {
    const { d33 } = b;
    const p = at(d33.x, d33.up);
    if (d33.smoke) drawSmoke(g, p.x, p.y, z, t);
    drawFlyerClose(g, z, p.x, p.y, { mood: d33.mood, look: d33.look, light: d33.light, rotors: d33.light > 0.05 && d33.up > 7, tilt: 0, t });
    drawStream(g, p, { x: heart.x, y: heart.y }, d33.gives, t, z, [PAL.spark, PAL.sparkLight]);
  }
  drawFlies(g, sprites, b, hero.x, hero.y - 12 * z, z, t);
  if (sees) drawTurf(g, w, h, ground, z, cam.x * z + 4000, day, true);
  if (day > 0) drawPetals(g, w, h, t, day * 0.5);
  if (b.ambient >= 0.97) return;
  const m = machineLights(0, 0, t, machineOf(b)).map((l) => ({ ...l, ...at(l.x, -l.y), r: l.r * z }));
  shade(g, w, h, [...m, ...bodyLights(b, at, z)], b.ambient);
}

/** Pestañea cada tanto, si no le pasa otra cosa. */
const blink = (b: Beat, t: number) => (b.hero.mood === "open" && (t * 0.37) % 1 < 0.045 ? "closed" : b.hero.mood);

function camOf(s: Shot, until: number, t: number): Spot {
  const k = ease(Math.max(0, Math.min(1, (t - s.from) / Math.max(0.1, until - s.from))));
  return { x: mix(s.a.x, s.b.x, k), y: mix(s.a.up, s.b.up, k) };
}

export function drawFinale(g: G, w: number, h: number, t: number, sprites: SpriteBank, ending: Ending) {
  const act = ACTS[ending];
  const b = act.beat(t);
  const n = act.shots.reduce((last, s, i) => (t >= s.from ? i : last), 0);
  const shot = act.shots[n];
  const until = act.shots[n + 1]?.from ?? TIMES.end;
  g.imageSmoothingEnabled = false;
  if (shot.memory !== undefined) drawMemory(g, w, h, shot.memory, (t - shot.from) / (until - shot.from), t, sprites);
  else if (shot.zoom === 1) drawWide(g, w, h, t, sprites, b);
  else drawCloseUp(g, w, h, shot.zoom, camOf(shot, until, t), t, sprites, b);
  // los lugares que vienen se arman en la oscuridad, de a uno
  for (let i = 0; i < COUNT - 1; i++) if (t > TIMES.dark + 0.9 + i * 0.35 && t < TIMES.fire) prepareMemory(i);
  const [tint, a] = t < 1.2 ? [PAL.void, 1 - t / 1.2] : [PAL.sun, b.white];
  if (a > 0) {
    g.globalAlpha = Math.min(1, a);
    dot(g, 0, 0, tint, w, h);
    g.globalAlpha = 1;
  }
  dot(g, 0, 0, PAL.void, w, BAR);
  dot(g, 0, h - BAR, PAL.void, w, BAR);
  if (!b.say) return;
  // en la franja, para no tapar a nadie
  drawTextCentered(g, b.say, w / 2, h - BAR + 4, PAL.emberHot);
}

/** Cómo quedan los que quedan, mirando salir el sol: el último cuadro, para los créditos. */
export function drawFarewell(g: G, w: number, h: number, t: number, sprites: SpriteBank, ending: Ending) {
  const b = { ...ACTS[ending].beat(TIMES.wide), flowers: 1, white: 0, powered: false };
  drawWide(g, w, h, TIMES.wide + t, sprites, b);
  g.globalAlpha = 1;
}
