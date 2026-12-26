import type { Auto } from "@/game/automata";
import { dot, rand, type Frame } from "@/game/decor/kit";
import { NEON, PAL } from "@/game/palette";
import { PICKS } from "@/game/workers/workers";

/** Dibujo del juntador y de la operadora. */

type G = CanvasRenderingContext2D;

const line = (g: G, x0: number, y0: number, x1: number, y1: number, c: string) => {
  const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let i = 0; i <= n; i++) dot(g, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
};

/** Lo que junta: una tuerca, una chapita, un pedazo de cable. */
function scrap(g: G, x: number, y: number, n: number) {
  const c = [PAL.metalLight, PAL.rustLight, PAL.copper][n % 3];
  if (n % 3 === 0) {
    dot(g, x - 1, y - 1, c, 3, 3);
    dot(g, x, y, PAL.void);
  } else dot(g, x - 1, y, c, n % 3 === 1 ? 3 : 4, n % 3 === 1 ? 2 : 1);
}

/** Zancos, un canasto de mimbre en la espalda y un sombrero de paja que le tapa el ojo. */
export function drawCollector({ g, t }: Frame, a: Auto, x: number, y: number) {
  const j = a.job;
  const d = a.dir;
  const walks = j.what === "walk";
  const bow = j.what === "pick" ? Math.round(Math.sin(Math.min(1, j.t / PICKS) * Math.PI) * 4) : 0;
  const bob = walks ? Math.round(Math.abs(Math.sin(t * 5))) : 0;
  const hip = y - 7 - bob + Math.round(bow * 0.5);
  for (const s of [-1, 1]) {
    const foot = x + s * 2 + (walks ? Math.round(Math.sin(t * 5 + (s > 0 ? Math.PI : 0)) * 2) : s);
    line(g, x + s, hip, foot, y - 2, PAL.metalDark);
    dot(g, foot - 1, y - 1, PAL.metal, 3, 1);
  }
  // canasto, con lo que ya juntó asomando
  const bx = x - d * 6;
  dot(g, bx - 3, hip - 9, PAL.void, 7, 10);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) dot(g, bx - 2 + i, hip - 8 + r * 2, (i + r) % 2 ? PAL.goldDark : PAL.rustLight, 1, 2);
  for (let i = 0; i < 3; i++) scrap(g, bx - 1 + i * 2, hip - 10 - (i % 2), i + j.item);
  // cuerpo: un termo finito
  dot(g, x - 3, hip - 8, PAL.void, 6, 9);
  dot(g, x - 2, hip - 7, PAL.mossLight, 4, 7);
  dot(g, x + (d > 0 ? 1 : -2), hip - 7, PAL.moss, 1, 7);
  dot(g, x - 2, hip - 4, PAL.goldDark, 4, 1);
  // cabeza y sombrero
  const hx = x + d * (1 + bow);
  const hy = hip - 12 + bow;
  dot(g, hx - 3, hy, PAL.void, 7, 5);
  dot(g, hx - 2, hy + 1, PAL.metal, 5, 3);
  dot(g, hx + d, hy + 2, PAL.emberLight, 2, 1);
  dot(g, hx - 6, hy - 1, PAL.void, 13, 2);
  dot(g, hx - 5, hy - 1, PAL.gold, 11, 1);
  dot(g, hx - 3, hy - 3, PAL.void, 7, 2);
  dot(g, hx - 2, hy - 3, PAL.goldDark, 5, 2);
  // brazo: junta, guarda o pasa el plumero
  const sx = x + d * 2;
  const sy = hip - 5;
  if (j.what === "dust") {
    const sweep = Math.sin(j.t * 15) * 3;
    const px = x + d * 9;
    const py = hip - 7 + sweep;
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
    const px = x + d * (8 - k * 14);
    const py = hip - 6 - Math.sin(k * Math.PI) * 12 - k * 4;
    line(g, sx, sy, px, py, PAL.metalLight);
    if (k < 1) scrap(g, px, py - 1, j.item);
    return;
  }
  const down = j.what === "pick" ? Math.min(1, j.t / (PICKS * 0.5)) : 0;
  const px = x + d * (7 + down);
  const py = hip - 2 + down * (y - 2 - hip + 2);
  line(g, sx, sy, px, py, PAL.metalLight);
  const grip = j.what === "pick" && j.t > PICKS * 0.55 ? 0 : 1;
  dot(g, px + d, py - grip, PAL.metalLight, 1, 1);
  dot(g, px + d, py + 1 + grip, PAL.metalLight, 1, 1);
  if (j.what === "pick") scrap(g, px + d, y - 2, j.item);
}

/** Cuándo lo ve en la pantalla, se da vuelta y borra la imagen. */
const TURNS = 1.5;
const CLEARS = 2.7;

export function drawOperator({ g, t }: Frame, a: Auto, x: number, y: number) {
  const d = a.variant < 0 ? -1 : 1;
  const seen = a.job.t;
  const looks = seen > TURNS && seen < CLEARS;
  const desk = x + d * 7;
  // consola con dos patas
  dot(g, desk - 9, y - 10, PAL.hullVoid, 19, 4);
  dot(g, desk - 8, y - 9, PAL.hullEdge, 17, 1);
  dot(g, desk - 8, y - 8, PAL.hull, 17, 1);
  for (const o of [-7, 6]) dot(g, desk + o, y - 6, PAL.hullDark, 2, 6);
  for (let i = 0; i < 7; i++) dot(g, desk - 7 + i * 2, y - 10, rand(i + Math.floor(t * (looks ? 1 : 7))) > 0.6 ? [PAL.gold, PAL.sparkLight, PAL.bone][i % 3] : PAL.hullLight);
  // tres pantallas a distinta altura
  screen(g, desk - 8, y - 20, 8, 7, (sx, sy) => {
    for (let i = 0; i < 6; i++) dot(g, sx + i, sy + 4 - Math.round(rand(i + Math.floor(t * 2)) * 3), NEON.gold[2]);
  });
  screen(g, desk + 2, y - 23, 9, 9, (sx, sy) => {
    if (seen > 0.15 && seen < CLEARS) {
      // b10s, visto por una cámara
      dot(g, sx + 2, sy + 1, PAL.metalLight, 4, 3);
      dot(g, sx + 4, sy + 2, PAL.ember, 1, 1);
      dot(g, sx + 3, sy + 4, PAL.metal, 2, 2);
      if (Math.floor(t * 5) % 2) for (const [ox, oy] of [[0, 0], [6, 0], [0, 6], [6, 6]]) dot(g, sx + ox, sy + oy, NEON.ember[2]);
    } else if (seen >= CLEARS) {
      // todo en orden
      line(g, sx + 1, sy + 3, sx + 2, sy + 5, NEON.life[2]);
      line(g, sx + 2, sy + 5, sx + 5, sy + 1, NEON.life[2]);
    } else for (let r = 0; r < 3; r++) dot(g, sx, sy + r * 2 + 1, NEON.spark[1 + (r % 2)], 2 + Math.floor(rand(r + Math.floor(t)) * 5));
  });
  // banqueta y cuerpo: un reloj de arena azul con una banda dorada
  const bx = x - d * 7;
  dot(g, bx, y - 5, PAL.metalDark, 1, 5);
  dot(g, bx - 3, y - 1, PAL.metal, 7, 1);
  dot(g, bx - 4, y - 7, PAL.void, 9, 3);
  dot(g, bx - 3, y - 6, PAL.spark, 7, 1);
  dot(g, bx - 4, y - 16, PAL.void, 9, 10);
  dot(g, bx - 3, y - 15, PAL.spark, 7, 3);
  dot(g, bx - 2, y - 12, PAL.sparkDark, 5, 2);
  dot(g, bx - 1, y - 11, PAL.gold, 3, 1);
  dot(g, bx - 2, y - 10, PAL.sparkDark, 5, 1);
  dot(g, bx - 3, y - 9, PAL.spark, 7, 2);
  // cuatro brazos: dos abajo teclean, dos arriba mueven perillas
  for (let i = 0; i < 4; i++) {
    const still = looks && i !== 0;
    const tap = still ? 0 : Math.sin(t * (9 + i * 2.3) + i * 2) * 1.5;
    const ex = desk - d * (6 - i * 3) + (still ? 0 : Math.sin(t * 2.1 + i) * 1.5);
    const ey = y - 11 - (i > 1 ? 2 : 0) + Math.min(0, tap);
    const mx = bx + d * (6 + i);
    const my = y - 15 - i + (i % 2);
    line(g, bx + d * 3, y - 14 + (i % 2) * 2, mx, my, PAL.metalLight);
    line(g, mx, my, ex, ey, PAL.metal);
  }
  // cabeza: una barra ancha con tres lucecitas; de espaldas no se ven
  const hy = y - 22 + (looks ? 0 : Math.round(Math.sin(t * 1.3) * 0.6));
  dot(g, bx, y - 18, PAL.metal, 1, 3);
  dot(g, bx - 6, hy, PAL.void, 13, 5);
  dot(g, bx - 5, hy + 1, PAL.hullEdge, 11, 3);
  dot(g, bx - 5, hy + 3, PAL.hullLight, 11, 1);
  if (looks) for (let i = -1; i <= 1; i++) dot(g, bx + i * 3 - (i > 0 ? 0 : 0), hy + 2, Math.floor(t * 6) % 9 === 0 ? PAL.goldDark : PAL.gold, 2, 1);
  else dot(g, bx + d * 5, hy + 2, PAL.gold);
}

function screen(g: G, x: number, y: number, w: number, h: number, show: (x: number, y: number) => void) {
  dot(g, x + Math.floor(w / 2), y + h, PAL.hullDark, 1, 6);
  dot(g, x - 1, y - 1, PAL.hullVoid, w + 1, h + 1);
  dot(g, x, y, NEON.spark[0], w - 1, h - 1);
  show(x, y);
}
