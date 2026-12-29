import { ease, fade, span, type G } from "@/game/cutKit";
import { dot } from "@/game/decor/kit";
import type { Light } from "@/game/lighting";
import { createBeats, type Beat } from "@/game/memories/beats";
import { FLOOR, GATE, MAP_H, MAP_W, PODS, SOLIDS, drawGate, drawPlant } from "@/game/memories/factory/plant";
import { drawFoundry } from "@/game/memories/factory/hall";
import { createWatch } from "@/game/memories/factory/watch";
import { drawOther } from "@/game/memories/flight/bubble";
import { createCamera } from "@/game/memories/flight/camera";
import { aimOf, createFlyer, steerTo } from "@/game/memories/flight/flyer";
import { drawGoal } from "@/game/memories/flight/goal";
import { createRetake } from "@/game/memories/flight/retake";
import { STAGE_H, STAGE_W, createTalk, drawSpeech, type Hand, type Host, type Play } from "@/game/memories/kit";
import { MEMORY_TEXTS, MEMORY_WORDS } from "@/game/memories/texts";
import { drawUnitPod } from "@/game/memories/war/unitPod";
import { PAL } from "@/game/palette";

/** Memoria 7. A oscuras no lo ven, pero tampoco ve; para contar una cápsula hay que alumbrarla. */

type Who = "d33" | "bot";
const LAST = PODS.length - 1;
/** Cuánto hay que alumbrarla. */
const READ = 0.45;

export function createFactory(host: Host): Play {
  const T = MEMORY_TEXTS.factory;
  const { audio } = host;
  // la puerta se abre moviendo su propio sólido: uno nuevo por partida
  const gate = { ...GATE };
  const solids = SOLIDS.map((s) => (s === GATE ? gate : s));
  const d = createFlyer({ x: 62, y: 40, solids, bounds: { x: 0, y: 18, w: MAP_W, h: MAP_H } });
  const cam = createCamera(MAP_W, MAP_H);
  cam.jump(d.body.x, d.body.y);
  const watch = createWatch();
  const talk = createTalk<Who>(audio);
  const beats = createBeats(talk.quiet);
  const retake = createRetake(audio);

  let t = 0;
  let light = true;
  let glow = 1;
  const seen = PODS.map(() => false);
  let count = 0;
  let reading = 0;
  let spot = { x: 62, y: 60 };
  let open = 0;
  let opening = false;
  let found = false;
  let warm = 0;
  let siren = 0;
  let over = false;
  const say = (who: Who, text: string, more: Partial<Beat> = {}): Beat => ({ run: () => talk.say(who, text), ...more });
  beats.start([{ wait: 0.8, ...say("d33", T.down) }, say("d33", T.pods)]);

  function last() {
    found = true;
    light = true;
    beats.start([
      say("d33", T.ten), { wait: 0.5, run: () => { warm = 0.01; audio.wake(); }, until: () => warm > 0.95 }, say("d33", T.lit), say("d33", T.alone),
      { wait: 0.5, run: () => { siren = 0.01; audio.siren(); talk.say("bot", T.alarm); } },
      say("d33", T.mine), { wait: 1, run: () => void (over = true) },
    ]);
  }

  function read(dt: number) {
    const i = PODS.findIndex((p, k) => !seen[k] && Math.abs(p.x - d.body.x) < 30 && Math.abs(p.y - 16 - d.body.y) < 30);
    reading = i >= 0 && light ? reading + dt : 0;
    if (i < 0 || reading < READ) return;
    reading = 0;
    if (i === LAST) return last();
    seen[i] = true;
    count++;
    spot = { x: PODS[i].x, y: PODS[i].y - 20 };
    audio.collect(count);
    talk.say("d33", T[`n${count}`]);
    if (count < LAST) return;
    opening = true;
    audio.gate();
    beats.start([{ wait: 1.2, ...say("d33", T.gate) }]);
  }

  function step(h: Hand, dt: number) {
    if (retake.step(dt)) return;
    t += dt;
    // acá el salto prende y apaga: los globos se van solos
    talk.step(dt, !!h.tap);
    beats.step(dt);
    if (!found && (h.pressed("dash") || h.pressed("jump"))) {
      light = !light;
      if (light) audio.pulse();
      else audio.switch();
    }
    glow += ((light ? 1 : 0) - glow) * (1 - Math.exp(-9 * dt));
    if (opening && open < 1) {
      open = Math.min(1, open + dt * 0.8);
      gate.h = GATE.h * (1 - open);
    }
    if (warm) warm = Math.min(1, warm + dt * 0.5);
    if (siren) siren += dt;
    const hit = d.step(found ? steerTo(d.body, PODS[LAST].x - 27, FLOOR - 26) : aimOf(h), dt);
    if (hit.self > 50) audio.knock();
    cam.follow(d.body.x + d.body.vx * 0.3, d.body.y, dt);
    if (found) return;
    read(dt);
    const was = watch.alert();
    if (was === 0 && watch.step(d.body, light, dt) > 0) audio.notice();
    else if (was > 0) watch.step(d.body, light, dt);
    if (watch.alert() < 1) return;
    audio.siren();
    retake.start(() => {
      Object.assign(d.body, { ...spot, vx: 0, vy: 0 });
      watch.calm();
      light = false;
      glow = 0;
      cam.jump(spot.x, spot.y);
    });
  }

  function world(g: G) {
    drawPlant(g);
    drawGate(g, open);
    PODS.forEach((p, i) => {
      const ten = i === LAST;
      drawUnitPod(g, p.x, p.y, t, { power: ten ? 0.25 + warm * 0.75 : seen[i] ? 0.08 : 0, open: 0, inside: ten ? "ten" : i % 4 === 3 ? "none" : "dead", shaking: ten && warm > 0.3 && warm < 0.7 });
    });
    watch.draw(g, t);
    d.draw(g, t, { light: 0.12 + glow * 0.78, ...(found && { lookX: 1, lookY: 0.3, eye: warm > 0.5 && !siren ? "happy" as const : "open" as const }) });
  }

  function draw(g: G) {
    const ten = PODS[LAST];
    const lights: Light[] = [{ x: d.body.x, y: d.body.y, r: 15 + glow * 58, a: 0.5 + glow * 0.4, tint: "spark" }, ...watch.lights(), { x: 62, y: 20, r: 46, a: 0.5, tint: "spark" }, { x: ten.x, y: ten.y - 13, r: 20 + warm * 60 + Math.sin(t * 2) * 3, a: 0.5 + warm * 0.45, tint: "ember" }];
    cam.draw(g, { far: drawFoundry, world, lights, ambient: 0.35 });
    g.save();
    g.translate(-Math.round(cam.at.x), -Math.round(cam.at.y));
    watch.drawCones(g, cam.at.x, cam.at.x + STAGE_W);
    g.restore();
    if (!found && !beats.busy()) {
      // la más cercana de las que faltan contar
      const left = PODS.filter((_, i) => !seen[i] && (i !== LAST || count === LAST));
      const p = left.reduce((a, b) => (Math.hypot(a.x - d.body.x, a.y - d.body.y) < Math.hypot(b.x - d.body.x, b.y - d.body.y) ? a : b));
      drawGoal(g, { x: p.x, y: p.y - 42 }, cam.at, t);
    }
    dot(g, STAGE_W - 65, 3, PAL.void, 61, 9);
    for (let i = 0; i < PODS.length; i++) dot(g, STAGE_W - 63 + i * 6, 5, i < count + (found ? 1 : 0) ? (i === LAST ? PAL.emberHot : PAL.stoneEdge) : PAL.stoneDark, 4, 5);
    const a = watch.alert();
    if (a > 0 && !found) {
      const [x, y] = [Math.round(d.body.x - cam.at.x), Math.round(d.body.y - cam.at.y) - 13];
      dot(g, x - 9, y, PAL.void, 19, 4);
      dot(g, x - 8, y + 1, a > 0.6 && Math.floor(t * 12) % 2 ? PAL.bone : PAL.rose, 17 * a, 2);
    }
    if (siren) {
      g.globalAlpha = 0.16 + 0.14 * Math.sin(siren * 7);
      dot(g, 0, 0, PAL.rose, STAGE_W, STAGE_H);
      g.globalAlpha = 1;
    }
    const now = talk.now();
    if (now) {
      const self = { x: d.body.x - cam.at.x, y: d.body.y - cam.at.y };
      if (now.who === "d33") drawSpeech(g, now.s, self.x, self.y - (a > 0 ? 16 : 9), "d33");
      else drawOther(g, now.s, { x: 60, y: 40 }, { x: self.x, y: 999 }, "city");
    }
    if (siren > 5) fade(g, STAGE_W, STAGE_H, ease(span(siren, 5, 7)) * 0.4);
    retake.draw(g);
  }
  return { step, draw, flies: true, button: MEMORY_WORDS.light, song: () => (warm > 0 && !siren ? "vecinos~" : "capsulas"), ending: () => (over ? [T.end1, T.end2] : null) };
}
