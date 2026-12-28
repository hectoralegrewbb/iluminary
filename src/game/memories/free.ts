import { drawFlyer } from "@/game/cast/flyerArt";
import { drawFolk } from "@/game/cast/folkArt";
import { fade, span, type G } from "@/game/cutKit";
import { dot, rand } from "@/game/decor/kit";
import type { Light } from "@/game/lighting";
import { createBeats, type Beat } from "@/game/memories/beats";
import { COUPLE, DEAF, DRIVER, GIRL, KIDS, MUM, NELIDA, PIANIST, PLUMBER, SEEDS, SLEEPLESS, STAGE_H, STAGE_W, STARGAZER, acts, button, createTalk, drawButton, drawPerson, drawSpeech, goTo, person, speech, stepSpeech, stepWalker, type Hand, type Host, type Person, type Play, type Speech, type Walker } from "@/game/memories/kit";
import { createSet, type SetSpec } from "@/game/memories/set";
import { MEMORY_TEXTS } from "@/game/memories/texts";
import { PAL } from "@/game/palette";
import type { SpriteBank } from "@/game/sprites";

/**
 * Piedra libre. La nena del volador se esconde tan bien que nadie la encuentra, y espera a que él termine de
 * contar hasta cien. Al final sale sola, toca el árbol y libra a todos los de las otras memorias.
 */

const T = MEMORY_TEXTS.free;
const FLOOR = 120;
/** El árbol donde se cuenta, y los tres lugares para esconderse. */
const TREE = 30;
const SPOTS = [92, 148, 214];

const CAMP: SetSpec = {
  look: { theme: "forest", backdrop: "camp", seed: 53, autoLife: true },
  draw: (p) => {
    p.ground(0, 31, 15);
    p.on("tent", 11, 15);
    p.on("rubble", 18, 15);
    p.on("glowtree", 27, 15);
  },
};

export function createFree({ audio }: Host): Play {
  const set = createSet(CAMP);
  const props = [...set.stage.props];
  const talk = createTalk<"girl" | "kid" | "flyer" | "all">(audio);
  const beats = createBeats(talk.quiet);
  const ages = [GIRL(), person("woman", { hair: PAL.woodDark, coat: PAL.gold, low: PAL.paint, x: PAL.emberHot }), person("old", { hair: PAL.ash, coat: PAL.gold, low: PAL.paint, x: PAL.emberHot })];
  const [seeker] = KIDS();
  const me: Walker = { p: ages[0], x: 60, to: 60, dir: 1 };
  const kid: Walker = { p: seeker, x: TREE + 12, to: TREE + 12, dir: -1 };
  let t = 0;
  let round = 0;
  let hidden = -1;
  let want = 1;
  let hiding = false;
  let away = false;
  let years = 0;
  let dark = 0;
  let darker = 0;
  let ask: "" | "wait" | "touch" = "";
  let fire = 1;
  let flyer = 0;
  let end: string[] | null = null;
  /** Los de las otras memorias, cada uno saliendo de atrás de algo. */
  const friends: { w: Walker; at: number; folk?: number }[] = [];
  let shouts: { x: number; s: Speech }[] = [];
  let free = -1;

  const wait = (what: typeof ask): Beat => ({ run: () => (ask = what), until: () => ask === "" });

  const roundBeats = (): Beat[] => [
    { run: () => { hidden = -1; hiding = true; kid.to = TREE + 12; }, until: () => kid.x === kid.to },
    { run: () => { kid.dir = -1; talk.say("kid", T.count); }, until: () => talk.quiet() },
    { until: (s) => hidden >= 0 || s > 5 },
    { run: () => { if (hidden < 0) hide(want); }, until: () => me.x === me.to },
    { run: () => { hiding = false; talk.say("kid", T.go); } },
    // busca donde no es, como todos
    ...SPOTS.flatMap((_, i): Beat[] => [{ run: () => { const s = SPOTS.filter((_, k) => k !== hidden)[i]; if (s) kid.to = s; }, until: () => kid.x === kid.to }, { until: (s) => s > 0.7 }]),
    { run: () => talk.say("kid", round ? T.s2 : T.s1) },
    { run: () => { round++; if (round < 2) beats.start(roundBeats()); else kid.to = -14; }, until: () => kid.x === kid.to },
    ...alone(),
  ];
  const pass = (say: string, age: number): Beat[] => [
    wait("wait"),
    { run: () => (darker = 1), until: () => dark >= 1 },
    { run: () => { years = age; me.p = ages[Math.min(2, age)]; fire = 1 - age * 0.4; set.stage.props = props.filter((p) => !(age > 0 && p.kind === "tent" && age > 1)); }, until: (s) => s > 0.9 },
    { run: () => (darker = 0), until: () => dark <= 0.1 },
    { wait: 0.5, run: () => talk.say("girl", say) },
  ];
  /** Nadie la encontró. Y ella espera a otro. */
  const alone = (): Beat[] => [
    { run: () => (away = true), until: (s) => s > 1.4 },
    { run: () => talk.say("girl", T.w1) },
    ...pass(T.w2, 1), ...pass(T.w3, 2),
    { wait: 1, run: () => talk.say("girl", T.out) },
    { run: () => { hidden = -1; me.to = TREE + 13; }, until: () => me.x === me.to },
    { run: () => (me.dir = -1), until: (s) => s > 0.6 }, wait("touch"),
    { run: () => { audio.stomp(0.4); free = 0; talk.say("girl", T.mine); } },
    { wait: 0.5, run: () => { talk.say("girl", T.all); me.dir = 1; gather(); } },
    { until: () => free > 7.4 },
    { run: () => { shouts = friends.filter((_, i) => i % 5 === 1).map((f) => ({ x: f.at, s: speech(T.shout) })); audio.win(); }, until: (s) => s > 3 },
    { run: () => { shouts = []; flyer = 0.001; }, until: () => flyer >= 1 },
    { run: () => talk.say("flyer", T.flyer) },
    { until: (s) => s > 3.2 },
    { run: () => (end = [T.end1, T.end2]) },
  ];
  function gather() {
    const all: Person[] = [NELIDA(), ...COUPLE(), DEAF(), PIANIST(), SEEDS(), PLUMBER(), DRIVER(), STARGAZER(), MUM(), SLEEPLESS(), ...KIDS()];
    all.forEach((p, i) => {
      const at = 62 + i * 14;
      friends.push({ at, w: { p, x: at + (i % 2 ? 22 : -18), to: at, dir: -1 } });
    });
    friends.push({ at: 244, folk: 3, w: { p: seeker, x: 262, to: 244, dir: -1 } });
  }

  function hide(i: number) {
    hidden = i;
    me.to = SPOTS[i];
    audio.rustle();
  }

  function step(hand: Hand, dt: number) {
    t += dt;
    talk.step(dt, acts(hand) && !hiding);
    dark = goTo(dark, darker, dt * 0.9);
    if (free >= 0) free += dt;
    if (flyer) flyer = Math.min(1, flyer + dt * 0.28);
    stepWalker(me, (years > 1 ? 22 : 64) * dt);
    stepWalker(kid, 46 * dt);
    friends.forEach((f, i) => {
      if (free > 1.4 + i * 0.4) {
        if (f.w.x !== f.at && Math.abs(f.w.x - f.at) > 17) audio.key([-9, -5, -2, 0, 3, 7][i % 6] + (i > 5 ? 12 : 0), true);
        stepWalker(f.w, 22 * dt);
      }
    });
    for (const s of shouts) stepSpeech(s.s, dt, audio);
    if (ask) {
      if (acts(hand) && talk.quiet()) {
        ask = "";
        audio.confirm();
      }
      return;
    }
    if (hiding && hidden < 0) {
      const dx = (hand.pressed("right") ? 1 : 0) - (hand.pressed("left") ? 1 : 0);
      if (dx) {
        want = Math.max(0, Math.min(2, want + dx));
        audio.ui();
      }
      const tapped = hand.tap ? SPOTS.findIndex((s) => Math.abs(s - hand.tap!.x) < 27) : -1;
      if (tapped >= 0) hide((want = tapped));
      else if (hand.pressed("confirm") || hand.pressed("jump")) hide(want);
    }
    if (!beats.busy() && !end) beats.start(roundBeats());
    beats.step(dt);
  }

  // ---------- dibujo ----------

  const isIn = () => hidden >= 0 && me.x === SPOTS[hidden];
  function drawTree(g: G) {
    // el tronco donde se apoya el que cuenta
    dot(g, TREE - 8, FLOOR - 74, PAL.void, 16, 74);
    dot(g, TREE - 7, FLOOR - 74, PAL.bark, 14, 74);
    dot(g, TREE - 7, FLOOR - 74, PAL.barkLight, 2, 74);
    for (let i = 0; i < 12; i++) dot(g, TREE - 3 + rand(i) * 8, FLOOR - 70 + i * 6, PAL.void, 1, 3);
    for (const k of [-11, 6]) dot(g, TREE + k, FLOOR - 4, PAL.bark, 6, 4);
    // una raya por cada vez que esperó
    for (let i = 0; i < 4 + years * 7; i++) dot(g, TREE - 4 + (i % 5) * 2, FLOOR - 30 - Math.floor(i / 5) * 5, PAL.bone, 1, 3);
    if (free >= 0) dot(g, TREE + 5, FLOOR - 13, PAL.gold, 3, 3);
  }
  function drawFire(g: G) {
    const x = 182;
    dot(g, x - 6, FLOOR - 3, PAL.woodDark, 13, 3);
    for (let i = 0; i < 9 * fire; i++) dot(g, x - 4 + rand(i) * 8, FLOOR - 4 - ((t * 16 + i * 5) % 11), i % 2 ? PAL.ember : PAL.emberHot, 2, 2);
  }
  /** De ella se ven los ojos; de grande, también los pies. */
  function drawHidden(g: G) {
    const y = FLOOR - 9;
    if (Math.sin(t * 0.9) > -0.9) for (const k of [-2, 1]) dot(g, me.x + k, y, PAL.bone, 1, 1);
    if (years > 1) for (const k of [-4, 2]) dot(g, me.x + k + 8, FLOOR - 2, PAL.paint, 3, 2);
  }

  function draw(g: G, sprites: SpriteBank) {
    const seen = !isIn();
    const lights: Light[] = [{ x: 182, y: FLOOR - 8, r: 20 + 34 * fire, a: 0.35 + fire * 0.55, tint: "ember" }, { x: TREE, y: FLOOR - 24, r: 40, a: 0.5 + (free >= 0 ? 0.4 : 0), tint: "life" }];
    if (!away) lights.push({ x: kid.x + kid.dir * 6, y: FLOOR - 10, r: 38, a: 0.9, tint: "gold" });
    lights.push({ x: me.x, y: FLOOR - 9, r: seen ? 28 : 15, a: seen ? 0.7 : 0.55, tint: "gold" });
    friends.forEach((f, i) => free > 1.4 + i * 0.4 && lights.push({ x: f.w.x, y: FLOOR - 10, r: 24 * span(free, 1.4 + i * 0.4, 2.4 + i * 0.4), a: 0.75, tint: i % 2 ? "ember" : "gold" }));
    const fx = 262 - flyer * 214;
    const fy = 30 + flyer * 58 + Math.sin(t * 2.4) * 2;
    if (flyer) lights.push({ x: fx, y: fy, r: 34, a: 0.95, tint: "spark" });
    set.draw(g, t, sprites, {
      ambient: 0.2, lights,
      among: (c) => {
        drawTree(c);
        drawFire(c);
        friends.forEach((f, i) => {
          if (free < 1.4 + i * 0.4) return;
          if (f.folk !== undefined) drawFolk(c, f.folk, f.w.x, FLOOR, t, -1, -1, false);
          else drawPerson(c, f.w.p, f.w.x, FLOOR - 1 - (shouts.length && Math.sin(t * 9 + i) > 0 ? 2 : 0), f.w.x === f.w.to ? -1 : f.w.dir, t + i, f.w.x !== f.w.to);
        });
        if (!away) drawPerson(c, kid.p, kid.x, FLOOR - 1, kid.dir, t, kid.x !== kid.to);
        if (seen) drawPerson(c, me.p, me.x, FLOOR - 1, me.dir, t, me.x !== me.to);
        if (flyer) drawFlyer(c, { x: fx, y: fy, lookX: -1, lookY: 0.4, eye: flyer >= 1 ? "wide" : "open", light: 1, drag: flyer < 1 ? 0.8 : 0, rotors: true }, t);
      },
    });
    if (!seen) drawHidden(g);
    if (hiding && hidden < 0) for (let i = 0; i < 3; i++) dot(g, SPOTS[want] - 2 + i, FLOOR - 40 + i + Math.round(Math.sin(t * 6)), PAL.gold, 5 - i * 2, 1);
    for (const s of shouts) drawSpeech(g, s.s, s.x, FLOOR - 20);
    const n = talk.now();
    if (n) n.who === "flyer" ? drawSpeech(g, n.s, fx, fy - 9, "d33") : drawSpeech(g, n.s, n.who === "kid" ? kid.x : me.x, FLOOR - 19);
    if (ask && talk.quiet()) drawButton(g, button(ask === "wait" ? T.wait : T.touch, STAGE_W / 2, 130, 110), true);
    fade(g, STAGE_W, STAGE_H, dark);
  }

  return { step, draw, song: () => (free > 1 ? "vecinos" : "piedraLibre"), ending: () => end };
}
