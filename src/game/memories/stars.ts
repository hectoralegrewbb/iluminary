import { ease, span, type G } from "@/game/cutKit";
import { box } from "@/game/decor/forge";
import { dot, rand } from "@/game/decor/kit";
import { drawTextCentered } from "@/game/font";
import type { Light } from "@/game/lighting";
import { createBeats, type Beat } from "@/game/memories/beats";
import { KIDS, STAGE_W, STARGAZER, acts, button, createTalk, drawButton, drawPerson, drawSpeech, goTo, type Hand, type Host, type Play } from "@/game/memories/kit";
import { createSet, type SetSpec } from "@/game/memories/set";
import { MEMORY_TEXTS } from "@/game/memories/texts";
import { PAL } from "@/game/palette";
import type { SpriteBank } from "@/game/sprites";

/**
 * Antes de la tapa. Un abuelo une estrellas con los chicos mientras se cierra el cielo: cada figura terminada
 * cierra una chapa más. Cuando no queda ninguna empieza el ataque, a lo lejos, y él las hace de nuevo con una
 * lata y un clavo para que los chicos no miren. La tercera del grupo falta: subió con su mamá.
 */

const T = MEMORY_TEXTS.stars;
const FLOOR = 136;
/** El cielo que todavía se ve. */
const SKY = { x: 0, y: 0, w: STAGE_W, h: 84 };
type P = [x: number, y: number];

const ROOF: SetSpec = {
  look: { theme: "roof", seed: 41 },
  draw: (p) => {
    p.ground(0, 31, 17);
    p.on("dish", 3, 17);
    p.on("bench", 14, 17);
    p.on("antenna", 29, 17);
  },
};

/** Cada figura, en el orden en que se dibuja sin levantar la mano. */
const FIGURES: { say: string; ask: string; stars: P[]; close?: boolean }[] = [
  { say: T.f1, ask: T.k1, close: true, stars: [[52, 34], [68, 26], [88, 26], [102, 38], [98, 62], [62, 62]] },
  { say: T.f2, ask: T.k2, close: true, stars: [[112, 30], [158, 30], [166, 42], [166, 58], [112, 58]] },
  { say: T.f3, ask: T.k3, stars: [[112, 34], [124, 30], [136, 34], [142, 44], [134, 54], [122, 54], [116, 44], [136, 34]] },
];
/** Hasta dónde llega cada chapa después de cada figura. */
const LIDS = [8, 40, 74, 104, STAGE_W / 2];
const LONE: P = [128, 40];

export function createStars({ audio, touch }: Host): Play {
  const set = createSet(ROOF);
  const talk = createTalk<"old" | "a" | "b" | "alba">(audio);
  const beats = createBeats(talk.quiet);
  const old = STARGAZER();
  const kids = KIDS();
  const spots = { old: 128, a: 92, b: 74, alba: 128 };
  let t = 0;
  let n = 0;
  /** Cuántas estrellas de la figura ya están unidas. */
  let done = 0;
  let sel = 0;
  let lid = LIDS[0];
  let lidTo = LIDS[0];
  let stuck = 0;
  let mode: "sky" | "lone" | "tin" | "lamp" | "show" = "sky";
  let holes = 0;
  let glow = 0;
  /** Los fogonazos del horizonte: dónde, y cuánto les queda. */
  const blasts: { x: number; left: number }[] = [];
  let quiet = 0;
  let end: string[] | null = null;
  const drawn: number[] = [];

  const fig = () => FIGURES[n];
  /** Las que quedan a la vista de la figura en curso; repetida la primera si se cierra. */
  const path = () => (fig().close ? [...fig().stars, fig().stars[0]] : fig().stars);

  function link(i: number) {
    const p = path();
    const [x, y] = fig().stars[i];
    if (p[done][0] !== x || p[done][1] !== y) return audio.slip();
    audio.key([3, 5, 7, 10, 12, 15, 17, 19][done % 8] - 12);
    done++;
    stuck = 0;
    if (done < p.length) return;
    // figura completa
    drawn.push(n);
    audio.chime(1);
    const at = n;
    beats.start([
      { wait: 0.5, run: () => talk.say(at === 2 ? "b" : "old", fig().say) },
      { wait: 0.4, run: () => { lidTo = LIDS[at + 1]; audio.gate(); }, until: () => lid === lidTo },
      { run: () => talk.say(at === 1 ? "b" : "a", fig().ask) },
      { run: () => { done = 0; sel = 0; if (at < 2) n++; else mode = "lone"; } },
      ...(at === 2 ? lone() : []),
    ]);
  }

  /** La última no tiene nombre, y el cielo se cierra antes de que se lo pongan. */
  const lone = (): Beat[] => [
    { run: () => talk.say("old", T.noName) },
    { wait: 1.4, run: () => { lidTo = LIDS[4]; audio.gate(); }, until: () => lid === lidTo },
    { run: () => audio.stomp(0.5), until: (s) => s > 2 },
    { run: () => talk.say("alba", T.alba) },
    { wait: 1, run: () => boom(0), until: (s) => s > 1.4 },
    { run: () => talk.say("b", T.dark) },
    { wait: 1, run: () => talk.say("old", T.idea) },
    { run: () => (mode = "tin") },
  ];
  function boom(n: number) {
    blasts.push({ x: [214, 40, 236, 188, 16][n % 5] + Math.sin(t) * 8, left: 1.6 });
    audio.stomp(0.35);
    quiet = 2.2 + rand(n + 3) * 2.4;
  }
  let booms = 1;
  const show = (): Beat[] => [
    { run: () => { mode = "show"; audio.switch(); }, until: (s) => s > 2.4 },
    { run: () => talk.say("a", T.k4) },
    { until: (s) => s > 1.4 },
    { run: () => talk.say("b", T.k5) },
    { wait: 0.3, run: () => talk.say("old", T.mine) },
    { until: (s) => s > 3.4 },
    { run: () => (end = [T.end1, T.end2]) },
  ];

  function step(hand: Hand, dt: number) {
    t += dt;
    stuck += dt;
    talk.step(dt, acts(hand) && beats.busy());
    lid = goTo(lid, lidTo, dt * 17);
    for (const b of blasts) b.left = Math.max(0, b.left - dt);
    // mientras hacen los agujeros sigue, cada vez más cerca
    if (mode === "tin" || mode === "lamp" || mode === "show") {
      quiet -= dt;
      if (quiet <= 0) boom(booms++);
    }
    if (mode === "show") glow = Math.min(1, glow + dt * 0.5);
    if (beats.busy()) return beats.step(dt);
    if (mode === "tin") {
      if (!acts(hand)) return;
      holes++;
      audio.punch();
      if (holes >= 7) mode = "lamp";
      return;
    }
    if (mode === "lamp") return void (acts(hand) && beats.start(show()));
    if (mode !== "sky") return;
    const { stars } = fig();
    if (hand.tap) {
      const near = stars.map((s, i) => ({ i, far: Math.hypot(s[0] - hand.tap!.x, s[1] - hand.tap!.y) })).sort((a, b) => a.far - b.far)[0];
      if (near.far < 13) link((sel = near.i));
      return;
    }
    // salta a la estrella que está más cerca de esa dirección
    const [dx, dy] = [(hand.pressed("right") ? 1 : 0) - (hand.pressed("left") ? 1 : 0), (hand.pressed("down") ? 1 : 0) - (hand.pressed("up") ? 1 : 0)];
    if (dx || dy) {
      const [x, y] = stars[sel];
      const to = stars.map(([a, b], i) => ({ i, along: (a - x) * dx + (b - y) * dy, off: Math.abs((a - x) * dy) + Math.abs((b - y) * dx) })).filter((s) => s.along > 2).sort((a, b) => a.along + a.off * 1.6 - b.along - b.off * 1.6)[0];
      if (to) sel = to.i;
      audio.ui();
    }
    if (hand.pressed("confirm") || hand.pressed("jump")) link(sel);
  }

  // ---------- dibujo ----------

  const star = (g: G, [x, y]: P, big: boolean, c: string) => {
    dot(g, x, y, c, 2, 2);
    if (!big) return;
    dot(g, x - 2, y, c, 6, 1);
    dot(g, x, y - 2, c, 1, 6);
  };
  const lineOf = (g: G, a: P, b: P, c: string) => {
    const k = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2));
    for (let i = 1; i < k; i++) dot(g, a[0] + ((b[0] - a[0]) * i) / k, a[1] + ((b[1] - a[1]) * i) / k, c);
  };

  function drawSky(g: G) {
    dot(g, SKY.x, SKY.y, PAL.skyTop, SKY.w, SKY.h);
    for (let i = 0; i < 6; i++) dot(g, 0, SKY.h - 24 + i * 4, i % 2 ? PAL.skyMid : PAL.skyTop, STAGE_W, 2);
    for (let i = 0; i < 90; i++) {
      const tw = Math.sin(t * (0.6 + rand(i) * 1.4) + i);
      dot(g, rand(i + 7) * STAGE_W, rand(i + 31) * (SKY.h - 14), tw > 0.6 ? PAL.sparkLight : PAL.skyMid, 1, 1);
    }
    for (const k of drawn) {
      const f = FIGURES[k];
      const p = f.close ? [...f.stars, f.stars[0]] : f.stars;
      p.forEach((s, i) => i && lineOf(g, p[i - 1], s, PAL.spark));
      f.stars.forEach((s) => star(g, s, false, PAL.sparkLight));
    }
    if (mode === "lone") star(g, LONE, true, PAL.bone);
    if (mode !== "sky" || drawn.includes(n)) return;
    const p = path();
    for (let i = 1; i < done; i++) lineOf(g, p[i - 1], p[i], PAL.gold);
    fig().stars.forEach((s, i) => {
      const next = p[done] === s || (p[done]?.[0] === s[0] && p[done]?.[1] === s[1]);
      const hint = next && (done === 0 || stuck > 2.2);
      star(g, s, hint && Math.sin(t * 6) > 0, p.slice(0, done).includes(s) ? PAL.gold : hint ? PAL.emberHot : PAL.bone);
      if (i === sel && !touch()) for (const [a, b] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) dot(g, s[0] + a, s[1] + b, PAL.gold, 2, 2);
    });
  }
  /** Lo que cae sobre la ciudad de enfrente. */
  function drawBlasts(g: G) {
    for (const b of blasts) {
      if (b.left <= 0) continue;
      const age = 1.6 - b.left;
      for (let i = 0; i < 26; i++) {
        const a = -Math.PI * rand(i + b.x);
        const d = age * (10 + rand(i) * 16);
        dot(g, b.x + Math.cos(a) * d, SKY.h + 18 + Math.sin(a) * d * 0.8, age < 0.3 ? PAL.emberHot : age < 0.8 ? PAL.ember : PAL.emberDeep, 2, 2);
      }
    }
  }
  /** Las chapas que cierran desde los costados. */
  function drawLid(g: G) {
    for (const s of [-1, 1]) {
      const edge = s < 0 ? lid : STAGE_W - lid;
      dot(g, s < 0 ? 0 : edge, 0, PAL.roomDark, lid, SKY.h);
      for (let x = 0; x < lid; x += 18) {
        const px = s < 0 ? edge - x : edge + x;
        dot(g, px, 0, PAL.void, 1, SKY.h);
        for (let y = 8; y < SKY.h; y += 18) dot(g, px - s * 4, y, PAL.metalDark, 2, 2);
      }
      dot(g, s < 0 ? edge - 3 : edge, 0, PAL.metalDark, 3, SKY.h);
      dot(g, s < 0 ? edge - 1 : edge, 0, PAL.metal, 1, SKY.h);
    }
    dot(g, 0, SKY.h, PAL.void, STAGE_W, 2);
  }
  /** Las que salen de la lata: giran apenas, y están todas. */
  function drawShow(g: G) {
    const k = ease(glow);
    const turn = Math.sin(t * 0.25) * 6;
    g.globalAlpha = k;
    for (let i = 0; i < 40; i++) dot(g, rand(i + 7) * STAGE_W + turn, 6 + rand(i + 31) * (SKY.h - 14), PAL.gold);
    FIGURES.forEach((f, i) => {
      const off = [-28, 62, 0][i];
      const p: P[] = (f.close ? [...f.stars, f.stars[0]] : f.stars).map(([x, y]) => [x + off + turn, y + 4]);
      p.forEach((s, j) => {
        if (j) lineOf(g, p[j - 1], s, PAL.goldDark);
        dot(g, s[0], s[1], PAL.emberHot, 2, 2);
      });
    });
    if (glow > 0.95) star(g, [LONE[0] - 60 + turn, LONE[1] + 36], Math.sin(t * 3) > -0.3, PAL.bone);
    g.globalAlpha = 1;
  }
  function drawTin(g: G) {
    const [x, y] = [spots.old + 12, FLOOR - 9];
    box(g, x - 5, y - 4, 12, 13, [PAL.metalLight, PAL.metal, PAL.metalDark], 0.02);
    for (let i = 0; i < holes; i++) dot(g, x - 3 + ((i * 5) % 9), y - 1 + ((i * 3) % 8), mode === "show" ? PAL.emberHot : PAL.void);
    if (mode === "show") for (let i = 0; i < 7; i++) {
      // los rayos que suben de cada agujero
      const a = -Math.PI / 2 + (i - 3) * 0.3 + Math.sin(t * 0.25) * 0.05;
      g.globalAlpha = 0.14 * glow;
      for (let d = 8; d < 70; d += 2) dot(g, x + Math.cos(a) * d, y + Math.sin(a) * d, PAL.gold, 1 + d * 0.05, 2);
      g.globalAlpha = 1;
    }
  }

  function draw(g: G, sprites: SpriteBank) {
    const shut = span(lid, LIDS[3], LIDS[4]);
    const lights: Light[] = [{ x: 128, y: 40, r: 150 * (1 - lid / 150), a: 0.95 * (1 - shut), tint: "spark" }, { x: 128, y: FLOOR - 10, r: 62, a: 0.75 - shut * 0.35, tint: "ember" }];
    for (const b of blasts) if (b.left > 0) lights.push({ x: b.x, y: SKY.h + 18, r: 58, a: Math.min(1, b.left), tint: "ember" });
    if (glow) lights.push({ x: 128, y: 44, r: 150, a: glow * 0.85, tint: "gold" }, { x: spots.old + 12, y: FLOOR - 8, r: 40, a: glow, tint: "gold" });
    set.draw(g, t, sprites, {
      ambient: 0.2, lights, behind: drawBlasts,
      among: (c) => {
        drawSky(c);
        drawLid(c);
        if (glow) drawShow(c);
        drawPerson(c, old, spots.old, FLOOR - 1, mode === "sky" || mode === "lone" ? -1 : 1, t);
        kids.forEach((k, i) => drawPerson(c, k, i ? spots.b : spots.a, FLOOR - 1, 1, t + i, false));
        if (mode === "tin" || mode === "lamp" || mode === "show") drawTin(c);
      },
    });
    const say = talk.now();
    if (say) say.who === "alba" ? drawSpeech(g, say.s, 128, 44, "city") : drawSpeech(g, say.s, spots[say.who], FLOOR - 18);
    if (beats.busy()) return;
    if (mode === "tin" && t % 0.9 < 0.6) drawTextCentered(g, touch() ? T.holeTouch : T.hole, STAGE_W / 2, 100, PAL.sparkLight, 1, PAL.void);
    if (mode === "lamp") drawButton(g, button(T.lamp, STAGE_W / 2, 96, 110), true);
  }

  return { step, draw, song: () => (mode === "sky" || mode === "lone" ? "tapa" : mode === "show" ? "vecinos" : "tapa~"), ending: () => end };
}
