import { fade, span, type G } from "@/game/cutKit";
import { dot, rand } from "@/game/decor/kit";
import type { Light } from "@/game/lighting";
import { createBeats, type Beat } from "@/game/memories/beats";
import { drawLateSky } from "@/game/memories/flood/shaft";
import { createCamera } from "@/game/memories/flight/camera";
import { aimOf, createFlyer, steerTo, type Load } from "@/game/memories/flight/flyer";
import { createRetake } from "@/game/memories/flight/retake";
import { STAGE_H, STAGE_W, acts, createTalk, drawSpeech, type Hand, type Host, type Play } from "@/game/memories/kit";
import { DOOR, FIRE_SPOTS, GROUND, MAP_H, MAP_W, PICKETS, PIT, SOLIDS, drawPit, drawWay } from "@/game/memories/rescue/way";
import { MEMORY_TEXTS } from "@/game/memories/texts";
import { createHazards } from "@/game/memories/war/hazards";
import { drawHunter } from "@/game/memories/war/hunters";
import { POD_H, POD_W, drawUnitPod } from "@/game/memories/war/unitPod";
import { PAL } from "@/game/palette";

/** Memoria 8. El peso de la primera vuelve, y esta vez también sirve para defenderse. La cápsula se pierde igual. */

const LIVES = 3;
const MARKS = [70, DOOR + 40, 1080, 1610];
const LEN = 13;
type Picket = { x: number; y: number; home: number; out: number; vx: number; vy: number };

export function createRescue(host: Host): Play {
  const T = MEMORY_TEXTS.rescue;
  const { audio } = host;
  const d = createFlyer({ x: 70, y: GROUND - POD_H - 24, solids: SOLIDS, bounds: { x: 0, y: 14, w: MAP_W, h: MAP_H }, push: 590 });
  const pod: Load = { x: 70, y: GROUND - POD_H / 2, vx: 0, vy: 0, w: POD_W - 2, h: POD_H, len: LEN, mass: 1.25, resting: true };
  d.attach(pod);
  const cam = createCamera(MAP_W, MAP_H);
  cam.jump(d.body.x, d.body.y);
  const war = createHazards(audio);
  const talk = createTalk<"d33">(audio);
  const beats = createBeats(talk.quiet);
  const retake = createRetake(audio);
  let guards: Picket[] = [];
  const muster = (from: number) => (guards = PICKETS.filter(([x]) => x > from + 60).map(([x, y]) => ({ x, y, home: y, out: 0, vx: 0, vy: 0 })));
  muster(0);

  let t = 0;
  let mark = 0;
  let lives = LIVES;
  let safe = 0;
  let pack = -90;
  let shot = 3;
  let phase: "run" | "safe" | "drop" = "run";
  let fray = 0;
  /** La cápsula suelta: cuánto cayó, y desde cuándo cuelga. */
  let fall = 0;
  let hung = -1;
  let sway = 0;
  let swayV = 0;
  let out = false;
  let asked = false;
  let shut = -1;
  let over = false;
  const say = (text: string, more: Partial<Beat> = {}): Beat => ({ run: () => talk.say("d33", text), ...more });
  beats.start([{ wait: 0.7, ...say(T.start) }]);

  function back() {
    const x = MARKS[mark];
    lives = LIVES;
    safe = 1.5;
    Object.assign(d.body, { x, y: 120, vx: 0, vy: 0 });
    Object.assign(pod, { x, y: 120 + 5 + LEN + POD_H / 2, vx: 0, vy: 0 });
    pack = x - 170;
    war.clear();
    shot = 2.5;
    muster(x);
    cam.jump(x + 30, 120);
  }

  function hurt() {
    if (safe > 0) return;
    lives--;
    safe = 1.3;
    audio.punch();
    if (lives <= 0) retake.start(back);
  }

  function fight(dt: number) {
    const speed = Math.hypot(pod.vx, pod.vy);
    for (const q of guards) {
      if (q.out) {
        q.out += dt;
        q.vy += 160 * dt;
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        continue;
      }
      q.y = q.home + Math.sin(t * 1.3 + q.x) * 20;
      if (Math.abs(q.x - pod.x) < 8 + POD_W / 2 && Math.abs(q.y - pod.y) < 7 + POD_H / 2) {
        Object.assign(q, { out: 0.01, vx: 70 + Math.max(0, pod.vx) * 1.2 + speed * 0.3, vy: -110 });
        audio.clang(1);
        pod.vx *= 0.6;
      } else if (Math.abs(q.x - d.body.x) < 13 && Math.abs(q.y - d.body.y) < 11) {
        d.body.vx -= 90;
        hurt();
      }
    }
    guards = guards.filter((q) => q.out < 2.5);
  }

  function run(dt: number) {
    if (mark < MARKS.length - 1 && d.body.x > MARKS[mark + 1]) {
      mark++;
      lives = LIVES;
    }
    pack += (26 + Math.max(0, Math.min(60, (d.body.x - pack - 190) * 0.4))) * dt;
    if (d.body.x - pack < 16) return retake.start(back);
    fight(dt);
    shot -= dt;
    if (shot <= 0 && d.body.x > DOOR) {
      if (rand(t) > 0.45) war.tracer(Math.max(24, Math.min(GROUND - 20, d.body.y + (rand(t * 2) - 0.5) * 30)), rand(t * 3) > 0.5 ? 1 : -1);
      else war.flak(d.body.x + d.body.vx * 0.9 + (rand(t * 5) - 0.3) * 50, d.body.y + (rand(t * 7) - 0.5) * 60);
      shot = 2.4;
    }
    if (war.step([d.body], { x: cam.at.x, y: cam.at.y, w: STAGE_W, h: STAGE_H }, GROUND, dt).length) hurt();
    if (!out && d.body.x > DOOR + 20 && talk.quiet()) { out = true; talk.say("d33", T.out); }
    if (!asked && d.body.x > 1240 && talk.quiet()) { asked = true; talk.say("d33", T.talk); }
    if (d.body.x < PIT.x - 40) return;
    phase = "safe";
    war.clear();
    guards = [];
    beats.start([
      { wait: 0.8, ...say(T.safe) }, { wait: 0.7, run: () => { fray = 0.01; audio.creak(); talk.say("d33", T.creak); } },
      { wait: 0.3, run: () => { audio.creak(); talk.say("d33", T.no); } },
      { run: () => { d.release(); phase = "drop"; audio.snap(); pod.vx = 0; pod.vy = 0; }, until: () => hung > 1.6 },
      say(T.stay), { run: () => { shut = 0; audio.crumble(true); }, until: () => shut > 1.2 }, say(T.seek), { wait: 0.8, run: () => void (over = true) },
    ]);
  }

  function drop(dt: number) {
    if (hung < 0) {
      pod.vy = Math.min(330, pod.vy + 260 * dt);
      pod.y += pod.vy * dt;
      pod.x += (PIT.x + PIT.w / 2 - pod.x) * dt;
      fall += dt;
      if (pod.y + POD_H / 2 < PIT.hang) return;
      hung = 0;
      swayV = 130;
      audio.clang(1);
      return;
    }
    hung += dt;
    swayV += (-sway * 60 - swayV * 2.4) * dt;
    sway += swayV * dt;
    if (shut >= 0) shut += dt;
  }

  function step(h: Hand, dt: number) {
    if (retake.step(dt)) return;
    t += dt;
    safe -= dt;
    talk.step(dt, acts(h) && phase === "run");
    beats.step(dt);
    if (fray) fray += dt;
    const aim = phase === "run" ? aimOf(h) : steerTo(d.body, PIT.x + PIT.w / 2, phase === "drop" ? 150 : 100);
    const hit = d.step(aim, dt);
    if (hit.self > 50) audio.knock();
    else if (hit.load > 60) audio.clang(0.5);
    if (phase === "run") run(dt);
    if (phase === "drop") {
      drop(dt);
      if (fall > 0.35) cam.follow(pod.x, Math.min(pod.y, PIT.hang + 4), dt, 6);
    } else cam.follow(d.body.x + 30 + d.body.vx * 0.3, 118 + (d.body.y - 100) * 0.4, dt);
  }

  function world(g: G) {
    drawPit(g, cam.at.y);
    drawWay(g, t, cam.at.x);
    const power = hung >= 0 ? Math.max(0.12, 0.7 - hung * 0.12) : 0.7;
    const shaking = fray > 0 && phase === "safe";
    drawUnitPod(g, pod.x, pod.y + POD_H / 2 + (hung >= 0 ? sway : 0), t, { power, open: 0, inside: "ten", loose: hung < 0, shaking });
    for (const q of guards) drawHunter(g, q.x, q.y, t, q.out ? 1 : -1);
    if (phase === "run") for (let i = 0; i < 4; i++) drawHunter(g, pack - i * 13, d.body.y + (i - 1.5) * 24 + Math.sin(t * 3 + i) * 6, t, 1);
    const blink = safe > 0 && Math.floor(t * 18) % 2 === 0;
    if (!blink && cam.at.y < d.body.y + 20) d.draw(g, t, { light: 0.3 + lives * 0.2, ...(fray > 0 && { eye: "wide" as const, lookX: 0, lookY: 1 }) });
    // piedras que tapan la boca del pozo
    if (shut >= 0) for (let i = 0; i < 14; i++) {
      const y = cam.at.y - 20 + (shut - rand(i) * 0.9) * 170;
      if (y > cam.at.y - 14) dot(g, PIT.x + 8 + rand(i * 3) * (PIT.w - 20), y, i % 2 ? PAL.stone : PAL.stoneLight, 4 + (i % 4) * 2, 4 + (i % 3) * 2);
    }
  }

  function draw(g: G) {
    const lights: Light[] = [
      ...war.lights(), { x: d.body.x, y: d.body.y, r: 24 + lives * 9, a: 0.85, tint: "spark" }, { x: pod.x, y: pod.y, r: hung >= 0 ? Math.max(24, 46 - hung * 5) : 40, a: 0.8, tint: "ember" },
      ...FIRE_SPOTS.map((x) => ({ x, y: GROUND - 8, r: 52, a: 0.7, tint: "ember" as const })), ...guards.map((q) => ({ x: q.x, y: q.y, r: 22, a: 0.7, tint: "rose" as const })),
    ];
    if (phase === "run") lights.push({ x: pack, y: d.body.y, r: 60, a: 0.6, tint: "rose" });
    g.save();
    g.translate(0, war.quake(t));
    cam.draw(g, { far: (q, x, y) => drawLateSky(q, x * 0.3, y, t), world, lights, ambient: phase === "drop" ? 0.5 - span(shut, 0, 2) * 0.2 : 0.62 });
    g.translate(-Math.round(cam.at.x), -Math.round(cam.at.y));
    war.draw(g, { x: cam.at.x, y: cam.at.y, w: STAGE_W, h: STAGE_H }, t);
    // el cable se va abriendo, hebra por hebra
    if (fray && phase === "safe") for (let i = 0; i < 4; i++) if (Math.sin(t * 30 + i) > 0) dot(g, d.body.x + (rand(i + Math.floor(t * 9)) - 0.5) * 9, d.body.y + 9 + i * 2, PAL.gold);
    g.restore();
    if (phase === "run") {
      for (let i = 0; i < LIVES; i++) {
        dot(g, 5 + i * 9, 5, PAL.void, 8, 8);
        dot(g, 6 + i * 9, 6, i < lives ? PAL.spark : PAL.stoneDark, 6, 6);
        if (i < lives) dot(g, 7 + i * 9, 7, PAL.sparkLight, 3, 3);
      }
      const near = 1 - span(d.body.x - pack, 30, 110);
      if (near > 0) for (let i = 0; i < 6; i++) if ((i + Math.floor(t * 12)) % 2) dot(g, 0, i * 25, PAL.rose, 1 + near * 5, 14);
    }
    const now = talk.now();
    // cuando ya está lejos, la voz llega de arriba
    if (now) drawSpeech(g, now.s, phase === "drop" ? STAGE_W / 2 : d.body.x - cam.at.x, phase === "drop" ? 30 : d.body.y - cam.at.y - 9, "d33");
    if (shut > 3) fade(g, STAGE_W, STAGE_H, span(shut, 3.4, 5.6));
    retake.draw(g);
  }
  return { step, draw, flies: true, song: () => (phase === "run" ? "compuerta" : phase === "safe" ? "vecinos~" : "despertar"), ending: () => (over ? [T.end1, T.end2] : null) };
}
