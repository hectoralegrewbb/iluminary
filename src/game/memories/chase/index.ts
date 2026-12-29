import { fade, span, type G } from "@/game/cutKit";
import { dot, rand } from "@/game/decor/kit";
import type { Light } from "@/game/lighting";
import { createBeats, type Beat } from "@/game/memories/beats";
import { GLASS, LID, MAP_H, MAP_W, ROOF_LIGHTS, SOLIDS, drawGlass, drawMajestic, drawRoofs } from "@/game/memories/chase/roofs";
import { drawOther } from "@/game/memories/flight/bubble";
import { createCamera } from "@/game/memories/flight/camera";
import { aimOf, createFlyer } from "@/game/memories/flight/flyer";
import { createRetake } from "@/game/memories/flight/retake";
import { STAGE_H, STAGE_W, acts, createTalk, drawSpeech, type Hand, type Host, type Play } from "@/game/memories/kit";
import { MEMORY_TEXTS } from "@/game/memories/texts";
import { createHazards } from "@/game/memories/war/hazards";
import { drawHunter } from "@/game/memories/war/hunters";
import { PAL } from "@/game/palette";

/** Memoria 6. Mira las ciudades de cerca, lo dan por hostil, y a correr. */

type Who = "d33" | "bot";
const HALT = 470;
const MARKS = [LID - 80, 1330, 2060, 2790];
/** A qué distancia van cuando no se equivoca. */
const TAIL = 104;

export function createChase(host: Host): Play {
  const T = MEMORY_TEXTS.chase;
  const { audio } = host;
  const d = createFlyer({ x: 110, y: 140, solids: SOLIDS, bounds: { x: 0, y: 12, w: MAP_W, h: MAP_H - 24 } });
  const cam = createCamera(MAP_W, MAP_H);
  cam.jump(d.body.x, d.body.y);
  const talk = createTalk<Who>(audio);
  const beats = createBeats(talk.quiet);
  const retake = createRetake(audio);
  const war = createHazards(audio);

  let t = 0;
  let phase: "look" | "halt" | "run" | "fall" = "look";
  let scan = 0;
  let pack = HALT - 150;
  let mark = 0;
  let shot = 2;
  let slow = 0;
  let fall = 0;
  const say = (who: Who, text: string, more: Partial<Beat> = {}): Beat => ({ run: () => talk.say(who, text), ...more });
  beats.start([{ wait: 1.2, ...say("d33", T.wow) }, { wait: 1.4, ...say("d33", T.lit) }]);

  function halt() {
    phase = "halt";
    talk.hush();
    audio.notice();
    beats.start([
      { wait: 0.9, ...say("bot", T.halt) }, say("d33", T.waits), { run: () => { scan = 0.01; audio.ping(); }, until: () => scan > 1 },
      say("bot", T.none), say("bot", T.hostile), say("d33", T.me),
      { run: () => { phase = "run"; scan = 0; pack = d.body.x - 86; audio.siren(); Object.assign(d.tune, { push: 660, drag: 3.5 }); }, until: () => true },
    ]);
  }

  function chase(dt: number) {
    // aprietan si se aleja y aflojan un poco cuando lo tienen encima
    const gap = d.body.x - pack;
    pack += (152 + Math.max(-26, Math.min(64, (gap - TAIL) * 0.9))) * dt;
    if (mark < MARKS.length - 1 && d.body.x > MARKS[mark + 1]) mark++;
    shot -= dt;
    if (shot <= 0) {
      war.tracer(d.body.y + (rand(t) - 0.5) * 16, 1);
      shot = 2.3;
    }
    slow -= dt;
    const hurt = war.step([d.body], { x: cam.at.x, y: cam.at.y, w: STAGE_W, h: STAGE_H }, MAP_H + 40, dt);
    if (hurt.length && slow <= 0) {
      slow = 0.8;
      d.body.vx *= 0.25;
      audio.punch();
    }
    if (gap < 12) retake.start(() => {
      Object.assign(d.body, { x: MARKS[mark], y: 140, vx: 60, vy: 0 });
      pack = MARKS[mark] - 118;
      war.clear();
      shot = 2.4;
      cam.jump(d.body.x + 40, d.body.y);
    });
    if (d.body.x < GLASS.x + 6) return;
    phase = "fall";
    war.clear();
    Object.assign(d.tune, { push: 0, sink: 260, drag: 0.8 });
    d.body.vx = 26;
  }

  function step(h: Hand, dt: number) {
    if (retake.step(dt)) return;
    t += dt;
    talk.step(dt, acts(h));
    beats.step(dt);
    if (scan) scan += dt * 0.8;
    if (phase === "look" && d.body.x > HALT) halt();
    const aim = phase === "halt" || phase === "fall" ? { x: 0, y: 0 } : aimOf(h);
    const hit = d.step(aim, dt);
    if (phase === "look") d.body.x = Math.min(d.body.x, HALT + 4);
    if (hit.self > 60) audio.knock();
    if (phase === "run") chase(dt);
    if (phase === "fall") {
      if (fall === 0 && d.body.y > GLASS.y - 6) { fall = 0.01; audio.glass(); }
      if (fall) fall += dt;
      else if (d.body.vy < 0) d.body.vy = 0;
    }
    // corriendo casi no sube ni baja: el techo y el piso tienen que verse los dos
    if (phase === "run" || phase === "fall") cam.follow(d.body.x + 46 + d.body.vx * 0.12, 98 + (d.body.y - 105) * 0.25, dt, 5);
    else cam.follow(d.body.x + d.body.vx * 0.3, d.body.y - 14, dt, 5);
  }

  const bots = () => [0, 1, 2, 3].map((i) => {
    if (phase === "look") return { x: HALT - 60 + i * 44, y: -40 };
    if (phase === "halt") return { x: HALT - 74 + i * 48, y: 74 + Math.sin(t * 2 + i) * 3 + (i % 2) * 16 };
    return { x: pack - (i % 2) * 20 - i * 6, y: d.body.y + (i - 1.5) * 17 + Math.sin(t * 5 + i * 2) * 5 };
  });

  function world(g: G) {
    drawRoofs(g);
    drawGlass(g, fall > 0);
    const glad = phase === "look" && t < 8;
    d.draw(g, t, { ...(glad && { lookY: -1, eye: "wide" as const }), ...(phase === "halt" && { eye: "wide" as const, lookY: -1, lookX: 0 }), ...(fall > 0 && { rotors: false, light: 0.4 }) });
    if (fall > 0) for (let i = 0; i < 16; i++) dot(g, GLASS.x + 10 + rand(i) * 60, GLASS.y + 180 * fall * fall + rand(i + 3) * 30 - 40 * fall * rand(i + 7), PAL.sparkLight, 2, 2);
    for (const b of bots()) drawHunter(g, b.x, b.y, t, phase === "halt" && b.x > d.body.x ? -1 : 1);
  }

  function draw(g: G) {
    const lights: Light[] = [...ROOF_LIGHTS, ...war.lights(), { x: d.body.x, y: d.body.y, r: phase === "run" ? 44 : 26, a: 0.85, tint: "spark" }, ...bots().map((b) => ({ x: b.x, y: b.y, r: 26, a: 0.7, tint: "rose" as const }))];
    cam.draw(g, { far: (q, x) => drawMajestic(q, x, t), world, lights, ambient: phase === "run" ? 0.6 : 0.84 });
    g.save();
    g.translate(-Math.round(cam.at.x), -Math.round(cam.at.y));
    if (scan) {
      const y = d.body.y - 14 + ((scan * 2.4) % 1) * 28;
      g.globalAlpha = 0.5;
      for (let i = 0; i < 40; i++) dot(g, d.body.x - i * 0.35, 78 + (i / 40) * (y - 78), PAL.rose, i * 0.7, 1);
      g.globalAlpha = 1;
      dot(g, d.body.x - 14, y, PAL.rose, 28, 1);
    }
    war.draw(g, { x: cam.at.x, y: cam.at.y, w: STAGE_W, h: STAGE_H }, t);
    g.restore();
    if (phase === "run") {
      // cuánto le falta a la jauría, en el borde
      const near = 1 - span(d.body.x - pack, 20, 90);
      if (near > 0) for (let i = 0; i < 6; i++) if ((i + Math.floor(t * 12)) % 2) dot(g, 0, i * 25, PAL.rose, 1 + near * 5, 14);
    }
    const now = talk.now();
    if (now) {
      const self = { x: d.body.x - cam.at.x, y: d.body.y - cam.at.y };
      if (now.who === "d33") drawSpeech(g, now.s, self.x, self.y - 9, "d33");
      else drawOther(g, now.s, { x: HALT + 22 - cam.at.x, y: 64 - cam.at.y }, { x: self.x, y: 999 }, "city");
    }
    if (fall > 0) fade(g, STAGE_W, STAGE_H, span(fall, 0.5, 1.3));
    retake.draw(g);
  }
  return { step, draw, flies: true, song: () => (phase === "look" ? "ciudad" : phase === "halt" ? "ciudad~" : "gigante"), ending: () => (fall > 2 ? [T.end1, T.end2] : null) };
}
