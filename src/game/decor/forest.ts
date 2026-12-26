import { dot, rand, tintOf, type Draw, type Frame } from "@/game/decor/kit";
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
    const h = (p.h ?? 10) * TILE;
    const [dark, base, light, white] = NEON[tintOf(p, "spark")];
    const s = p.flip ? -1 : 1;
    const lean = (k: number) => Math.sin(k * 2.4 + p.seed) * 5 * s * k;
    for (let j = 0; j < h; j++) {
      const k = j / h;
      const half = 5 * (1 - k) + 2 + Math.max(0, 8 - j) * 0.9;
      dot(g, x + lean(k) - half, y - 1 - j, PAL.barkDark, half * 2, 1);
      dot(g, x + lean(k) - half, y - 1 - j, PAL.barkLight);
      if (Math.sin(j * 0.3 + p.seed) > 0.6) dot(g, x + lean(k) - half * 0.3, y - 1 - j, Math.sin(j * 0.12 - t * 1.6) > 0.5 ? light : dark, 1, 1);
    }
    // copas en capas, con frutos que laten
    const tx = x + lean(1);
    const ty = y - h;
    for (const [ox, oy, r] of [[-16 * s, 8, 13], [15 * s, 4, 14], [0, -6, 17]]) {
      for (let j = -r; j <= r * 0.45; j++) {
        const half = Math.sqrt(r * r - j * j) * 1.25;
        const wob = Math.sin(j * 0.9 + p.seed + ox) * 2;
        dot(g, tx + ox - half + wob, ty + oy + j, j < -r * 0.5 ? PAL.mossGlowDark : PAL.bark, half * 2, 1);
      }
      for (let i = 0; i < r; i++) dot(g, tx + ox + (rand(i + ox) - 0.5) * r * 2, ty + oy - r * 0.8 + rand(i + 5 + ox) * r, i % 4 ? PAL.barkLight : PAL.mossGlow, 2, 1);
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
    }
  }) as Draw,

  machine: ((f, _p, x, y) => drawMachine(f.g, x, y, f.t, f.machine ?? WHOLE)) as Draw,
};
