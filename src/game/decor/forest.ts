import { dot, rand, tintOf, type Draw, type Frame, type Prop } from "@/game/decor/kit";
import { keptCanvas } from "@/game/keptCanvas";
import { TILE } from "@/game/levelTypes";
import { drawMachine, wholeMachine } from "@/game/machine/machineArt";
import { NEON, PAL } from "@/game/palette";
import { bake, type Sprite } from "@/game/pixelArt";

/** El bosque y lo que dejaron los que pasaron por ahí. */

const ART = {
  tent: [
    "..............k..............",
    ".............kvk.............",
    "............kvVkk............",
    "...........kvvVkdk...........",
    "..........kvvvVkddk..........",
    ".........kvvvvVkdddk.........",
    "........kvvvvVVkddddk........",
    ".......kvvwvvVVkdkdddk.......",
    "......kvvwwvvVVkkkkdddk......",
    ".....kvvvwvvvVVkkkkkdddk.....",
    "....kvvvvvvvvVVkkkkkkdddk....",
    "...kvvvvvvvvvVVkkkkkkkdddk...",
    "..kvvVvvvvvvvVVkkkkkkkkdddk..",
    ".kvvvvvvvvvvvVVkkkkkkkkkdddk.",
    "kkkkkkkkkkkkkkkkkkkkkkkkkkkkk",
  ],
  radio: ["........k.", ".......k..", "......k...", ".kkkkkkkk.", "kRRRRRRRrk", "kRkkkRgkrk", "kRkkkRkgrk", "kRkkkRRRrk", "krrrrrrrrk", ".kkkkkkkk."],
  backpack: ["...kkkk...", "..kkVVkk..", ".kvvvvvVk.", "kvvvvvvVVk", "kvkkkkkkVk", "kvvvggvvVk", "kvVVVVVVVk", "kvVkkkkVVk", "kvVkvvkVVk", ".kkkkkkkk."],
};
const WHOLE = wholeMachine();
let art: Record<keyof typeof ART, Sprite> | null = null;
const sprites = () => (art ??= Object.fromEntries(Object.entries(ART).map(([k, rows]) => [k, bake(rows, { k: PAL.void, v: "#4f7f6e", V: "#36594f", d: "#263f39", w: PAL.gold, R: PAL.rustLight, r: PAL.rust, g: PAL.gold })])) as Record<keyof typeof ART, Sprite>);

const stamp = (f: Frame, s: Sprite, x: number, y: number, flip?: boolean) => f.g.drawImage(flip ? s.left : s.right, x - Math.floor(s.w / 2), y - s.h);

/** Dibujos de los murales, en trazo de carbón y pigmento que brilla. c trazo · n pigmento · y amarillo */
const MURALS = [
  // la fuga: figuras que bajan de algo que flota
  ["....ccccccccccc.......................", "...c.n.n.n.n.n.c......................", "....ccccccccccc.......................", ".......c..............................", "........c...cc........................", ".........c..cc.....cc.................", "..........c.c......cc.....cc..........", "...........cccc...c.......cc.....cc...", "............c....cccc....c.......cc...", "...........c.c....c.....cccc....c.....", "..........c..c...c.c.....c.....cccc...", "................c...c...c.c.....c.....", "......................c...c....c.c....", "..............................c...c..."],
  // el cielo tapado: una tapa sobre árboles y gente mirando
  ["cccccccccccccccccccccccccccccccccccccc", "c.c.c.c.c.c.c.c.c.c.c.c.c.c.c.c.c.c.c.", "cccccccccccccccccccccccccccccccccccccc", "......................................", "...............yy.....................", "..............y..y....................", "......................................", "...n......................n...........", "..nnn.....cc....cc.......nnn......n...", ".nnnnn....cc....cc......nnnnn....nnn..", "...c.....cccc..cccc.......c.......c...", "...c......c.....c.........c.......c...", "...c.....c.c...c.c........c.......c...", "cccccccccccccccccccccccccccccccccccccc"],
  // la máquina: un rayo que abre la tapa
  ["ccccccccccccccc.y.y.ccccccccccccccccc.", "................yyy...................", "................yyy...................", "................yyy...................", "...............cyyyc..................", "...............c.y.c..................", "..............cc.y.cc.................", "..cc..........c.nnn.c.........cc......", "..cc..........c.nnn.c.........cc......", ".cccc........cc.....cc.......cccc.....", "..c..........c.......c........c.......", ".c.c........cc.......cc......c.c......", "............c.........c...............", "cccccccccccccccccccccccccccccccccccccc"],
  // el sol
  [".................y....................", "..........y......y......y.............", "...........y...yyyyy...y..............", "............y.yyyyyyy.y...............", ".............yyyyyyyyy................", "......yyyyyy.yyyyyyyyy.yyyyyy.........", ".............yyyyyyyyy................", "............y.yyyyyyy.y...............", "...........y...yyyyy...y..............", "..........y......y......y.............", "..cc.............y.........cc....cc...", ".cccc.....................cccc..cccc..", "..c........................c......c...", "cccccccccccccccccccccccccccccccccccccc"],
];

/** Copas de un árbol con luz: dónde va cada una y su radio, de atrás hacia adelante. */
const crownsOf = (p: Prop) => {
  const s = p.flip ? -1 : 1;
  return [[-16 * s, 8, 13], [15 * s, 4, 14], [0, -6, 17]] as const;
};
const treeHeight = (p: Prop) => (p.h ?? 10) * TILE;
/** Cuánto se corre el tronco a cada altura, de 0 a 1. */
const trunkLean = (p: Prop, k: number) => Math.sin(k * 2.4 + p.seed) * 5 * (p.flip ? -1 : 1) * k;
const trunkHalf = (h: number, j: number) => 5 * (1 - j / h) + 2 + Math.max(0, 8 - j) * 0.9;

/** Lo quieto de cada árbol, dibujado una vez: tronco y copas. `ox`, `oy`: su punto de apoyo en la imagen. */
type Layer = { img: HTMLCanvasElement; ox: number; oy: number };
const glowtrees = new WeakMap<Prop, { trunk: Layer; crowns: Layer[] }>();

function layer(w: number, h: number, ox: number, oy: number, paint: (g: CanvasRenderingContext2D) => void): Layer {
  const img = keptCanvas(w, h);
  paint(img.getContext("2d")!);
  return { img, ox, oy };
}

function growTree(p: Prop) {
  const h = treeHeight(p);
  const dark = NEON[tintOf(p, "spark")][0];
  const [mid, foot] = [24, h + 1];
  const trunk = layer(mid * 2, foot + 1, mid, foot, (g) => {
    for (let j = 0; j < h; j++) {
      const half = trunkHalf(h, j);
      const x = mid + trunkLean(p, j / h);
      dot(g, x - half, foot - 1 - j, PAL.barkDark, half * 2, 1);
      dot(g, x - half, foot - 1 - j, PAL.barkLight);
      if (Math.sin(j * 0.3 + p.seed) > 0.6) dot(g, x - half * 0.3, foot - 1 - j, dark, 1, 1);
    }
  });
  const crowns = crownsOf(p).map(([ox, , r]) => {
    const [cx, cy] = [r + 12, r + 2];
    return layer(cx * 2, r * 2 + 4, cx, cy, (g) => {
      const x = cx + trunkLean(p, 1);
      for (let j = -r; j <= r * 0.45; j++) {
        const half = Math.sqrt(r * r - j * j) * 1.25;
        const wob = Math.sin(j * 0.9 + p.seed + ox) * 2;
        dot(g, x - half + wob, cy + j, j < -r * 0.5 ? PAL.mossGlowDark : PAL.bark, half * 2, 1);
      }
      for (let i = 0; i < r; i++) dot(g, x + (rand(i + ox) - 0.5) * r * 2, cy - r * 0.8 + rand(i + 5 + ox) * r, i % 4 ? PAL.barkLight : PAL.mossGlow, 2, 1);
    });
  });
  return { trunk, crowns };
}

export const FOREST = {
  tent: ((f, p, x, y) => stamp(f, sprites().tent, x, y, p.flip)) as Draw,
  backpack: ((f, p, x, y) => stamp(f, sprites().backpack, x, y, p.flip)) as Draw,
  radio: ((f, p, x, y) => {
    stamp(f, sprites().radio, x, y, p.flip);
    // busca señal: la aguja va y viene
    if (Math.floor(f.t * 5 + p.seed) % 4) dot(f.g, x - 2 + Math.sin(f.t * 0.8 + p.seed) * 1.5, y - 4, NEON.life[2], 1, 2);
    const k = (f.t * 0.7 + p.seed) % 1;
    if (k < 0.8) for (let a = -1; a <= 1; a++) dot(f.g, x + (p.flip ? -1 : 1) * (4 + k * 7), y - 11 - k * 2 + a * k * 5, PAL.mossGlowDark);
  }) as Draw,

  campfire: ((f, p, x, y) => {
    const { g, t } = f;
    for (const [o, w] of [[-6, 3], [-2, 4], [3, 3]]) dot(g, x + o, y - 2, PAL.stone, w, 2);
    dot(g, x - 4, y - 4, PAL.rust, 8, 1);
    dot(g, x - 3, y - 3, PAL.emberDeep, 6, 1);
    if (!p.blink) {
      if (Math.sin(t * 2 + p.seed) > 0.8) dot(g, x, y - 4, PAL.emberDark);
      return;
    }
    for (let i = -3; i <= 3; i++) {
      const h = Math.max(1, Math.round((4 - Math.abs(i)) * 1.9 + Math.sin(t * 11 + i * 1.7) * 2));
      dot(g, x + i, y - 4 - h, PAL.ember, 1, h);
      if (Math.abs(i) < 2) dot(g, x + i, y - 4 - h * 0.6, PAL.emberHot, 1, Math.ceil(h * 0.6));
    }
  }) as Draw,

  mural: ((f, p, x, y) => {
    const { g, t } = f;
    const rows = MURALS[(p.variant ?? 0) % MURALS.length];
    const left = x - 19;
    const top = y - 22;
    for (let j = -3; j < 18; j++) {
      const edge = Math.round(rand(j + p.seed) * 3 + Math.max(0, 2 - j) + Math.max(0, j - 14));
      dot(g, left - 4 + edge, top + j, PAL.bark, 46 - edge * 2, 1);
      dot(g, left - 4 + edge, top + j, PAL.barkLight, 1, 1);
    }
    const color: Record<string, string> = { c: PAL.bone, n: PAL.mossGlow, y: Math.sin(t * 1.5) > -0.4 ? PAL.gold : PAL.emberLight };
    rows.forEach((row, j) => [...row].forEach((ch, i) => color[ch] && dot(g, left + i, top + j, color[ch])));
  }) as Draw,

  glowtree: ((f, p, x, y) => {
    const { g, t } = f;
    const h = treeHeight(p);
    const [, base, light, white] = NEON[tintOf(p, "spark")];
    let art = glowtrees.get(p);
    if (!art) glowtrees.set(p, (art = growTree(p)));
    const put = (l: Layer, px: number, py: number) => g.drawImage(l.img, px - l.ox, py - l.oy);
    put(art.trunk, x, y);
    // la luz que sube por el tronco
    for (let j = 0; j < h; j++) {
      if (Math.sin(j * 0.12 - t * 1.6) > 0.5 && Math.sin(j * 0.3 + p.seed) > 0.6) dot(g, x + trunkLean(p, j / h) - trunkHalf(h, j) * 0.3, y - 1 - j, light, 1, 1);
    }
    // copas en capas, con frutos que laten
    const tx = x + trunkLean(p, 1);
    const ty = y - h;
    crownsOf(p).forEach(([ox, oy, r], n) => {
      put(art.crowns[n], x + ox, ty + oy);
      for (let i = 0; i < 3; i++) {
        const fx = tx + ox + (i - 1) * r * 0.7;
        const len = 6 + Math.round(rand(i + ox + p.seed) * 10);
        // cada fruto cuelga un poco torcido y solo se mueve si tocan la copa
        const sw = Math.sin(i + ox) * 1.5 + p.bend * 7;
        for (let j = 0; j < len; j++) dot(g, fx + (sw * j) / len, ty + oy + r * 0.4 + j, PAL.barkLight);
        const beat = Math.sin(t * 1.6 + i * 2 + ox) > 0;
        dot(g, fx + sw - 1, ty + oy + r * 0.4 + len, base, 3, 4);
        dot(g, fx + sw, ty + oy + r * 0.4 + len + 1, beat ? white : light, 1, 2);
      }
    });
  }) as Draw,

  machine: ((f, _p, x, y) => drawMachine(f.g, x, y, f.t, f.machine ?? WHOLE)) as Draw,
};
