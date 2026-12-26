import { drawFlyer } from "@/game/cast/flyerArt";
import { FOREST } from "@/game/decor/forest";
import { dot, rand } from "@/game/decor/kit";
import { ACTS, type Beat, type Pose } from "@/game/finale/acts";
import type { Ending } from "@/game/finale/outcome";
import { LINE_H, drawTextCentered, wrapText } from "@/game/font";
import { NEON, PAL } from "@/game/palette";
import type { Sprite } from "@/game/pixelArt";
import { createProps } from "@/game/props";
import type { SpriteBank } from "@/game/sprites";
import { bands } from "@/game/themes/kit";

/** Dibujo de los finales frente a la máquina del cielo. */

type G = CanvasRenderingContext2D;

const GROUND = 26;
const CORE = 40;

/** La tapa del cielo: placas enormes con costillas, que se corren a los costados y dejan entrar el sol. */
function drawLid(g: G, w: number, ground: number, cx: number, b: Beat) {
  const { open } = b;
  bands(g, w, ground + GROUND, open > 0.35 ? [PAL.skyTop, PAL.skyMid, PAL.skyLow, PAL.skyWarm] : [PAL.skyWarm, PAL.skyWarm, PAL.skyLow]);
  const gap = Math.round(open * w * 0.62 + (b.powered ? 4 : 0));
  for (const s of [-1, 1]) {
    for (let y = 0; y < ground; y += 2) {
      const curve = Math.round(Math.sin((y / ground) * Math.PI) * 12);
      const jag = Math.round(rand(Math.floor(y / 6) + s) * 5);
      const edge = gap ? gap + jag - curve * open : 0;
      const x = s < 0 ? 0 : cx + edge;
      const len = s < 0 ? Math.max(0, cx - edge) : Math.max(0, w - x);
      dot(g, x, y, y % 26 < 3 ? PAL.barkDark : PAL.barkVoid, len, 2);
      if (gap > 1) dot(g, s < 0 ? cx - edge - 2 : x, y, PAL.gold, 2, 2);
    }
  }
  if (gap > 2) {
    g.globalAlpha = 0.18 + open * 0.25;
    for (let y = 0; y < ground; y += 2) dot(g, cx - gap * 0.7 - y * 0.25, y, PAL.sun, gap * 1.4 + y * 0.5, 1);
    g.globalAlpha = 1;
  }
  const lit = open > 0.5;
  dot(g, 0, ground, lit ? PAL.moss : PAL.barkDark, w, GROUND + 400);
  g.drawImage(lawn(w, lit), 0, ground - 3);
}

const lawns = new Map<string, HTMLCanvasElement>();
function lawn(w: number, lit: boolean): HTMLCanvasElement {
  const key = `${w}${lit}`;
  let c = lawns.get(key);
  if (!c) {
    c = document.createElement("canvas");
    c.width = w;
    c.height = 7;
    const own = c.getContext("2d")!;
    for (let x = 0; x < w; x++) dot(own, x, 3 - Math.floor(rand(x) * 4), lit ? PAL.leaf : PAL.mossGlowDark, 1, 4);
    lawns.set(key, c);
  }
  return c;
}

const [machine] = createProps([{ kind: "machine", x: 0, y: 0 }], { w: 1, h: 1, cells: new Uint8Array(1), slick: new Uint8Array(1) });

function drawMachine(g: G, w: number, h: number, t: number, cx: number, ground: number, b: Beat) {
  const shake = (b.powered && b.open < 1) || b.failing ? Math.round(Math.sin(t * 50)) : 0;
  const x = cx + shake;
  FOREST.machine({ g, camX: 0, camY: 0, w, h, t, powered: b.powered, hero: { x: -999, y: -999 } }, machine, x, ground);
  if (b.powered) return;
  // las seis luces cuentan cuánto falta
  for (let i = 0; i < 6; i++) {
    const on = b.charge * 6 > i + 0.05;
    const full = b.charge * 6 >= i + 1;
    if (!on) dot(g, x - 16 + i * 6, ground - 42, PAL.metalDark, 4, 4);
    else dot(g, x - 16 + i * 6, ground - 42, b.failing ? (Math.floor(t * 14 + i) % 2 ? PAL.rose : PAL.roseDark) : full || Math.floor(t * 9) % 2 ? NEON.gold[2] : PAL.goldDark, 4, 4);
  }
  // el caño se llena igual que las luces
  const tall = Math.round(44 * b.charge);
  for (let j = 0; j < tall; j++) dot(g, x - 2, ground - 46 - j, b.failing ? PAL.roseDark : Math.sin(j * 0.6 - t * 8) > 0 ? NEON.gold[1] : NEON.gold[0], 4, 1);
}

const dims = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
/** El mismo dibujo, sin luz. */
function unlit(img: HTMLCanvasElement): HTMLCanvasElement {
  let c = dims.get(img);
  if (!c) {
    c = document.createElement("canvas");
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext("2d")!;
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = "source-atop";
    g.globalAlpha = 0.6;
    dot(g, 0, 0, PAL.night, c.width, c.height);
    dims.set(img, c);
  }
  return c;
}

function heroSprite(sprites: SpriteBank, pose: Pose, t: number): Sprite {
  const { body } = sprites;
  const blink = Math.floor(t * 2) % 7 === 0;
  if (pose === "run") return body.pose("front", (["runA", "runB", "runC", "runB"] as const)[Math.floor(t * 11) % 4]);
  if (pose === "off") return body.pose("closed", "sit");
  if (pose === "sit") return body.pose(blink ? "closed" : "up", "sit");
  return body.pose(blink ? "closed" : pose === "up" ? "up" : pose === "back" ? "back" : "front");
}

export function drawHeroAt(g: G, sprites: SpriteBank, pose: Pose, light: number, x: number, ground: number, t: number) {
  const s = heroSprite(sprites, pose, t);
  const left = Math.round(x - s.w / 2);
  const top = ground - s.h + 1;
  g.drawImage(s.right, left, top);
  if (light >= 1) return;
  // se apaga de a poco, parpadeando al final
  g.globalAlpha = light < 0.2 && light > 0 && Math.floor(t * 12) % 2 ? 0.5 : 1 - light;
  g.drawImage(unlit(s.right), left, top);
  g.globalAlpha = 1;
}

/** La energía va en gotas, en arco, desde el pecho hasta el corazón de la máquina. */
function drawStream(g: G, x0: number, y0: number, x1: number, y1: number, k: number, t: number, colors: [string, string]) {
  if (k <= 0) return;
  const n = 16;
  for (let i = 0; i < n; i++) {
    const u = (t * 0.9 + i / n) % 1;
    if (rand(i) > k) continue;
    const lift = Math.sin(u * Math.PI) * (12 + rand(i + 4) * 14);
    dot(g, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - lift, i % 3 ? colors[0] : colors[1], i % 3 ? 1 : 2, i % 3 ? 1 : 2);
  }
}

let stageCanvas: HTMLCanvasElement | null = null;

/** Dibuja la escena entera aparte y muestra el recorte que pide el plano, siempre a escala entera. */
export function drawFinale(g: G, w: number, h: number, t: number, sprites: SpriteBank, ending: Ending) {
  const act = ACTS[ending];
  const b = act.beat(t);
  const cx = Math.round(w / 2);
  const ground = h > w ? Math.round(h * 0.62) : h - GROUND;
  stageCanvas ??= document.createElement("canvas");
  if (stageCanvas.width !== w || stageCanvas.height !== h) Object.assign(stageCanvas, { width: w, height: h });
  drawScene(stageCanvas.getContext("2d")!, w, h, t, sprites, b, cx, ground);
  const cam = act.shots.filter((s) => t >= s.from).pop()!;
  const [vw, vh] = [w / cam.zoom, h / cam.zoom];
  const left = cam.zoom === 1 ? 0 : Math.round(Math.max(0, Math.min(w - vw, cx + cam.x - vw / 2)));
  const top = cam.zoom === 1 ? 0 : Math.round(Math.max(0, Math.min(h - vh, ground - cam.up - vh / 2)));
  g.imageSmoothingEnabled = false;
  g.drawImage(stageCanvas, left, top, vw, vh, 0, 0, w, h);
  if (b.say) {
    const rows = wrapText(b.say, w - 40);
    const y = h > w ? Math.round(h * 0.74) : h - 10 - rows.length * LINE_H;
    dot(g, 0, y - 6, PAL.void, w, rows.length * LINE_H + 9);
    rows.forEach((l, i) => drawTextCentered(g, l, cx, y + i * LINE_H, PAL.emberHot));
  }
  const dark = Math.max(0, 1 - t);
  if (dark || b.white) {
    g.globalAlpha = dark || b.white;
    dot(g, 0, 0, dark ? PAL.void : PAL.sun, w, h);
    g.globalAlpha = 1;
  }
}

function drawScene(g: G, w: number, h: number, t: number, sprites: SpriteBank, b: Beat, cx: number, ground: number) {
  drawLid(g, w, ground, cx, b);
  drawMachine(g, w, h, t, cx, ground, b);
  const hx = cx + b.hero.x;
  drawHeroAt(g, sprites, b.hero.pose, b.hero.light, hx, ground, t);
  if (b.failing) drawStream(g, hx, ground - 6, cx, ground - CORE, b.hero.gives, t * 1.8, [PAL.rose, PAL.emberLight]);
  else drawStream(g, hx, ground - 6, cx, ground - CORE, b.hero.gives, t, [PAL.ember, PAL.emberHot]);
  for (let i = 0; i < b.flies; i++) {
    const a = t * (1.1 + (i % 4) * 0.23) + i * 2.4;
    const f = sprites.firefly[Math.floor(t * 8 + i) % 2];
    g.drawImage(f.right, Math.round(hx - 1 + Math.cos(a) * (11 + (i % 5) * 3)), Math.round(ground - 13 + Math.sin(a * 1.3) * (7 + (i % 3) * 3)));
  }
  if (b.d33) {
    const { d33 } = b;
    const x = cx + d33.x;
    const y = ground - d33.up;
    drawStream(g, x, y, cx, ground - CORE, d33.gives, t, [PAL.spark, PAL.sparkLight]);
    drawFlyer(g, { x, y, lookX: d33.light > 0.05 ? Math.max(-1, Math.min(1, (hx - x) / 20)) : 0, lookY: 0.4, eye: d33.eye, light: d33.light, drag: 0, rotors: d33.light > 0.05 && d33.up > 7 }, t);
    if (d33.smoke) for (let i = 0; i < 6; i++) {
      const k = (t * 0.9 + i / 6) % 1;
      dot(g, x - k * 16 + Math.sin(i * 3) * 2, y - 5 - k * 14, k < 0.5 ? PAL.ash : PAL.ashDark, k < 0.4 ? 1 : 2, k < 0.4 ? 1 : 2);
    }
  }
}

/** Cómo quedan los que quedan, mirando salir el sol. */
export function drawFarewell(g: G, x: number, ground: number, t: number, sprites: SpriteBank, ending: Ending) {
  const heroOff = ending === "alone" || ending === "fallen";
  const mateOff = ending === "gift" || ending === "fallen";
  // donde se apagó uno, crece algo
  const spots = [...(heroOff ? [x] : []), ...(mateOff ? [x - 17] : [])];
  for (const s of spots) {
    for (let i = 0; i < 9; i++) {
      const grow = Math.min(1, Math.max(0, (t - 2 - i * 0.35) / 1.2));
      const fx = s - 11 + i * 2.8;
      const tall = Math.round((3 + rand(i + s) * 5) * grow);
      if (!tall) continue;
      dot(g, fx, ground - tall, PAL.leaf, 1, tall);
      if (i % 3 === 0 && grow === 1) dot(g, fx - 1, ground - tall - 2, [PAL.gold, PAL.sparkLight, PAL.bone][i % 9 / 3], 3, 2);
    }
  }
  const flies = ending === "alone" || ending === "gift" ? 9 : 3;
  const home = ending === "gift" ? x - 17 : x;
  drawHeroAt(g, sprites, heroOff ? "off" : ending === "gift" ? "back" : "sit", heroOff ? 0 : 1, x, ground, t);
  if (ending !== "alone") drawFlyer(g, { x: x - 17, y: ground - 4, lookX: 0.8, lookY: -0.6, eye: "happy", light: mateOff ? 0 : 0.8, drag: 0, rotors: false }, t);
  for (let i = 0; i < flies; i++) {
    const a = t * (1.1 + (i % 4) * 0.2) + i * 2;
    const f = sprites.firefly[Math.floor(t * 8 + i) % 2];
    g.drawImage(f.right, Math.round(home + Math.cos(a) * (9 + (i % 4) * 4)), Math.round(ground - 15 + Math.sin(a * 1.3) * 7));
  }
}
