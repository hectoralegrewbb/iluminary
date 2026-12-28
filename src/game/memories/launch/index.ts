import { ease, fade, mix, span, type G } from "@/game/cutKit";
import { dot, rand } from "@/game/decor/kit";
import { drawText } from "@/game/font";
import type { Light } from "@/game/lighting";
import { createBeats, type Beat } from "@/game/memories/beats";
import { createCamera } from "@/game/memories/flight/camera";
import { aimOf, createFlyer } from "@/game/memories/flight/flyer";
import { drawGoal } from "@/game/memories/flight/goal";
import { STAGE_H, STAGE_W, acts, createTalk, drawPerson, drawSpeech, goTo, type Hand, type Host, type Play } from "@/game/memories/kit";
import { LANTERNS, createLanterns } from "@/game/memories/launch/lanterns";
import { COVER, drawLaunchSky } from "@/game/memories/launch/sky";
import { BALCONIES, GROUND, HIDES, HOME, MAP_H, MAP_W, MIDDLE, SOLIDS, TOP, TOWER_LIGHTS, drawHides, drawRails, drawTowers, moveParts } from "@/game/memories/launch/tower";
import { CARGO } from "@/game/memories/parcels/cargo";
import { PEOPLE } from "@/game/memories/town/people";
import { createStreet } from "@/game/memories/town/street";
import { MEMORY_TEXTS } from "@/game/memories/texts";
import { PAL } from "@/game/palette";
import { put } from "@/game/texts/words";

/** Memoria 2. Sube con la nena colgada, prendiendo faroles, hasta un lugar desde donde ver salir la primera ciudad. */

type Who = "d33" | "girl" | number;
/** `held`: va colgada. `calls`: espera que la levante. `free`: anda por ahí. */
type Mode = "held" | "calls" | "free" | "hidden";
const STOPS = [{ x: 266, y: 692 }, { x: 84, y: MIDDLE }, { x: 318, y: TOP }];
const NEAR = 17;
const REST = 0.4;
/** Ráfagas arriba del todo, donde ya no hay pared de un lado. */
const WIND = { top: 140, low: 420, right: 285 };

export function createLaunch(host: Host): Play {
  const T = MEMORY_TEXTS.launch;
  const nums = T.nums.split("|");
  const { audio } = host;
  const looks = PEOPLE.girl();
  const girl = { x: 182, y: HOME, dir: 1 as 1 | -1, to: 182, mode: "free" as Mode };
  const fans = [
    { p: PEOPLE.granny(), x: 276, y: BALCONIES[1].y, dir: -1 as const, text: T.granny, said: false },
    { p: PEOPLE.baker(), x: 142, y: BALCONIES[2].y, dir: 1 as const, text: "", said: true },
    { p: PEOPLE.mechanic(), x: 276, y: BALCONIES[6].y, dir: -1 as const, text: T.mechanic, said: false },
    { p: PEOPLE.gardener(), x: 143, y: BALCONIES[4].y, dir: 1 as const, text: "", said: true },
  ];
  const d = createFlyer({ x: 222, y: 896, solids: SOLIDS, bounds: { x: 0, y: 16, w: MAP_W, h: MAP_H } });
  const cam = createCamera(MAP_W, MAP_H);
  cam.jump(d.body.x, d.body.y);
  const street = createStreet(audio, { h: MAP_H, ground: GROUND, lanes: [], lines: [{ from: 130, x: 140, to: 222, y: 520 }], vents: [] });
  const lanterns = createLanterns();
  const talk = createTalk<Who>(audio);
  const beats = createBeats(talk.quiet);

  let t = 0;
  let stop = 0;
  let rest = 0;
  let lit = 0;
  /** Los números van en su propio globo, para no pisar lo que se está hablando. */
  let tally = { i: -1, age: 9 };
  /** Las escondidas: cuál eligió, y cuáles ya revisó. */
  let hide = -1;
  let eyes = 0;
  let shut = false;
  let seek = 0;
  const shake = [0, 0, 0];
  const checked = [false, false, false];
  /** Segundos desde que prenden los motores. */
  let fly = -1;
  let glow = 0;
  let gift = false;
  let tagged = false;
  let gust = 0;
  let over = false;

  const say = (who: Who, text: string, more: Partial<Beat> = {}): Beat => ({ run: () => talk.say(who, text), ...more });
  const calls: Beat = { run: () => void (girl.mode = "calls"), until: () => true };
  beats.start([{ wait: 0.7, ...say("girl", T.start) }, say("girl", T.rule), calls]);

  function lift() {
    if (girl.mode !== "calls" || Math.hypot(girl.x - d.body.x, girl.y - 16 - d.body.y - 5) > 15) return;
    girl.mode = "held";
    d.attach({ x: girl.x, y: girl.y - 8, vx: 0, vy: 0, w: 8, h: 16, len: 9, mass: 0.35, resting: true });
    audio.clink(0.8);
    if (stop === 0) beats.start([say("d33", T.hold)]);
  }

  const scenes: (() => Beat[])[] = [
    () => [say("girl", T.sign), say("girl", T.higher), calls],
    () => [
      say("girl", T.half), say("girl", T.hide),
      { run: () => { shut = true; talk.say("d33", T.count); hide = Math.floor(Math.random() * HIDES.length); girl.to = HIDES[hide].x; }, until: (s) => s > 1 && talk.quiet() },
      { run: () => { girl.x = girl.to; girl.mode = "hidden"; shut = false; audio.confirm(); }, until: () => true },
    ],
    () => [
      say("girl", T.here), say("d33", put(T.many, { n: lit })),
      { wait: 0.6, run: () => { fly = 0; audio.leave(); }, until: () => fly > 3 },
      say("girl", T.look, { until: () => fly > 15 }),
      say("girl", T.moon), say("d33", T.behind), say("girl", T.dark),
      { wait: 0.3, run: () => { glow = 0.01; audio.wake(); }, until: () => glow > 0.9 },
      say("d33", T.glow),
      { wait: 0.5, run: () => { gift = true; talk.say("girl", T.open2); } },
      { run: () => { gift = false; tagged = true; audio.collect(3); talk.say("d33", T.tag); } },
      say("girl", T.lost), { wait: 1.8, run: () => void (over = true) },
    ],
  ];

  function arrive(dt: number) {
    const load = d.load();
    const s = STOPS[stop];
    if (!load || !s || beats.busy()) return;
    const there = load.resting && Math.abs(load.x - s.x) < NEAR && Math.abs(load.y + load.h / 2 - s.y) < 2;
    rest = there ? rest + dt : 0;
    if (rest < REST) return;
    rest = 0;
    d.release();
    Object.assign(girl, { x: load.x, to: load.x, y: s.y, mode: "free", dir: -1 });
    audio.land(false);
    beats.start(scenes[stop++]());
  }

  function look(dt: number) {
    for (let i = 0; i < 3; i++) shake[i] -= dt;
    if (girl.mode !== "hidden") return;
    const i = HIDES.findIndex((h) => Math.abs(h.x - d.body.x) < 13 && d.body.y > MIDDLE - 52);
    seek = i >= 0 ? seek + dt : 0;
    if (seek < 0.22 || checked[i]) return;
    checked[i] = true;
    shake[i] = 0.35;
    audio.rustle(0.8);
    if (i !== hide) return;
    girl.mode = "free";
    girl.to = girl.x + (i === 2 ? -20 : 20);
    audio.collect(5);
    beats.start([say("girl", T.found), say("girl", T.last), calls]);
  }

  /** Avisa con hojas en el aire y después empuja, una vez para cada lado. */
  function wind(dt: number) {
    const k = (t % 9) / 4.5;
    const way = k < 1 ? 1 : -1;
    const at = span(k % 1, 0.45, 0.6) * (1 - span(k % 1, 0.85, 1));
    const inside = d.body.y > WIND.top && d.body.y < WIND.low && d.body.x < WIND.right;
    if (inside && at > 0 && gust === 0) audio.flutter();
    gust = at * way;
    if (inside) for (const b of [d.body, d.load()]) if (b) b.vx += gust * 120 * dt;
  }

  function step(h: Hand, dt: number) {
    t += dt;
    talk.step(dt, acts(h) && !shut);
    beats.step(dt);
    moveParts(t);
    street.step(d, dt);
    wind(dt);
    eyes = goTo(eyes, shut ? 1 : 0, dt * 3);
    let aim = aimOf(h);
    if (shut) aim = { x: 0, y: 0 };
    if (stop === 3) {
      const [dx, dy] = [girl.x - 17 - d.body.x, TOP - 22 - d.body.y];
      aim = { x: Math.max(-0.5, Math.min(0.5, dx / 30 - d.body.vx / 90)), y: Math.max(-0.5, Math.min(0.5, dy / 30 - d.body.vy / 90)) };
    }
    const hit = d.step(aim, dt);
    if (hit.self > 45) audio.knock();
    else if (hit.load > 70) audio.land(false);

    const load = d.load();
    const n = lanterns.step(load ? [d.body, load] : [d.body], dt);
    tally.age += dt;
    if (n) {
      lit += n;
      tally = { i: lit - 1, age: 0 };
      audio.collect(lit);
    }
    if (girl.x !== girl.to && girl.mode === "free") {
      girl.dir = girl.to > girl.x ? 1 : -1;
      girl.x = goTo(girl.x, girl.to, 46 * dt);
    }
    for (const f of fans) if (!f.said && talk.quiet() && !beats.busy() && Math.abs(f.y - 10 - d.body.y) < 34) {
      f.said = true;
      talk.say(fans.indexOf(f), f.text);
    }
    lift();
    arrive(dt);
    look(dt);
    if (glow) glow = Math.min(1, glow + dt * 0.7);
    if (fly >= 0) {
      fly += dt;
      cam.follow(292, 78, dt, 1);
    } else cam.follow(d.body.x + d.body.vx * 0.3, d.body.y + d.body.vy * 0.3 - (load ? 10 : 0), dt);
  }

  const goal = () => {
    if (girl.mode === "calls") return { x: girl.x, y: girl.y - 26 };
    const s = STOPS[stop];
    return d.load() && s && !beats.busy() ? { x: s.x, y: s.y - 26 } : null;
  };

  function drawGirl(g: G) {
    const load = d.load();
    if (load) {
      const [x, foot] = [load.x, load.y + load.h / 2];
      drawPerson(g, looks, x, foot, d.body.vx < -8 ? -1 : 1, t);
      // los brazos para arriba, agarrada del cable
      for (const s of [-1, 1]) for (let i = 0; i < 9; i++) dot(g, x + s * (3 - i * 0.3), foot - 7 - i, i < 3 ? PAL.gold : PAL.woodLight, 1, 1);
      return;
    }
    const moving = girl.x !== girl.to;
    const jump = girl.mode === "calls" ? Math.abs(Math.sin(t * 6)) * 2 : 0;
    // escondida, algo siempre se le ve
    const peek = girl.mode === "hidden" ? [11, 0, 10][hide] : 0;
    drawPerson(g, looks, girl.x + peek, girl.y - jump, girl.dir, t, moving);
    if (girl.mode === "calls") for (const s of [-1, 1]) dot(g, girl.x + s * 4, girl.y - 12 - jump, PAL.woodLight, 1, 4);
  }

  function world(g: G) {
    drawTowers(g);
    lanterns.draw(g);
    for (const f of fans) {
      const near = Math.abs(f.y - d.body.y) < 60 && Math.sin(t * 7 + f.x) > 0;
      drawPerson(g, f.p, f.x, f.y - (near ? 1 : 0), f.dir, t);
    }
    if (!d.load()) drawGirl(g);
    drawHides(g, shake, t);
    if (gift) {
      g.save();
      g.translate(Math.round(girl.x - 9), girl.y);
      CARGO.gift.draw(g, 0);
      g.restore();
    }
    const spot = d.load() && !beats.busy() && STOPS[stop];
    if (spot) for (const s of [-1, 1]) dot(g, spot.x + s * (NEAR - 2) - 1, spot.y - 2, Math.sin(t * 6) > 0 ? PAL.emberHot : PAL.goldDark, 3, 2);
    street.draw(g);
    if (d.load()) drawGirl(g);
    const glad = talk.now()?.who === "d33";
    d.draw(g, t, { bare: !tagged, ...(glad && { eye: "happy" as const }), ...(shut && { eye: "closed" as const }), ...(fly >= 0 && glow === 0 && { lookX: -0.8, lookY: -1 }) });
    drawRails(g);
    for (let i = 0; i < 16; i++) {
      const k = (t * 0.5 + rand(i)) % 1;
      const now = Math.abs(gust);
      if (now < 0.05) break;
      dot(g, 130 + (gust > 0 ? k : 1 - k) * 160, WIND.top + rand(i + 3) * (WIND.low - WIND.top) + Math.sin(k * 9 + i) * 5, i % 3 ? PAL.ash : PAL.barkLight, 3 + now * 5, 1);
    }
  }

  function draw(g: G) {
    const up = COVER * ease(span(fly, 3.5, 13.5));
    const cover = span(up, COVER * 0.6, COVER);
    const thrust = fly < 0 ? 0 : span(fly, 0, 2.5) * mix(1, 0.45, cover);
    const lights: Light[] = [...TOWER_LIGHTS, ...lanterns.lights(), ...street.lights(), { x: d.body.x, y: d.body.y, r: 26 + glow * 34, a: 0.7 + glow * 0.2, tint: "spark" }];
    const p = goal();
    if (p) lights.push({ x: p.x, y: p.y + 14, r: 34, a: 0.6 + Math.sin(t * 6) * 0.2, tint: "gold" });
    const quake = fly >= 0 && cover < 1 ? Math.round(Math.sin(t * 47) * thrust * 0.9) : 0;
    g.save();
    g.translate(0, quake);
    // el casco tapa la luna y se lleva la luz con él
    cam.draw(g, { far: (q, x, y) => drawLaunchSky(q, x, y, { up, thrust, age: fly }, t), world, lights, ambient: mix(0.84, 0.3, cover) });
    g.restore();
    drawGoal(g, p, cam.at, t);
    if (eyes > 0) fade(g, STAGE_W, STAGE_H, eyes * 0.86);

    dot(g, STAGE_W - 25, 3, PAL.void, 21, 11);
    dot(g, STAGE_W - 22, 5, lit ? PAL.gold : PAL.stone, 5, 7);
    dot(g, STAGE_W - 21, 6, lit ? PAL.emberHot : PAL.stoneLight, 3, 5);
    drawText(g, `${lit}`, STAGE_W - 14, 6, lit === LANTERNS ? PAL.gold : PAL.bone);

    const now = talk.now();
    const self = { x: d.body.x - cam.at.x, y: d.body.y - cam.at.y - 9 };
    if (tally.age < 0.9 && tally.i >= 0) {
      // uno cuenta ella y el siguiente, él
      const hers = tally.i % 2 === 0;
      const side = self.x > STAGE_W / 2 ? -34 : 34;
      if (!now) drawSpeech(g, { text: nums[Math.min(tally.i, nums.length - 1)], age: tally.age + 0.3 }, self.x + (hers ? side : 0), self.y + (hers ? 26 : 0), hers ? "folk" : "d33");
    }
    if (!now) return;
    if (now.who === "d33") return drawSpeech(g, now.s, self.x, self.y, "d33");
    const who = now.who === "girl" ? { x: girl.x, y: girl.y - 17 } : { x: fans[now.who].x, y: fans[now.who].y - 20 };
    const [x, y] = [who.x - cam.at.x, who.y - cam.at.y];
    const [dx, dy] = [self.x - x, self.y + 9 - y];
    drawSpeech(g, now.s, x, Math.max(24, Math.min(STAGE_H - 8, dy > -42 && dy < 6 && Math.abs(dx) < 72 && y + dy > 42 ? y + dy - 9 : y)));
  }

  return { step, draw, flies: true, song: () => (glow > 0 ? "piedraLibre" : fly > 9 ? "piedraLibre~" : "piedraLibre"), ending: () => (over ? [T.end1, T.end2] : null) };
}
