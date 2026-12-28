import { ease, mix, span, type G } from "@/game/cutKit";
import { dot } from "@/game/decor/kit";
import type { Light } from "@/game/lighting";
import { createBeats, type Beat } from "@/game/memories/beats";
import { createCamera } from "@/game/memories/flight/camera";
import { aimOf, createFlyer, type Load } from "@/game/memories/flight/flyer";
import { STAGE_H, STAGE_W, acts, createTalk, drawPerson, drawSpeech, person, type Hand, type Host, type Person, type Play } from "@/game/memories/kit";
import { BLOCK_LIGHTS, MAP_H, MAP_W, SOLIDS, drawBlock, drawRails } from "@/game/memories/parcels/block";
import { CARGO, type CargoKind } from "@/game/memories/parcels/cargo";
import { drawShipyard } from "@/game/memories/parcels/shipyard";
import { createStreet } from "@/game/memories/parcels/street";
import { MEMORY_TEXTS } from "@/game/memories/texts";
import { PAL } from "@/game/palette";

/** Memoria 1. D33 reparte cinco paquetes. Cada vecino le da el que sigue, y atrás crece la primera ciudad aérea. */

/** `x` es donde se apoya el paquete, `y` el piso y `who` dónde está parado el vecino. */
type Stop = { x: number; y: number; who: number; dir: 1 | -1; p: Person; /** Lo que da para el siguiente. */ gives?: CargoKind; thanks: string[] };
type Who = "d33" | number;
/** Qué tan cerca del punto vale, y cuánto tiene que quedarse quieto. */
const NEAR = 15;
const REST = 0.45;

export function createParcels(host: Host): Play {
  const T = MEMORY_TEXTS.parcels;
  const { audio } = host;
  const stops: Stop[] = [
    { x: 78, y: 310, who: 58, dir: 1, p: person("man", { hair: PAL.void, coat: PAL.kiosk, x: PAL.gold, low: PAL.stoneDark }), gives: "box", thanks: [T.start] },
    { x: 228, y: 318, who: 246, dir: -1, p: person("old", { hair: PAL.ash, coat: PAL.petalDark, x: PAL.cream, low: PAL.stoneDark }), gives: "plant", thanks: [T.box, T.plant] },
    { x: 522, y: 118, who: 542, dir: -1, p: person("woman", { hair: PAL.rust, coat: PAL.barkLight, x: PAL.cream, low: PAL.woodDark }), gives: "radio", thanks: [T.roof, T.radio] },
    { x: 396, y: 350, who: 380, dir: 1, p: person("man", { hair: PAL.woodDark, coat: PAL.brickLight, x: PAL.cream, low: PAL.stoneDark, skin: PAL.wood }), gives: "cake", thanks: [T.works, T.cake] },
    { x: 697, y: 322, who: 714, dir: -1, p: person("woman", { hair: PAL.void, coat: PAL.paint, x: PAL.gold, low: PAL.cobble }), gives: "gift", thanks: [T.party, T.gift] },
    { x: 308, y: 196, who: 326, dir: -1, p: person("kid", { hair: PAL.woodDark, coat: PAL.gold, low: PAL.paint, x: PAL.emberHot }), thanks: [] },
  ];
  const d = createFlyer({ x: 100, y: 270, solids: SOLIDS, bounds: { x: 0, y: 20, w: MAP_W, h: MAP_H } });
  const cam = createCamera(MAP_W, MAP_H);
  cam.jump(d.body.x, d.body.y);
  const street = createStreet(audio);
  const talk = createTalk<Who>(audio);
  const beats = createBeats(talk.quiet);

  let t = 0;
  /** A cuál va, y qué paquete está esperando que lo agarre. */
  let to = 0;
  let waiting: { kind: CargoKind; x: number; y: number; age: number } | null = null;
  let kind: CargoKind = "box";
  /** Los ya entregados, que quedan donde los dejó. */
  const left: { kind: CargoKind; x: number; y: number }[] = [];
  let rest = 0;
  let shakes = 0;
  let quietFor = 0;
  let built = 0.12;
  /** Segundos del final, mirando la obra; -1 si todavía no. */
  let look = -1;
  let over = false;

  const say = (who: Who, text: string): Beat => ({ run: () => talk.say(who, text) });
  const offer = (): Beat => ({ wait: 0.1, run: () => {
    const s = stops[to];
    waiting = { kind: s.gives!, x: s.x, y: s.y, age: 0 };
    to++;
    audio.confirm();
  }, until: () => true });
  beats.start([{ wait: 0.7, ...say(0, T.start) }, offer()]);

  function grab(dt: number) {
    if (!waiting) return;
    waiting.age += dt;
    const C = CARGO[waiting.kind];
    const far = Math.hypot(waiting.x - d.body.x, waiting.y - C.h - d.body.y - 5);
    if (waiting.age < 0.5 || far > C.len + 9) return;
    const load: Load = { x: waiting.x, y: waiting.y - C.h / 2, vx: 0, vy: 0, w: C.w, h: C.h, len: C.len, mass: C.mass, resting: true };
    d.attach(load);
    kind = waiting.kind;
    waiting = null;
    shakes = 0;
    audio.clink(0.8);
  }

  function deliver(dt: number) {
    const load = d.load();
    const s = stops[to];
    if (!load || beats.busy()) return;
    const there = load.resting && Math.abs(load.x - s.x) < NEAR && Math.abs(load.y + load.h / 2 - s.y) < 2 && Math.abs(load.vx) < 14;
    rest = there ? rest + dt : 0;
    if (rest < REST) return;
    rest = 0;
    d.release();
    left.push({ kind, x: load.x, y: s.y });
    audio.collect(to);
    const at = to;
    const lines = at === 4 && shakes > 2 ? [T.bent, T.gift] : s.thanks;
    const count = say("d33", T[`n${at}`]);
    if (s.gives) return beats.start([count, say(at, lines[0]), say(at, lines[1]), offer()]);
    beats.start([
      count, say(at, T.home), say("d33", T.five), say(at, T.wait),
      { wait: 0.4, run: () => void (look = 0), until: () => look > 4 }, say(at, T.ask), say("d33", T.all), { wait: 1.6, run: () => void (over = true) },
    ]);
  }

  function step(h: Hand, dt: number) {
    t += dt;
    talk.step(dt, acts(h));
    beats.step(dt);
    street.step(d, dt);
    let aim = aimOf(h);
    if (to === 5 && !d.load() && !waiting) {
      // ya está en casa: se queda al lado de ella
      const [dx, dy] = [292 - d.body.x, 172 - d.body.y];
      aim = { x: Math.max(-0.5, Math.min(0.5, dx / 30 - d.body.vx / 90)), y: Math.max(-0.5, Math.min(0.5, dy / 30 - d.body.vy / 90)) };
    }
    const hit = d.step(aim, dt);
    quietFor -= dt;
    if (quietFor <= 0 && hit.self > 45) { audio.knock(); quietFor = 0.25; }
    else if (quietFor <= 0 && hit.load > 55) { audio.land(hit.load > 110); quietFor = 0.25; }
    if (hit.load > 95) shakes++;
    grab(dt);
    deliver(dt);
    built += (0.12 + to * 0.13 + (look >= 0 ? 0.23 : 0) - built) * (1 - Math.exp(-0.7 * dt));
    if (look >= 0) {
      look += dt;
      cam.follow(318, 152, dt, 0.9);
    } else cam.follow(d.body.x + d.body.vx * 0.35, d.body.y + d.body.vy * 0.25 + (d.load() ? 14 : 4), dt);
  }

  /** Dónde hay que ir ahora: a dejar el que lleva o a buscar el que espera. */
  const goal = () => (waiting ? { x: waiting.x, y: waiting.y - 18 } : d.load() && !beats.busy() ? { x: stops[to].x, y: stops[to].y - 22 } : null);

  function drawGoal(g: G) {
    const p = goal();
    if (!p) return;
    const hop = Math.round(Math.abs(Math.sin(t * 4)) * 3);
    const [x, y] = [p.x - cam.at.x, p.y - cam.at.y - hop];
    if (x > 6 && x < STAGE_W - 6 && y > 6 && y < STAGE_H - 4) {
      for (let i = 0; i < 4; i++) dot(g, x - 3 + i, y + i, PAL.gold, 7 - i * 2, 1);
      return;
    }
    // afuera de la pantalla: una flecha en el borde, para el lado que es
    const [cx, cy] = [STAGE_W / 2, STAGE_H / 2];
    const a = Math.atan2(y - cy, x - cx);
    const k = Math.min((cx - 9) / Math.abs(Math.cos(a) || 0.001), (cy - 9) / Math.abs(Math.sin(a) || 0.001));
    const [ex, ey] = [cx + Math.cos(a) * k, cy + Math.sin(a) * k];
    for (let i = 0; i < 7; i++) for (let j = -i / 2; j <= i / 2; j++) dot(g, ex - Math.cos(a) * i - Math.sin(a) * j, ey - Math.sin(a) * i + Math.cos(a) * j, i ? PAL.gold : PAL.emberHot);
  }

  function world(g: G) {
    drawBlock(g);
    stops.forEach((s, i) => {
      // el que espera su paquete saluda
      const hail = i === to && !waiting && Math.sin(t * 7) > 0.3 && !beats.busy();
      drawPerson(g, s.p, s.who, s.y - (hail ? 1 : 0), s.dir, t);
      if (hail) dot(g, s.who + s.dir * 5, s.y - s.p.stand.h + 2, PAL.woodLight, 2, 4);
    });
    const boxed = (k: CargoKind, x: number, y: number, lean = 0) => {
      g.save();
      g.translate(Math.round(x), Math.round(y));
      CARGO[k].draw(g, lean);
      g.restore();
    };
    left.forEach((l) => boxed(l.kind, l.x, l.y));
    if (waiting) boxed(waiting.kind, waiting.x, waiting.y - 4 * (1 - ease(span(waiting.age, 0, 0.3))));
    const spot = d.load() && stops[to];
    if (spot) for (const s of [-1, 1]) dot(g, spot.x + s * (NEAR - 2) - 1, spot.y - 2, Math.sin(t * 6) > 0 ? PAL.emberHot : PAL.goldDark, 3, 2);
    street.draw(g);
    const load = d.load();
    if (load) boxed(kind, load.x, load.y + load.h / 2, d.lean());
    const glad = look >= 0 || talk.now()?.who === "d33";
    d.draw(g, t, { ...(glad && { eye: "happy" as const }), ...(look >= 0 && { lookX: 0.4, lookY: -1 }) });
    drawRails(g);
  }

  function draw(g: G) {
    const p = goal();
    const lights: Light[] = [...BLOCK_LIGHTS, ...street.lights(), { x: d.body.x, y: d.body.y, r: 26, a: 0.7, tint: "spark" }];
    if (p) lights.push({ x: p.x, y: p.y + 12, r: 34, a: 0.6 + Math.sin(t * 6) * 0.2, tint: "gold" });
    cam.draw(g, { far: (q, x, y) => drawShipyard(q, x, y, built, t), world, lights, ambient: mix(0.82, 0.9, span(look, 0, 3)) });
    drawGoal(g);
    // los que ya entregó, contados como cuenta él
    dot(g, STAGE_W - 47, 3, PAL.void, 43, 11);
    for (let i = 0; i < 5; i++) {
      dot(g, STAGE_W - 45 + i * 8, 5, PAL.void, 7, 7);
      dot(g, STAGE_W - 44 + i * 8, 6, i < left.length ? PAL.gold : PAL.stoneDark, 5, 5);
      if (i < left.length) dot(g, STAGE_W - 42 + i * 8, 6, PAL.emberHot, 1, 5);
    }
    const now = talk.now();
    if (!now) return;
    if (now.who === "d33") return drawSpeech(g, now.s, d.body.x - cam.at.x, d.body.y - cam.at.y - 9, "d33");
    const s = stops[now.who];
    const [x, y] = [s.who - cam.at.x, s.y - s.p.stand.h - cam.at.y - 2];
    // si él está donde iría el globo, el globo se corre más arriba
    const [dx, dy] = [d.body.x - cam.at.x - x, d.body.y - cam.at.y - y];
    const top = dy > -42 && dy < 6 && Math.abs(dx) < 72 && y + dy > 42 ? y + dy - 9 : y;
    drawSpeech(g, now.s, x, Math.max(24, Math.min(STAGE_H - 8, top)));
  }

  return { step, draw, flies: true, ending: () => (over ? [T.end1, T.end2] : null) };
}
