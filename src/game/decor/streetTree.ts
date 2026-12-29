import { rand } from "@/game/decor/kit";
import { keptCanvas } from "@/game/keptCanvas";
import { PAL } from "@/game/palette";

/**
 * Los árboles de la calle. Hace siglos que no hay sol: casi todos se secaron de pie. Algunos cambiaron:
 * sin hojas verdes, con las ramas vencidas hacia el suelo, que es por donde pasa la única luz, y vainas
 * que se llenan con la que suelta b10s.
 */

const BIG = [1, 3, 5, 5, 5, 3, 1];
const SMALL = [1, 3, 3, 1];

/** Cuánto se llenó el mutado, en pasos: cada uno se pinta una vez. */
export const FILL_STEPS = 8;
const WIDE = 92;
const HEAD = 14;
const ROOT = 4;

const BARK = { light: "#77706f", mid: "#4d4749", dark: "#2e2a30" };
const PALE = { light: "#a7a2bd", mid: "#6a6480", dark: "#393449" };
/** Las ramas de atrás: el mismo color, con menos luz. */
const FAR = { light: "#6a6480", mid: "#443e55", dark: "#2c2838" };
const CHAR = "#17141b";

type Spot = { x: number; y: number };
export type Pod = Spot & { /** Filas de la vaina: ancho de cada una. */ shape: number[] };
export type Tree = { img: HTMLCanvasElement; pods: Pod[]; mid: number; base: number };
const grown = new Map<string, Tree>();

type G = CanvasRenderingContext2D;
const px = (g: G, x: number, y: number, c: string, w = 1, h = 1) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
};
/** Un trazo de madera. Sin contorno negro: donde es gruesa lleva su propia sombra abajo, y donde es fina, nada. */
function limb(g: G, path: Spot[], thick: (k: number) => number, wood: typeof BARK) {
  const wide = (i: number) => Math.max(1, Math.round(thick(i / path.length)));
  path.forEach((q, i) => wide(i) > 1 && px(g, q.x - wide(i) / 2, q.y - wide(i) / 2 + 1, wood.dark, wide(i), wide(i)));
  path.forEach((q, i) => px(g, q.x - wide(i) / 2, q.y - wide(i) / 2, wood.mid, wide(i), wide(i)));
  path.forEach((q, i) => px(g, q.x - wide(i) / 2, q.y - wide(i) / 2, wide(i) > 1 ? wood.light : wood.mid));
}
const line = (from: Spot, to: Spot, sag = 0): Spot[] => {
  const n = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) + Math.abs(sag) * 2);
  return Array.from({ length: n + 1 }, (_, i) => {
    const v = i / Math.max(1, n);
    return { x: from.x + (to.x - from.x) * v, y: from.y + (to.y - from.y) * v - Math.sin(v * Math.PI) * sag };
  });
};

function trunk(g: G, mid: number, base: number, fork: number, wood: typeof BARK, n: number, swell: number) {
  const at = (y: number) => mid + Math.sin(y * 0.09 + n * 1.7) * (1.5 + swell) + Math.sin(y * 0.31 + n) * 0.7;
  const wide = (y: number) => 4 + Math.round(((y - fork) / (base - fork)) ** 3 * 5) + (Math.sin(y * 0.23 + n * 2) > 0.72 ? swell * 2 : 0);
  for (let y = base; y >= fork; y--) {
    const w = wide(y);
    const x = at(y) - w / 2;
    px(g, x, y, wood.mid, w);
    px(g, x, y, wood.light);
    px(g, x + w - 1, y, wood.dark);
    // corteza rajada a lo largo
    if (Math.sin(y * 0.6 + n) > -0.3) px(g, x + 2, y, wood.dark);
    if (rand(y * 2.3 + n) > 0.8) px(g, x + w - 2, y, wood.dark);
  }
  // raíces que levantaron la vereda
  for (const s of [-1, 1]) for (let i = 0; i < 9 + swell * 4; i++) {
    const y = base + Math.min(ROOT - 1, Math.floor(i * 0.22)) - (i > 5 && i < 9 ? 1 : 0);
    px(g, mid + s * (4 + i), y, i < 4 ? wood.mid : wood.dark);
  }
  return at;
}

function dry(tall: number, n: number): Tree {
  const [c, g, mid, base] = sheet(tall);
  const fork = base - Math.round(tall * 0.5);
  const at = trunk(g, mid, base, fork, BARK, n, 0);
  const from = { x: at(fork), y: fork };
  const limbs: [number, number][] = [[-22, 0.36], [-9, 0.5], [11, 0.46], [25, 0.3]];
  // una rama la arrancó algo: queda el muñón astillado
  const torn = n % 4;
  limbs.forEach(([dx, rise], i) => {
    const cut = i === torn ? 0.34 : 1;
    const elbow = { x: from.x + dx * 0.55, y: from.y - tall * rise * 0.42 };
    const tip = { x: from.x + dx * (0.9 + rand(i + n) * 0.25), y: from.y - tall * rise };
    if (cut < 1) {
      const end = { x: from.x + (elbow.x - from.x) * 0.8, y: from.y + (elbow.y - from.y) * 0.8 };
      limb(g, line(from, end), () => 3, BARK);
      for (let k = 0; k < 4; k++) px(g, end.x - 1 + k, end.y - 2 - (k % 2) * 2, k % 2 ? "#a08a6c" : BARK.light, 1, 3);
      return;
    }
    limb(g, line(from, elbow), (k) => 3.4 - k, BARK);
    limb(g, line(elbow, tip), (k) => 2.4 - k * 1.4, BARK);
    // ramitas peladas, en ángulo, sin una hoja
    for (let k = 0; k < 6; k++) {
      const v = 0.15 + k * 0.17;
      const q = { x: elbow.x + (tip.x - elbow.x) * v, y: elbow.y + (tip.y - elbow.y) * v };
      const s = k % 2 ? 1 : -1;
      const long = 5 + rand(k + i * 7 + n) * 6;
      const e = { x: q.x + s * long * 0.8, y: q.y - long * (0.3 + rand(k * 3 + n) * 0.6) };
      for (const w of line(q, e)) px(g, w.x, w.y, BARK.mid);
      if (k % 2) for (const w of line(e, { x: e.x + s * 2, y: e.y - 3 })) px(g, w.x, w.y, BARK.dark);
    }
  });
  // hueco, y un lado quemado que todavía mancha
  const hollow = fork + Math.round(tall * 0.13);
  px(g, at(hollow) - 2, hollow, PAL.void, 3, 6);
  px(g, at(hollow) - 1, hollow - 1, PAL.void, 1, 8);
  for (let y = fork; y < base - 3; y++) if (rand(y * 1.3 + n) > 0.45 + (y - fork) / tall) px(g, at(y) + 1, y, CHAR, 2);
  // esquirlas de la guerra clavadas en la madera
  for (const k of [0.24, 0.33]) {
    const y = base - tall * k;
    px(g, at(y) - 3, y, PAL.rustLight, 3);
    px(g, at(y) - 4, y - 1, PAL.metal);
  }
  return { img: c, pods: [], mid, base };
}

function changed(tall: number, step: number, n: number): Tree {
  const [c, g, mid, base] = sheet(tall);
  const fork = base - Math.round(tall * 0.58);
  const fill = step / FILL_STEPS;
  const at = trunk(g, mid, base, fork, PALE, n, 1);
  const from = { x: at(fork), y: fork };
  const pods: Pod[] = [];
  const hung: { from: Spot; long: number }[] = [];
  // primero las de atrás
  const reach: [number, number, number][] = [[-11, 0.32, 0.16], [15, 0.3, 0.2], [-37, 0.02, 0.34], [38, 0, 0.3], [-23, 0.2, 0.3], [26, 0.16, 0.32]];
  const back = 2;
  reach.forEach(([dx, rise, sag], i) => {
    // sube un poco y se vence: ya no busca arriba
    const tip = { x: from.x + dx * (0.92 + rand(i + n) * 0.12), y: from.y - tall * rise };
    const path = line(from, tip, tall * sag);
    limb(g, path, (k) => 3.4 - k * 2.8, i < back ? FAR : PALE);
    for (let k = 2; k <= 4; k++) {
      const q = path[Math.min(path.length - 1, Math.floor(path.length * (k * 0.25 + (rand(k + i + n) - 0.5) * 0.12)))];
      // pegadas al tronco se amontonan
      if (Math.abs(q.x - mid) < 7) continue;
      const room = base - 15 - q.y;
      hung.push({ from: q, long: Math.min(room, 9 + rand(i * 5 + k + n) * tall * 0.36) });
    }
  });
  hung.forEach((h, i) => {
    const bow = (rand(i + n * 3) - 0.5) * 5;
    for (let j = 0; j < h.long; j++) px(g, h.from.x + Math.sin((j / h.long) * 2.4) * bow, h.from.y + 1 + j, j % 4 === 3 ? PALE.mid : PALE.dark);
    const end = { x: Math.round(h.from.x + Math.sin(2.4) * bow), y: Math.round(h.from.y + h.long) };
    // vaina cerrada: seca y gris. La luz de adentro la pone podGlow
    const shape = i % 3 === 0 ? BIG : SMALL;
    shape.forEach((w, y) => px(g, end.x - (w >> 1), end.y + y, y < 2 ? PALE.light : y < shape.length / 2 ? PALE.mid : PALE.dark, w));
    pods.push({ x: end.x - mid, y: end.y - base, shape });
  });
  // en vez de hojas, membranas finas y rotas, sin color
  reach.forEach(([dx, rise, sag], i) => {
    const path = line(from, { x: from.x + dx, y: from.y - tall * rise }, tall * sag);
    if (i < back) return;
    for (let k = 0; k < 2; k++) {
      const q = path[Math.floor(path.length * (0.52 + k * 0.24))];
      const w = 2 + Math.floor(rand(i + k * 5 + n) * 3);
      for (let y = 0; y < w; y++) for (let x = -w; x <= w; x++) {
        if (Math.abs(x) + y * 1.2 > w || rand(x * 3.1 + y * 5.3 + i + k) < 0.24) continue;
        px(g, q.x + x, q.y - y, y === 0 ? PALE.mid : FAR.mid);
      }
    }
  });
  // la luz sube por las grietas del tronco
  for (let y = base - 2; y > fork; y--) if (Math.sin(y * 0.6 + n) > 0.1 && (base - y) / (base - fork) < fill * 1.4) px(g, at(y) - 1, y, rand(y) > 0.6 ? PAL.petalLight : PAL.petal);
  return { img: c, pods, mid, base };
}

function sheet(tall: number): [HTMLCanvasElement, G, number, number] {
  const c = keptCanvas();
  c.width = WIDE;
  c.height = tall + HEAD + ROOT;
  return [c, c.getContext("2d")!, WIDE / 2, tall + HEAD - 1];
}

/** `fill` va de 0 a FILL_STEPS y solo cuenta en el mutado. */
export function streetTree(mutant: boolean, tall: number, fill: number, n: number): Tree {
  const key = `${mutant}:${tall}:${mutant ? fill : 0}:${n}`;
  let t = grown.get(key);
  if (!t) grown.set(key, (t = mutant ? changed(tall, fill, n) : dry(tall, n)));
  return t;
}

/** La luz de una vaina, de 0 a 1. Se llena de abajo para arriba y, cargada del todo, desborda. */
export function podGlow(g: G, x: number, y: number, pod: Pod, charge: number) {
  if (charge < 0.08) return;
  const rows = pod.shape.length;
  pod.shape.forEach((w, i) => {
    if (i === 0 || (rows - i) / rows > charge * 1.6) return;
    px(g, x - (w >> 1), y + i, charge > 0.75 ? PAL.petal : PAL.petalDark, w);
    if (w > 1) px(g, x - (w >> 1) + 1, y + i, charge > 0.75 ? PAL.bone : charge > 0.45 ? PAL.petalLight : PAL.petal, w - 2);
  });
  if (charge < 0.75) return;
  const mid = rows >> 1;
  const far = (pod.shape[mid] >> 1) + 2;
  g.globalAlpha = (charge - 0.75) * 3;
  for (const s of [-1, 1]) px(g, x + s * far, y + mid, PAL.petalLight);
  px(g, x, y + rows + 1, PAL.petalLight);
  g.globalAlpha = 1;
}
