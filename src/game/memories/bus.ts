import { ease, fade, span, type G } from "@/game/cutKit";
import { box } from "@/game/decor/forge";
import { dot } from "@/game/decor/kit";
import { drawText } from "@/game/font";
import type { Light } from "@/game/lighting";
import { createBeats, type Beat } from "@/game/memories/beats";
import { COUPLE, DEAF, DRIVER, KIDS, STAGE_W, acts, button, createTalk, drawButton, drawPerson, drawSpeech, goTo, person, type Hand, type Host, type Person, type Play } from "@/game/memories/kit";
import { createSet, type SetSpec } from "@/game/memories/set";
import { MEMORY_TEXTS } from "@/game/memories/texts";
import { PAL } from "@/game/palette";
import type { SpriteBank } from "@/game/sprites";
import { put } from "@/game/texts/words";

/**
 * El 10. El último colectivo levanta a los que quedaron en la calle. Cuando llega adonde iban ya no hay
 * nada, y nadie toca el timbre. Al que se pasa de largo se lo encuentra en la vuelta siguiente. En la segunda
 * vuelta Alba apaga la calle y pasa algo por arriba, buscando luces.
 */

const T = MEMORY_TEXTS.bus;
const FLOOR = 128;
const COLS = 168;
const WIDE = COLS * 8;
const BUS = { w: 92, h: 34 };
/** Dónde queda el colectivo en la pantalla. */
const SEAT = 74;
const FAST = 74;
const STOPS = [300, 470, 640, 810, 980];
const REACH = 46;

const STREET: SetSpec = {
  cols: COLS,
  look: { theme: "avenue", backdrop: "boulevard", seed: 10 },
  draw: (p) => {
    p.ground(0, COLS - 1, 16);
    for (const x of STOPS) p.on("busstop", Math.floor(x / 8) + 3, 16);
    for (const [k, x] of [["tree", 20], ["newsstand", 50], ["tree", 71], ["streetclock", 92], ["phone", 113], ["tree", 134], ["lamppost", 146]] as const) p.on(k, x, 16);
  },
};

type Rider = { people: Person[]; say: string; on: boolean };

export function createBus({ audio }: Host): Play {
  const set = createSet(STREET);
  const talk = createTalk<"driver" | "bus" | "alba" | number>(audio);
  const beats = createBeats(talk.quiet);
  const driver = DRIVER();
  const riders: Rider[] = [
    { people: [person("man", { hair: PAL.woodDark, coat: PAL.roofLight, low: PAL.roof, x: PAL.paint })], say: T.b1, on: false },
    { people: COUPLE(), say: T.b2, on: false }, { people: [DEAF()], say: T.b3, on: false },
    { people: [person("woman", { hair: PAL.night, coat: PAL.bone, low: PAL.stoneDark, x: PAL.paint })], say: T.b4, on: false }, { people: KIDS(), say: T.b5, on: false },
  ];
  let t = 0;
  let x = 20;
  let speed = 0;
  let lap = 1;
  let halt = false;
  let door = 0;
  let boarding = -1;
  let dark = 0;
  let darker = 0;
  let street = 1;
  let shown = 1;
  let asking = false;
  let phase: "pick" | "tour" | "home" = "pick";
  let shutter = 0;
  let end: string[] | null = null;
  /** El haz que busca desde arriba, y la luz de adentro del coche. */
  let hunter = -1;
  let inside = 1;
  let insideTo = 1;
  const passed = new Set<number>();

  /** La puerta está adelante: hay que parar con la puerta cerca del cartel. */
  const doorX = () => x + BUS.w - 14;
  const near = () => riders.findIndex((r, i) => !r.on && Math.abs(STOPS[i] + 12 - doorX()) < REACH);
  const aboard = () => riders.filter((r) => r.on).flatMap((r) => r.people);

  const board = (i: number): Beat[] => [
    { until: () => speed < 1 },
    { run: () => { door = 1; audio.gate(); talk.say(i, riders[i].say); } },
    { run: () => (boarding = i), until: (s) => s > 1.1 },
    { run: () => { riders[i].on = true; boarding = -1; door = 0; audio.clink(); }, until: (s) => s > 0.4 },
    { run: () => (halt = false) },
  ];
  const fadeTo = (run: () => void): Beat[] => [{ run: () => (darker = 1), until: () => dark >= 1 }, { run }, { run: () => (darker = 0), until: () => dark <= 0.3 }];
  const restart = () => {
    x = -BUS.w;
    lap++;
    passed.clear();
  };

  /** Pasa por adonde iba cada uno, y nadie baja. */
  const tour = (): Beat[] => [
    ...fadeTo(() => { restart(); phase = "tour"; street = 0.45; }),
    { wait: 0.6, run: () => { audio.chime(1); talk.say("alba", T.alba); } },
    ...[T.s1, T.s2, T.s3].flatMap((s, i): Beat[] => [
      { until: () => x > STOPS[i * 2 > 4 ? 4 : i * 2] - 90 },
      { run: () => { halt = true; }, until: () => speed < 1 },
      { run: () => { door = 1; audio.gate(); talk.say("driver", s); } },
      { until: (sec) => sec > 1.6 },
      { run: () => { door = 0; halt = false; } },
    ]),
    // lo que pasa por arriba busca lo que quedó prendido
    { wait: 0.5, run: () => { hunter = 0; insideTo = 0; halt = true; audio.planes(); talk.say("driver", T.down); }, until: () => hunter >= 1 },
    { run: () => { hunter = -1; insideTo = 1; audio.switch(); }, until: (s) => s > 0.8 },
    { run: () => talk.say("driver", T.gone) },
    { wait: 0.8, run: () => talk.say("driver", T.quiet) },
    { wait: 0.3, run: () => talk.say("driver", T.ask) },
    { run: () => { halt = false; talk.say("bus", T.all); } },
    ...fadeTo(() => { restart(); lap = 9; street = 0.15; phase = "home"; }),
    { wait: 1, run: () => talk.say("driver", T.fuel) },
    { until: () => x > 420 },
    { run: () => (halt = true), until: () => speed < 1 },
    { wait: 0.8, run: () => (asking = true), until: () => !asking },
    { run: () => audio.bell(), until: (s) => s > 1.2 },
    { run: () => { door = 1; audio.gate(); talk.say("driver", T.stop); } },
    { until: (s) => s > 2.4 },
    { run: () => { door = 0; audio.gate(); }, until: (s) => s > 0.6 },
    { run: () => (shutter = 0.01), until: (s) => s > 4.4 },
    { run: () => (end = [T.end1, T.end2]) },
  ];

  function step(hand: Hand, dt: number) {
    t += dt;
    talk.step(dt, acts(hand) && phase !== "pick");
    dark = goTo(dark, darker, dt * 1.6);
    shown = goTo(shown, street, dt * 0.4);
    inside = goTo(inside, insideTo, dt * 2.4);
    if (hunter >= 0) hunter = Math.min(1, hunter + dt / 5.5);
    if (shutter) shutter = Math.min(1, shutter + dt * 0.3);
    speed = goTo(speed, halt ? 0 : phase === "home" && x > 330 ? 40 : FAST, dt * (halt ? 170 : 90));
    x += speed * dt;
    if (asking && acts(hand)) asking = false;
    if (beats.busy()) return beats.step(dt);
    if (phase !== "pick") return;
    if (acts(hand)) {
      const i = near();
      halt = true;
      if (i >= 0) return beats.start(board(i));
      // frenó donde no había nadie
      return beats.start([{ until: () => speed < 1 }, { wait: 0.5, run: () => (halt = false) }]);
    }
    riders.forEach((r, i) => {
      if (r.on || passed.has(i) || doorX() < STOPS[i] + 12 + REACH) return;
      passed.add(i);
      talk.say(i, T.miss);
    });
    if (riders.every((r) => r.on)) return beats.start([{ until: (s) => s > 1.4 }, ...tour()]);
    if (x > STOPS[4] + 190) beats.start(fadeTo(restart));
  }

  // ---------- dibujo ----------

  function drawBus(g: G) {
    const y = FLOOR - 4 - BUS.h + (speed > 5 ? Math.round(Math.sin(t * 16) * 0.6) : 0);
    box(g, x, y, BUS.w, BUS.h, [PAL.rustLight, PAL.paint, PAL.paintDark], 0.02);
    dot(g, x + 1, y + 21, PAL.cream, BUS.w - 2, 2);
    // adentro hay luz
    for (let i = 0; i < 5; i++) {
      dot(g, x + 5 + i * 13, y + 5, PAL.void, 12, 13);
      dot(g, x + 6 + i * 13, y + 6, inside > 0.5 ? PAL.goldDark : PAL.night, 10, 11);
      if (inside > 0.5) dot(g, x + 6 + i * 13, y + 6, PAL.gold, 10, 2);
    }
    g.save();
    g.beginPath();
    for (let i = 0; i < 5; i++) g.rect(Math.round(x) + 6 + i * 13, y + 6, 10, 11);
    g.clip();
    aboard().forEach((p, i) => drawPerson(g, p, x + 11 + (i % 5) * 13 + (i > 4 ? 4 : 0), y + 22 + (i % 2), i % 3 ? 1 : -1, t + i));
    g.restore();
    // la puerta, el chofer y el cartel
    const dx = x + BUS.w - 21;
    dot(g, dx, y + 5, PAL.void, 9, 27);
    dot(g, dx + 1, y + 6, door ? PAL.gold : PAL.roofLight, 7, 25);
    if (!door) dot(g, dx + 4, y + 6, PAL.void, 1, 25);
    dot(g, x + BUS.w - 11, y + 5, PAL.void, 10, 14);
    dot(g, x + BUS.w - 10, y + 6, PAL.goldDark, 8, 12);
    g.save();
    g.beginPath();
    g.rect(Math.round(x) + BUS.w - 10, y + 6, 8, 12);
    g.clip();
    drawPerson(g, driver, x + BUS.w - 6, y + 23, 1, t);
    g.restore();
    dot(g, x + BUS.w - 17, y - 8, PAL.void, 16, 9);
    dot(g, x + BUS.w - 16, y - 7, PAL.night, 14, 7);
    drawText(g, "10", x + BUS.w - 14, y - 7, PAL.emberHot);
    dot(g, x + BUS.w - 2, y + 25, PAL.emberHot, 2, 4);
    for (const k of [14, 60]) {
      dot(g, x + k, FLOOR - 11, PAL.void, 13, 11);
      dot(g, x + k + 2, FLOOR - 9, PAL.metalDark, 9, 7);
      const a = x * 0.14;
      dot(g, x + k + 5 + Math.cos(a) * 3, FLOOR - 6 + Math.sin(a) * 3, PAL.metalLight, 2, 2);
    }
  }
  /** Una máquina de las nuevas, sin cabina iluminada: baja el haz, pasa por encima y sigue. */
  const hunterX = () => x + 250 - hunter * 420;
  function drawHunter(g: G) {
    const hx = hunterX();
    dot(g, hx - 24, 8, PAL.void, 48, 9);
    dot(g, hx - 22, 9, PAL.metalDark, 44, 5);
    dot(g, hx - 12, 5, PAL.metalDark, 24, 5);
    dot(g, hx - 4, 14, PAL.rose, 8, 2);
    g.globalAlpha = 0.16;
    for (let y = 17; y < FLOOR; y += 2) dot(g, hx - 3 - (y - 17) * 0.2, y, PAL.rose, 6 + (y - 17) * 0.4, 2);
    g.globalAlpha = 1;
  }
  function drawWaiting(g: G) {
    if (phase !== "pick") return;
    riders.forEach((r, i) => {
      if (r.on) return;
      const go = boarding === i;
      r.people.forEach((p, k) => drawPerson(g, p, go ? goTo(STOPS[i] + 12 + k * 9, doorX() - 2, 60) : STOPS[i] + 12 + k * 9, FLOOR - 1, -1, t + k, go));
    });
  }

  function draw(g: G, sprites: SpriteBank) {
    const cam = Math.max(0, Math.min(WIDE - STAGE_W, x - SEAT));
    const lights: Light[] = [{ x: x + 38, y: FLOOR - 24, r: 58, a: 0.2 + 0.75 * inside, tint: "gold" }, { x: x + BUS.w + 26, y: FLOOR - 8, r: 42, a: 0.85, tint: "ember" }];
    // la ciudad, apenas: lo que queda prendido de noche
    lights.push({ x: cam + 128, y: 60, r: 150, a: 0.2 + 0.4 * shown, tint: "spark" });
    if (phase !== "home") STOPS.forEach((s) => lights.push({ x: s + 30, y: FLOOR - 24, r: 40, a: 0.8 * shown, tint: "gold" }));
    if (hunter >= 0) for (const [y, r] of [[30, 16], [62, 26], [96, 36], [122, 44]]) lights.push({ x: hunterX(), y, r, a: 0.7, tint: "rose" });
    set.draw(g, t, sprites, {
      ambient: 0.12 + shown * 0.12, lights,
      among: (c) => {
        drawWaiting(c);
        drawBus(c);
        if (hunter >= 0) drawHunter(c);
      },
    }, cam);
    if (phase === "home") drawBridge(g, cam);
    if (shutter) {
      // las persianas de la cochera
      const h = Math.round(ease(span(shutter, 0, 0.8)) * 112);
      for (let y = 16; y < 16 + h; y += 5) {
        dot(g, 0, y, PAL.metalDark, STAGE_W, 4);
        dot(g, 0, y, PAL.metal, STAGE_W, 1);
        dot(g, 0, y + 4, PAL.void, STAGE_W, 1);
      }
      const y = FLOOR - 4 - BUS.h - 8;
      if (h > y - 16) {
        // lo único que se sigue viendo es el cartel
        dot(g, x - cam + BUS.w - 18, y - 1, PAL.void, 18, 11);
        drawText(g, "10", x - cam + BUS.w - 14, y + 1, PAL.emberHot);
      }
    }
    const wait = phase === "pick" && !beats.busy() ? near() : -1;
    if (wait >= 0) for (let i = 0; i < 3; i++) dot(g, STOPS[wait] + 10 - cam + i, FLOOR - 26 + i + Math.round(Math.sin(t * 6)), PAL.gold, 5 - i * 2, 1);
    drawText(g, put(T.lap, { n: lap }), 8, 8, PAL.gold, 1, PAL.void);
    const n = talk.now();
    if (n?.who === "alba") drawSpeech(g, n.s, 128, 44, "city");
    else if (n) {
      const at = n.who === "driver" ? x + BUS.w - 8 : n.who === "bus" ? x + 34 : STOPS[n.who] + 12;
      const sx = at - cam;
      if (sx > -30 && sx < STAGE_W + 30) drawSpeech(g, n.s, sx, typeof n.who === "number" ? FLOOR - 20 : FLOOR - BUS.h - 14);
    }
    if (asking) drawButton(g, button(T.bell, STAGE_W / 2, 131, 90), true);
    fade(g, STAGE_W, 150, dark);
  }
  /** La autopista arriba: ahí termina el recorrido. */
  function drawBridge(g: G, cam: number) {
    const from = 330 - cam;
    dot(g, from, 0, PAL.void, WIDE, 16);
    dot(g, from, 12, PAL.stoneDark, WIDE, 3);
    for (let k = 0; k < 6; k++) dot(g, from + 20 + k * 90, 14, PAL.stoneDark, 12, FLOOR - 50 - 14);
  }

  return { step, draw, song: () => (shutter > 0.5 ? "ramal~" : "ramal"), ending: () => end };
}
