import { drawFolk } from "@/game/cast/folkArt";
import { type G } from "@/game/cutKit";
import { box, type Metal } from "@/game/decor/forge";
import { dot } from "@/game/decor/kit";
import { drawText, drawTextCentered, textWidth } from "@/game/font";
import { SKINS } from "@/game/hero/skins";
import { bodyOf } from "@/game/sprites";
import type { Light } from "@/game/lighting";
import { createBeats, type Beat } from "@/game/memories/beats";
import { MUM, STAGE_W, acts, button, createTalk, drawButton, drawPerson, drawSpeech, goTo, type Hand, type Host, type Play } from "@/game/memories/kit";
import { createSet, type SetSpec } from "@/game/memories/set";
import { MEMORY_TEXTS } from "@/game/memories/texts";
import { PAL } from "@/game/palette";
import type { SpriteBank } from "@/game/sprites";
import { put } from "@/game/texts/words";
import { inRect } from "@/game/ui";

/**
 * Unidad 10. La mamá del cuarto B arma lámparas b10s en la nave, hasta que Alba cambia el pedido por máquinas
 * de guerra y dice por qué. A la última b10s le falta el núcleo, y le pone lo único que le quedó de la valija:
 * la luz de noche de su hija. De ahí sale la luz de b10s, y lo que su chapa quiere decir.
 */

const T = MEMORY_TEXTS.unit;
const FLOOR = 120;
const BELT = FLOOR - 14;
const SPOT = 128;
const MUM_X = 104;
/** Está del otro lado de la cinta, así que se la ve de la cintura para arriba. */
const MUM_Y = BELT + 4;
const KEYS = ["left", "up", "right"] as const;
/** Cabeza, brazo y patas: qué pieza pide cada unidad, en orden. */
const ORDERS: Record<number, number[]> = { 1: [1, 0, 2], 4: [2, 1, 0, 1], 9: [0, 2, 1, 0, 2] };
const RUN = [1, 4, 9];

const LINE: SetSpec = {
  look: { theme: "city", backdrop: "factory", seed: 36 },
  draw: (p) => {
    p.ground(0, 31, 15);
    p.fill(0, 0, 31, 0);
    p.on("screens", 2, 15);
    p.on("rack", 29, 15);
  },
};

export function createUnit({ audio, touch }: Host): Play {
  const set = createSet(LINE);
  const talk = createTalk<"mum" | "voice" | "unit">(audio);
  const beats = createBeats(talk.quiet);
  const mum = MUM();
  const body = bodyOf(SKINS[0]);
  let t = 0;
  let round = 0;
  let unit = RUN[0];
  let ux = -14;
  let to = SPOT;
  let made = 0;
  let badge = 0;
  let phase: "make" | "ten" | "scan" | "gone" = "make";
  let ask: "" | "no" | "lamp" | "b" | "ten" | "s" = "";
  let label = "";
  /** La luz de noche: en la mano, y ya puesta. */
  let hand0 = false;
  let lit = 0;
  let litTo = 0;
  let eye: "closed" | "front" | "up" | "happy" = "closed";
  /** El haz que controla: dónde va, y cuánto le queda a la mano encima. */
  let beam = -1;
  let covered = 0;
  let caught = 0;
  let clean = 0;
  /** Alba ya dijo la cuenta: la luz del taller cambia. */
  let sentence = 0;
  let sentenceTo = 0;
  let end: string[] | null = null;

  const pads = () => KEYS.map((_, i) => ({ x: 86 + i * 30, y: 125, w: 26, h: 22 }));
  const travel = (x: number): Beat => ({ run: () => (to = x), until: () => ux === to });
  const button0 = () => button(ask === "no" ? T.no : ask === "lamp" ? T.put : T.tag, STAGE_W / 2, 130, 96);
  const wait = (what: typeof ask): Beat => ({ run: () => (ask = what), until: () => ask === "" });

  beats.start([travel(SPOT)]);

  function place(i: number) {
    const order = ORDERS[unit];
    if (order[made] !== i) return audio.slip();
    made++;
    audio.clang(0.4);
    if (made < order.length) return;
    badge = 1.4;
    audio.confirm();
    round++;
    beats.start([
      { until: (s) => s > 0.7 }, travel(STAGE_W + 16),
      ...(round < RUN.length ? [{ run: () => { audio.low(); talk.say("voice", round === 1 ? T.order1 : T.order2); } }] : peace()),
      { run: () => { ux = -14; made = 0; unit = RUN[round] ?? 10; if (unit === 10) phase = "ten"; } },
      travel(SPOT), ...(round < RUN.length ? [] : tenth()),
    ]);
  }

  /** El momento en que se decide todo. No levanta la voz. */
  const peace = (): Beat[] => [
    { wait: 0.6, run: () => { sentenceTo = 1; audio.low(); }, until: (s) => s > 1.6 },
    { run: () => talk.say("voice", T.peace1) },
    { wait: 0.5, run: () => { audio.stomp(0.3); talk.say("voice", T.peace2); } },
    { until: (s) => s > 2.2 },
    { run: () => (sentenceTo = 0.35), until: (s) => s > 0.8 },
  ];
  const tenth = (): Beat[] => [
    { wait: 0.6, run: () => { audio.low(); talk.say("voice", T.core); } },
    { until: (s) => s > 0.8 }, wait("no"),
    { run: () => talk.say("mum", T.no) },
    { wait: 0.4, run: () => (hand0 = true), until: (s) => s > 1 },
    { run: () => talk.say("mum", T.lamp) },
    { wait: 0.3, run: () => talk.say("mum", T.safe) }, wait("lamp"),
    { run: () => { hand0 = false; litTo = 1; audio.wake(); }, until: (s) => s > 1.6 },
    { run: () => (eye = "front"), until: (s) => s > 1.2 },
    { run: () => { eye = "up"; talk.say("mum", T.wake); } },
    { until: (s) => s > 0.6 }, wait("b"),
    { run: () => { label = "B"; audio.punch(); talk.say("mum", T.b); } }, wait("ten"),
    { run: () => { label = "B10"; audio.punch(); talk.say("mum", T.ten); } }, wait("s"),
    { run: () => { label = "B10S"; audio.punch(); talk.say("mum", T.s); } },
    { until: (s) => s > 1 },
    { run: () => { audio.siren(); talk.say("voice", T.scan); } },
    { run: () => { phase = "scan"; label = ""; beam = -20; } },
  ];
  const leave = (): Beat[] => [
    { run: () => talk.say("voice", T.pass) },
    { wait: 0.8, run: () => { eye = "up"; talk.say("mum", T.bye1); } },
    { wait: 0.2, run: () => talk.say("mum", T.bye2) },
    { wait: 0.6, run: () => (eye = "happy"), until: (s) => s > 1.2 },
    { run: () => { phase = "gone"; to = STAGE_W + 30; }, until: () => ux === to },
    { until: (s) => s > 2.6 },
    { run: () => (end = [T.end1, T.end2]) },
  ];

  function stepScan(hand: Hand, dt: number) {
    covered = Math.max(0, covered - dt);
    caught = Math.max(0, caught - dt);
    if (acts(hand) && !covered) {
      covered = 1.05;
      audio.rustle();
    }
    beam += (74 + clean * 14) * dt;
    if (!caught && Math.abs(beam - ux) < 9 && !covered) {
      // lo ve, no entiende, y vuelve a pasar
      caught = 2;
      beam = -60;
      audio.zap(0.6);
      talk.say("voice", T.again);
      return;
    }
    if (beam < STAGE_W + 20) return;
    clean++;
    beam = -50;
    if (clean < 3) return;
    beam = -1;
    covered = 0;
    phase = "ten";
    beats.start(leave());
  }

  function step(hand: Hand, dt: number) {
    t += dt;
    badge = Math.max(0, badge - dt);
    talk.step(dt, acts(hand) && phase !== "make" && phase !== "scan");
    ux = goTo(ux, to, dt * (phase === "gone" ? 26 : 88 + round * 22));
    lit = goTo(lit, litTo, dt * 0.7);
    sentence = goTo(sentence, sentenceTo, dt * 0.8);
    if (ask) {
      if (acts(hand) && talk.quiet()) ask = "";
      return;
    }
    if (beats.busy()) return beats.step(dt);
    if (phase === "scan") return stepScan(hand, dt);
    if (phase !== "make") return;
    KEYS.forEach((k, i) => hand.pressed(k) && place(i));
    const pad = hand.tap ? pads().findIndex((r) => inRect(hand.tap!, r)) : -1;
    if (pad >= 0) place(pad);
  }

  // ---------- dibujo ----------

  const GLASS: Metal = [PAL.metalLight, PAL.metal, PAL.metalDark];
  function drawPart(g: G, i: number, x: number, y: number, c: string) {
    // cabeza, brazo, patas
    if (i === 0) {
      dot(g, x - 4, y - 3, c, 8, 7);
      dot(g, x - 3, y - 1, PAL.void, 6, 3);
      dot(g, x, y - 5, c, 1, 2);
    } else if (i === 1) {
      dot(g, x - 4, y - 1, c, 9, 3);
      dot(g, x - 5, y - 3, c, 3, 7);
      dot(g, x + 4, y - 2, c, 2, 5);
    } else for (const k of [-3, 2]) {
      dot(g, x + k, y - 4, c, 2, 7);
      dot(g, x + k - 1, y + 2, c, 4, 2);
    }
  }
  function drawBelt(g: G) {
    dot(g, 0, BELT, PAL.void, STAGE_W, 9);
    dot(g, 0, BELT + 1, PAL.metalDark, STAGE_W, 3);
    const run = ux !== to ? t * 40 : 0;
    for (let x = -12 + (run % 12); x < STAGE_W; x += 12) dot(g, x, BELT + 1, PAL.metal, 5, 1);
    for (let x = 10; x < STAGE_W; x += 40) dot(g, x, BELT + 5, PAL.metal, 4, 9);
  }
  function drawBody(g: G, x: number, feet: number, share: number, which: typeof eye) {
    const s = body.pose(which, "stand").right;
    const h = Math.max(1, Math.round(s.height * share));
    // se va armando desde las patas
    g.drawImage(s, 0, s.height - h, s.width, h, Math.round(x - s.width / 2), Math.round(feet - h + 1), s.width, h);
  }

  /** Lo que pidió después: muchas patas y ninguna cara. */
  function drawWarrior(g: G, x: number, feet: number, share: number) {
    for (const [i, k] of [-11, -5, 4, 10].entries()) {
      if (share * 4 < i) continue;
      dot(g, x + k * 0.6, feet - 9, PAL.void, 3, 5);
      dot(g, x + k, feet - 5, PAL.metalDark, 2, 5);
      dot(g, x + k - 1, feet - 1, PAL.metal, 4, 1);
    }
    if (share < 0.5) return;
    box(g, x - 8, feet - 17, 17, 9, [PAL.metalLight, PAL.metalDark, PAL.roomDark], 0.03);
    dot(g, x - 5, feet - 13, PAL.void, 11, 2);
    if (share >= 1) dot(g, x - 5 + ((t * 9) % 9), feet - 13, PAL.rose, 2, 2);
  }

  function draw(g: G, sprites: SpriteBank) {
    const lights: Light[] = [{ x: 128, y: 60, r: 120, a: (phase === "scan" ? 0.4 : litTo ? 0.55 : 0.95) * (1 - sentence * 0.85), tint: "gold" }, { x: 128, y: BELT, r: 60, a: phase === "scan" ? 0.3 : 0.7, tint: "gold" }, { x: 24, y: 104, r: 34, a: 0.5, tint: "spark" }];
    if (sentence) for (const k of [30, 128, 226]) lights.push({ x: k, y: 58, r: 92, a: sentence, tint: "rose" });
    if (hand0) lights.push({ x: MUM_X + 9, y: MUM_Y - 9, r: 44, a: 0.95, tint: "gold" });
    if (lit) lights.push({ x: ux, y: BELT - 8, r: 10 + (covered ? 4 : 44) * lit + Math.sin(t * 2.6) * 1.5, a: 0.95 * lit, tint: "ember" });
    if (phase === "scan" && beam > -20) lights.push({ x: beam, y: 70, r: 34, a: 0.8, tint: "rose" });
    set.draw(g, t, sprites, {
      ambient: phase === "make" ? 0.5 : 0.24, lights,
      among: (c) => {
        // una lámpara larga sobre el puesto, y el tubo por donde se van
        box(c, 98, 14, 60, 5, GLASS, 0);
        dot(c, 101, 19, PAL.glaze, 54, 1);
        box(c, STAGE_W - 26, BELT - 30, 26, 30, [PAL.roomLight, PAL.room, PAL.roomDark], 0.03);
        dot(c, STAGE_W - 24, BELT - 24, PAL.void, 24, 24);
        drawPerson(c, mum, MUM_X, MUM_Y, 1, t);
        if (hand0) {
          dot(c, MUM_X + 5, MUM_Y - 11, PAL.void, 6, 6);
          dot(c, MUM_X + 6, MUM_Y - 10, PAL.emberHot, 4, 4);
        }
        drawBelt(c);
        const full = phase === "make" ? made / ORDERS[unit].length : 1;
        if (ux > -12 && unit !== 1 && unit !== 10) drawWarrior(c, ux, BELT, full);
        else if (ux > -12) drawBody(c, ux, BELT, phase === "make" ? 0.35 + full * 0.65 : 1, phase === "make" ? "closed" : eye);
        if (phase !== "make" && !lit && !litTo) dot(c, ux - 1, BELT - 6, PAL.void, 3, 3);
        if (lit) dot(c, ux - 1, BELT - 6, lit > 0.5 ? PAL.emberHot : PAL.ember, 3, 3);
        // las manos encima
        if (covered) {
          dot(c, ux - 5, BELT - 9, PAL.void, 10, 8);
          dot(c, ux - 4, BELT - 8, PAL.woodLight, 8, 6);
          for (const k of [-2, 0, 2]) dot(c, ux + k, BELT - 8, PAL.wood, 1, 4);
        }
        if (phase === "scan") {
          drawFolk(c, 3, Math.max(-10, beam - 26), FLOOR + 0, t, 1, 1, false);
          if (beam > -20) {
            c.globalAlpha = 0.35;
            dot(c, beam - 5, 12, PAL.rose, 10, BELT - 12);
            c.globalAlpha = 1;
            dot(c, beam, 12, PAL.bone, 1, BELT - 12);
          }
        }
      },
    });
    const title = put(T.unit, { n: unit });
    drawText(g, title, 8, 10, PAL.gold, 1, PAL.void);
    if (badge) drawText(g, T.ok, 14 + textWidth(title), 10, PAL.leaf, 1, PAL.void);
    if (label) {
      // la chapa que le va escribiendo
      const w = textWidth("B10S") * 2 + 12;
      dot(g, 128 - w / 2 - 1, 34, PAL.void, w + 2, 24);
      dot(g, 128 - w / 2, 35, PAL.goldDark, w, 22);
      dot(g, 128 - w / 2 + 1, 36, PAL.gold, w - 2, 20);
      drawText(g, label, 128 - w / 2 + 6, 39, PAL.brick, 2);
    }
    if (phase === "make" && !beats.busy()) {
      const order = ORDERS[unit];
      const x0 = 128 - order.length * 9;
      dot(g, x0 - 5, 36, PAL.void, order.length * 18 + 8, 20);
      dot(g, x0 - 4, 37, PAL.night, order.length * 18 + 6, 18);
      order.forEach((k, i) => drawPart(g, k, x0 + 7 + i * 18, 46, i < made ? PAL.leaf : i === made ? PAL.gold : PAL.ashDark));
      pads().forEach((r, i) => {
        dot(g, r.x - 1, r.y - 1, PAL.void, r.w + 2, r.h + 2);
        dot(g, r.x, r.y, PAL.stoneLight, r.w, r.h);
        dot(g, r.x + 1, r.y + 1, PAL.night, r.w - 2, r.h - 2);
        drawPart(g, i, r.x + 13, r.y + 9, PAL.metalLight);
        // la flecha de esa pieza
        if (!touch()) for (let k = 0; k < 3; k++) i === 1 ? dot(g, r.x + 13 - k, r.y + 16 + k, PAL.gold, 1 + k * 2, 1) : dot(g, r.x + 13 + (i ? 2 - k : k - 2), r.y + 18 - k, PAL.gold, 1, 1 + k * 2);
      });
    }
    if (phase === "scan" && t % 0.9 < 0.6) drawTextCentered(g, touch() ? T.coverTouch : T.cover, STAGE_W / 2, 136, PAL.sparkLight, 1, PAL.void);
    if (ask && talk.quiet()) drawButton(g, button0(), true);
    const n = talk.now();
    if (n) drawSpeech(g, n.s, n.who === "mum" ? MUM_X : 128, n.who === "mum" ? MUM_Y - 18 : 34, n.who === "voice" ? "city" : "folk");
  }

  return { step, draw, song: () => (litTo ? "valija" : phase === "make" ? "pisos" : "pisos~"), ending: () => end };
}
