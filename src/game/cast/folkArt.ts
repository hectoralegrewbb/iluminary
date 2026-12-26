import { dot } from "@/game/decor/kit";
import { PAL } from "@/game/palette";
import { bake, type ColorMap, type Sprite } from "@/game/pixelArt";
import type { Tint } from "@/game/elements";

/**
 * Los robots que quedaron en el mundo. Cada uno sigue con lo suyo: el cuerpo es un dibujo quieto y
 * lo que se mueve (la escoba, el farolito, la cuna) se dibuja encima.
 */

type Art = {
  rows: string[];
  colors: ColorMap;
  /** Ojo: desde la izquierda y desde arriba, y cuánto se corre para mirar. */
  eye: { x: number; y: number; w: number; roam: number; color: string };
  light: { tint: Tint; r: number; dy: number };
  /** Lo que hace. `x` es el centro, `y` el piso, `dir` para dónde mira. */
  work: (g: CanvasRenderingContext2D, x: number, y: number, t: number, dir: 1 | -1, busy: boolean) => void;
};

const STEEL: ColorMap = { k: PAL.void, W: PAL.metalLight, M: PAL.metal, m: PAL.metalDark, v: PAL.night, r: PAL.rust, R: PAL.rustLight, g: PAL.gold, G: PAL.goldDark };

const line = (g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, c: string) => {
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0)));
  for (let i = 0; i <= n; i++) dot(g, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
};

const FOLK: Art[] = [
  // 0 · barrendero: petiso y ancho, con una escoba más alta que él
  {
    rows: ["...kkkkkk...", "..kbbbbbBk..", ".kbbbbbbBBk.", ".kbvvvvvvBk.", ".kbvvvvvvBk.", ".kbbbbbbBBk.", "kkkkkkkkkkkk", "kMMggMMMmmmk", "kMMMMMMmmrmk", ".kMMMMMmmmk.", ".kkkkkkkkkk.", "..kmk..kmk..", "..kkk..kkk.."],
    colors: { ...STEEL, b: PAL.mossLight, B: PAL.moss },
    eye: { x: 5, y: 3, w: 2, roam: 1, color: PAL.gold },
    light: { tint: "gold", r: 24, dy: -8 },
    work: (g, x, y, t, dir, busy) => {
      const a = busy ? 0.1 : Math.sin(t * 2.4) * 0.45;
      const hx = x + dir * 7;
      const foot = hx + Math.sin(a) * 13;
      line(g, hx - Math.sin(a) * 4, y - 15, foot, y - 3, PAL.rustLight);
      dot(g, foot - 2, y - 3, PAL.goldDark, 5, 1);
      dot(g, foot - 2 - a * 2, y - 2, PAL.gold, 5, 2);
      if (!busy && Math.abs(a) > 0.38) dot(g, foot + Math.sign(a) * 5, y - 2 - (t * 9) % 3, PAL.ash);
    },
  },
  // 1 · cartero: alto, con gorra y bolso cruzado
  {
    rows: ["..kkkkkkk...", ".knnnnnnNk..", "kkkkkkkkkkk.", "..kWWWWMk...", "..kvvvvvk...", "..kvvvvvk...", "..kWWMMMk...", "...kkkkk....", "..kWRMMmk...", "..kWMRMmk...", ".kkkMMRkkk..", ".kRRRkRmrk..", ".kRggRkmrk..", ".kRRRRkkk...", "..kkkkmk....", "...km.mk....", "...km.mk....", "..kkk.kkk..."],
    colors: { ...STEEL, n: PAL.skyMid, N: PAL.skyTop },
    eye: { x: 4, y: 4, w: 2, roam: 1, color: PAL.sparkLight },
    light: { tint: "spark", r: 24, dy: -13 },
    work: (g, x, y, t, dir, busy) => {
      // da vuelta el sobre, lo mira, lo vuelve a dar vuelta
      const up = busy ? 0 : Math.max(0, Math.sin(t * 1.1));
      const ex = x + dir * 6;
      const ey = y - 9 - Math.round(up * 3);
      dot(g, ex - 2, ey, PAL.void, 7, 6);
      dot(g, ex - 1, ey + 1, PAL.bone, 5, 4);
      if (Math.sin(t * 0.55) > 0) dot(g, ex + 1, ey + 2, PAL.gold);
      else line(g, ex - 1, ey + 1, ex + 1, ey + 3, PAL.ash);
    },
  },
  // 2 · jardinera: una maceta en la cabeza y la regadera
  {
    rows: ["...kkkkkk...", "...krRRrk...", "..kkkkkkkk..", "..kWWWWMMk..", "..kvvvvvvk..", "..kvvvvvvk..", "..kWWWMMMk..", "...kkkkkk...", "..kGMMMMGk..", ".kGGGGGGGGk.", ".kGgGGGgGGk.", ".kGGGGGGGGk.", ".kkkkkkkkkk.", "...kmk.kmk..", "...kkk.kkk.."],
    colors: { ...STEEL, G: PAL.moss, g: PAL.leaf },
    eye: { x: 5, y: 4, w: 2, roam: 1, color: PAL.firefly },
    light: { tint: "life", r: 28, dy: -9 },
    work: (g, x, y, t, dir, busy) => {
      // el brote de la cabeza
      dot(g, x, y - 18, PAL.moss, 1, 3);
      dot(g, x - 2, y - 19, PAL.leaf, 2, 1);
      dot(g, x + 1, y - 20, PAL.leaf, 2, 1);
      const pour = !busy && Math.sin(t * 0.9) > 0;
      const wx = x + dir * 8;
      const wy = y - 8 + (pour ? 0 : 1);
      dot(g, wx - 2, wy, PAL.void, 6, 5);
      dot(g, wx - 1, wy + 1, PAL.spark, 4, 3);
      line(g, wx + dir * 3, wy + 2, wx + dir * 6, wy + (pour ? 2 : 0), PAL.sparkLight);
      if (pour) for (let i = 0; i < 3; i++) dot(g, wx + dir * 7, wy + 3 + ((t * 18 + i * 2.5) % 5), PAL.sparkLight);
      dot(g, wx + dir * 7, y - 2, PAL.leaf, 1, 2);
      dot(g, wx + dir * 8, y - 3, PAL.mossLight);
    },
  },
  // 3 · guarda del tren: farol en la mano y silbato
  {
    rows: ["...kkkkkk...", "..kuuuuuUk..", "..kugggUUk..", ".kkkkkkkkkk.", "..kWWWMMk...", "..kvvvvvk...", "..kvvvvvk...", "..kkkkkkk...", ".kuuugUUUk..", ".kuuuuUUUk..", ".kuuugUUUk..", ".kuuuuUUUk..", ".kkkkkkkkk..", "..kmk.kmk...", "..kmk.kmk...", ".kkkk.kkkk.."],
    colors: { ...STEEL, u: PAL.brickLight, U: PAL.brick },
    eye: { x: 4, y: 5, w: 2, roam: 1, color: PAL.emberHot },
    light: { tint: "ember", r: 34, dy: -7 },
    work: (g, x, y, t, dir, busy) => {
      const a = Math.sin(t * 1.8) * (busy ? 0.1 : 0.4);
      const hx = x + dir * 6;
      line(g, x + dir * 4, y - 8, hx, y - 9, PAL.metal);
      const lx = hx + Math.sin(a) * 6;
      const ly = y - 9 + Math.cos(a) * 4;
      line(g, hx, y - 9, lx, ly, PAL.metalDark);
      dot(g, lx - 2, ly, PAL.void, 5, 6);
      dot(g, lx - 1, ly + 1, PAL.emberLight, 3, 4);
      dot(g, lx, ly + 2, PAL.emberHot, 1, 2);
    },
  },
  // 4 · vigía: tres patas y un catalejo
  {
    rows: ["....kkkk....", "..kkWWMMkk..", ".kWWWMMMMmk.", ".kWvvvvvvmk.", ".kWvvvvvvmk.", ".kWWMMMMMmk.", "..kkkkkkkk..", "...kMmmk....", "...kMrmk....", "..kkMmmkk...", "..kMkMkmk...", ".kMk.M.kmk..", ".kMk.M.kmk..", "kMk..M..kmk.", "kkk.kkk.kkk."],
    colors: STEEL,
    eye: { x: 5, y: 3, w: 2, roam: 2, color: PAL.sparkLight },
    light: { tint: "spark", r: 24, dy: -11 },
    work: (g, x, y, t, dir, busy) => {
      const a = busy ? -0.1 : -0.55 + Math.sin(t * 0.5) * 0.2;
      const ox = x + dir * 5;
      const oy = y - 11;
      for (let i = 0; i < 10; i++) {
        const px = ox + dir * Math.cos(a) * i;
        const py = oy + Math.sin(a) * i;
        dot(g, px, py - 1, PAL.void, 1, 4);
        dot(g, px, py, i > 6 ? PAL.gold : i % 4 === 3 ? PAL.goldDark : PAL.copper, 1, 2);
      }
    },
  },
  // 5 · músico: el cuerpo es el instrumento
  {
    rows: ["....kkkk....", "...kWWMMk...", "..kWvvvvMk..", "..kWvvvvMk..", "..kkWMMMkk..", "...kkkkkk...", "............", "............", "............", "............", "............", "..kkkkkkkk..", "..kkmk.kmk..", "...kkk.kkk.."],
    colors: STEEL,
    eye: { x: 5, y: 2, w: 2, roam: 1, color: PAL.violet },
    light: { tint: "gold", r: 26, dy: -7 },
    work: (g, x, y, t, dir, busy) => {
      // fuelle que se abre y se cierra
      const k = busy ? 0.3 : Math.sin(t * 2.1) * 0.5 + 0.5;
      const half = 5 + Math.round(k * 4);
      dot(g, x - half - 2, y - 9, PAL.void, half * 2 + 4, 7);
      for (let i = -half; i < half; i++) dot(g, x + i, y - 8 + (Math.abs(i) % 2), Math.abs(i) % 2 ? PAL.violetDark : PAL.violet, 1, 4);
      for (const s of [-1, 1]) dot(g, s < 0 ? x - half - 1 : x + half - 1, y - 8, PAL.bone, 2, 5);
      if (busy) return;
      const n = (t * 0.7) % 1;
      dot(g, x + dir * (10 + n * 4), y - 13 - n * 9, PAL.gold, 1, 3);
      dot(g, x + dir * (10 + n * 4) - 1, y - 11 - n * 9, PAL.gold);
    },
  },
  // 6 · el de la ciudad: un pilar blanco, sin una marca, que no toca el piso
  {
    rows: ["kkkkkkkkk", "kwwwwwwWk", "kwwwwwwWk", "kwvvvvvWk", "kwvvvvvWk", "kwvvvvvWk", "kwwwwwwWk", "kwwwwwwWk", "kwWWWWWWk", "kwwwwwwWk", "kwwwwwwWk", "kwWWWWWWk", "kwwwwwwWk", "kkkkkkkkk", "..kGGGk.."],
    colors: { k: PAL.hullVoid, w: PAL.bone, W: PAL.hullEdge, v: PAL.hullDeep, G: PAL.goldDark },
    eye: { x: 3, y: 4, w: 3, roam: 1, color: PAL.gold },
    light: { tint: "gold", r: 30, dy: -12 },
    work: (g, x, y, t, _dir, busy) => {
      // la luz de abajo late, y dos placas giran a los costados como manos que no sabe usar
      dot(g, x - 3 + Math.sin(t * 3), y - 1, PAL.goldDark, 6, 1);
      const k = busy ? 0 : Math.sin(t * 1.3) * 2;
      for (const s of [-1, 1]) dot(g, x + s * 7 - (s < 0 ? 1 : 0), y - 12 + k * s, PAL.hullEdge, 2, 4);
    },
  },
  // 7 · el musgoso: lleva tanto sentado que ya es parte del bosque
  {
    rows: ["...LL.kkk....", "..LLlkMMmkL..", ".kLlMMMMMmlk.", ".kMvvvvvvvmk.", ".kMvvvvvvvlk.", ".klMMMMMmmLk.", "..kkkkkkkkL..", ".kllMMrmmmkk.", "kLLlMMmmmrmkk", "klLMMMmmmmkmk", "kkkkkkkkkkkkk", ".klLMk.kMmLk.", ".kkkkk.kkkkk."],
    colors: { ...STEEL, L: PAL.mossGlowDark, l: PAL.moss },
    eye: { x: 5, y: 3, w: 2, roam: 2, color: PAL.mossGlow },
    light: { tint: "life", r: 28, dy: -8 },
    work: (g, x, y, t) => {
      for (const [o, h] of [[-4, 15], [-1, 14]] as const) {
        dot(g, x + o, y - h, PAL.bone, 1, 2);
        dot(g, x + o - 1, y - h - 1, Math.sin(t * 1.4 + o) > 0 ? PAL.violet : PAL.violetDark, 3, 1);
      }
    },
  },
  // 8 · el cuidador: un armador de puentes que ahora hamaca una cuna hecha con medio tacho
  {
    rows: ["....kkkkkkk....", "...kYYYYYyyk...", "..kkkkkkkkkkk..", "..kWWMMMMMmmk..", "..kvvvvvvvvvk..", "..kvvvvvvvvvk..", "..kWMMrMMMmmk..", ".kkkkkkkkkkkkk.", "kWMMMMMMMMMmmmk", "kWMrMMMMMMMmrmk", "kWMMMMMMMMMmmmk", "kkMMMMMMMMMmmkk", ".kkkkkkkkkkkkk.", "..kMmmk.kMmmk..", "..kkkkk.kkkkk.."],
    colors: { ...STEEL, Y: PAL.gold, y: PAL.goldDark },
    eye: { x: 5, y: 4, w: 3, roam: 2, color: PAL.emberLight },
    light: { tint: "ember", r: 30, dy: -7 },
    work: (g, x, y, t, dir, busy) => {
      const rock = Math.sin(t * 1.5) * (busy ? 0.4 : 1);
      const cx = x + dir * 13;
      const tilt = Math.round(rock);
      line(g, x + dir * 6, y - 7, cx - dir * 4, y - 6 + (rock > 0 ? 0 : 1), PAL.metal);
      for (let i = -5; i <= 5; i++) {
        const lift = Math.round((i / 5) * tilt);
        const deep = Math.round(Math.sqrt(Math.max(0, 27 - i * i)) * 0.8);
        dot(g, cx + i, y - 6 + lift, PAL.void, 1, deep + 2);
        dot(g, cx + i, y - 5 + lift, i === -5 || i === 5 ? PAL.rust : PAL.rustLight, 1, deep);
      }
      if (busy) {
        // con visitas se asoma a mirar, y saluda
        const up = 10 + Math.round(Math.abs(Math.sin(t * 3)));
        dot(g, cx - 3, y - up - 1, PAL.void, 7, 7);
        dot(g, cx - 2, y - up, PAL.metalLight, 5, 4);
        dot(g, cx - 1, y - up + 1, PAL.night, 4, 2);
        if (Math.floor(t * 2) % 5) dot(g, cx + (dir > 0 ? -1 : 1), y - up + 1, PAL.sparkLight, 2, 1);
        dot(g, cx + 4, y - 9 - (Math.floor(t * 6) % 2), PAL.metalLight, 1, 3);
        dot(g, cx - 4, y - 6, PAL.bone, 9, 1);
        return;
      }
      // quien duerme: una lucecita que respira, tapada hasta la nariz
      dot(g, cx - 3, y - 8, PAL.metalLight, 4, 2);
      dot(g, cx - 2, y - 7, Math.sin(t * 1.5) > 0 ? PAL.sparkLight : PAL.spark, 2, 1);
      dot(g, cx, y - 6, PAL.bone, 5, 1);
      const z = (t * 0.45) % 1;
      if (z < 0.8) dot(g, cx + 2 + z * 5, y - 11 - z * 8, PAL.hullEdge, 2, 1);
    },
  },
];

export const FOLK_NAMES = ["Barrendero", "Cartero", "Jardinera", "Guarda", "Vigía", "Músico", "De la ciudad", "Musgoso", "Cuidador"];

const sprites: (Sprite | undefined)[] = [];
const artOf = (variant: number) => FOLK[variant] ?? FOLK[0];

export const folkLight = (variant: number) => artOf(variant).light;
export const folkTall = (variant: number) => artOf(variant).rows.length + (variant === 6 ? 4 : 0);

/** `look`: hacia dónde está el que lo visita, de -1 a 1. `busy`: está hablando. */
export function drawFolk(g: CanvasRenderingContext2D, variant: number, x: number, y: number, t: number, dir: 1 | -1, look: number, busy: boolean) {
  const art = artOf(variant);
  const s = (sprites[variant] ??= bake(art.rows, art.colors));
  // hablar lo hace asentir un píxel
  const nod = busy && Math.floor(t * 5) % 3 === 0 ? 1 : 0;
  const float = variant === 6 ? 4 + Math.round(Math.sin(t * 1.6) * 1.5) : 0;
  const left = x - Math.floor(s.w / 2);
  const top = y - s.h - float + (variant === 6 ? 0 : nod);
  if (variant === 5) art.work(g, x, y, t, dir, busy);
  g.drawImage(dir === 1 ? s.right : s.left, left, top, s.w, s.h);
  const { eye } = art;
  const blink = Math.sin(t * 0.9 + variant * 2) > 0.985 || (variant === 8 && !busy && Math.sin(t * 0.4) > 0.3);
  const ex = dir === 1 ? eye.x : s.w - eye.x - eye.w;
  if (!blink) dot(g, left + ex + Math.round(look * eye.roam), top + eye.y, eye.color, eye.w, variant === 6 ? 1 : 2);
  else dot(g, left + ex, top + eye.y + 1, PAL.metalDark, eye.w, 1);
  if (variant !== 5) art.work(g, x, y, t, dir, busy);
}
