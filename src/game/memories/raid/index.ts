import { fade, mix, span, type G } from "@/game/cutKit";
import { dot, rand } from "@/game/decor/kit";
import type { Light } from "@/game/lighting";
import { createCamera } from "@/game/memories/flight/camera";
import { carry, drawCargo } from "@/game/memories/flight/carry";
import { aimOf, createFlyer } from "@/game/memories/flight/flyer";
import { createRetake } from "@/game/memories/flight/retake";
import { STAGE_H, STAGE_W, acts, createTalk, drawSpeech, type Hand, type Host, type Play } from "@/game/memories/kit";
import { GROUND, HOLE, HOME, MAP_H, MAP_W, drawCrowd, drawFires, drawHole, drawStreet, drawWarSky, drawWindow, fireLights, solids } from "@/game/memories/raid/street";
import { MEMORY_TEXTS } from "@/game/memories/texts";
import { createHazards } from "@/game/memories/war/hazards";
import { PAL } from "@/game/palette";

/** Memoria 4. La pantalla avanza sola hacia casa. El golpe del final no se puede esquivar. */

const PACE = 62;
const LIVES = 3;
/** Dónde empieza cada tramo, por la izquierda de la pantalla, y qué se suma. */
const MARKS = [MAP_W - STAGE_W, 1980, 1240, 620];
const COUNTS = [2620, 2160, 1700, 1240, 780, 320];

export function createRaid(host: Host): Play {
  const T = MEMORY_TEXTS.raid;
  const { audio } = host;
  const walls = solids(false);
  const d = createFlyer({ x: MAP_W - 90, y: 70, solids: walls, bounds: { x: 0, y: 10, w: MAP_W, h: MAP_H } });
  const box = carry(d, "remedy");
  const cam = createCamera(MAP_W, MAP_H);
  const talk = createTalk<"d33">(audio);
  const retake = createRetake(audio);
  const war = createHazards(audio);

  let t = 0;
  let scroll = MARKS[0];
  let mark = 0;
  let lives = LIVES;
  let safe = 0;
  let said = 0;
  const next = { flak: 1.6, chunk: 2.4, tracer: 0.5, beam: 0.8 };
  let n = 0;
  /** Segundos en la puerta de casa, y desde el golpe. */
  let home = -1;
  let struck = -1;
  let over = false;

  const roll = () => rand(++n * 3.7);
  /** Dónde va a estar si sigue así: ahí apunta la mitad de lo que tiran. */
  const ahead = (s: number) => ({ x: d.body.x + d.body.vx * s, y: d.body.y + d.body.vy * s });

  function rain(dt: number) {
    for (const k of ["flak", "chunk", "tracer", "beam"] as const) next[k] -= dt;
    if (next.flak <= 0) {
      const p = roll() > 0.45 ? ahead(0.9) : { x: scroll - 40 + roll() * STAGE_W, y: 24 + roll() * 96 };
      war.flak(p.x + (roll() - 0.5) * 30, Math.max(22, Math.min(GROUND - 8, p.y + (roll() - 0.5) * 30)));
      next.flak = [1.2, 1.05, 1, 1][mark];
    }
    if (next.chunk <= 0) {
      war.chunk(scroll - 50 + roll() * STAGE_W, -6, 7 + Math.floor(roll() * 5));
      next.chunk = [1.5, 1.5, 1.7, 1.7][mark];
    }
    if (mark > 0 && next.tracer <= 0) {
      war.tracer(Math.max(18, Math.min(GROUND - 14, d.body.y + (roll() - 0.5) * 50)), roll() > 0.5 ? 1 : -1);
      next.tracer = [9, 2, 2.6, 2.6][mark];
    }
    if (mark > 1 && next.beam <= 0) {
      war.beam(ahead(0.9).x + (roll() - 0.5) * 70);
      next.beam = 2.8;
    }
  }

  function back() {
    scroll = MARKS[mark];
    lives = LIVES;
    safe = 1.5;
    war.clear();
    Object.assign(d.body, { x: scroll + 170, y: 70, vx: -PACE, vy: 0 });
    Object.assign(box, { x: d.body.x, y: d.body.y + 18, vx: -PACE, vy: 0 });
    Object.assign(next, { flak: 1.4, chunk: 1.8, tracer: 1, beam: 1.4 });
  }

  function strike() {
    struck = 0;
    war.clear();
    audio.blast(true);
    audio.stomp(1);
    walls.splice(0, walls.length, ...solids(true));
    Object.assign(d.tune, { push: 0, drag: 0.5, sink: 240 });
    Object.assign(d.body, { x: HOLE.x + HOLE.w / 2, vx: 6, vy: -46 });
    Object.assign(box, { x: d.body.x, y: d.body.y + 14 });
  }

  function step(h: Hand, dt: number) {
    if (retake.step(dt)) return;
    t += dt;
    talk.step(dt, acts(h));
    safe -= dt;
    const view = { x: scroll, y: 0, w: STAGE_W, h: STAGE_H };
    if (struck >= 0) {
      struck += dt;
      const hit = d.step({ x: 0, y: 0 }, dt);
      if (hit.self > 90) audio.stomp(0.8);
      if (struck > 0.9) cam.follow(d.body.x, d.body.y + 10, dt, 6);
      if (struck > 6) over = true;
      return;
    }
    if (scroll > 0) scroll = Math.max(0, scroll - PACE * dt);
    else if (home < 0) {
      home = 0;
      war.clear();
      talk.say("d33", T.home);
    }
    cam.jump(scroll + STAGE_W / 2, STAGE_H / 2);
    const hit = d.step(aimOf(h), dt);
    if (hit.self > 45) audio.knock();
    // la pantalla lo empuja, no lo aplasta
    d.body.x = Math.max(scroll + 12, Math.min(scroll + STAGE_W - 12, d.body.x));
    if (home >= 0) {
      home += dt;
      war.step([d.body], view, GROUND, dt);
      if (home > 2.6 && (d.body.x < HOLE.x + 40 || home > 5)) strike();
      return;
    }
    if (mark < MARKS.length - 1 && scroll < MARKS[mark + 1]) {
      mark++;
      lives = LIVES;
    }
    if (said < COUNTS.length && scroll < COUNTS[said]) talk.say("d33", T[`c${++said}`]);
    if (scroll > 130) rain(dt);
    const hurt = war.step([d.body], view, GROUND, dt);
    if (!hurt.length || safe > 0) return;
    lives--;
    safe = 1.3;
    audio.punch();
    d.body.vy -= 60;
    if (lives <= 0) retake.start(back);
  }

  function world(g: G) {
    if (struck > 0.25) drawHole(g, cam.at.y);
    drawStreet(g);
    if (struck > 0.25) dot(g, HOLE.x + 2, GROUND - 1, PAL.void, HOLE.w - 4, 20);
    if (cam.at.x < 160) drawWindow(g, struck < 0);
    drawFires(g, cam.at.x, t);
    drawCrowd(g, cam.at.x, t);
    drawCargo(g, "remedy", box.x, box.y + box.h / 2, d.lean());
    const off = struck > 1.4;
    const blink = safe > 0 && Math.floor(t * 18) % 2 === 0;
    if (!blink) d.draw(g, t, struck >= 0 ? { eye: off ? "closed" : "wide", light: off ? 0 : 0.3, rotors: false, lookX: 0, lookY: 0 } : { ...(home >= 0 && { eye: "happy" as const }), light: 0.3 + lives * 0.22 });
  }

  function draw(g: G) {
    const lights: Light[] = [...fireLights(cam.at.x, t), ...war.lights()];
    const own = struck < 0 ? 22 + lives * 9 : 30 * (1 - span(struck, 0.5, 2.2));
    if (own > 2) lights.push({ x: d.body.x, y: d.body.y, r: own, a: 0.85, tint: "spark" });
    if (struck < 0) lights.push({ x: HOME.x + 13, y: HOME.y + 11, r: 62, a: 0.9, tint: "gold" });
    g.save();
    g.translate(0, war.quake(t) + (struck >= 0 && struck < 1 ? Math.round(Math.sin(t * 60) * 3 * (1 - struck)) : 0));
    cam.draw(g, { far: (q, x) => drawWarSky(q, x, t), world, lights, ambient: struck < 0 ? 0.5 : mix(0.4, 0.05, span(struck, 1, 4)) });
    // los avisos van por encima de la luz: se tienen que ver siempre
    g.translate(-Math.round(cam.at.x), -Math.round(cam.at.y));
    war.draw(g, { x: scroll, y: 0, w: STAGE_W, h: STAGE_H }, t);
    g.restore();
    if (struck >= 0) {
      const flash = 1 - span(struck, 0.15, 1.1);
      if (flash > 0) { g.globalAlpha = flash; dot(g, 0, 0, PAL.bone, STAGE_W, STAGE_H); g.globalAlpha = 1; }
      fade(g, STAGE_W, STAGE_H, span(struck, 4.2, 5.6));
      return;
    }
    for (let i = 0; i < LIVES; i++) {
      dot(g, 5 + i * 9, 5, PAL.void, 8, 8);
      dot(g, 6 + i * 9, 6, i < lives ? PAL.spark : PAL.stoneDark, 6, 6);
      if (i < lives) dot(g, 7 + i * 9, 7, PAL.sparkLight, 3, 3);
    }
    const now = talk.now();
    if (now) drawSpeech(g, now.s, d.body.x - cam.at.x, d.body.y - 9, "d33");
    retake.draw(g);
  }
  return { step, draw, flies: true, song: () => (struck >= 0 ? "silencio" : home >= 0 ? "escape~" : "escape"), ending: () => (over ? [T.end1, T.end2] : null) };
}
