import { bar, box, type Metal } from "@/game/decor/forge";
import { torn } from "@/game/decor/damage";
import { dot, rand, shorted, stutter, type Draw, type Frame, type Prop } from "@/game/decor/kit";
import { remainArt, type RemainArt } from "@/game/decor/remainsArt";
import { LINE_H, drawText, textWidth, wrapText } from "@/game/font";
import { keptCanvas } from "@/game/keptCanvas";
import { NEON, PAL, TINT_COLOR } from "@/game/palette";

/** Restos de la guerra: el dibujo quieto sale de remainsArt.ts y acá se le suma lo que todavía se mueve. */

const still = (id: RemainArt, extra?: (f: Frame, p: Prop, left: number, top: number) => void): Draw => (f, p, x, y) => {
  const s = torn(p, remainArt(id));
  const left = x - Math.floor(s.w / 2);
  f.g.drawImage(p.flip ? s.left : s.right, left, y - s.h + 1);
  extra?.(f, p, left, y - s.h + 1);
};

const FALLEN = ["sitting", "buried", "hand"] as const;
/** Visor de cada robot caído: desde la izquierda, desde arriba y cuánto puede correrse el ojo. */
const VISOR = { sitting: [6, 5, 2], buried: [19, 12, 7] } as const;
const WAKE = 46;

/** Cerca de b10s, algo adentro del caído se acuerda de prender. */
function lastLight(f: Frame, p: Prop, id: "sitting" | "buried", left: number, top: number, w: number) {
  const dx = f.hero.x - p.px;
  const near = 1 - Math.hypot(dx, f.hero.y - p.py + 8) / WAKE;
  if (near <= 0 || Math.sin(f.t * 9 + p.seed) + Math.sin(f.t * 3.3) < -0.6 - near) return;
  const [cx, cy, roam] = VISOR[id];
  const x = left + (p.flip ? w - 1 - cx : cx) + Math.round(Math.max(-1, Math.min(1, dx / 30)) * roam);
  dot(f.g, x, top + cy, near > 0.45 ? PAL.spark : PAL.sparkDark, id === "buried" ? 3 : 2, id === "buried" ? 2 : 1);
  if (near > 0.45) dot(f.g, x + 1, top + cy, PAL.sparkLight);
}

/** Corriente que va y viene: casi siempre cortada, con ráfagas. */
export function dying(p: Prop, t: number): boolean {
  if (shorted(p)) return stutter(t);
  const slow = Math.sin(t * 0.5 + p.seed) + Math.sin(t * 0.23 + p.seed * 2);
  return slow > -0.5 && rand(Math.floor(t * 11) + Math.floor(p.seed * 10)) > 0.3;
}

const POST: Metal = [PAL.metalDark, PAL.stoneDark, PAL.night];

/** Las letras se caen de a una, desde el lado que quedó más bajo. */
const letterGone = (p: Prop, text: string, i: number) => i >= text.length - p.lost;

/** La próxima letra que se desprende del neón roto, como pedazo suelto. */
export function fallenLetter(p: Prop, n: number): HTMLCanvasElement | null {
  const text = (p.text || "HOTEL").toUpperCase();
  const c = text[text.length - 1 - n];
  if (!c || c === " ") return null;
  const img = keptCanvas();
  img.width = textWidth(c);
  img.height = 6;
  drawText(img.getContext("2d")!, c, 0, 0, PAL.stoneEdge);
  return img;
}

export const REMAINS = {
  fallen: ((f, p, x, y) => {
    const id = FALLEN[(p.variant ?? 0) % 3];
    still(id, (_, __, left, top) => id !== "hand" && lastLight(f, p, id, left, top, remainArt(id).w))(f, p, x, y);
  }) as Draw,
  walker: still("walker"),
  digger: still("digger"),
  helmet: still("helmet"),
  gears: still("gears"),
  generator: still("generator", (f, p, left, top) => {
    // la aguja todavía tiembla
    dot(f.g, left + (p.flip ? 16 : 19) + (Math.sin(f.t * 17 + p.seed) > 0.6 ? 1 : 0), top + 11, PAL.rose);
  }),
  vending: still("vending", (f, p, left, top) => {
    if (dying(p, f.t)) for (let j = 0; j < 4; j++) dot(f.g, left + (p.flip ? 7 : 4), top + 5 + j * 4, NEON.spark[1], 9, 1);
  }),
  screens: still("screens", (f, p, left, top) => {
    if (!dying(p, f.t)) return;
    for (let j = 0; j < 12; j++) for (let i = 0; i < 8; i++) if (rand(i + j * 9 + Math.floor(f.t * 14) * 3.1) > 0.55) dot(f.g, left + (p.flip ? 18 : 3) + i, top + 13 + j, j % 3 ? PAL.sparkDark : PAL.spark);
  }),
  billboard: ((f, p, x, y) => {
    const { g } = f;
    const lines = wrapText((p.text || "EL FUTURO ES HOY").toUpperCase(), 50).slice(0, 3);
    const w = Math.max(...lines.map((l) => textWidth(l))) + 14;
    const h = lines.length * LINE_H + 9;
    const left = x - Math.floor(w / 2);
    const top = y - h - 15;
    bar(g, left + 6, top + h - 2, left + 6, y, 2, POST);
    // de una pata cedió
    bar(g, left + w - 9, top + h - 2, left + w - 5, y, 2, POST);
    // verde apagado y sin filo claro: no se tiene que confundir con un piso
    box(g, left, top, w, h, [PAL.bark, PAL.barkDark, PAL.barkDark], 0.03);
    dot(g, left + 2, top + 2, PAL.bark, w - 4, h - 4);
    lines.forEach((l, i) => drawText(g, l, left + 7, top + 5 + i * LINE_H, i % 2 ? PAL.emberLight : PAL.bone));
    // jirones: tapan letras y dejan ver la chapa
    for (let i = 0; i < 5 + p.lost * 3; i++) {
      const at = rand(i + p.seed) * (w - 14);
      const len = 3 + rand(i * 3 + p.seed) * 5;
      for (let j = 0; j < len; j++) dot(g, left + 3 + at + j * 0.4, top + 2 + j + rand(i * 7) * (h - 12), PAL.barkDark, 4 - Math.floor(j / 3), 1);
    }
  }) as Draw,
  brokenNeon: ((f, p, x, y) => {
    const { g, t } = f;
    const text = (p.text || "HOTEL").toUpperCase();
    const w = textWidth(text) + 8;
    const left = x - Math.floor(w / 2);
    const drop = (p.len ?? 1) * 8;
    const on = dying(p, t);
    const lit = TINT_COLOR[p.tint ?? "rose"];
    // una cadena cedió: el cartel cuelga torcido
    const slant = 5;
    const at = (i: number) => y + drop + (i / w) * slant;
    for (let j = 0; j < drop; j += 2) dot(g, left + 3, y + j, PAL.metalDark, 1, 1);
    for (let j = 0; j < drop + slant; j += 2) dot(g, left + w - 4 + Math.sin(j * 0.4), y + j, PAL.metalDark);
    for (let i = 0; i < w; i++) {
      dot(g, left + i, at(i), PAL.void, 1, 13);
      if (i > 0 && i < w - 1) dot(g, left + i, at(i) + 1, PAL.night, 1, 11);
      if (i > 0 && i < w - 1 && rand(i + p.seed) > 0.25) dot(g, left + i, at(i) + 1, on && i < w * 0.6 ? lit : PAL.stoneLight);
    }
    let cx = left + 4;
    [...text].forEach((c, i) => {
      const cw = textWidth(c);
      const v = rand(i * 5 + p.seed);
      // hay letras quemadas y una que se está por caer
      const loose = v > 0.82 ? 3 : 0;
      const works = v < 0.62 && on && rand(Math.floor(t * 7) + i) > 0.12;
      if (c !== " " && !letterGone(p, text, i)) drawText(g, c, Math.round(cx), Math.round(at(cx - left) + 4 + loose), works ? lit : PAL.stoneLight);
      cx += cw + 1;
    });
    const beat = (t + p.seed) % 3.1;
    if (beat < 0.4) for (let i = 0; i < 5; i++) dot(g, left + w - 3 + (rand(i) - 0.5) * 30 * beat, at(w) + 10 + beat * beat * 160 * (0.5 + rand(i + 4)), i % 2 ? PAL.bone : PAL.sparkLight);
  }) as Draw,
};
