import type { Auto } from "@/game/automata";
import { dot, rand, type Frame } from "@/game/decor/kit";
import { NEON, PAL } from "@/game/palette";
import { bake, type Sprite } from "@/game/pixelArt";
import { PICKS } from "@/game/workers/workers";

/**
 * Dibujo del juntador y de la operadora. Son del mismo molde que b10s: cabeza redondeada, visor oscuro
 * y una luz en el pecho. La de cada uno es del color del otro, y laten a la vez aunque estén lejos.
 */

type G = CanvasRenderingContext2D;

const SHELL = [
  ".kkkkkkkkk.",
  "kLllllllssk",
  "klvvvvvvvsk",
  "klvvvvvvvsk",
  "klvvvvvvvsk",
  "kllllllsssk",
  ".kkkkkkkkk.",
  "..kLlllsk..",
  "..klcclsk..",
  "..klccssk..",
  "...kkkkk...",
];
const H = SHELL.length;
const HIS = { L: "#c8edc4", l: "#86c08e", s: PAL.mossLight };
const HERS = { L: "#c9b0ff", l: PAL.violet, s: PAL.violetDark };
const BASE = { k: PAL.void, v: PAL.night };

let sprites: { his: Sprite; hers: Sprite } | null = null;
const art = () => (sprites ??= { his: bake(SHELL, { ...BASE, ...HIS, c: HERS.s }), hers: bake(SHELL, { ...BASE, ...HERS, c: HIS.s }) });

const line = (g: G, x0: number, y0: number, x1: number, y1: number, c: string) => {
  const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let i = 0; i <= n; i++) dot(g, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
};

/** Cuerpo, ojo y pecho. `eyeX`, `eyeY`: a dónde mira, de -1 a 1. */
function body(g: G, s: Sprite, x: number, top: number, d: number, t: number, eyeX: number, eyeY: number, glow: string) {
  const left = x - 5;
  g.drawImage(d > 0 ? s.right : s.left, left, top);
  const ex = x - 1 + Math.round(eyeX * 2);
  if (Math.sin(t * 1.1) > 0.985) dot(g, ex, top + 4, PAL.goldDark, 2, 1);
  else {
    dot(g, ex, top + 3 + Math.round(eyeY), PAL.gold, 2, eyeY ? 1 : 2);
    dot(g, d > 0 ? ex + 1 : ex, top + 3 + Math.round(eyeY), PAL.emberHot);
  }
  // el mismo latido para los dos: dos golpes y una pausa
  const beat = t % 1.8;
  if (beat < 0.18 || (beat > 0.34 && beat < 0.6)) dot(g, left + (d > 0 ? 4 : 5), top + 8, glow, 2, 2);
}

/** Lo que junta: una tuerca, una chapita, un pedazo de cable. */
function scrap(g: G, x: number, y: number, n: number) {
  const c = [PAL.metalLight, PAL.rustLight, PAL.copper][n % 3];
  if (n % 3 === 0) {
    dot(g, x - 1, y - 1, c, 3, 3);
    dot(g, x, y, PAL.void);
  } else dot(g, x - 1, y, c, n % 3 === 1 ? 3 : 4, n % 3 === 1 ? 2 : 1);
}

/** Sombrero de paja, con la cinta del color de ella. */
function strawHat(g: G, x: number, y: number, back: number) {
  dot(g, x - 7, y - 1 - Math.max(0, back), PAL.void, 15, 3);
  dot(g, x - 4, y - 4, PAL.void, 9, 4);
  dot(g, x - 6, y - Math.max(0, back), PAL.gold, 13, 1);
  dot(g, x - 6, y - Math.max(0, back), PAL.goldDark, 3, 1);
  dot(g, x - 3, y - 3, PAL.gold, 7, 2);
  dot(g, x - 3, y - 1, HERS.l, 7, 1);
}

export function drawCollector({ g, t }: Frame, a: Auto, x: number, y: number) {
  const j = a.job;
  const d = a.dir;
  const walks = j.what === "walk";
  const gazes = j.what === "gaze";
  const bow = j.what === "pick" ? Math.round(Math.sin(Math.min(1, j.t / PICKS) * Math.PI) * 2) : 0;
  const bob = walks ? Math.round(Math.abs(Math.sin(t * 5))) : 0;
  const top = y - H - 2 - bob + bow;
  for (const s of [-1, 1]) {
    const swing = walks ? Math.sin(t * 5 + (s > 0 ? Math.PI : 0)) : 0;
    const fx = x + s * 2 + Math.round(swing * 1.5);
    dot(g, fx - 1, y - 3 - Math.max(0, Math.round(swing)), PAL.void, 3, 3);
    dot(g, fx - (d > 0 ? 0 : 1), y - 2 - Math.max(0, Math.round(swing)), PAL.metal, 2, 1);
  }
  // canasto en la espalda, con lo que ya juntó asomando
  const bx = x - d * 6;
  for (let i = 0; i < 3; i++) scrap(g, bx - 1 + i * 2, top + 4 - (i % 2), i + j.item);
  dot(g, bx - 3, top + 5, PAL.void, 7, 8);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) dot(g, bx - 2 + i, top + 6 + r * 2, (i + r) % 2 ? PAL.goldDark : PAL.rustLight, 1, 2);
  body(g, art().his, x + d * bow, top, d, t, gazes ? d * 0.5 : d, gazes ? -1 : bow ? 1 : 0, HERS.L);
  strawHat(g, x + d * (bow - (gazes ? 1 : 0)), top, gazes ? 1 : 0);
  if (gazes) return;
  // el brazo junta, guarda o pasa el plumero
  const sx = x + d * 3;
  const sy = top + 8;
  if (j.what === "dust") {
    const px = x + d * 10;
    const py = top + 7 + Math.sin(j.t * 15) * 3;
    line(g, sx, sy, px, py, PAL.metalLight);
    dot(g, px + (d > 0 ? 0 : -3), py - 2, PAL.bone, 4, 4);
    dot(g, px + (d > 0 ? 1 : -2), py - 1, PAL.metalLight, 2, 2);
    for (let i = 0; i < 4; i++) {
      const k = (t * 1.6 + i / 4) % 1;
      dot(g, px + d * (2 + k * 7), py - k * 8 + rand(i) * 5, k < 0.6 ? PAL.ash : PAL.ashDark);
    }
    return;
  }
  if (j.what === "stow") {
    const k = Math.min(1, j.t / 0.55);
    const px = x + d * (9 - k * 15);
    const py = top + 7 - Math.sin(k * Math.PI) * 13 - k * 2;
    line(g, sx, sy, px, py, PAL.metalLight);
    if (k < 1) scrap(g, px, py - 1, j.item);
    return;
  }
  const down = j.what === "pick" ? Math.min(1, j.t / (PICKS * 0.5)) : 0;
  const px = x + d * (7 + down * 2);
  const py = top + 9 + down * (y - 2 - top - 9);
  line(g, sx, sy, px, py, PAL.metalLight);
  const grip = j.what === "pick" && j.t > PICKS * 0.55 ? 0 : 1;
  dot(g, px + d, py - grip, PAL.metalLight);
  dot(g, px + d, py + 1 + grip, PAL.metalLight);
  if (j.what === "pick") scrap(g, px + d, y - 2, j.item);
}

/** Cuándo ve a b10s en la pantalla, se da vuelta y borra la imagen. */
const TURNS = 1.5;
const CLEARS = 2.7;

export function drawOperator({ g, t }: Frame, a: Auto, x: number, y: number) {
  const d = a.variant < 0 ? -1 : 1;
  const seen = a.job.t;
  const looks = seen > TURNS && seen < CLEARS;
  const desk = x + d * 7;
  dot(g, desk - 9, y - 9, PAL.hullVoid, 19, 4);
  dot(g, desk - 8, y - 8, PAL.hullEdge, 17, 1);
  dot(g, desk - 8, y - 7, PAL.hull, 17, 1);
  for (const o of [-7, 6]) dot(g, desk + o, y - 5, PAL.hullDark, 2, 5);
  for (let i = 0; i < 7; i++) dot(g, desk - 7 + i * 2, y - 9, rand(i + Math.floor(t * (looks ? 1 : 7))) > 0.6 ? [PAL.gold, PAL.sparkLight, PAL.bone][i % 3] : PAL.hullLight);
  // la grande vigila; en la chica, la cámara que más mira
  screen(g, desk + (d > 0 ? 0 : -9), y - 26, 10, 9, (sx, sy) => {
    if (seen > 0.15 && seen < CLEARS) {
      dot(g, sx + 2, sy + 1, PAL.metalLight, 5, 3);
      dot(g, sx + 3, sy + 2, PAL.night, 3, 1);
      dot(g, sx + 5, sy + 2, PAL.ember);
      dot(g, sx + 3, sy + 4, PAL.metal, 3, 2);
      if (Math.floor(t * 5) % 2) for (const [ox, oy] of [[0, 0], [8, 0], [0, 7], [8, 7]]) dot(g, sx + ox, sy + oy, NEON.ember[2]);
    } else if (seen >= CLEARS) {
      line(g, sx + 2, sy + 4, sx + 3, sy + 6, NEON.life[2]);
      line(g, sx + 3, sy + 6, sx + 7, sy + 1, NEON.life[2]);
    } else for (let r = 0; r < 3; r++) dot(g, sx + 1, sy + r * 2 + 1, NEON.spark[1 + (r % 2)], 2 + Math.floor(rand(r + Math.floor(t)) * 5));
  });
  screen(g, desk + (d > 0 ? 3 : -11), y - 16, 9, 6, (sx, sy) => {
    const at = sx + 1 + Math.round((Math.sin(t * 0.6) * 0.5 + 0.5) * 3);
    dot(g, sx, sy + 4, NEON.spark[1], 8, 1);
    dot(g, at, sy, PAL.gold, 4, 1);
    dot(g, at + 1, sy + 1, HIS.l, 2, 3);
  });
  // banqueta y ella, sentada
  const bx = x - d * 7;
  dot(g, bx, y - 4, PAL.metalDark, 1, 4);
  dot(g, bx - 3, y - 1, PAL.metal, 7, 1);
  dot(g, bx - 4, y - 5, PAL.void, 9, 2);
  dot(g, bx - 3, y - 5, PAL.hullEdge, 7, 1);
  const top = y - 4 - H + (looks ? 0 : Math.round(Math.sin(t * 1.3) * 0.5));
  dot(g, bx + d, y - 5, PAL.void, 3, 4);
  dot(g, bx + d + (d > 0 ? 0 : 1), y - 5, PAL.metal, 2, 3);
  // cuando se da vuelta, el ojo cruza el visor
  const turn = looks ? -d : d;
  body(g, art().hers, bx, top, d, t, turn, 0, HIS.L);
  // auriculares con micrófono
  dot(g, bx - 4, top - 1, PAL.void, 9, 1);
  dot(g, bx - 3, top - 1, PAL.metalLight, 7, 1);
  const ear = bx - d * 4;
  dot(g, ear - 1, top + 1, PAL.void, 3, 5);
  dot(g, ear, top + 2, PAL.metalLight, 1, 3);
  line(g, ear + d, top + 6, bx + d * 3, top + 6, PAL.metal);
  dot(g, bx + d * 4, top + 6, PAL.gold);
  dot(g, bx, top - 3, PAL.metalDark, 1, 2);
  dot(g, bx, top - 4, Math.sin(t * 3) > 0 ? HIS.L : HIS.s);
  // dos manos en el teclado
  for (let i = 0; i < 2; i++) {
    const tap = looks ? 0 : Math.min(0, Math.sin(t * (10 + i * 3) + i * 2) * 1.6);
    const hx = desk - d * (6 - i * 4) + (looks ? 0 : Math.round(Math.sin(t * 2.1 + i) * 1.2));
    line(g, bx + d * 3, top + 8 + i, hx, y - 10 + tap, i ? PAL.metal : PAL.metalLight);
    dot(g, hx, y - 10 + tap, PAL.bone, 2, 1);
  }
}

function screen(g: G, x: number, y: number, w: number, h: number, show: (x: number, y: number) => void) {
  dot(g, x + Math.floor(w / 2), y + h, PAL.hullDark, 1, 6);
  dot(g, x - 1, y - 1, PAL.hullVoid, w + 1, h + 1);
  dot(g, x, y, NEON.spark[0], w - 1, h - 1);
  show(x, y);
}
