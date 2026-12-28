import { drawFlyer } from "@/game/cast/flyerArt";
import { span, type G } from "@/game/cutKit";
import { box, type Metal } from "@/game/decor/forge";
import { dot } from "@/game/decor/kit";
import { PAL } from "@/game/palette";
import type { SpriteBank } from "@/game/sprites";
import { drawPanel, inRect } from "@/game/ui";
import { put } from "@/game/texts/words";
import { GIRL, STAGE_H, STAGE_W, button, drawButton, drawPerson, drawSpeech, isRead, person, speech, stepSpeech, type Hand, type Host, type Play, type Speech } from "@/game/memories/kit";
import { createSet, type SetSpec } from "@/game/memories/set";
import { MEMORY_TEXTS } from "@/game/memories/texts";

/**
 * Una sola valija. Doce cosas en la cama y lugar para la mitad: no hay forma de llevarse todo, y lo que
 * queda es lo que cuenta. El osito siempre termina en la cama: b10s lo encuentra ahí.
 */

const T = MEMORY_TEXTS.suitcase;
const CELL = 11;
const COLS = 5;
const ROWS = 3;
const CASE = { x: 185, y: 94 };
/** Con menos que esto, todavía no se va. */
const ENOUGH = 4;

const KEYS = ["coat", "blanket", "bread", "pills", "photo", "radio", "shoes", "bear", "book", "musicBox", "apron", "keys"] as const;
type Key = (typeof KEYS)[number];
/** Medida en casillas y lugar entre las cosas de la cama. */
const SIZE: Record<Key, { w: number; h: number; bed: [number, number] }> = {
  coat: { w: 2, h: 2, bed: [13, 94] }, blanket: { w: 3, h: 2, bed: [41, 94] }, bear: { w: 2, h: 2, bed: [80, 94] }, book: { w: 1, h: 2, bed: [108, 94] },
  bread: { w: 2, h: 1, bed: [13, 121] }, radio: { w: 2, h: 1, bed: [41, 121] }, shoes: { w: 2, h: 1, bed: [69, 121] }, apron: { w: 2, h: 1, bed: [97, 121] },
  photo: { w: 1, h: 1, bed: [127, 94] }, pills: { w: 1, h: 1, bed: [145, 94] }, musicBox: { w: 1, h: 1, bed: [127, 121] }, keys: { w: 1, h: 1, bed: [145, 121] },
};
/** Cómo se recorren con las flechas: renglones de la cama. */
const SHELVES: Key[][] = [["coat", "blanket", "bear", "book", "photo", "pills"], ["bread", "radio", "shoes", "apron", "musicBox", "keys"]];
/** El piso de la pieza. */
const FLOOR = 72;

/** La pieza del cuarto B, con lo que b10s va a encontrar ahí muchos años después. */
const ROOM: SetSpec = {
  rows: 10,
  look: { theme: "office", seed: 12 },
  draw: (p) => {
    p.fill(0, 0, 31, 0);
    p.ground(0, 31, 9);
    p.fill(0, 0, 0, 9);
    p.fill(31, 0, 31, 9);
    p.on("tv", 5, 9);
    p.on("potplant", 27, 9);
    p.at("hanging", 14, 1, { len: 2, blink: false });
  },
};

type Item = { key: Key; w: number; h: number; /** Casilla de la valija, o null si está en la cama. */ at: { x: number; y: number } | null };

export function createSuitcase({ audio, touch }: Host): Play {
  const set = createSet(ROOM);
  const mum = person("woman", { hair: PAL.woodDark, coat: PAL.brickLight, low: PAL.brick, x: PAL.paper });
  const kid = GIRL();
  const items: Item[] = KEYS.map((key) => ({ key, w: SIZE[key].w, h: SIZE[key].h, at: null }));
  const of = (key: Key) => items.find((i) => i.key === key)!;
  const close = button(T.close, CASE.x + (COLS * CELL) / 2 - 1, 131, 62);
  let held: Item | null = null;
  let from: Item["at"] = null;
  const cur = { row: 0, col: 0 };
  const spot = { x: 0, y: 0 };
  let talk: { who: "mum" | "kid"; s: Speech } | null = null;
  const queue: { who: "mum" | "kid"; text: string }[] = [];
  const told = new Set<string>();
  let t = 0;
  let shut = 0;
  let end: string[] | null = null;
  let shake = 0;

  const say = (who: "mum" | "kid", text: string) => (talk = { who, s: speech(text) });
  /** La nena opina una sola vez de cada cosa. */
  const once = (id: string, text: string) => {
    if (told.has(id)) return;
    told.add(id);
    queue.push({ who: "kid", text });
  };
  const packed = () => items.filter((i) => i.at);
  const fits = (i: Item, x: number, y: number) => x >= 0 && y >= 0 && x + i.w <= COLS && y + i.h <= ROWS && !items.some((o) => o !== i && o.at && x < o.at.x + o.w && x + i.w > o.at.x && y < o.at.y + o.h && y + i.h > o.at.y);
  const canClose = () => packed().length >= ENOUGH && !held;
  /** La última fila del cursor es el botón de cerrar; las de la valija se eligen de adentro. */
  const list = (): (Item | "close")[][] => [...SHELVES.map((r) => r.map(of)), canClose() ? ["close"] : []];

  function grab(i: Item) {
    held = i;
    from = i.at;
    i.at = null;
    queue.length = 0;
    say("mum", T[i.key]);
    audio.confirm();
    // arranca en el primer lugar donde entra
    const free = from ?? Array.from({ length: COLS * ROWS }, (_, n) => ({ x: n % COLS, y: Math.floor(n / COLS) })).find((c) => fits(i, c.x, c.y)) ?? { x: 0, y: 0 };
    Object.assign(spot, free);
    if (i.key === "bear") once("bear", T.girlBear);
    if (i.key === "book") once("book", T.girlBook);
    if (packed().length === 2) once("flyer", T.girlFlyer);
  }
  function drop(x: number, y: number) {
    if (!held) return;
    if (!fits(held, x, y)) {
      say("mum", T.noRoom);
      shake = 0.3;
      return audio.slip();
    }
    held.at = { x, y };
    held = null;
    audio.land();
  }
  function giveBack() {
    held = null;
    audio.ui();
  }
  function finish() {
    shut = 0.001;
    audio.gate();
    talk = null;
    queue.length = 0;
  }

  function stepTap(tap: { x: number; y: number }) {
    if (canClose() && inRect(tap, close)) return finish();
    const cx = Math.floor((tap.x - CASE.x) / CELL);
    const cy = Math.floor((tap.y - CASE.y) / CELL);
    const inside = cx >= 0 && cy >= 0 && cx < COLS && cy < ROWS;
    if (held) {
      if (!inside) return giveBack();
      // el dedo cae en el medio de la cosa, no en su esquina
      return drop(Math.max(0, Math.min(COLS - held.w, cx - Math.floor((held.w - 1) / 2))), Math.max(0, Math.min(ROWS - held.h, cy - Math.floor((held.h - 1) / 2))));
    }
    const hit = inside ? items.find((i) => i.at && cx >= i.at.x && cx < i.at.x + i.w && cy >= i.at.y && cy < i.at.y + i.h) : items.find((i) => !i.at && inRect(tap, { x: SIZE[i.key].bed[0] - 3, y: SIZE[i.key].bed[1] - 3, w: i.w * CELL + 6, h: i.h * CELL + 6 }));
    if (hit) grab(hit);
  }

  function stepKeys(hand: Hand) {
    const dx = (hand.pressed("right") ? 1 : 0) - (hand.pressed("left") ? 1 : 0);
    const dy = (hand.pressed("down") ? 1 : 0) - (hand.pressed("up") ? 1 : 0);
    const go = hand.pressed("confirm") || hand.pressed("jump");
    if (held) {
      if (hand.pressed("dash")) return giveBack();
      spot.x = Math.max(0, Math.min(COLS - held.w, spot.x + dx));
      spot.y = Math.max(0, Math.min(ROWS - held.h, spot.y + dy));
      if (dx || dy) audio.ui();
      if (go) drop(spot.x, spot.y);
      return;
    }
    const rows = list();
    if (dy) {
      const next = cur.row + dy;
      if (rows[next]?.length) cur.row = next;
      cur.col = Math.min(cur.col, rows[cur.row].length - 1);
    }
    if (dx) cur.col = Math.max(0, Math.min(rows[cur.row].length - 1, cur.col + dx));
    if (dx || dy) audio.ui();
    if (!rows[cur.row].length) cur.row = SHELVES.length - 1;
    const pick = rows[cur.row][Math.min(cur.col, rows[cur.row].length - 1)];
    if (go && pick) pick === "close" ? finish() : grab(pick);
  }

  function step(hand: Hand, dt: number) {
    t += dt;
    shake = Math.max(0, shake - dt);
    if (talk) {
      stepSpeech(talk.s, dt, audio);
      if (isRead(talk.s)) talk = null;
    }
    if (!talk && queue.length && !held) {
      const n = queue.shift()!;
      say(n.who, n.text);
    }
    if (shut) {
      shut += dt;
      if (shut > 3.2) end = closing();
      return;
    }
    if (hand.tap) return stepTap(hand.tap);
    stepKeys(hand);
  }

  function closing(): string[] {
    const names = T.names.split("|");
    const left = KEYS.filter((k) => !of(k).at && k !== "bear").map((k) => names[KEYS.indexOf(k)]);
    const say = left.length > 1 ? `${left.slice(0, -1).join(", ")} y ${left[left.length - 1]}` : left[0];
    return [...(say ? [put(T.left, { cosas: say })] : []), of("bear").at ? T.bearIn : T.bearOut, T.end2];
  }

  // ---------- dibujo ----------

  const gone = () => span(shut, 0.9, 2.6);
  const at = () => ({ mum: 136 + gone() * 130, kid: 158 + gone() * 118, flyer: { x: 176 + gone() * 110, y: 46 + Math.sin(t * 2.6) * 2 } });

  /** Lo que tiene esa pieza y ninguna otra: la cama, la ventana y la valija abierta arriba. */
  function drawRoom(g: G) {
    // la ventana y la ciudad, que esa noche está prendida por otra cosa
    dot(g, 61, 21, PAL.void, 34, 27);
    dot(g, 62, 22, PAL.woodDark, 32, 25);
    dot(g, 64, 24, PAL.skyTop, 28, 21);
    dot(g, 64, 36, PAL.emberDeep, 28, 9);
    for (let i = 0; i < 5; i++) dot(g, 64 + i * 6, 35 + ((i * 5) % 7), PAL.roomVoid, 5, 10);
    if (Math.sin(t * 0.9) > 0.86) dot(g, 64, 38, PAL.ember, 28, 2);
    dot(g, 77, 24, PAL.woodDark, 2, 21);
    box(g, 66, FLOOR - 11, 48, 6, [PAL.woodLight, PAL.wood, PAL.woodDark], 0.05);
    dot(g, 66, FLOOR - 19, PAL.void, 3, 19);
    dot(g, 112, FLOOR - 6, PAL.void, 2, 6);
    dot(g, 70, FLOOR - 13, PAL.creamDark, 43, 3);
    dot(g, 70, FLOOR - 14, PAL.cream, 9, 3);
    // lo que todavía está arriba de la cama se ve como un montoncito
    const left = items.filter((i) => !i.at && i !== held).length;
    for (let i = 0; i < left; i++) dot(g, 80 + (i % 6) * 4, FLOOR - 15 - Math.floor(i / 6) * 2, [PAL.paint, PAL.roofLight, PAL.kiosk, PAL.paper][i % 4], 4, 2);
    if (gone() > 0) {
      const x = at().mum + 6;
      box(g, x, FLOOR - 9, 13, 8, [PAL.woodLight, PAL.rust, PAL.woodDark], 0.04);
      dot(g, x + 4, FLOOR - 11, PAL.void, 5, 2);
      return;
    }
    box(g, 104, FLOOR - 19, 15, 6, [PAL.woodLight, PAL.rust, PAL.woodDark], 0.04);
    if (!shut) box(g, 104, FLOOR - 28, 15, 9, [PAL.rust, PAL.woodDark, PAL.roomDark], 0);
  }

  /** La valija por dentro, en un panel como los del resto del juego. */
  function drawPack(g: G) {
    drawPanel(g, { x: 5, y: 83, w: 163, h: 60 }, PAL.woodLight);
    drawPanel(g, { x: 172, y: 83, w: 79, h: 60 }, PAL.gold);
    const jolt = shake > 0 ? Math.round(Math.sin(shake * 60)) : 0;
    const [x, y] = [CASE.x + jolt - 6, CASE.y - 5];
    const [w, h] = [COLS * CELL + 11, ROWS * CELL + 9];
    box(g, x, y, w, h, [PAL.woodLight, PAL.rust, PAL.woodDark], 0.02);
    dot(g, x + 5, y + 4, PAL.void, COLS * CELL + 1, ROWS * CELL + 1);
    for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) dot(g, CASE.x + jolt + i * CELL, CASE.y + j * CELL, PAL.roomDark, CELL - 1, CELL - 1);
    for (const i of packed()) drawThing(g, i.key, CASE.x + jolt + i.at!.x * CELL, CASE.y + i.at!.y * CELL);
    if (!shut) return;
    const down = Math.round(Math.min(1, shut * 2.4) * h);
    box(g, x, y, w, Math.max(4, down), [PAL.woodLight, PAL.rust, PAL.woodDark], 0.03);
    for (const k of [12, w - 16]) {
      dot(g, x + k, y + 1, PAL.woodDark, 4, Math.max(0, down - 2));
      if (down === h) dot(g, x + k, y + h - 6, PAL.gold, 4, 3);
    }
  }

  function draw(g: G, sprites: SpriteBank) {
    const pos = at();
    set.draw(g, t, sprites, {
      ambient: 0.3,
      lights: [{ x: 117, y: 34, r: 112, a: 0.95 * (1 - span(shut, 2.2, 2.8)), tint: "gold" }, { x: 78, y: 36, r: 24, a: 0.4, tint: "ember" }, { ...pos.flyer, r: 30, a: 0.6, tint: "spark" }],
      among: (c) => {
        drawRoom(c);
        drawPerson(c, mum, pos.mum, FLOOR - 1, gone() ? 1 : -1, t, gone() > 0 && gone() < 1);
        drawPerson(c, kid, pos.kid, FLOOR - 1, gone() ? 1 : -1, t, (gone() > 0 && gone() < 1) || (held?.key === "bear" && Math.floor(t * 2) % 2 === 0));
        drawFlyer(c, { ...pos.flyer, lookX: gone() ? 0.8 : -0.7, lookY: 0.3, eye: "open", light: 0.8, drag: gone() ? 1 : 0, rotors: true }, t);
      },
    });
    dot(g, 0, 80, PAL.night, STAGE_W, STAGE_H - 80);
    drawPack(g);
    for (const i of items) if (!i.at && i !== held) drawThing(g, i.key, ...SIZE[i.key].bed);
    const rows = list();
    const pick = rows[cur.row]?.[Math.min(cur.col, rows[cur.row].length - 1)];
    if (held) {
      const byHand = touch();
      const lift = 2 + Math.round(Math.sin(t * 5));
      const [x, y] = byHand ? SIZE[held.key].bed : [CASE.x + spot.x * CELL, CASE.y + spot.y * CELL];
      drawThing(g, held.key, x, y - lift);
      frame(g, x, y - (byHand ? lift : 0), held.w * CELL - 1, held.h * CELL - 1, byHand || fits(held, spot.x, spot.y) ? PAL.gold : PAL.ashDark);
    } else if (!shut && pick && pick !== "close" && !touch()) {
      const [x, y] = SIZE[pick.key].bed;
      if (pick.at) frame(g, CASE.x + pick.at.x * CELL, CASE.y + pick.at.y * CELL, pick.w * CELL - 1, pick.h * CELL - 1, PAL.gold);
      else frame(g, x, y, pick.w * CELL - 1, pick.h * CELL - 1, PAL.gold);
    }
    if (canClose() && !shut) drawButton(g, close, touch() || pick === "close");
    if (talk) drawSpeech(g, talk.s, talk.who === "mum" ? pos.mum : pos.kid, FLOOR - (talk.who === "mum" ? 18 : 14));
  }

  return { step, draw, ending: () => end };
}

function frame(g: G, x: number, y: number, w: number, h: number, c: string) {
  dot(g, x - 1, y - 1, c, w + 2, 1);
  dot(g, x - 1, y + h, c, w + 2, 1);
  dot(g, x - 1, y, c, 1, h);
  dot(g, x + w, y, c, 1, h);
}

const CLOTH: Record<string, Metal> = { blue: [PAL.roofEdge, PAL.roofLight, PAL.roof], red: [PAL.rustLight, PAL.paint, PAL.paintDark], green: [PAL.mossLight, PAL.kiosk, PAL.kioskDark], white: [PAL.bone, PAL.cream, PAL.creamDark], violet: [PAL.petal, PAL.petalDark, PAL.stoneDark], wood: [PAL.woodLight, PAL.wood, PAL.woodDark] };

/** Cada cosa llena sus casillas: se tiene que ver de un vistazo cuánto ocupa. */
function drawThing(g: G, key: Key, x: number, y: number) {
  const { w, h } = SIZE[key];
  const [W, H] = [w * CELL - 1, h * CELL - 1];
  const put = (c: string, a: number, b: number, wide = 1, tall = 1) => dot(g, x + a, y + b, c, wide, tall);
  switch (key) {
    case "coat":
      box(g, x, y, W, H, CLOTH.blue, 0.02);
      put(PAL.roof, 6, 3, 1, H - 5);
      put(PAL.roof, 14, 3, 1, H - 5);
      put(PAL.roofEdge, 8, 2, 5, 3);
      for (const j of [8, 12, 16]) put(PAL.bone, 10, j);
      return;
    case "blanket":
      box(g, x, y, W, H, CLOTH.red, 0);
      for (let i = 5; i < W - 3; i += 7) put(PAL.rustLight, i, 2, 1, H - 4);
      for (let j = 5; j < H - 3; j += 6) put(PAL.rustLight, 2, j, W - 4, 1);
      put(PAL.paintDark, 1, 10, W - 2);
      return;
    case "bread":
      put(PAL.void, 2, 1, W - 4, H - 2);
      put(PAL.void, 1, 3, W - 2, H - 5);
      put(PAL.copper, 2, 3, W - 4, H - 6);
      put(PAL.copper, 3, 2, W - 6, H - 4);
      put(PAL.emberLight, 4, 2, W - 9);
      for (const k of [6, 10, 14]) put(PAL.wood, k, 3, 1, 3);
      return;
    case "pills":
      put(PAL.void, 2, 0, 6, 10);
      put(PAL.bone, 3, 1, 4, 2);
      put(PAL.rustLight, 3, 3, 4, 6);
      put(PAL.bone, 3, 5, 4, 2);
      return;
    case "photo":
      box(g, x, y, W, H, [PAL.gold, PAL.goldDark, PAL.woodDark], 0);
      put(PAL.roofLight, 2, 2, 6, 6);
      put(PAL.brickLight, 3, 4, 1, 4);
      put(PAL.woodDark, 5, 3, 1, 5);
      put(PAL.gold, 7, 5, 1, 3);
      return;
    case "radio":
      box(g, x, y, W, H, CLOTH.wood, 0.05);
      put(PAL.void, 2, 2, 8, 6);
      for (let i = 0; i < 8; i += 2) put(PAL.woodLight, 2 + i, 2, 1, 6);
      put(PAL.emberHot, 12, 3, 6, 1);
      for (const k of [12, 16]) put(PAL.gold, k, 6, 2, 2);
      return;
    case "shoes":
      for (const k of [0, 11]) {
        put(PAL.void, k, 2, 10, 7);
        put(PAL.paintDark, k + 1, 3, 4, 4);
        put(PAL.paint, k + 4, 5, 5, 2);
        put(PAL.creamDark, k + 1, 7, 8);
      }
      return;
    case "bear":
      for (const k of [3, 13]) {
        put(PAL.void, k, 0, 5, 5);
        put(PAL.wood, k + 1, 1, 3, 3);
      }
      put(PAL.void, 4, 2, 13, 10);
      put(PAL.woodLight, 5, 3, 11, 8);
      put(PAL.void, 2, 11, 17, 10);
      put(PAL.wood, 3, 12, 15, 8);
      put(PAL.woodLight, 7, 13, 7, 6);
      for (const k of [7, 12]) put(PAL.void, k, 5, 2, 2);
      put(PAL.paper, 9, 8, 3, 2);
      put(PAL.void, 10, 8);
      put(PAL.paint, 6, 11, 9, 1);
      return;
    case "book":
      box(g, x, y, W, H, CLOTH.green, 0.02);
      put(PAL.paper, W - 3, 2, 1, H - 4);
      put(PAL.gold, 3, 6, 3, 3);
      put(PAL.gold, 2, 13, 4);
      return;
    case "musicBox":
      box(g, x, y + 1, W, H - 1, CLOTH.violet, 0);
      put(PAL.gold, 2, 5, 6);
      put(PAL.gold, W - 1, 4, 1, 3);
      return;
    case "apron":
      box(g, x, y, W, H, CLOTH.white, 0);
      put(PAL.creamDark, 10, 2, 1, H - 4);
      put(PAL.spark, 3, 4, 4, 2);
      return;
    case "keys":
      put(PAL.void, 0, 1, 6, 6);
      put(PAL.gold, 1, 2, 4, 4);
      put(PAL.void, 2, 3, 2, 2);
      put(PAL.void, 5, 4, 5, 3);
      put(PAL.gold, 5, 5, 4);
      put(PAL.goldDark, 7, 6, 1, 2);
  }
}
