import type { Sfx } from "@/game/audio";
import { STYLE, type Voice } from "@/game/cast/talk";
import type { G } from "@/game/cutKit";
import { dot } from "@/game/decor/kit";
import { FONT_H, LINE_H, drawText, textWidth, wrapText } from "@/game/font";
import type { Input } from "@/game/input";
import { bake, type ColorMap, type Sprite } from "@/game/pixelArt";
import { PAL } from "@/game/palette";
import type { SpriteBank } from "@/game/sprites";
import { inRect, type Rect } from "@/game/ui";

/** Lo que comparten las memorias: la medida de la pantalla, la gente, los globos y los botones. */

/** Entra entera en cualquier pantalla del juego, acostada o parada. */
export const STAGE_W = 256;
export const STAGE_H = 150;

export type Host = { audio: Sfx; touch: () => boolean };
/** Las teclas del juego y los toques, ya en la medida de la memoria. */
export type Hand = { pressed: Input["pressed"]; held: Input["held"]; tap: { x: number; y: number } | null };
/** Una memoria en marcha. `ending` son los renglones del cierre; mientras es null, sigue. */
export type Play = { step: (hand: Hand, dt: number) => void; draw: (g: G, sprites: SpriteBank) => void; ending: () => string[] | null; /** Lo que suena, si cambia en el camino. Con `~` al final, suena apagado. */ song?: () => string };

// ---------- gente ----------

/** Pelo, piel, ropa, abajo y zapatos. `x` es el detalle: el delantal, la corbata, la bufanda. */
export type Dress = { hair: string; coat: string; low: string; x?: string; skin?: string };
type Shape = "man" | "woman" | "kid" | "old";

const BODY: Record<Shape, { head: string[]; stand: string[]; walk: string[] }> = {
  man: { head: ["..hhhh..", ".hhhhhh.", ".hsssss.", ".hsesss.", "..ssss..", "...ss..."], stand: [".cccccc.", ".cccxcc.", ".cccxcc.", ".sccccs.", "..llll..", "..l..l..", "..l..l..", "..l..l..", ".kk.kk.."], walk: [".cccccc.", ".cccxcc.", ".cccxcc.", ".sccccs.", "..llll..", "..l..l..", ".l....l.", ".l....l.", "kk...kk."] },
  woman: { head: ["..hhhh..", ".hhhhhh.", ".hhssss.", ".hhsess.", ".hhsss..", ".h.ss..."], stand: ["..cccc..", ".cccxcc.", ".sccxcs.", "..cxxc..", ".llllll.", ".llllll.", ".llllll.", "..s..s..", "..kk.kk."], walk: ["..cccc..", ".cccxcc.", ".sccxcs.", "..cxxc..", ".llllll.", "lllllll.", ".llllll.", ".s...s..", ".kk..kk."] },
  kid: { head: ["..hhhh..", ".hhhhhh.", "hhhssss.", ".h.sess.", "...sss.."], stand: ["..cccc..", ".scxxcs.", "..cccc..", "..llll..", "..l..l..", "..kk.kk."], walk: ["..cccc..", ".scxxcs.", "..cccc..", "..llll..", ".l...l..", ".kk..kk."] },
  old: { head: ["........", "..hhhh..", ".hsssss.", ".hsesss.", "..shhh..", "..cch..."], stand: [".cccccc.", ".ccccxc.", ".ccccxc.", ".sccccs.", "..llll..", "..llll..", "..l..l..", ".kk.kk.."], walk: [".cccccc.", ".ccccxc.", ".ccccxc.", ".sccccs.", "..llll..", "..llll..", ".l...l..", ".kk..kk."] },
};

export type Person = { shape: Shape; dress: Dress; stand: Sprite; walk: Sprite };

/** Le pone un borde oscuro para que se lea sobre cualquier fondo. */
function outlined(rows: string[]): string[] {
  const w = Math.max(...rows.map((r) => r.length));
  const at = (x: number, y: number) => (rows[y]?.[x] ?? ".") !== ".";
  return Array.from({ length: rows.length + 2 }, (_, j) => Array.from({ length: w + 2 }, (_, i) => {
    const [x, y] = [i - 1, j - 1];
    if (at(x, y)) return rows[y][x];
    return at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1) ? "k" : ".";
  }).join(""));
}

export function person(shape: Shape, dress: Dress): Person {
  const { head, stand, walk } = BODY[shape];
  const colors: ColorMap = { h: dress.hair, s: dress.skin ?? PAL.woodLight, e: PAL.void, c: dress.coat, x: dress.x ?? dress.coat, l: dress.low, k: PAL.void };
  return { shape, dress, stand: bake(outlined([...head, ...stand]), colors), walk: bake(outlined([...head, ...walk]), colors) };
}

/** `x` es el centro e `y` el piso. */
export function drawPerson(g: G, p: Person, x: number, y: number, dir: 1 | -1, t: number, moving = false) {
  const step = moving && Math.floor(t * 7) % 2 === 1;
  const s = step ? p.walk : p.stand;
  g.drawImage(dir > 0 ? s.right : s.left, Math.round(x - s.w / 2), Math.round(y - s.h + 1 - (step ? 1 : 0)));
}
export const tallOf = (p: Person) => p.stand.h;

/** La nena del volador: aparece en varias memorias y siempre está vestida igual. */
export const GIRL = () => person("kid", { hair: PAL.woodDark, coat: PAL.gold, low: PAL.paint, x: PAL.emberHot });

/** Los que aparecen en más de una memoria, siempre con la misma ropa. */
export const NELIDA = () => person("woman", { hair: PAL.ash, coat: PAL.roofLight, low: PAL.roof, x: PAL.paper });
export const MUM = () => person("woman", { hair: PAL.woodDark, coat: PAL.brickLight, low: PAL.brick, x: PAL.paper });
export const PIANIST = () => person("man", { hair: PAL.night, coat: PAL.creamDark, low: PAL.stoneDark, x: PAL.paintDark });
export const DEAF = () => person("old", { hair: PAL.ash, coat: PAL.moss, low: PAL.stoneDark });
export const SEEDS = () => person("woman", { hair: PAL.woodDark, coat: PAL.mossLight, low: PAL.moss, x: PAL.paper });
export const COUPLE = () => [person("man", { hair: PAL.woodDark, coat: PAL.brickLight, low: PAL.stone }), person("woman", { hair: PAL.emberDeep, coat: PAL.paintDark, low: PAL.brick })];
export const KIDS = () => [person("kid", { hair: PAL.emberDeep, coat: PAL.goldDark, low: PAL.roof }), person("kid", { hair: PAL.woodDark, coat: PAL.mossLight, low: PAL.stone })];
export const PLUMBER = () => person("woman", { hair: PAL.rust, coat: PAL.kiosk, low: PAL.kioskDark, x: PAL.gold });
export const DRIVER = () => person("man", { hair: PAL.ash, coat: PAL.roomLight, low: PAL.night, x: PAL.line });
export const STARGAZER = () => person("old", { hair: PAL.bone, coat: PAL.skyMid, low: PAL.skyTop, x: PAL.gold });
export const SLEEPLESS = () => person("man", { hair: PAL.woodDark, coat: PAL.bone, low: PAL.ash });

// ---------- lo que se dice ----------

const TYPE = 38;
const BUBBLE_W = 122;

export type Speech = { text: string; age: number };
export const speech = (text: string): Speech => ({ text, age: 0 });
/** Lo que queda en pantalla, según lo que se tarda en leer. */
export const readTime = (text: string) => 1.1 + text.length * 0.052;
export const isRead = (s: Speech) => s.age > readTime(s.text);

/** Suena una sílaba cada tanto mientras se escribe. */
export function stepSpeech(s: Speech, dt: number, audio: Sfx) {
  const was = Math.floor((s.age * TYPE) / 4);
  s.age += dt;
  if (s.age * TYPE < s.text.length && Math.floor((s.age * TYPE) / 4) > was) audio.ui();
}

/** Quién habla y qué dice, de a uno. */
export function createTalk<Who>(audio: Sfx) {
  let now: { who: Who; s: Speech } | null = null;
  return {
    say: (who: Who, text: string) => void (now = { who, s: speech(text) }),
    now: () => now,
    quiet: () => !now,
    hush: () => void (now = null),
    /** `skip`: tocaron para seguir. */
    step(dt: number, skip = false) {
      if (!now) return;
      stepSpeech(now.s, dt, audio);
      if (isRead(now.s) || (skip && now.s.age > 0.8)) now = null;
    },
  };
}
/** Tocaron la tecla de hacer, o la pantalla. */
export const acts = (h: Hand) => !!h.tap || h.pressed("confirm") || h.pressed("jump") || h.pressed("dash");
export const side = (h: Hand) => (h.pressed("right") ? 1 : 0) - (h.pressed("left") ? 1 : 0);
export const goTo = (at: number, to: number, step: number) => at + Math.sign(to - at) * Math.min(Math.abs(to - at), step);
/** Alguien que camina hasta donde le dicen. */
export type Walker = { p: Person; x: number; to: number; dir: 1 | -1 };
export function stepWalker(w: Walker, step: number) {
  if (w.x !== w.to) w.dir = w.to > w.x ? 1 : -1;
  w.x = goTo(w.x, w.to, step);
}

/** El mismo globo de los personajes, con la punta en `x`, `y`. */
export function drawSpeech(g: G, s: Speech, x: number, y: number, voice: Voice = "folk") {
  const style = STYLE[voice];
  const rows = wrapText(s.text, BUBBLE_W);
  const w = Math.max(...rows.map((r) => textWidth(r))) + 10;
  const h = rows.length * LINE_H + 6;
  const left = Math.round(Math.max(3, Math.min(STAGE_W - w - 3, x - w / 2)));
  const top = Math.round(Math.max(3, y - h - 5));
  const open = Math.min(1, s.age * 9);
  const shown = Math.max(3, Math.round(h * open));
  dot(g, left - 1, top + h - shown - 1, PAL.void, w + 2, shown + 2);
  dot(g, left, top + h - shown, style.edge, w, shown);
  dot(g, left + 1, top + h - shown + 1, style.box, w - 2, Math.max(1, shown - 2));
  const tail = Math.max(left + 5, Math.min(left + w - 6, Math.round(x)));
  if (top + h < y) for (let i = 0; i < 3; i++) dot(g, tail - 2 + i, top + h - 1 + i, i ? style.edge : style.box, 5 - i * 2, 1);
  if (open < 1) return;
  let left2type = Math.floor(s.age * TYPE);
  rows.forEach((r, i) => {
    drawText(g, r.slice(0, Math.max(0, left2type)), left + 5, top + 4 + i * LINE_H, style.ink);
    left2type -= r.length + 1;
  });
}

/** Un cielo de noche: rayitas cada vez más juntas hacia el horizonte, sin bandas. */
export function drawNight(g: G, x: number, y: number, w: number, h: number, top: string, low: string) {
  dot(g, x, y, top, w, h);
  for (let k = h * 0.35, gap = 9; k < h; k += gap, gap = Math.max(2, gap * 0.82)) dot(g, x, y + Math.round(k), low, w, 1);
}

// ---------- elegir ----------

export type Button = Rect & { label: string };
export const button = (label: string, cx: number, y: number, wide = 0): Button => {
  const w = Math.max(wide, textWidth(label) + 16);
  return { label, x: Math.round(cx - w / 2), y, w, h: FONT_H + 10 };
};
export function drawButton(g: G, b: Button, on: boolean, accent: string = PAL.gold) {
  dot(g, b.x - 1, b.y - 1, PAL.void, b.w + 2, b.h + 2);
  dot(g, b.x, b.y, on ? accent : PAL.stoneLight, b.w, b.h);
  dot(g, b.x + 1, b.y + 1, on ? PAL.stoneDark : PAL.night, b.w - 2, b.h - 2);
  drawText(g, b.label, b.x + Math.round((b.w - textWidth(b.label)) / 2), b.y + 5, on ? accent : PAL.ash);
}

/** Dos respuestas: con las flechas y salto, o tocando. Devuelve la elegida. */
export function choose(hand: Hand, list: Button[], at: { sel: number }, audio: Sfx): number | null {
  const hit = hand.tap ? list.findIndex((b) => inRect(hand.tap!, b)) : -1;
  if (hit >= 0) return hit;
  const by = (hand.pressed("right") || hand.pressed("down") ? 1 : 0) - (hand.pressed("left") || hand.pressed("up") ? 1 : 0);
  if (by) {
    at.sel = Math.max(0, Math.min(list.length - 1, at.sel + by));
    audio.ui();
  }
  return hand.pressed("confirm") || hand.pressed("jump") ? at.sel : null;
}
