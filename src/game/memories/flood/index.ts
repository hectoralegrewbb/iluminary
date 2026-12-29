import { fade, mix, span, type G } from "@/game/cutKit";
import { dot } from "@/game/decor/kit";
import type { Light } from "@/game/lighting";
import { createBeats, type Beat } from "@/game/memories/beats";
import { createCamera } from "@/game/memories/flight/camera";
import { carry, drawCargo } from "@/game/memories/flight/carry";
import { aimOf, createFlyer, steerTo } from "@/game/memories/flight/flyer";
import { drawGoal } from "@/game/memories/flight/goal";
import { createRetake } from "@/game/memories/flight/retake";
import { FLOOR, LAMP, MAP_H, MAP_W, SILL, SOLIDS, STREET, drawLateSky, drawRain, drawShaft, drawWater } from "@/game/memories/flood/shaft";
import { STAGE_H, STAGE_W, acts, createTalk, drawSpeech, goTo, type Hand, type Host, type Play } from "@/game/memories/kit";
import { MEMORY_TEXTS } from "@/game/memories/texts";
import { PAL } from "@/game/palette";

/** Memoria 5. Dañado, D33 vuela de a tramos: la fuerza se gasta subiendo y vuelve al apoyarse. Abajo, el agua. */

const TIRE = 1.9;
const REST = 0.4;
/** Lo que aguanta abajo del agua. */
const BREATH = 2.2;

export function createFlood(host: Host): Play {
  const T = MEMORY_TEXTS.flood;
  const { audio } = host;
  const d = createFlyer({ x: 180, y: FLOOR - 5, solids: SOLIDS, bounds: { x: 0, y: 12, w: MAP_W, h: MAP_H }, sink: 100 });
  carry(d, "remedy");
  const cam = createCamera(MAP_W, MAP_H);
  cam.jump(d.body.x, d.body.y);
  const talk = createTalk<"d33">(audio);
  const beats = createBeats(talk.quiet);
  const retake = createRetake(audio);

  let t = 0;
  let awake = 0;
  let free = false;
  let power = 0;
  /** Se quedó sin nada: hasta juntar fuerza de nuevo no levanta vuelo. */
  let spent = false;
  let water = FLOOR + 40;
  let rising = false;
  let under = 0;
  let floor = false;
  let spot = { x: d.body.x, y: d.body.y };
  let out = false;
  let lamp = false;
  let given: { x: number; y: number } | null = null;
  let still = 0;
  let wait = -1;
  let over = false;
  const say = (text: string, more: Partial<Beat> = {}): Beat => ({ run: () => talk.say("d33", text), ...more });
  beats.start([
    { wait: 1.6, run: () => { awake = 0.01; audio.wake(); }, until: () => awake > 0.8 },
    say(T.wake), say(T.lost), say(T.box), { run: () => { rising = true; free = true; audio.drain(); talk.say("d33", T.late); } },
  ]);

  function rise(dt: number) {
    if (!rising) return;
    const gap = water - d.body.y;
    const to = out ? STREET + 34 : 0;
    water = Math.max(to, water - Math.min(26, 6.5 + Math.max(0, gap - 60) * 0.14) * dt);
    const wet = d.body.y > water;
    if (wet && under === 0) audio.splash();
    under = wet ? under + dt : 0;
    if (wet) {
      const k = Math.exp(-2.5 * dt);
      d.body.vx *= k;
      d.body.vy = d.body.vy * k - 70 * dt;
    }
    if (under > BREATH) retake.start(() => {
      Object.assign(d.body, { x: spot.x, y: spot.y, vx: 0, vy: 0 });
      const l = d.load();
      if (l) Object.assign(l, { x: spot.x, y: spot.y, vx: 0, vy: 0 });
      water = spot.y + 74;
      power = 1;
      under = 0;
      cam.jump(spot.x, spot.y);
    });
  }

  function deliver(dt: number) {
    const l = d.load();
    if (!out || !l || beats.busy()) return;
    const there = l.resting && Math.abs(l.x - SILL.x) < 17 && Math.abs(l.y + l.h / 2 - SILL.y) < 2;
    still = there ? still + dt : 0;
    if (still < 0.4) return;
    d.release();
    given = { x: l.x, y: SILL.y };
    free = false;
    audio.knock();
    beats.start([
      { wait: 0.6, ...say(T.back) }, { wait: 1.6, ...say(T.here) }, { wait: 2.4, run: () => audio.knock(), until: (s) => s > 1.6 },
      say(T.again), { wait: 0.4, run: () => { wait = 0; talk.say("d33", T.count); }, until: () => wait > 4.5 }, { run: () => void (over = true) },
    ]);
  }

  function step(h: Hand, dt: number) {
    if (retake.step(dt)) return;
    t += dt;
    talk.step(dt, acts(h) && wait < 0);
    beats.step(dt);
    if (awake) awake = Math.min(1, awake + dt * 0.6);
    if (wait >= 0) wait += dt;
    let aim = free ? aimOf(h) : { x: 0, y: 0 };
    if (given) aim = steerTo(d.body, SILL.x + 26, SILL.y - 16);
    // apoyado junta fuerza; subiendo la gasta
    if (power <= 0) spent = true;
    else if (power > 0.9) spent = false;
    const lifting = aim.y < 0 && !spent;
    if (given) d.tune.sink = 0;
    else if (awake) power = floor && !lifting ? Math.min(awake, power + dt / REST) : lifting ? Math.max(0, power - dt / TIRE) : power;
    // para arriba va con todo, aunque vaya en diagonal
    if (!given && aim.y < 0) aim = { x: aim.x, y: lifting ? -1 : 0 };
    const hit = d.step(floor && !lifting ? { x: aim.x * 0.45, y: aim.y } : aim, dt);
    if (hit.floor && !floor) audio.land(false);
    floor = hit.floor;
    if (floor && d.body.y < water - 6) spot = { x: d.body.x, y: d.body.y };
    rise(dt);
    if (!lamp && Math.abs(d.body.y - LAMP.y) < 24 && talk.quiet() && !beats.busy()) {
      lamp = true;
      talk.say("d33", T.lamp);
    }
    if (!out && d.body.y < STREET - 4) {
      out = true;
      talk.say("d33", T.street);
    }
    deliver(dt);
    cam.follow(d.body.x, d.body.y - (out ? 14 : 22), dt, 3.4);
  }

  function world(g: G) {
    drawShaft(g);
    drawWater(g, water, t, false);
    const load = d.load();
    if (load) drawCargo(g, "remedy", load.x, load.y + load.h / 2, d.lean());
    if (given) drawCargo(g, "remedy", given.x, given.y);
    const tired = spent && !given;
    d.draw(g, t, { light: awake * (0.25 + power * 0.65), rotors: awake > 0.6 && !tired, eye: awake < 0.5 || (wait > 0 && wait < 4.5) ? "closed" : tired ? "closed" : "open", ...(given && { lookX: -1, lookY: 0 }) });
    drawWater(g, water, t, true);
    drawRain(g, cam.at.x, cam.at.y, t);
  }

  function draw(g: G) {
    const lights: Light[] = [{ x: d.body.x, y: d.body.y, r: awake * (24 + power * 34), a: 0.85, tint: "spark" }];
    const up = 1 - span(d.body.y, 200, 420);
    cam.draw(g, { far: (q, x, y) => drawLateSky(q, x, y, t), world, lights, ambient: awake * mix(0.34, 0.44, up) });
    if (out && !given && !beats.busy()) drawGoal(g, { x: SILL.x, y: SILL.y - 20 }, cam.at, t);
    // la fuerza que le queda, al lado
    if (free && !given && power < 0.99) {
      const [x, y] = [Math.round(d.body.x - cam.at.x) + 11, Math.round(d.body.y - cam.at.y) - 6];
      dot(g, x, y, PAL.void, 4, 13);
      const n = Math.round(power * 11);
      dot(g, x + 1, y + 12 - n, power < 0.3 && Math.floor(t * 10) % 2 ? PAL.ember : PAL.sparkLight, 2, n);
    }
    const now = talk.now();
    if (now) drawSpeech(g, now.s, d.body.x - cam.at.x, d.body.y - cam.at.y - 9, "d33");
    if (under > 0) fade(g, STAGE_W, STAGE_H, goTo(0, 0.5, (under / BREATH) * 0.5), PAL.waterDeep);
    if (wait > 1.5) fade(g, STAGE_W, STAGE_H, span(wait, 1.5, 4.4));
    retake.draw(g);
  }
  return { step, draw, flies: true, song: () => (out ? "apagon" : "bombeo"), ending: () => (over ? [T.end1, T.end2] : null) };
}
