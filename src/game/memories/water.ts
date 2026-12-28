import { drawFlyer } from "@/game/cast/flyerArt";
import { type G } from "@/game/cutKit";
import { box } from "@/game/decor/forge";
import { dot } from "@/game/decor/kit";
import { drawText, drawTextCentered, textWidth } from "@/game/font";
import type { Light } from "@/game/lighting";
import { createBeats, type Beat } from "@/game/memories/beats";
import { COUPLE, DEAF, GIRL, KIDS, MUM, PLUMBER, SEEDS, STAGE_W, acts, createTalk, drawPerson, drawSpeech, stepWalker, type Hand, type Host, type Person, type Play, type Walker } from "@/game/memories/kit";
import { createSet, type SetSpec } from "@/game/memories/set";
import { MEMORY_TEXTS } from "@/game/memories/texts";
import { PAL } from "@/game/palette";
import type { SpriteBank } from "@/game/sprites";
import { put } from "@/game/texts/words";

/**
 * Ahora yo. La plomera une los caños de una fuente rota con el refugio. Cuando el agua llega a los tres
 * lados se cae la presión, y a la bomba hay que sostenerla: primero ella, después el que venga.
 */

const T = MEMORY_TEXTS.water;
const FLOOR = 128;
const CELL = 15;
const GRID = { x: 62, y: 20 };
const [COLS, ROWS] = [9, 4];
const [U, R, D, L] = [1, 2, 4, 8];
const PUMP = 34;

const ROOM: SetSpec = {
  look: { theme: "sewer", seed: 27 },
  draw: (p) => {
    p.fill(0, 0, 31, 0);
    p.ground(0, 31, 16);
    p.on("barrel", 1, 16);
  },
};

/** Los caños ya bien puestos. Los que no llevan agua están de más, como en cualquier pared vieja. */
const PIPES = [
  [6, 12, 6, 10, 10, 12, 6, 10, 10],
  [10, 10, 13, 6, 12, 3, 9, 5, 6],
  [3, 9, 7, 10, 10, 10, 10, 10, 10],
  [6, 10, 3, 10, 10, 10, 10, 10, 10],
];
/** Los que hay que girar, y cuántas vueltas les faltan. */
const LOOSE: [col: number, row: number, turns: number][] = [[1, 1, 1], [2, 1, 2], [2, 0, 1], [5, 0, 3], [5, 1, 2], [6, 1, 1], [6, 0, 2], [2, 2, 3], [4, 2, 1], [7, 2, 1], [2, 3, 2], [5, 3, 1], [8, 0, 1], [3, 1, 2], [7, 1, 1]];
const spin = (m: number) => ((m << 1) & 15) | (m >> 3);
const OUTS = [{ row: 0, name: T.a, got: T.gotA }, { row: 2, name: T.b, got: T.gotB }, { row: 3, name: T.c, got: T.gotC }];

export function createWater({ audio, touch }: Host): Play {
  const set = createSet(ROOM);
  const talk = createTalk<Walker | "tap">(audio);
  const beats = createBeats(talk.quiet);
  const pipes = PIPES.map((r) => [...r]);
  for (const [c, r, n] of LOOSE) for (let i = 0; i < 4 - n; i++) pipes[r][c] = spin(pipes[r][c]);
  const irma: Walker = { p: PLUMBER(), x: 50, to: 50, dir: 1 };
  const girl: Walker = { p: GIRL(), x: STAGE_W + 12, to: STAGE_W + 12, dir: -1 };
  const kids = KIDS();
  const line: { people: Person[]; say: string }[] = [
    { people: [MUM()], say: T.p1 }, { people: [DEAF()], say: T.p2 }, { people: [SEEDS()], say: T.p3 }, { people: kids, say: T.p4 }, { people: COUPLE(), say: T.p5 },
  ];
  const queue: Walker[] = [];
  const cur = { c: 1, r: 1 };
  let wet = new Set<number>();
  const open = [false, false, false];
  let t = 0;
  let phase: "pipes" | "pump" | "last" = "pipes";
  let force = 0;
  let lever = 0;
  let served = 0;
  let fill = 0;
  let night = 1;
  let tapAt = 1;
  /** Quién bombea al final, cuando ella ya no puede. */
  let hands: Walker[] = [];
  let end: string[] | null = null;

  function flow() {
    wet = new Set();
    const go = (c: number, r: number, from: number) => {
      if (c < 0 || r < 0 || c >= COLS || r >= ROWS || !(pipes[r][c] & from) || wet.has(r * COLS + c)) return;
      wet.add(r * COLS + c);
      const m = pipes[r][c];
      if (m & U) go(c, r - 1, D);
      if (m & R) go(c + 1, r, L);
      if (m & D) go(c, r + 1, U);
      if (m & L) go(c - 1, r, R);
    };
    go(0, 1, L);
  }
  flow();
  const reaches = (i: number) => wet.has(OUTS[i].row * COLS + COLS - 1) && !!(pipes[OUTS[i].row][COLS - 1] & R);

  function turn(c: number, r: number) {
    pipes[r][c] = spin(pipes[r][c]);
    audio.clang(0.4);
    flow();
    OUTS.forEach((o, i) => {
      if (open[i] || !reaches(i)) return;
      open[i] = true;
      tapAt = i;
      audio.drain();
      talk.say("tap", o.got);
    });
    if (!OUTS.every((_, i) => reaches(i))) return;
    beats.start([
      { wait: 1.6 }, { run: () => talk.say(irma, T.drop) },
      { run: () => { phase = "pump"; irma.to = PUMP + 12; }, until: () => irma.x === irma.to },
      { run: next, until: (s) => s > 0.4 },
    ]);
  }

  function next() {
    for (const w of queue) w.to = STAGE_W + 16;
    const g = line[served];
    if (g) g.people.forEach((p, i) => queue.push({ p, x: STAGE_W + 8 + i * 9, to: 214 + i * 9, dir: -1 }));
    fill = 0;
  }
  const here = () => queue.filter((w) => w.to < STAGE_W);

  /** El último turno: a ella se le duermen los brazos, y la fila cambia de lado. */
  const relief = (): Beat[] => [
    { run: () => talk.say(irma, T.tired) },
    { run: () => (girl.to = PUMP + 26), until: () => girl.x === girl.to },
    { run: () => talk.say(girl, T.now1) },
    { run: () => { irma.to = 78; girl.to = PUMP + 12; hands = [girl]; phase = "last"; }, until: () => girl.x === girl.to },
    { until: (s) => s > 2 },
    { run: () => {
      line.forEach((g, i) => g.people.forEach((p, k) => queue.push({ p, x: STAGE_W + 10 + i * 16 + k * 8, to: 98 + i * 24 + k * 9, dir: -1 })));
    }, until: () => queue.every((w) => w.x === w.to) },
    { run: () => talk.say(queue[queue.length - 7], T.now2) },
    { run: () => talk.say(queue.find((w) => w.p === kids[0] && w.to < STAGE_W)!, T.now3) },
    { until: (s) => s > 3 },
    { run: () => (end = [T.end1, T.end2]) },
  ];

  function step(hand: Hand, dt: number) {
    t += dt;
    talk.step(dt, acts(hand) && phase !== "pipes");
    for (const w of [irma, girl, ...queue]) stepWalker(w, 44 * dt);
    lever = Math.max(0, lever - dt * 2.4);
    force = Math.max(0, force - dt * (phase === "last" ? 0 : 0.34));
    if (phase === "last") {
      force = Math.min(1, force + dt);
      lever = Math.abs(Math.sin(t * 2.6));
    }
    if (beats.busy()) return beats.step(dt);
    if (phase === "pipes") return stepPipes(hand);
    if (acts(hand)) {
      force = Math.min(1, force + 0.3);
      lever = 1;
      audio.clang(0.25);
      audio.splash(0.4);
    }
    if (served >= line.length) return;
    const who = here();
    if (!who.length || who.some((w) => w.x !== w.to)) return;
    if (!fill) talk.say(who[0], line[served].say);
    fill += dt * (force > 0.2 ? 0.34 : 0) + 0.0001;
    if (fill < 1) return;
    served++;
    night = [1, 2, 5, 12, 21, 31][served];
    audio.clink();
    if (served < line.length) return next();
    for (const w of queue) w.to = STAGE_W + 16;
    beats.start([{ until: () => queue.every((w) => w.x === w.to) }, { run: () => void queue.splice(0) }, ...relief()]);
  }

  function stepPipes(hand: Hand) {
    if (hand.tap) {
      const [c, r] = [Math.floor((hand.tap.x - GRID.x) / CELL), Math.floor((hand.tap.y - GRID.y) / CELL)];
      if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return;
      Object.assign(cur, { c, r });
      return turn(c, r);
    }
    const dx = (hand.pressed("right") ? 1 : 0) - (hand.pressed("left") ? 1 : 0);
    const dy = (hand.pressed("down") ? 1 : 0) - (hand.pressed("up") ? 1 : 0);
    if (dx || dy) audio.ui();
    cur.c = Math.max(0, Math.min(COLS - 1, cur.c + dx));
    cur.r = Math.max(0, Math.min(ROWS - 1, cur.r + dy));
    if (hand.pressed("confirm") || hand.pressed("jump")) turn(cur.c, cur.r);
  }

  // ---------- dibujo ----------

  const water = () => (phase === "pipes" ? 1 : force);
  function pipe(g: G, x: number, y: number, m: number, full: boolean) {
    const c = Math.floor(CELL / 2);
    const arm = (a: number, b: number, w: number, h: number, flat: boolean) => {
      dot(g, x + a - (flat ? 0 : 1), y + b - (flat ? 1 : 0), PAL.void, w + (flat ? 0 : 2), h + (flat ? 2 : 0));
      dot(g, x + a, y + b, PAL.metalDark, w, h);
      dot(g, x + a, y + b, PAL.metalLight, flat ? w : 1, flat ? 1 : h);
      if (full) dot(g, x + a + (flat ? 0 : 1), y + b + (flat ? 1 : 0), water() > 0.2 ? PAL.sparkLight : PAL.spark, flat ? w : 1, flat ? 1 : h);
    };
    if (m & U) arm(c - 1, 0, 3, c + 1, false);
    if (m & D) arm(c - 1, c, 3, CELL - c, false);
    if (m & L) arm(0, c - 1, c + 1, 3, true);
    if (m & R) arm(c, c - 1, CELL - c, 3, true);
    dot(g, x + c - 2, y + c - 2, PAL.void, 5, 5);
    dot(g, x + c - 1, y + c - 1, full ? PAL.spark : PAL.metal, 3, 3);
  }
  const outY = (i: number) => GRID.y + OUTS[i].row * CELL + 7;

  function drawWall(g: G) {
    dot(g, GRID.x - 5, GRID.y - 4, PAL.void, COLS * CELL + 10, ROWS * CELL + 8);
    dot(g, GRID.x - 4, GRID.y - 3, PAL.tileVoid, COLS * CELL + 8, ROWS * CELL + 6);
    // el caño que viene de la bomba
    dot(g, PUMP - 1, GRID.y + CELL + 5, PAL.void, GRID.x - PUMP, 5);
    dot(g, PUMP, GRID.y + CELL + 6, PAL.metal, GRID.x - PUMP, 3);
    dot(g, PUMP - 1, GRID.y + CELL + 5, PAL.void, 5, FLOOR - GRID.y - CELL - 26);
    dot(g, PUMP, GRID.y + CELL + 6, PAL.metal, 3, FLOOR - GRID.y - CELL - 28);
    pipes.forEach((row, r) => row.forEach((m, c) => pipe(g, GRID.x + c * CELL, GRID.y + r * CELL, m, wet.has(r * COLS + c))));
    OUTS.forEach((o, i) => {
      const x = GRID.x + COLS * CELL + 4;
      dot(g, x - 4, outY(i) - 1, PAL.metal, 6, 3);
      dot(g, x + 2, outY(i) - 2, PAL.goldDark, 3, 6);
      const on = reaches(i) && water() > 0.2;
      if (on) for (let k = 0; k < 10; k += 2) dot(g, x + 3, outY(i) + 4 + ((k + t * 30) % 10), PAL.sparkLight, 1, 2);
      drawText(g, o.name, x + 8, outY(i) - 3, on ? PAL.sparkLight : PAL.ash, 1, PAL.void);
    });
  }
  function drawPump(g: G) {
    const y = FLOOR;
    box(g, PUMP - 5, y - 22, 13, 22, [PAL.kiosk, PAL.kioskDark, PAL.void], 0.06);
    const a = -0.5 + lever * 0.9;
    for (let k = 0; k < 16; k++) dot(g, PUMP + 2 + Math.cos(a) * k, y - 22 + Math.sin(a) * k, k > 11 ? PAL.gold : PAL.metalLight, 2, 2);
  }
  function drawBucket(g: G, x: number) {
    dot(g, x - 1, FLOOR - 8, PAL.void, 9, 8);
    dot(g, x, FLOOR - 7, PAL.metal, 7, 6);
    const h = Math.round(Math.min(1, fill) * 5);
    dot(g, x + 1, FLOOR - 2 - h, PAL.spark, 5, h);
  }

  function draw(g: G, sprites: SpriteBank) {
    const last = phase === "last";
    const lights: Light[] = [{ x: 100, y: 50, r: 92, a: 0.9, tint: "gold" }, { x: 196, y: 54, r: 74, a: 0.85, tint: "gold" }, { x: irma.x, y: FLOOR - 9, r: 36, a: 0.7, tint: "ember" }, { x: 222, y: FLOOR - 14, r: 50, a: 0.8, tint: "gold" }, { x: 130, y: FLOOR - 12, r: 58, a: phase === "pipes" ? 0.3 : 0.7, tint: "gold" }];
    if (girl.x < STAGE_W) lights.push({ x: girl.x + 12, y: FLOOR - 26, r: 28, a: 0.7, tint: "spark" });
    set.draw(g, t, sprites, {
      ambient: 0.3, lights,
      among: (c) => {
        drawWall(c);
        drawPump(c);
        if (phase === "pump") {
          // la canilla de la fila, y el chorro que depende de la bomba
          dot(c, 204, 92, PAL.metal, 3, 22);
          dot(c, 202, 112, PAL.goldDark, 7, 3);
          if (force > 0.2 && here().length) dot(c, 205, 115, PAL.sparkLight, 1 + Math.round(force), 6);
          if (here().length) drawBucket(c, 202);
        }
        for (const w of queue) drawPerson(c, w.p, w.x, FLOOR - 1, w.x === w.to && w.to < STAGE_W ? -1 : w.dir, t, w.x !== w.to);
        const work = (w: Walker) => Math.round(lever * 2) * (Math.abs(w.x - PUMP - 12) < 2 ? 1 : 0);
        drawPerson(c, irma.p, irma.x, FLOOR - 1 + (last ? 0 : work(irma)), phase === "pipes" || last ? 1 : irma.x === irma.to ? -1 : irma.dir, t, irma.x !== irma.to);
        if (girl.x > STAGE_W + 8) return;
        drawPerson(c, girl.p, girl.x, FLOOR - 1 + (hands.length ? work(girl) : 0), -1, t, girl.x !== girl.to);
        drawFlyer(c, { x: girl.x + 12, y: FLOOR - 26 + Math.sin(t * 3) * 2, lookX: -0.8, lookY: 0.2, eye: "open", light: 0.8, drag: girl.x === girl.to ? 0 : 0.5, rotors: true }, t);
      },
    });
    if (phase === "pipes" && !beats.busy() && !touch()) {
      const [x, y] = [GRID.x + cur.c * CELL, GRID.y + cur.r * CELL];
      for (const [a, b, w, h] of [[0, 0, CELL, 1], [0, CELL - 1, CELL, 1], [0, 0, 1, CELL], [CELL - 1, 0, 1, CELL]]) dot(g, x + a, y + b, PAL.gold, w, h);
    }
    if (phase === "pump") {
      const s = put(T.night, { n: night });
      drawText(g, s, 8, 8, PAL.gold, 1, PAL.void);
      // cuánta presión queda
      dot(g, 8 + textWidth(s) + 6, 8, PAL.void, 32, 7);
      dot(g, 8 + textWidth(s) + 7, 9, force > 0.2 ? PAL.spark : PAL.ashDark, Math.round(force * 30), 5);
      if (!beats.busy() && force < 0.4 && t % 0.9 < 0.6) drawTextCentered(g, touch() ? T.pumpTouch : T.pump, STAGE_W / 2, 138, PAL.sparkLight, 1, PAL.void);
    }
    const n = talk.now();
    if (n) n.who === "tap" ? drawSpeech(g, n.s, 206, outY(tapAt) + 18 + 24) : drawSpeech(g, n.s, n.who.x, FLOOR - 19);
  }

  return { step, draw, ending: () => end };
}
