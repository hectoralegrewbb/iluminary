import { drawFlyer } from "@/game/cast/flyerArt";
import { ease, span, type G } from "@/game/cutKit";
import { box, type Metal } from "@/game/decor/forge";
import { dot, rand } from "@/game/decor/kit";
import type { Light } from "@/game/lighting";
import { createBeats } from "@/game/memories/beats";
import { COUPLE, DEAF, GIRL, KIDS, PIANIST, SEEDS, STAGE_W, acts, button, choose, createTalk, drawButton, drawPerson, drawSpeech, goTo, person, stepWalker, type Hand, type Host, type Person, type Play, type Walker } from "@/game/memories/kit";
import { createSet, type SetSpec } from "@/game/memories/set";
import { MEMORY_TEXTS } from "@/game/memories/texts";
import { PAL } from "@/game/palette";
import type { SpriteBank } from "@/game/sprites";
import { inRect } from "@/game/ui";

/**
 * Ocho compases. El pianista de la portera, en el patio. Cada compás trae a alguien; en la segunda vuelta,
 * cada compás se lleva a alguien y suma una nave que tapa el cielo. Errar una nota no corta nada: suena más
 * bajito y se sigue. Al final traen la primera b10s, para los que se quedan abajo.
 */

const T = MEMORY_TEXTS.patio;
const FLOOR = 120;
const HALF = 0.36;
const BAR = HALF * 8;
/** Lo que tarda una nota en llegar a la raya, y dónde está la raya. */
const TRAVEL = 2.1;
const LINE = 78;
const TRACK = { x: 66, y: 8, w: 182, row: 12 };
const NEAR = 0.3;
/** Dónde queda la lámpara, al lado del brote. */
const LAMP = 92;

const YARD: SetSpec = {
  look: { theme: "ruins", seed: 19 },
  draw: (p) => {
    p.ground(0, 31, 15);
    p.fill(0, 0, 1, 18);
    p.fill(30, 0, 31, 18);
    p.fill(0, 0, 31, 0);
    p.on("potplant", 9, 15);
  },
};

/** La melodía por compás: medio tiempo y semitonos desde el la. */
const TUNE: [at: number, note: number][][] = [
  [[0, 0], [2, 3], [4, 8], [7, 7]], [[0, 7], [2, 3], [4, -2]], [[0, -4], [2, 0], [4, 5], [7, 3]], [[0, 2], [4, -1]],
  [[0, 0], [2, 3], [4, 8], [6, 10]], [[0, 10], [3, 7], [4, 3]], [[0, 2], [2, 5], [4, -1], [6, 2]], [[0, 0], [2, 3], [4, 7]],
];
const laneOf = (n: number) => (n < 1 ? 0 : n < 6 ? 1 : 2);
const KEYS = ["left", "down", "right"] as const;
type Note = { t: number; lane: number; n: number; bar: number; state: "wait" | "hit" | "miss" };

export function createPatio({ audio, touch }: Host): Play {
  const set = createSet(YARD);
  const talk = createTalk<Walker | "me">(audio);
  const beats = createBeats(talk.quiet);
  const me = PIANIST();
  const girl = GIRL();
  const groups: { people: Person[]; say: string; bye: string }[] = [
    { people: [DEAF()], say: T.a1, bye: T.l2 }, { people: COUPLE(), say: T.a2, bye: T.l1 }, { people: KIDS(), say: T.a3, bye: T.l4 },
    { people: [SEEDS()], say: T.a4, bye: T.l3 }, { people: [girl], say: T.a5, bye: T.l5 },
  ];
  const seats = [104, 128, 140, 166, 176, 200, 216];
  const crowd: Walker[] = [];
  const homes = new Map<Person, number>();
  groups.flatMap((g) => g.people).forEach((p, i) => homes.set(p, seats[i]));

  /** Dos vueltas: la primera junta, la segunda despide. */
  const notes: Note[] = [];
  const second = BAR * 8 + 6;
  for (const from of [2.6, 2.6 + second]) TUNE.forEach((bar, b) => bar.forEach(([at, n]) => notes.push({ t: from + b * BAR + at * HALF, lane: laneOf(n), n, bar: b + (from > 5 ? 8 : 0), state: "wait" })));
  const finish = notes[notes.length - 1].t + 1.4;

  let t = 0;
  let clock = 0;
  let bar = 0;
  let playing = 0;
  let flash = [0, 0, 0];
  let asking = false;
  let cold = 0;
  let told = false;
  const pick = { sel: 1 };
  /** El que trae la lámpara; `lamp` es cuánto alumbra, y -1 si todavía no está. */
  const tech: Walker = { p: person("man", { hair: PAL.woodDark, coat: PAL.bone, low: PAL.roof, x: PAL.spark }), x: STAGE_W + 14, to: STAGE_W + 14, dir: -1 };
  let lamp = -1;
  let lampTo = 0;
  let end: string[] | null = null;
  const pads = () => KEYS.map((_, i) => ({ x: 74 + i * 38, y: 126, w: 32, h: 20 }));
  const answers = () => [button(T.play, 84, 130, 74), button(T.keep, 172, 130, 74)];

  /** Termina un compás: llega o se va alguien. */
  function turn(b: number) {
    const g = groups[b < 8 ? b : b - 9];
    if (!g) return;
    if (b < 8) {
      g.people.forEach((p, i) => crowd.push({ p, x: STAGE_W + 8 + i * 10, to: homes.get(p)!, dir: -1 }));
      return talk.say(crowd[crowd.length - 1], g.say);
    }
    const going = crowd.filter((w) => g.people.includes(w.p));
    going.forEach((w) => (w.to = STAGE_W + 14));
    if (going[0]) talk.say(going[0], g.bye);
    cold = (b - 8) / 5;
  }

  function press(lane: number) {
    flash[lane] = 0.2;
    const n = notes.find((k) => k.state === "wait" && k.lane === lane && Math.abs(k.t - clock) < NEAR);
    if (!n) return;
    n.state = "hit";
    playing = 0.4;
    audio.key(n.n);
  }

  function step(hand: Hand, dt: number) {
    t += dt;
    clock += dt;
    playing = Math.max(0, playing - dt);
    flash = flash.map((f) => Math.max(0, f - dt));
    for (const w of [...crowd, tech]) stepWalker(w, 40 * dt);
    if (lamp >= 0) lamp = goTo(lamp, lampTo, dt * 0.4);
    talk.step(dt);
    if (asking) {
      const n = choose(hand, answers(), pick, audio);
      if (n === null) return;
      asking = false;
      if (!n) audio.key(12);
      beats.start([{ wait: n ? 1.6 : 0.5, run: () => { lampTo = 1; audio.wake(); }, until: (s) => s > 4.6 }, { run: () => (end = [n ? T.endKeep : T.endPlay, T.end2]) }]);
      return;
    }
    if (beats.busy() || end) return beats.step(dt);
    KEYS.forEach((k, i) => hand.pressed(k) && press(i));
    const pad = hand.tap ? pads().findIndex((r) => inRect(hand.tap!, { x: r.x - 3, y: r.y - 60, w: r.w + 6, h: 90 })) : -1;
    if (pad >= 0) press(pad);
    for (const n of notes) if (n.state === "wait" && clock > n.t + NEAR) {
      // la que se escapa suena igual, apagada
      n.state = "miss";
      audio.key(n.n, true);
    }
    const passed = clock - 2.6;
    const now = passed < second ? Math.floor(passed / BAR) : 8 + Math.floor((passed - second) / BAR);
    if (now > bar && bar < 16 && !(bar === 7 && passed < second)) {
      if (bar !== 7) turn(bar);
      bar = Math.min(now, passed < second ? 8 : 16);
    }
    if (!told && passed > BAR * 8 + 0.6) {
      told = true;
      talk.say("me", T.winter);
    }
    if (clock > finish) beats.start([
      { wait: 0.6, run: () => (tech.to = LAMP + 12), until: () => tech.x === tech.to },
      { wait: 0.3, run: () => { lamp = 0; audio.land(); talk.say(tech, T.tech1); } },
      { wait: 0.2, run: () => talk.say(tech, T.tech2) },
      { run: () => (tech.to = STAGE_W + 14), until: () => tech.x === tech.to },
      { wait: 0.4, run: () => talk.say("me", T.last) }, { wait: 0.2, run: () => (asking = true) }]);
  }

  // ---------- dibujo ----------

  const DARK: Metal = [PAL.stoneEdge, PAL.stone, PAL.stoneDark];
  function drawPiano(g: G) {
    box(g, 26, FLOOR - 23, 18, 22, DARK, 0.03);
    box(g, 42, FLOOR - 13, 11, 4, DARK, 0);
    dot(g, 43, FLOOR - 13, PAL.bone, 9, 1);
    dot(g, 48, FLOOR - 9, PAL.void, 2, 8);
    dot(g, 30, FLOOR - 27, PAL.paper, 9, 4);
    // la tapa, y una vela
    dot(g, 26, FLOOR - 24, PAL.void, 18, 1);
    dot(g, 28, FLOOR - 28, PAL.bone, 2, 4);
    dot(g, 28, FLOOR - 30 - (Math.sin(t * 9) > 0 ? 1 : 0), PAL.emberHot, 2, 2);
  }
  /** Una soga con lamparitas que se van apagando. */
  const bulbs = Array.from({ length: 8 }, (_, i) => ({ x: 36 + i * 28, y: 58 + Math.round(Math.sin((i / 7) * Math.PI) * 9) }));
  const lit = (i: number) => i < Math.round(8 * (1 - cold));

  /** El cielo del patio: una nave más por cada compás de la segunda vuelta. */
  function drawFleet(g: G) {
    dot(g, 16, 48, PAL.skyTop, 224, 62);
    // los techos de la cuadra, detrás de la medianera
    for (let i = 0; i < 13; i++) dot(g, 16 + i * 17, 92 - rand(i + 60) * 12, PAL.void, 18, 30);
    const from = clock - 2.6 - second;
    for (let i = 0; i < 11; i++) {
      // las tres primeras ya estaban
      const k = i < 3 ? 1 : ease(span(from, (i - 3) * BAR, (i - 3) * BAR + 5));
      if (k <= 0) continue;
      const w = 34 + rand(i) * 26;
      const x = 128 + (rand(i + 4) - 0.5) * 190 + (1 - k) * (i % 2 ? 170 : -170) + Math.sin(t * 0.2 + i) * 3;
      const y = 50 + ((i * 7) % 31);
      dot(g, x - w / 2, y, PAL.void, w, 6);
      dot(g, x - w / 2 + 1, y + 1, PAL.room, w - 2, 3);
      dot(g, x - w / 4, y - 3, PAL.roomDark, w / 2, 4);
      for (let q = 4; q < w - 4; q += 5) if (rand(q + i) > 0.3) dot(g, x - w / 2 + q, y + 2, PAL.gold);
      if (Math.sin(t * 3 + i) > 0) dot(g, x + w / 2 - 2, y + 5, PAL.ember, 2, 1);
    }
  }
  /** La primera de todas. Tiene los mismos ojos. */
  function drawLamp(g: G) {
    const y = FLOOR;
    dot(g, LAMP - 3, y - 2, PAL.void, 7, 2);
    dot(g, LAMP, y - 9, PAL.metalLight, 1, 8);
    dot(g, LAMP - 5, y - 17, PAL.void, 11, 9);
    dot(g, LAMP - 4, y - 16, PAL.metalLight, 9, 7);
    dot(g, LAMP - 3, y - 14, PAL.void, 7, 4);
    for (const k of [-2, 1]) dot(g, LAMP + k, y - 13, lamp > 0.3 ? PAL.emberHot : lamp > 0.05 ? PAL.emberDeep : PAL.stoneDark, 2, 2);
    dot(g, LAMP, y - 19, PAL.metal, 1, 2);
    // el brote de la maceta le contesta
    const h = Math.round(lamp * 13);
    for (let i = 0; i < h; i++) dot(g, 77 + Math.round(i * 0.35), FLOOR - 13 - i, PAL.mossLight, 1, 1);
    for (let i = 3; i < h; i += 4) dot(g, 77 + Math.round(i * 0.35) + (i % 8 > 3 ? 1 : -2), FLOOR - 13 - i, PAL.leaf, 2, 1);
    if (h > 11) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) dot(g, 82 + a, FLOOR - 27 + b, PAL.gold);
  }

  function drawTrack(g: G) {
    const { x, y, w, row } = TRACK;
    dot(g, x - 1, y - 1, PAL.void, w + 2, row * 3 + 4);
    dot(g, x, y, PAL.night, w, row * 3 + 2);
    for (let i = 0; i < 3; i++) dot(g, x, y + 6 + i * row, flash[i] ? PAL.stoneLight : PAL.stoneDark, w, 1);
    dot(g, LINE, y, PAL.gold, 1, row * 3 + 2);
    for (const n of notes) {
      const k = (n.t - clock) / TRAVEL;
      if (n.state === "miss" || k > 1 || k < -0.12 || (n.state === "hit" && clock > n.t + 0.12)) continue;
      const nx = Math.round(LINE + k * (x + w - 8 - LINE));
      drawArrow(g, n.lane, nx, y + 6 + n.lane * row, n.state === "hit" ? PAL.emberHot : PAL.gold);
    }
    if (asking || (clock > finish && !end)) drawArrow(g, 2, LINE, y + 6 + 2 * row, Math.sin(t * 4) > 0 ? PAL.emberHot : PAL.gold);
  }
  function drawArrow(g: G, lane: number, x: number, y: number, c: string) {
    dot(g, x - 5, y - 5, PAL.void, 11, 11);
    for (let i = 0; i < 4; i++) {
      if (lane === 1) dot(g, x - 3 + i, y - 2 + i, c, 7 - i * 2, 1);
      else dot(g, lane ? x - 2 + i : x + 2 - i, y - 3 + i, c, 1, 7 - i * 2);
    }
  }

  function draw(g: G, sprites: SpriteBank) {
    const lights: Light[] = [{ x: 42, y: FLOOR - 22, r: 44, a: 0.95, tint: "ember" }, ...bulbs.filter((_, i) => lit(i)).map((b) => ({ x: b.x, y: b.y + 26, r: 58, a: 0.72, tint: "gold" as const }))];
    const kid = crowd.find((w) => w.p === girl);
    if (kid) lights.push({ x: kid.x + 12, y: FLOOR - 24, r: 24, a: 0.6, tint: "spark" });
    if (tech.x < STAGE_W + 10) lights.push({ x: tech.x, y: FLOOR - 9, r: 30, a: 0.8, tint: "gold" });
    if (lamp >= 0) lights.push({ x: LAMP, y: FLOOR - 12, r: 17, a: 0.55, tint: "spark" });
    if (lamp > 0) lights.push({ x: LAMP, y: FLOOR - 13, r: 12 + lamp * 46 + Math.sin(t * 2.6) * 1.5, a: lamp, tint: "ember" });
    set.draw(g, t, sprites, {
      ambient: 0.24 - cold * 0.06, lights, behind: drawFleet,
      among: (c) => {
        bulbs.forEach((b, i) => {
          const n = bulbs[i + 1];
          for (let k = 0; n && k < 28; k += 2) dot(c, b.x + k, b.y + ((n.y - b.y) * k) / 28 - 2, PAL.metalDark, 2, 1);
          dot(c, b.x - 1, b.y - 1, PAL.void, 4, 5);
          dot(c, b.x, b.y, lit(i) ? PAL.gold : PAL.metalDark, 2, 3);
        });
        // las sillas quedan cuando la gente se va
        for (const w of crowd) {
          const x = homes.get(w.p)!;
          if (w.p === girl) continue;
          dot(c, x - 4, FLOOR - 6, PAL.wood, 8, 2);
          for (const k of [-4, 2]) dot(c, x + k, FLOOR - 5, PAL.woodDark, 2, 5);
          dot(c, x + 3, FLOOR - 12, PAL.wood, 1, 7);
        }
        drawPiano(c);
        if (lamp >= 0) drawLamp(c);
        if (tech.x < STAGE_W + 10) drawPerson(c, tech.p, tech.x, FLOOR - 1, tech.x === tech.to ? -1 : tech.dir, t, tech.x !== tech.to);
        drawPerson(c, me, 60, FLOOR - 1 - (playing > 0.2 ? 1 : 0), -1, t);
        for (const w of crowd) drawPerson(c, w.p, w.x, FLOOR - 1 - (w.x === w.to ? (Math.sin(t * 4.4 + w.to) > 0.4 && clock < finish ? 1 : 0) : 0), w.x === w.to ? -1 : w.dir, t, w.x !== w.to);
        if (kid) drawFlyer(c, { x: kid.x + 12, y: FLOOR - 24 + Math.sin(t * 3) * 2, lookX: -0.8, lookY: 0.1, eye: "open", light: 0.8, drag: kid.x === kid.to ? 0 : 0.5, rotors: true }, t);
      },
    });
    drawTrack(g);
    if (touch() && !asking) pads().forEach((r, i) => {
      dot(g, r.x - 1, r.y - 1, PAL.void, r.w + 2, r.h + 2);
      dot(g, r.x, r.y, flash[i] ? PAL.gold : PAL.stoneLight, r.w, r.h);
      dot(g, r.x + 1, r.y + 1, flash[i] ? PAL.stoneDark : PAL.night, r.w - 2, r.h - 2);
      drawArrow(g, i, r.x + r.w / 2, r.y + r.h / 2, PAL.gold);
    });
    const n = talk.now();
    if (n) drawSpeech(g, n.s, n.who === "me" ? 60 : n.who.x, FLOOR - 20);
    if (asking) answers().forEach((b, i) => drawButton(g, b, i === pick.sel || touch()));
  }

  return { step: (h, dt) => (acts(h) && beats.busy() && talk.hush(), step(h, dt)), draw, ending: () => end };
}
