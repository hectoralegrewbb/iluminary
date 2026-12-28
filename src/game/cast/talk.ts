import { LINE_H, drawText, textWidth, wrapText } from "@/game/font";
import { dot } from "@/game/decor/kit";
import { PAL } from "@/game/palette";

/** Una charla: frases que se escriben solas en un globo, sin frenar el juego. */

export type Voice = "d33" | "folk" | "city" | "note";

export type Talk = {
  voice: Voice;
  lines: string[];
  i: number;
  /** Segundos desde que empezó la frase. */
  age: number;
  /** Se queda al terminar, mientras b10s siga ahí (carteles) o hasta que lo suelten (la jaula). */
  stays: boolean;
};

const SPEED = 42;
/** Letras por sílaba que suena. */
const SYLLABLE = 6;
/** Lo que queda escrita una vez completa: un piso más lo que se tarda en leer. */
const hold = (line: string) => 1.2 + line.length * 0.035;

/** Renglones por globo: lo que sobra pasa al siguiente. Los carteles se leen quietos y pueden ser más altos. */
const ROWS: Record<Voice, number> = { d33: 2, folk: 2, city: 2, note: 4 };

/** Parte una frase larga en globos chicos. */
function pages(line: string, rows: number): string[] {
  const all = wrapText(line, MAX_W);
  return Array.from({ length: Math.ceil(all.length / rows) }, (_, i) => all.slice(i * rows, (i + 1) * rows).join(" "));
}

export const startTalk = (voice: Voice, lines: string[], stays = false): Talk => ({ voice, lines: lines.flatMap((l) => pages(l, ROWS[voice])), i: 0, age: 0, stays });

/** Avanza. Devuelve si salió una sílaba nueva y si ya hubo tiempo de leer todo. */
export function stepTalk(t: Talk, dt: number): { blip: boolean; over: boolean } {
  const line = t.lines[t.i];
  const before = Math.floor((t.age * SPEED) / SYLLABLE);
  t.age += dt;
  const typed = t.age * SPEED;
  const blip = typed < line.length && Math.floor(typed / SYLLABLE) !== before && line[Math.floor(typed)] !== " ";
  if (t.age < line.length / SPEED + hold(line)) return { blip, over: false };
  if (t.i < t.lines.length - 1) {
    t.i++;
    t.age = 0;
    return { blip: false, over: false };
  }
  return { blip: false, over: true };
}

/** Los colores del globo de cada uno. */
export const STYLE: Record<Voice, { box: string; edge: string; ink: string }> = {
  d33: { box: PAL.night, edge: PAL.copper, ink: PAL.emberHot },
  folk: { box: PAL.night, edge: PAL.stoneEdge, ink: PAL.bone },
  city: { box: PAL.bone, edge: PAL.hullEdge, ink: PAL.hullDark },
  note: { box: "#d8cba8", edge: PAL.goldDark, ink: PAL.brick },
};
const MAX_W = 122;
const MARGIN = 5;
/** Lo que ocupan los datos de arriba de la pantalla. */
const HUD = 26;
/** Y hasta dónde llega el consejo del nivel, cuando está. */
const HINT = 58;

/** Espacio libre alrededor de b10s. */
const CLEAR = { x: 12, y: 16 };

/** `x`, `y`: la boca del que habla, en la pantalla. El globo se acomoda para no salirse ni tapar a b10s. */
export function drawTalk(g: CanvasRenderingContext2D, t: Talk, x: number, y: number, viewW: number, viewH: number, hero: { x: number; y: number }, crowded = false) {
  const style = STYLE[t.voice];
  const line = t.lines[t.i];
  const rows = wrapText(line, Math.min(MAX_W, viewW - MARGIN * 4));
  const w = Math.max(...rows.map((r) => textWidth(r))) + MARGIN * 2;
  const h = rows.length * LINE_H + MARGIN + 1;
  const left = Math.round(Math.max(4, Math.min(viewW - w - 4, x - w / 2)));
  const roof = crowded ? HINT : HUD;
  let top = Math.round(Math.max(roof, Math.min(viewH - h - 6, y - h - 6)));
  const covers = hero.x > left - CLEAR.x && hero.x < left + w + CLEAR.x && hero.y > top - CLEAR.y && hero.y < top + h + CLEAR.y;
  if (covers) top = hero.y - CLEAR.y - h >= roof ? Math.round(hero.y - CLEAR.y - h) : Math.round(Math.min(viewH - h - 6, hero.y + CLEAR.y));
  // aparece creciendo de alto en vez de encenderse de golpe
  const open = Math.min(1, t.age * 9 + (t.i ? 0.6 : 0));
  const shown = Math.max(3, Math.round(h * open));
  dot(g, left - 1, top + h - shown - 1, PAL.void, w + 2, shown + 2);
  dot(g, left, top + h - shown, style.edge, w, shown);
  dot(g, left + 1, top + h - shown + 1, style.box, w - 2, Math.max(1, shown - 2));
  const tail = Math.max(left + 5, Math.min(left + w - 6, Math.round(x)));
  if (top + h < y) for (let i = 0; i < 3; i++) dot(g, tail - 2 + i, top + h - 1 + i, i ? style.edge : style.box, 5 - i * 2, 1);
  if (open < 1) return;
  let left2type = Math.floor(t.age * SPEED);
  rows.forEach((r, i) => {
    const part = r.slice(0, Math.max(0, left2type));
    left2type -= r.length + 1;
    if (part) drawText(g, part, left + MARGIN, top + MARGIN + i * LINE_H, style.ink);
  });
}
