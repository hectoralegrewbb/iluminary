import { keptCanvas } from "@/game/keptCanvas";

/** Fuente pixel propia de 5 filas, ancho variable. Todo el texto del juego pasa por acá. */

const GLYPHS: Record<string, string[]> = {
  A: [".#.", "#.#", "###", "#.#", "#.#"],
  B: ["##.", "#.#", "##.", "#.#", "##."],
  C: [".##", "#..", "#..", "#..", ".##"],
  D: ["##.", "#.#", "#.#", "#.#", "##."],
  E: ["###", "#..", "##.", "#..", "###"],
  F: ["###", "#..", "##.", "#..", "#.."],
  G: [".##", "#..", "#.#", "#.#", ".##"],
  H: ["#.#", "#.#", "###", "#.#", "#.#"],
  I: ["###", ".#.", ".#.", ".#.", "###"],
  J: ["..#", "..#", "..#", "#.#", ".#."],
  K: ["#.#", "#.#", "##.", "#.#", "#.#"],
  L: ["#..", "#..", "#..", "#..", "###"],
  M: ["#...#", "##.##", "#.#.#", "#...#", "#...#"],
  N: ["#..#", "##.#", "#.##", "#..#", "#..#"],
  O: [".#.", "#.#", "#.#", "#.#", ".#."],
  P: ["##.", "#.#", "##.", "#..", "#.."],
  Q: [".#.", "#.#", "#.#", "#.#", ".##"],
  R: ["##.", "#.#", "##.", "#.#", "#.#"],
  S: [".##", "#..", ".#.", "..#", "##."],
  T: ["###", ".#.", ".#.", ".#.", ".#."],
  U: ["#.#", "#.#", "#.#", "#.#", "###"],
  V: ["#.#", "#.#", "#.#", "#.#", ".#."],
  W: ["#...#", "#...#", "#.#.#", "##.##", "#...#"],
  X: ["#.#", "#.#", ".#.", "#.#", "#.#"],
  Y: ["#.#", "#.#", ".#.", ".#.", ".#."],
  Z: ["###", "..#", ".#.", "#..", "###"],
  "0": [".#.", "#.#", "#.#", "#.#", ".#."],
  "1": [".#.", "##.", ".#.", ".#.", "###"],
  "2": ["##.", "..#", ".#.", "#..", "###"],
  "3": ["##.", "..#", ".#.", "..#", "##."],
  "4": ["#.#", "#.#", "###", "..#", "..#"],
  "5": ["###", "#..", "##.", "..#", "##."],
  "6": [".##", "#..", "###", "#.#", "###"],
  "7": ["###", "..#", ".#.", ".#.", ".#."],
  "8": ["###", "#.#", "###", "#.#", "###"],
  "9": ["###", "#.#", "###", "..#", "##."],
  " ": ["..", "..", "..", "..", ".."],
  ".": [".", ".", ".", ".", "#"],
  ",": ["..", "..", "..", ".#", "#."],
  ":": [".", "#", ".", "#", "."],
  "!": ["#", "#", "#", ".", "#"],
  "¡": ["#", ".", "#", "#", "#"],
  "?": ["##.", "..#", ".#.", "...", ".#."],
  "¿": [".#.", "...", ".#.", "#..", ".##"],
  "-": ["...", "...", "###", "...", "..."],
  "+": ["...", ".#.", "###", ".#.", "..."],
  "/": ["..#", "..#", ".#.", "#..", "#.."],
  "(": [".#", "#.", "#.", "#.", ".#"],
  ")": ["#.", ".#", ".#", ".#", "#."],
  "'": ["#", "#", ".", ".", "."],
  "%": ["#.#", "..#", ".#.", "#..", "#.#"],
  "x": ["...", "#.#", ".#.", "#.#", "..."],
  "<": ["..#", ".#.", "#..", ".#.", "..#"],
  ">": ["#..", ".#.", "..#", ".#.", "#.."],
  "*": ["...", "#.#", ".#.", "#.#", "..."],
  '"': ["#.#", "#.#", "...", "...", "..."],
  ";": ["..", ".#", "..", ".#", "#."],
  "…": [".....", ".....", ".....", ".....", "#.#.#"],
  "=": ["...", "###", "...", "###", "..."],
  "°": [".#.", "#.#", ".#.", "...", "..."],
  "&": [".#..", "#.#.", ".#..", "#.#.", ".#.#"],
  "«": ["....", ".#.#", "#.#.", ".#.#", "...."],
  "»": ["....", "#.#.", ".#.#", "#.#.", "...."],
  _: ["...", "...", "...", "...", "###"],
  "#": [".#.#.", "#####", ".#.#.", "#####", ".#.#."],
};

const ACCENTS: Record<string, string> = { Á: "A", É: "E", Í: "I", Ó: "O", Ú: "U", Ü: "U" };

export const FONT_H = 5;
export const LINE_H = 8;

function glyphOf(ch: string): { rows: string[]; accent: "acute" | "tilde" | null } {
  if (ch === "Ñ") return { rows: GLYPHS.N, accent: "tilde" };
  const base = ACCENTS[ch];
  if (base) return { rows: GLYPHS[base], accent: "acute" };
  return { rows: GLYPHS[ch] ?? GLYPHS["?"], accent: null };
}

function normalize(text: string): string {
  return text.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[—–]/g, "-").replace(/×/g, "x").toUpperCase().replace(/X(?=\d)/g, "x");
}

/** Las letras que la fuente no tiene: en el juego saldrían como un signo de pregunta. */
export function missingGlyphs(text: string): string[] {
  const known = (ch: string) => ch in GLYPHS || ch in ACCENTS || ch === "Ñ";
  return [...new Set([...normalize(text)].filter((ch) => !known(ch)))];
}

type Known = { plain: string; width: number };
const known = new Map<string, Known>();
const MAX_KNOWN = 600;

/** Un texto ya pasado a las letras de la fuente, y su ancho. Los mismos se piden en cada cuadro. */
function know(text: string): Known {
  let k = known.get(text);
  if (!k) {
    const plain = normalize(text);
    let w = 0;
    for (const ch of plain) w += glyphOf(ch).rows[0].length + 1;
    k = { plain, width: Math.max(0, w - 1) };
    if (known.size >= MAX_KNOWN) known.clear();
    known.set(text, k);
  }
  return k;
}

export const textWidth = (text: string, scale = 1): number => know(text).width * scale;

export function drawText(
  g: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  scale = 1,
  shadow: string | null = null,
): number {
  if (shadow) paint(g, text, x + scale, y + scale, shadow, scale);
  return paint(g, text, x, y, color, scale);
}

/** Para lo que cambia todo el tiempo, como un reloj: letra por letra, así no se arma una imagen por cada valor. */
export function drawTicking(g: CanvasRenderingContext2D, text: string, x: number, y: number, color: string) {
  for (const ch of text) x = drawText(g, ch, x, y, color);
}

/** Un texto que se va escribiendo: se arma entero una vez y se muestra hasta la letra `chars`. */
export function drawTyped(g: CanvasRenderingContext2D, text: string, chars: number, x: number, y: number, color: string, shadow: string | null = null) {
  if (chars <= 0) return;
  const upTo = chars < text.length ? textWidth(text.slice(0, chars)) : undefined;
  if (shadow) paint(g, text, x + 1, y + 1, shadow, 1, upTo);
  paint(g, text, x, y, color, 1, upTo);
}

const texts = new Map<string, HTMLCanvasElement>();
const MAX_TEXTS = 260;
/** Filas de arriba reservadas para tildes. */
const ACCENT_H = 2;

/** Cada texto se arma una vez y después es una sola imagen. `upTo`: muestra solo ese ancho. */
function paint(g: CanvasRenderingContext2D, text: string, x: number, y: number, color: string, s: number, upTo?: number) {
  const { plain, width } = know(text);
  const w = width * s;
  if (!w || upTo === 0) return Math.round(x);
  const key = `${s}${color}${plain}`;
  let c = texts.get(key);
  if (!c) {
    c = keptCanvas();
    c.width = w;
    c.height = (FONT_H + ACCENT_H) * s;
    etch(c.getContext("2d")!, plain, 0, ACCENT_H * s, color, s);
    if (texts.size >= MAX_TEXTS) texts.delete(texts.keys().next().value!);
  } else texts.delete(key);
  // el recién usado va al final: se tira primero lo que hace más que no se muestra
  texts.set(key, c);
  const at = Math.round(y) - ACCENT_H * s;
  if (upTo === undefined) g.drawImage(c, Math.round(x), at);
  else g.drawImage(c, 0, 0, upTo, c.height, Math.round(x), at, upTo, c.height);
  return Math.round(x) + w + s;
}

function etch(g: CanvasRenderingContext2D, t: string, x: number, y: number, color: string, s: number) {
  g.fillStyle = color;
  let cx = Math.round(x);
  const cy = Math.round(y);
  for (const ch of t) {
    const { rows, accent } = glyphOf(ch);
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      for (let c = 0; c < row.length; c++) {
        if (row[c] === "#") g.fillRect(cx + c * s, cy + r * s, s, s);
      }
    }
    const mid = Math.floor(rows[0].length / 2);
    if (accent === "acute") g.fillRect(cx + (mid + 1) * s - s, cy - 2 * s, s, s);
    if (accent === "tilde") {
      g.fillRect(cx, cy - 2 * s, s, s);
      g.fillRect(cx + s, cy - 2 * s + s, s, s);
      g.fillRect(cx + 2 * s, cy - 2 * s, s, s);
    }
    cx += (rows[0].length + 1) * s;
  }
  return cx;
}

export function drawTextCentered(
  g: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  color: string,
  scale = 1,
  shadow: string | null = null,
) {
  drawText(g, text, Math.round(cx - textWidth(text, scale) / 2), y, color, scale, shadow);
}

const wrapped = new Map<string, string[]>();
/** Corta un texto en líneas que entren en `maxW` pixeles. */
export function wrapText(text: string, maxW: number, scale = 1): string[] {
  const key = `${scale}:${maxW}:${text}`;
  let lines = wrapped.get(key);
  if (!lines) {
    lines = cutLines(text, maxW, scale);
    if (wrapped.size >= MAX_KNOWN) wrapped.clear();
    wrapped.set(key, lines);
  }
  return [...lines];
}

function cutLines(text: string, maxW: number, scale: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (textWidth(next, scale) > maxW && line) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}
