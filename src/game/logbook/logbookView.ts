import { LINE_H, drawText, drawTextCentered, textWidth, wrapText } from "@/game/font";
import type { Input } from "@/game/input";
import { drawIcon, iconMade } from "@/game/achievements/icon";
import { DISCS_TAB, TABS, TAPES_TAB, cellsOf, type Cell, type Row } from "@/game/logbook/book";
import { drawDisc } from "@/game/logbook/discs";
import { drawDeck, isOn, nextSide, type Deck } from "@/game/logbook/tapeDeck";
import { drawTape } from "@/game/logbook/tapes";
import { FACE_H, FACE_W, madePortrait, portrait } from "@/game/logbook/portrait";
import { NEON, PAL } from "@/game/palette";
import type { SaveData } from "@/game/save";
import type { SpriteBank } from "@/game/sprites";
import { drawPanel, inRect, type Rect } from "@/game/ui";
import { WORDS } from "@/game/texts/words";

/** La pantalla de la laptop: solapas arriba, fichas en el medio y abajo lo que b10s anotó de cada una. */

type G = CanvasRenderingContext2D;
type Host = { save: SaveData; sprites: SpriteBank; touch: () => boolean; here: () => { title: string; rows: Row[] }; tick: () => void; close: () => void; deck: Deck; /** Abre una memoria. */ remember: (n: number) => void };
type Hit = Rect & { run: () => void };

const CELL_W = FACE_W + 3;
const CELL_H = FACE_H + 3;
const HEAD = 18;
const FOOT = 11;
const DETAIL = 5 * LINE_H + 14;
/** Retratos nuevos por cuadro: hacerlos todos juntos traba. */
const PER_FRAME = 2;

const px = (g: G, x: number, y: number, c: string, w = 1, h = 1) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
};

export function createLogbook(host: Host) {
  let tab = 0;
  let sel = 0;
  let cols = 1;
  let t = 0;
  let hits: Hit[] = [];
  /** Abierta desde el menú: una sola solapa, sin un nivel detrás. */
  let alone = false;

  const cells = () => cellsOf(tab, host.save);

  const firstKnown = () => Math.max(0, cells().findIndex((c) => c.known));

  function turn(by: number) {
    if (alone) return;
    tab = (tab + by + TABS.length) % TABS.length;
    sel = firstKnown();
    host.tick();
  }

  /** `only`: la solapa que se abre sola, desde el inicio. */
  function open(only?: (typeof TABS)[number]) {
    alone = only !== undefined;
    tab = only ? TABS.indexOf(only) : 0;
    sel = only ? firstKnown() : 0;
    t = 0;
    hits = [];
  }

  function step(input: Input, dt: number) {
    t += dt;
    const tap = input.taps[0];
    const hit = tap && hits.find((h) => inRect(tap, h));
    if (hit) return hit.run();
    if (t > 0.25 && (input.pressed("back") || input.pressed("dash"))) return host.close();
    const memory = cells()[sel]?.known ? cells()[sel].memory : undefined;
    if (input.pressed("confirm") && memory !== undefined) return host.remember(memory);
    if (input.pressed("confirm")) return tab === TAPES_TAB && cells()[sel]?.known ? nextSide(host.deck, sel) : turn(1);
    const dx = (input.pressed("right") ? 1 : 0) - (input.pressed("left") ? 1 : 0);
    const dy = (input.pressed("down") ? 1 : 0) - (input.pressed("up") ? 1 : 0);
    if (!dx && !dy) return;
    // en los bordes se pasa de solapa
    const last = cells().length - 1;
    if (dx && (sel + dx < 0 || sel + dx > last)) return turn(dx);
    const to = sel + dx + dy * cols;
    if (to < 0 || to > last) return;
    sel = to;
    host.tick();
  }

  function draw(g: G, w: number, h: number) {
    hits = [];
    g.globalAlpha = 0.6;
    px(g, 0, 0, PAL.void, w, h);
    g.globalAlpha = 1;
    const p = { x: 0, y: 0, w: Math.min(w - 8, 236), h: Math.min(h - 8, 196) };
    p.x = Math.round((w - p.w) / 2);
    p.y = Math.round((h - p.h) / 2);
    drawPanel(g, p, PAL.spark);
    drawHead(g, p);
    if (tab === 0) drawHere(g, p);
    else drawCells(g, p);
    if (!host.touch()) drawTextCentered(g, tab === TAPES_TAB ? WORDS.log.keysTapes : tab === DISCS_TAB ? WORDS.log.keysDiscs : alone ? WORDS.log.keysAlone : WORDS.log.keys, p.x + p.w / 2, p.y + p.h - 9, PAL.stoneEdge);
    // la pantalla vieja se refresca de arriba abajo
    g.globalAlpha = 0.07;
    px(g, p.x + 2, p.y + 2 + ((t * 40) % (p.h - 12)), NEON.spark[3], p.w - 4, 6);
    g.globalAlpha = 1;
  }

  function drawHead(g: G, p: Rect) {
    const list = tab ? cells() : [];
    const count = tab ? `  ${list.filter((c) => c.known).length}/${list.length}` : "";
    const mid = p.x + p.w / 2;
    drawTextCentered(g, WORDS.log[TABS[tab]] + count, mid, p.y + 7, PAL.sparkLight);
    if (!alone) TABS.forEach((_, i) => px(g, mid - TABS.length * 3 + i * 6, p.y + 15, i === tab ? PAL.sparkLight : PAL.stone, 4, 1));
    if (!alone) {
      drawText(g, "<", p.x + 9, p.y + 7, PAL.bone);
      drawText(g, ">", p.x + p.w - 32, p.y + 7, PAL.bone);
    }
    px(g, p.x + p.w - 21, p.y + 4, PAL.stoneDark, 1, 11);
    drawText(g, "*", p.x + p.w - 13, p.y + 7, PAL.emberLight);
    hits.push({ x: p.x, y: p.y, w: 34, h: HEAD + 2, run: () => turn(-1) }, { x: p.x + p.w - 54, y: p.y, w: 33, h: HEAD + 2, run: () => turn(1) }, { x: p.x + p.w - 20, y: p.y, w: 20, h: HEAD + 2, run: host.close });
  }

  function drawHere(g: G, p: Rect) {
    const { title, rows } = host.here();
    drawTextCentered(g, title, p.x + p.w / 2, p.y + HEAD + 12, PAL.bone, 2);
    rows.forEach((r, i) => {
      const y = p.y + HEAD + 38 + i * 13;
      drawText(g, r.label, p.x + 16, y, PAL.ash);
      drawText(g, r.value, p.x + p.w - 16 - textWidth(r.value), y, r.done ? PAL.firefly : PAL.bone);
      px(g, p.x + 16, y + 8, PAL.stoneDark, p.w - 32, 1);
    });
  }

  function drawCells(g: G, p: Rect) {
    const list = cells();
    cols = Math.max(1, Math.floor((p.w - 12) / CELL_W));
    const tall = p.h - HEAD - DETAIL - FOOT - 4;
    const shown = Math.max(1, Math.floor(tall / CELL_H));
    const first = Math.max(0, Math.min(Math.ceil(list.length / cols) - shown, Math.floor(sel / cols) - shown + 1));
    const left = p.x + Math.round((p.w - cols * CELL_W + 3) / 2);
    let made = 0;
    list.forEach((c, i) => {
      const row = Math.floor(i / cols) - first;
      if (row < 0 || row >= shown) return;
      const r = { x: left + (i % cols) * CELL_W, y: p.y + HEAD + 3 + row * CELL_H, w: FACE_W, h: FACE_H };
      hits.push({ ...r, w: CELL_W, h: CELL_H, run: () => { sel = i; host.tick(); } });
      if (c.known) made += drawFace(g, c, r.x, r.y, made < PER_FRAME);
      else {
        px(g, r.x, r.y, PAL.void, r.w, r.h);
        if (c.title && "won" in c.face) made += drawFace(g, c, r.x, r.y, made < PER_FRAME, 0.28);
        else drawTextCentered(g, "?", r.x + r.w / 2, r.y + 8, PAL.stone);
      }
      const edge = i === sel ? PAL.sparkLight : PAL.stoneDark;
      for (const y of [r.y - 1, r.y + r.h]) px(g, r.x - 1, y, edge, r.w + 2, 1);
      for (const x of [r.x - 1, r.x + r.w]) px(g, x, r.y, edge, 1, r.h);
    });
    const pick = list[sel];
    if (!pick) return;
    const y = p.y + p.h - DETAIL - FOOT;
    px(g, p.x + 6, y, PAL.stoneDark, p.w - 12, 1);
    drawText(g, pick.known ? pick.name : (pick.title ?? "???"), p.x + 9, y + 5, pick.known ? PAL.gold : PAL.ash);
    if (pick.part) drawText(g, pick.part, p.x + p.w - 10 - textWidth(pick.part), y + 5, PAL.firefly);
    const text = pick.known ? pick.text : (pick.missing ?? WORDS.log.unseen);
    const tape = pick.known && "tape" in pick.face ? pick.face.tape : null;
    if (tape !== null) hits.push(...drawDeck(g, { x: p.x + 9, y: y + 32, w: p.w - 18, h: 20 }, tape, host.deck));
    if (pick.known && pick.memory !== undefined) {
      const n = pick.memory;
      const b = { x: p.x + 9, y: y + 34, w: textWidth(WORDS.log.remember) + 16, h: 15 };
      drawPanel(g, b, PAL.gold);
      drawText(g, WORDS.log.remember, b.x + 8, b.y + 5, PAL.gold);
      hits.push({ ...b, run: () => host.remember(n) });
    }
    const more = tape !== null && isOn(host.deck, tape) ? ` ${WORDS.log.stillPlaying}` : "";
    wrapText(text + more, p.w - 18).slice(0, tape === null ? 5 : 2).forEach((l, i) => drawText(g, l, p.x + 9, y + 14 + i * LINE_H, PAL.bone));
  }

  /** Devuelve 1 si tuvo que hacer un retrato nuevo. */
  function drawFace(g: G, c: Cell, x: number, y: number, mayMake: boolean, dim = 1): number {
    px(g, x, y, PAL.night, FACE_W, FACE_H);
    if ("won" in c.face) {
      const ready = iconMade(c.face.won);
      if (!ready && !mayMake) return 0;
      g.globalAlpha = dim;
      drawIcon(g, c.face.won, x, y, host.sprites);
      g.globalAlpha = 1;
      return ready ? 0 : 1;
    }
    if ("disc" in c.face) {
      drawDisc(g, x + FACE_W / 2, y + FACE_H / 2, Math.sin(t * 3) > 0.8);
      return 0;
    }
    if ("tape" in c.face) {
      drawTape(g, x + FACE_W / 2, y + FACE_H / 2, c.face.tape, isOn(host.deck, c.face.tape) ? t * 5 : 0);
      return 0;
    }
    const id = c.face.kind === "note" ? "note" : c.id;
    const had = madePortrait(id);
    if (!had && !mayMake) return 0;
    g.drawImage(had ?? portrait(id, c.face, host.sprites), x, y);
    return had ? 0 : 1;
  }

  return { open, step, draw };
}
