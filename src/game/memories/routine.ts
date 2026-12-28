import { fade, type G } from "@/game/cutKit";
import { box } from "@/game/decor/forge";
import { dot } from "@/game/decor/kit";
import { drawText } from "@/game/font";
import type { Light } from "@/game/lighting";
import { createBeats, type Beat } from "@/game/memories/beats";
import { SLEEPLESS, STAGE_H, STAGE_W, acts, button, choose, createTalk, drawButton, drawPerson, drawSpeech, goTo, side, type Hand, type Host, type Play } from "@/game/memories/kit";
import { createSet, type SetSpec } from "@/game/memories/set";
import { MEMORY_TEXTS } from "@/game/memories/texts";
import { PAL } from "@/game/palette";
import type { SpriteBank } from "@/game/sprites";
import { put } from "@/game/texts/words";

/**
 * Buen día. Una casa perfecta de la ciudad en los cielos, y el mismo día una y otra vez. Hay una pared a la
 * que nadie manda ir: cuando quien juega prueba ahí, se apaga el holograma y se ve dónde estaba acostado.
 */

const T = MEMORY_TEXTS.routine;
const FLOOR = 120;
const SPEED = 62;
type Spot = "bed" | "plant" | "window" | "table";
const AT: Record<Spot, number> = { bed: 34, plant: 84, window: 134, table: 184 };
const DOOR = 236;
const ORDER: Spot[] = ["bed", "plant", "window", "table"];
/** Los días que se ven: cada vez se saltean más. */
const DAYS = [1, 2, 3, 40, 212, 1096];

const HOME: SetSpec = {
  look: { theme: "city", backdrop: "skyline", seed: 5 },
  draw: (p) => {
    p.ground(0, 31, 15);
    p.fill(0, 0, 31, 1);
    p.fill(0, 0, 0, 18);
    p.fill(31, 0, 31, 18);
  },
};
/** Lo que había detrás. */
const HALL: SetSpec = {
  look: { theme: "city", backdrop: "vats", seed: 8 },
  draw: (p) => {
    p.ground(0, 31, 15);
    p.fill(0, 0, 31, 1);
    const inside = ["curled", "standing", "shadow", "none", "hand", "standing", "curled"] as const;
    inside.forEach((k, i) => p.at("tube", 2 + i * 4, 14, { w: 3, h: 9, tint: "spark", mode: k === "none" ? "dark" : "lit", inside: k }));
  },
};
const MINE = 124;
const PHOTO = 156;

export function createRoutine({ audio, touch }: Host): Play {
  const home = createSet(HOME);
  const hall = createSet(HALL);
  const talk = createTalk<"voice" | "me">(audio);
  const beats = createBeats(talk.quiet);
  const me = SLEEPLESS();
  let t = 0;
  let x = AT.bed;
  let dir: 1 | -1 = 1;
  let moving = false;
  let goal: number | null = null;
  let day = 0;
  let next = 0;
  let dark = 0;
  let darker = 0;
  let glitch = 0;
  let awake = false;
  let asking = false;
  const pick = { sel: 1 };
  let end: string[] | null = null;

  const answers = () => [button(T.back, 74, 130, 104), button(T.stay, 186, 130, 104)];
  const line = (s: Spot) => {
    const late = day >= 3;
    if (late) return { bed: T.bed2, plant: T.plant2, window: T.window2, table: T.table2 }[s];
    return { bed: T.bed, plant: T.plant, window: T.window, table: T.table }[s];
  };

  function doIt(s: Spot) {
    if (ORDER[next] !== s) return;
    // los primeros días habla la casa; después, él
    talk.say(day >= 3 ? "me" : "voice", line(s));
    audio.chime(0.6);
    glitch = day >= 2 ? 0.3 + day * 0.12 : 0;
    if (glitch) audio.zap(0.2);
    next++;
    if (next < ORDER.length) return;
    beats.start([
      { wait: 0.4, run: () => (darker = 1), until: () => dark >= 1 },
      { run: () => { day = Math.min(DAYS.length - 1, day + 1); next = 0; x = AT.bed; dir = 1; goal = null; }, until: (s2) => s2 > 0.5 },
      { run: () => (darker = 0), until: () => dark <= 0.4 },
    ]);
  }

  /** Tocó la pared. */
  const breakOut = (): Beat[] => [
    { run: () => { audio.knock(); talk.say("voice", T.door); glitch = 1.2; } },
    { wait: 0.3, run: () => { audio.knock(); talk.say("voice", T.door2); glitch = 2; } },
    { wait: 0.2, run: () => { audio.glass(); glitch = 3; darker = 1; }, until: () => dark >= 1 },
    { wait: 1, run: () => { awake = true; x = 236; dir = -1; darker = 0; audio.tube(); }, until: () => dark <= 0.1 },
    { wait: 1, run: () => talk.say("voice", T.awake) },
    { wait: 0.8, run: () => talk.say("voice", T.awake2) },
    { until: () => x < PHOTO + 8 },
    { run: () => talk.say("me", T.photo) },
    { until: () => x < MINE + 8 },
    { run: () => talk.say("me", T.tube) },
    { wait: 0.6, run: () => (asking = true), until: () => !asking },
    { until: (s) => s > 2.2 },
    { run: () => (end = [pick.sel ? T.endStay : T.endBack, T.end2, T.end3]) },
  ];

  function step(hand: Hand, dt: number) {
    t += dt;
    dark = goTo(dark, darker, dt * 1.4);
    glitch = Math.max(0, glitch - dt);
    talk.step(dt, acts(hand) && !awake);
    moving = false;
    if (asking) {
      const n = choose(hand, answers(), pick, audio);
      if (n === null) return;
      pick.sel = n;
      asking = false;
      return audio.confirm();
    }
    // en el pasillo se camina mientras la escena espera
    const walks = awake ? dark < 0.5 && !(talk.now()?.who === "me") : !beats.busy();
    if (walks) stepWalk(hand, dt);
    if (beats.busy()) return beats.step(dt);
    if (x > DOOR - 10 && (moving || acts(hand))) return beats.start(breakOut());
    const at = ORDER.find((s) => Math.abs(AT[s] - x) < 9);
    if (at && at === ORDER[next] && !moving && (acts(hand) || goal === x)) {
      goal = null;
      doIt(at);
    }
  }

  function stepWalk(hand: Hand, dt: number) {
    let dx = side(hand) || (hand.held("right") ? 1 : 0) - (hand.held("left") ? 1 : 0);
    if (dx) goal = null;
    if (hand.tap) goal = Math.max(20, Math.min(DOOR, hand.tap.x));
    if (goal !== null && hand.tap && !awake) {
      const s = ORDER.find((k) => Math.abs(AT[k] - goal!) < 22);
      if (s) goal = AT[s];
    }
    if (goal !== null) {
      if (Math.abs(goal - x) < 1.5) {
        x = goal;
        if (awake) goal = null;
        return;
      }
      dx = Math.sign(goal - x);
    }
    if (!dx) return;
    dir = dx > 0 ? 1 : -1;
    moving = true;
    x = Math.max(awake ? 24 : 20, Math.min(DOOR, x + dx * SPEED * (awake ? 0.6 : 1) * dt));
  }

  // ---------- dibujo ----------

  /** Los muebles son luz: cuando algo falla, se corren unas líneas. */
  function drawHome(g: G) {
    const slip = (y: number) => (glitch > 0 && Math.sin(t * 40 + y) > 0.4 ? Math.round(Math.sin(t * 60 + y * 3) * Math.min(6, glitch * 4)) : 0);
    const put = (x0: number, y: number, c: string, w = 1, h = 1) => dot(g, x0 + slip(y), y, c, w, h);
    // el empapelado: tapa todo lo de atrás menos cuando se corta
    for (let y = 16; y < FLOOR; y += 4) {
      if (glitch > 1 && Math.sin(t * 23 + y * 1.7) > 1.1 - glitch * 0.3) continue;
      put(8, y, PAL.creamDark, STAGE_W - 16, 4);
      for (let x0 = 14; x0 < STAGE_W - 12; x0 += 16) put(x0, y, PAL.cream, 5, 4);
    }
    put(8, FLOOR - 5, PAL.woodLight, STAGE_W - 16, 5);
    put(8, FLOOR - 6, PAL.wood, STAGE_W - 16);
    // la ventana, con un cielo que no existe más
    put(AT.window - 21, 44, PAL.woodDark, 42, 34);
    put(AT.window - 20, 45, PAL.woodLight, 40, 32);
    put(AT.window - 18, 47, PAL.roofLight, 36, 28);
    const cloud = day >= 2 ? 6 : (t * 3) % 26;
    put(AT.window - 14 + cloud, 53, PAL.bone, 11, 3);
    put(AT.window - 11 + cloud, 51, PAL.bone, 5, 2);
    put(AT.window - 1, 47, PAL.woodLight, 2, 28);
    // la cama
    put(AT.bed - 17, FLOOR - 9, PAL.void, 36, 9);
    put(AT.bed - 16, FLOOR - 8, PAL.cream, 34, 5);
    put(AT.bed - 16, FLOOR - 11, PAL.bone, 8, 3);
    put(AT.bed - 7, FLOOR - 10, PAL.spark, 25, 3);
    // la planta crece un centímetro por día, siempre el mismo
    put(AT.plant + 7, FLOOR - 9, PAL.void, 12, 9);
    put(AT.plant + 8, FLOOR - 8, PAL.rust, 10, 8);
    for (let i = 0; i < 4; i++) {
      put(AT.plant + 12, FLOOR - 12 - i * 3, PAL.mossLight, 2, 3);
      put(AT.plant + (i % 2 ? 14 : 8), FLOOR - 12 - i * 3, PAL.leaf, 4, 2);
    }
    // la mesa puesta para uno
    put(AT.table + 6, FLOOR - 13, PAL.void, 26, 5);
    put(AT.table + 7, FLOOR - 12, PAL.cream, 24, 2);
    for (const k of [9, 27]) put(AT.table + k, FLOOR - 9, PAL.creamDark, 2, 9);
    put(AT.table + 12, FLOOR - 15, PAL.bone, 8, 2);
    put(AT.table + 22, FLOOR - 17, PAL.emberLight, 4, 4);
    // la pared del fondo: apenas una línea que no cierra
    const seam = day >= 1 && Math.sin(t * (1.4 + day * 0.5)) > 0.75 - day * 0.12;
    dot(g, DOOR + 2, FLOOR - 34, seam || glitch ? PAL.spark : PAL.woodLight, seam ? 2 : 1, 34);
  }
  function drawHall(g: G) {
    // el tubo abierto, del que salió
    dot(g, MINE - 11, FLOOR - 4, PAL.sparkDark, 24, 4);
    for (let i = 0; i < 5; i++) dot(g, MINE - 9 + i * 5, FLOOR - 2 - ((t * 9 + i * 5) % 6), PAL.spark);
    // la foto, contra el vidrio
    box(g, PHOTO - 5, FLOOR - 42, 9, 8, [PAL.gold, PAL.goldDark, PAL.woodDark], 0);
    dot(g, PHOTO - 3, FLOOR - 40, PAL.roofLight, 5, 4);
    for (const [k, c] of [[-3, PAL.brickLight], [-1, PAL.woodDark], [1, PAL.gold]] as const) dot(g, PHOTO + k, FLOOR - 39, c, 1, 3);
  }

  function draw(g: G, sprites: SpriteBank) {
    const paint = (c: G) => {
      awake ? drawHall(c) : drawHome(c);
      drawPerson(c, me, x, FLOOR - 1, dir, t, moving);
    };
    const lights: Light[] = awake
      ? [{ x, y: FLOOR - 10, r: 34, a: 0.8, tint: "gold" }, { x: PHOTO, y: FLOOR - 38, r: 20, a: 0.6, tint: "gold" }]
      : [{ x: 128, y: 70, r: 210, a: 1, tint: "gold" }, { x: AT.window, y: 62, r: 60, a: 0.8, tint: "spark" }];
    (awake ? hall : home).draw(g, t, sprites, { ambient: awake ? 0.3 : 0.86, lights, among: paint });
    if (!awake) {
      drawText(g, put(T.day, { n: DAYS[day] }), 10, 5, PAL.gold, 1, PAL.void);
      const to = ORDER[next];
      if (to && !beats.busy()) for (let i = 0; i < 3; i++) dot(g, AT[to] - 2 + i, FLOOR - 26 + i + Math.round(Math.sin(t * 5)), PAL.gold, 5 - i * 2, 1);
    }
    const n = talk.now();
    if (n) drawSpeech(g, n.s, n.who === "me" ? x : 128, n.who === "me" ? FLOOR - 20 : 40, n.who === "me" ? "folk" : "city");
    if (asking) answers().forEach((b, i) => drawButton(g, b, i === pick.sel || touch()));
    fade(g, STAGE_W, STAGE_H, dark);
  }

  return { step, draw, song: () => (awake || glitch > 1 ? "rutina~" : "rutina"), ending: () => end };
}
