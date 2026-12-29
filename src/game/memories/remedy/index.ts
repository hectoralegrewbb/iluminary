import { mix, span, type G } from "@/game/cutKit";
import { dot, rand } from "@/game/decor/kit";
import type { Light } from "@/game/lighting";
import { createBeats, type Beat } from "@/game/memories/beats";
import { drawOther } from "@/game/memories/flight/bubble";
import { createCamera } from "@/game/memories/flight/camera";
import { carry, drawCargo } from "@/game/memories/flight/carry";
import { aimOf, createFlyer, steerTo } from "@/game/memories/flight/flyer";
import { drawGoal } from "@/game/memories/flight/goal";
import { createRetake } from "@/game/memories/flight/retake";
import { acts, createTalk, drawPerson, drawSpeech, type Hand, type Host, type Play } from "@/game/memories/kit";
import { createCrowd } from "@/game/memories/remedy/crowd";
import { GROUND, HOME, LAMPS, MAP_H, MAP_W, SHOP, SOLIDS, STREET_LIGHTS, drawBed, drawCross, drawFarSky, drawShutter, drawStreet } from "@/game/memories/remedy/street";
import { PEOPLE } from "@/game/memories/town/people";
import { MEMORY_TEXTS } from "@/game/memories/texts";
import { PAL } from "@/game/palette";

/** Memoria 3. Contrarreloj por una avenida llena de gente apurada, hasta la farmacia. */

type Who = "d33" | "bed" | "shop" | number;
/** Desde dónde se retoma, y cuántos segundos quedaban ahí. */
const MARKS = [{ x: 96, left: 46 }, { x: 860, left: 34 }, { x: 1610, left: 20 }];
const TOTAL = MARKS[0].left;

export function createRemedy(host: Host): Play {
  const T = MEMORY_TEXTS.remedy;
  const { audio } = host;
  /** Los que esperan en la fila, debajo de una lámpara. */
  const queue = [[372, T.f1], [604, T.f2], [980, T.f4], [1270, T.f3], [1660, T.f5]].map(([x, text], i) => ({ x: x as number, text: text as string, looks: [0, 1, 2, 3].map((k) => PEOPLE.anyone(i * 4 + k)), said: false }));
  const keeper = PEOPLE.granny();
  const d = createFlyer({ x: 96, y: 160, solids: SOLIDS, bounds: { x: 0, y: 44, w: MAP_W, h: MAP_H } });
  const cam = createCamera(MAP_W, MAP_H);
  cam.jump(d.body.x, d.body.y);
  const crowd = createCrowd(audio, { w: MAP_W, ground: GROUND, count: 62, robots: 12 });
  const talk = createTalk<Who>(audio);
  const beats = createBeats(talk.quiet);
  const retake = createRetake(audio);

  let t = 0;
  let left = TOTAL;
  let running = false;
  let mark = 0;
  /** Segundos desde el estruendo; -1 si todavía no. */
  let boom = -1;
  let arrived = false;
  let boxed = false;
  let over = false;
  const say = (who: Who, text: string, more: Partial<Beat> = {}): Beat => ({ run: () => talk.say(who, text), ...more });
  beats.start([{ wait: 0.8, ...say("bed", T.cough) }, say("bed", T.ask), say("d33", T.promise), { run: () => void (running = true), until: () => true }]);

  function arrive() {
    arrived = true;
    running = false;
    beats.start([
      say("shop", T.closing), say("shop", T.left),
      { run: () => { carry(d, "remedy"); boxed = true; audio.collect(4); talk.say("d33", T.nolight); } },
      say("shop", T.stay),
      { wait: 0.7, run: () => { boom = 0; audio.blast(false); }, until: () => boom > 1.3 },
      { run: () => { audio.siren(); talk.say("shop", T.rumble); } },
      say("d33", T.go), { wait: 0.8, run: () => void (over = true) },
    ]);
  }

  function step(h: Hand, dt: number) {
    if (retake.step(dt)) return;
    t += dt;
    talk.step(dt, acts(h));
    beats.step(dt);
    if (boom >= 0) {
      const was = boom;
      boom += dt;
      if (Math.floor(was * 0.9) !== Math.floor(boom * 0.9)) audio.blast(false);
    }
    const aim = running ? aimOf(h) : arrived ? steerTo(d.body, SHOP - 24, GROUND - 40) : { x: 0, y: 0 };
    const hit = d.step(aim, dt);
    if (hit.self > 45) audio.knock();
    if (!arrived) crowd.step(d.body, dt);
    cam.follow(d.body.x + 26 + d.body.vx * 0.4, d.body.y, dt);
    if (!running) return;
    left -= dt;
    if (mark < 2 && d.body.x > MARKS[mark + 1].x) mark++;
    for (const q of queue) if (!q.said && talk.quiet() && Math.abs(q.x - d.body.x) < 60) {
      q.said = true;
      talk.say(queue.indexOf(q), q.text);
    }
    if (d.body.x > SHOP - 72) return arrive();
    if (left <= 0) retake.start(() => {
      left = MARKS[mark].left;
      Object.assign(d.body, { x: MARKS[mark].x, y: 160, vx: 0, vy: 0 });
      cam.jump(d.body.x, d.body.y);
    });
  }

  /** Los faroles de la calle se van cortando a medida que pasa el tiempo. */
  const lampOn = (i: number) => boom < 0.4 && left / TOTAL > rand(i * 9 + 2) * 0.8 - 0.05;

  function world(g: G) {
    drawStreet(g);
    drawBed(g, t, talk.now()?.who === "bed");
    LAMPS.forEach((x, i) => {
      dot(g, x, GROUND - 44, PAL.metalDark, 2, 44);
      dot(g, x - 5, GROUND - 45, PAL.metal, 12, 2);
      dot(g, x - 4, GROUND - 43, lampOn(i) ? PAL.emberHot : PAL.stoneDark, 10, 2);
    });
    drawPerson(g, keeper, SHOP + 14, GROUND - 6, -1, t);
    dot(g, SHOP - 14, GROUND - 13, PAL.woodDark, 56, 13);
    dot(g, SHOP - 14, GROUND - 13, PAL.wood, 56, 2);
    drawShutter(g, arrived ? 0.35 : 0.9 * (1 - left / TOTAL));
    drawCross(g, t);
    for (const q of queue) q.looks.forEach((p, k) => drawPerson(g, p, q.x + 12 + k * 11, GROUND, -1, t));
    crowd.draw(g, cam.at.x, cam.at.x + 256);
    const load = d.load();
    if (load) drawCargo(g, "remedy", load.x, load.y + load.h / 2, d.lean());
    d.draw(g, t, { ...(boom > 0.3 && { eye: "wide" as const, lookX: -1 }) });
  }

  function draw(g: G) {
    const flash = boom >= 0 ? Math.max(0, 1 - (boom % 1.1) * 3) : 0;
    const lights: Light[] = [...(boom < 0.4 ? STREET_LIGHTS : STREET_LIGHTS.filter((l) => l.tint === "spark")), { x: d.body.x, y: d.body.y, r: 46, a: 0.85, tint: "spark" }];
    LAMPS.forEach((x, i) => { if (lampOn(i)) lights.push({ x, y: GROUND - 34, r: 58, a: 0.75, tint: "ember" }); });
    queue.forEach((q) => { if (boom < 0.4) lights.push({ x: q.x, y: GROUND - 40, r: 44, a: 0.8, tint: "gold" }); });
    const shake = flash > 0 ? Math.round(Math.sin(t * 50) * flash * 2) : 0;
    g.save();
    g.translate(0, shake);
    cam.draw(g, {
      far: (q, x) => {
        drawFarSky(q, x, t);
        if (flash > 0) { q.globalAlpha = flash * 0.7; dot(q, 0, 40, PAL.ember, 256, 120); q.globalAlpha = 1; }
      },
      world, lights, ambient: mix(0.3, 0.5, span(left / TOTAL, 0, 1)) * (boom > 0.4 ? 0.6 : 1) + flash * 0.3,
    });
    g.restore();
    if (running) {
      drawGoal(g, { x: SHOP - 6, y: 150 }, cam.at, t);
      // la persiana, en chiquito: cuánto falta para que cierren
      const k = 1 - left / TOTAL;
      const hurry = left < 10 && Math.floor(t * 6) % 2;
      dot(g, 5, 5, PAL.void, 22, 20);
      dot(g, 6, 6, hurry ? PAL.ember : PAL.gold, 20, 18);
      for (let j = 0; j < Math.round(18 * k); j++) dot(g, 6, 6 + j, j % 3 === 2 ? PAL.metalDark : PAL.metal, 20, 1);
    }
    const now = talk.now();
    if (now) {
      const self = { x: d.body.x - cam.at.x, y: d.body.y - cam.at.y };
      if (now.who === "d33") drawSpeech(g, now.s, self.x, self.y - 9, "d33");
      else {
        const at = now.who === "bed" ? { x: HOME.x + 14, y: HOME.y - 4 } : now.who === "shop" ? { x: SHOP + 14, y: GROUND - 28 } : { x: queue[now.who].x + 12, y: GROUND - 21 };
        drawOther(g, now.s, { x: at.x - cam.at.x, y: at.y - cam.at.y }, self);
      }
    }
    retake.draw(g);
  }
  return { step, draw, flies: true, song: () => (boom >= 0 ? "silencio" : "semaforo"), ending: () => (over && boxed ? [T.end1, T.end2] : null) };
}
