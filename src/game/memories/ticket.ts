import { drawFlyer } from "@/game/cast/flyerArt";
import { STYLE } from "@/game/cast/talk";
import { drawFolk } from "@/game/cast/folkArt";
import { ease, span, type G } from "@/game/cutKit";
import { box } from "@/game/decor/forge";
import { dot } from "@/game/decor/kit";
import { drawText, textWidth, wrapText } from "@/game/font";
import type { Light } from "@/game/lighting";
import { createSet, type SetSpec } from "@/game/memories/set";
import { PAL } from "@/game/palette";
import type { SpriteBank } from "@/game/sprites";
import { put } from "@/game/texts/words";
import { GIRL, button, choose, drawButton, drawPerson, drawSpeech, isRead, person, speech, stepSpeech, type Hand, type Host, type Person, type Play, type Speech } from "@/game/memories/kit";
import { MEMORY_TEXTS } from "@/game/memories/texts";

/**
 * Solo ida. El guarda del subte decide quién sube, con una regla que no alcanza. No hay puntos ni castigo:
 * los que se quedan, se quedan a la vista. La última es la nena del volador, y ahí la regla no la pone él.
 */

const T = MEMORY_TEXTS.ticket;
const GUARD = 3;
const FLOOR = 112;
const GATE = 118;
const SEATS = 24;
const BENCH = 12;
/** Dónde para el tren, y dónde queda su puerta. */
const CAR = 172;
const DOOR = CAR + 56;

/** El andén, con las cosas del subte tal como están en los niveles. */
const PLATFORM: SetSpec = {
  look: { theme: "subway", seed: 33 },
  draw: (p) => {
    p.fill(0, 0, 31, 0);
    p.ground(0, 31, 14);
    p.on("netmap", 10, 14);
    p.on("bench", 3, 14);
    p.on("bench", 6, 14);
    p.at("train", 21, 10, { w: 20, amp: 0, period: 5 });
  },
};

type Goer = { people: Person[]; say: string; note: string; /** El boleto está en regla. */ fine: boolean };
type Walker = { p: Person; x: number; to: number; dir: 1 | -1; /** Adónde va: al vagón o al banco. */ gone: "train" | "bench" };

const GOERS = (): Goer[] => [
  { people: [person("man", { hair: PAL.woodDark, coat: PAL.roofLight, low: PAL.roof, x: PAL.paint })], say: T.p1, note: T.t1, fine: true },
  { people: [person("woman", { hair: PAL.emberDeep, coat: PAL.wood, low: PAL.woodDark }), person("kid", { hair: PAL.emberDeep, coat: PAL.tileLight, low: PAL.stone })], say: T.p2, note: T.t2, fine: false },
  { people: [person("old", { hair: PAL.ash, coat: PAL.moss, low: PAL.stoneDark })], say: T.p3, note: T.t3, fine: false },
  { people: [person("woman", { hair: PAL.woodDark, coat: PAL.mossLight, low: PAL.moss, x: PAL.paper })], say: T.p4, note: T.t4, fine: false },
  { people: [person("woman", { hair: PAL.night, coat: PAL.stoneLight, low: PAL.stoneDark, x: PAL.ash })], say: T.p5, note: T.t5, fine: false },
  { people: [person("man", { hair: PAL.night, coat: PAL.creamDark, low: PAL.stoneDark, x: PAL.paintDark })], say: T.p6, note: T.t6, fine: true },
  { people: [person("woman", { hair: PAL.ash, coat: PAL.roomLight, low: PAL.room })], say: T.p7, note: T.t7, fine: false },
];

export function createTicket({ audio, touch }: Host): Play {
  const goers = GOERS();
  const girl = GIRL();
  const set = createSet(PLATFORM);
  const [train] = set.stage.rigs.trains;
  const crowd: Walker[] = [];
  let n = 0;
  /** Lo que va caminando el de adelante, de 0 a 1. */
  let come = 0;
  let aboard = 0;
  let talk: { who: "goer" | "guard" | "voice" | "girl" | "flyer"; s: Speech } | null = null;
  let asked = false;
  const pick = { sel: 0 };
  let t = 0;
  let stamp = 0;
  let pause = 0;
  /** La escena de la nena, paso a paso; -1 mientras pasan los otros. */
  let scene = -1;
  let since = 0;
  let girlX = -12;
  let flyerY = 91;
  let left = 0;
  let end: string[] | null = null;

  const say = (who: NonNullable<typeof talk>["who"], text: string) => (talk = { who, s: speech(text) });
  const answers = () => [button(T.stop, 70, 129, 74), button(T.pass, 186, 129, 74)];
  const goer = () => goers[n];

  function decide(ok: boolean) {
    const who = goer();
    asked = false;
    talk = null;
    if (ok) {
      audio.punch();
      stamp = 0.5;
      aboard += who.people.length;
    } else audio.slip();
    const sat = crowd.filter((c) => c.gone === "bench").length;
    who.people.forEach((p, i) => crowd.push({ p, x: GATE - 16 - i * 9, to: ok ? DOOR : BENCH + ((sat + i) % 6) * 9 + (sat + i >= 6 ? 4 : 0), dir: ok ? 1 : -1, gone: ok ? "train" : "bench" }));
    if (ok && !who.fine && n < 6) say("voice", T.voice1);
    n++;
    come = 0;
    pause = talk ? 1.6 : 0.7;
    if (n === 6) say("voice", T.voice2);
    if (n >= goers.length) {
      scene = 0;
      since = 0;
    }
  }

  const STEPS: (() => void)[] = [
    () => say("girl", T.g1),
    () => (asked = true),
    () => {
      audio.zap(1);
      say("guard", T.rule);
    },
    () => say("girl", T.g2),
    () => say("girl", T.g3),
    () => say("flyer", T.flyer1),
    () => {
      // no contesta: sube
      crowd.push({ p: girl, x: girlX, to: DOOR, dir: 1, gone: "train" });
      audio.punch();
      stamp = 0.5;
      aboard++;
    },
    () => {
      left = 0.001;
      audio.leave();
    },
    () => say("flyer", T.flyer2),
    () => {
      const empty = SEATS - aboard;
      end = [empty > SEATS - 9 ? put(T.end1, { n: empty }) : T.end1Full, T.end2];
    },
  ];
  /** Cuánto espera cada paso después de lo que se dijo. */
  const WAITS = [0, 0.1, 0.2, 0.5, 0.2, 0.4, 0.7, 2.2, 1.6, 1.4];

  function stepScene(hand: Hand, dt: number) {
    if (girlX < GATE - 18) {
      girlX = Math.min(GATE - 18, girlX + 34 * dt);
      return;
    }
    if (asked) {
      // las dos respuestas dan lo mismo: el molinete no lo deja pasar
      if (choose(hand, answers(), pick, audio) === null) return;
      asked = false;
      talk = null;
      since = 0;
      return;
    }
    if (talk) return;
    since += dt;
    if (since < (WAITS[scene] ?? 0)) return;
    since = 0;
    STEPS[scene]?.();
    scene++;
  }

  function step(hand: Hand, dt: number) {
    t += dt;
    stamp = Math.max(0, stamp - dt);
    if (left) left += dt;
    for (const c of crowd) c.x += Math.sign(c.to - c.x) * Math.min(Math.abs(c.to - c.x), 46 * dt);
    if (talk) {
      stepSpeech(talk.s, dt, audio);
      const waits = asked && talk.who !== "voice";
      const skip = (hand.tap || hand.pressed("confirm")) && !asked && talk.s.age > 0.8;
      if (!waits && (isRead(talk.s) || skip)) talk = null;
    }
    if (scene >= 0) return stepScene(hand, dt);
    if (pause > 0) return void (pause -= dt);
    if (come < 1) {
      come = Math.min(1, come + dt * 1.1);
      if (come < 1) return;
      say("goer", goer().say);
      asked = true;
      pick.sel = goer().fine ? 1 : 0;
      return;
    }
    if (!asked || (talk && talk.s.age < 0.5)) return;
    const a = choose(hand, answers(), pick, audio);
    if (a !== null) decide(a === 1);
  }

  // ---------- dibujo ----------

  /** La regla, en chapa, colgada de la pared. */
  function drawRule(g: G) {
    dot(g, 9, 26, PAL.void, 62, 25);
    dot(g, 10, 27, PAL.lineDark, 60, 23);
    dot(g, 11, 28, PAL.tileDark, 58, 21);
    [T.rule1, T.rule2].forEach((s, i) => drawText(g, s, 40 - Math.round(textWidth(s) / 2), 31 + i * 9, PAL.line));
  }

  function drawGate(g: G) {
    box(g, GATE - 3, FLOOR - 21, 12, 21, [PAL.metalLight, PAL.metal, PAL.metalDark], 0.07);
    const open = stamp > 0;
    dot(g, GATE, FLOOR - 17, PAL.void, 6, 4);
    dot(g, GATE + 1, FLOOR - 16, open ? PAL.leaf : PAL.emberDark, 4, 2);
    if (!open) {
      dot(g, GATE - 12, FLOOR - 13, PAL.void, 10, 4);
      dot(g, GATE - 11, FLOOR - 12, PAL.metalLight, 9, 2);
    }
  }

  /** El boleto, con el papel de los carteles. */
  function drawSlip(g: G, text: string) {
    const rows = wrapText(text, 66);
    const h = 15 + rows.length * 8;
    const [x, y] = [84, 24];
    dot(g, x - 1, y - 1, PAL.void, 78, h + 2);
    dot(g, x, y, STYLE.note.edge, 76, h);
    dot(g, x + 1, y + 1, STYLE.note.box, 74, h - 2);
    for (let j = 1; j < h; j += 4) for (const k of [0, 75]) dot(g, x + k, y + j, PAL.void, 1, 2);
    drawText(g, T.ticket, x + 5, y + 4, PAL.goldDark);
    rows.forEach((r, i) => drawText(g, r, x + 5, y + 13 + i * 8, STYLE.note.ink));
  }

  const flyerAt = () => ({ x: Math.min(girlX, GATE - 18) - 15, y: flyerY + Math.sin(t * 3) * 1.5 });

  function drawPeople(g: G) {
    for (const c of crowd) {
      const there = Math.abs(c.x - c.to) < 1;
      if (there && c.gone === "train") continue;
      drawPerson(g, c.p, c.x, there ? FLOOR - 4 : FLOOR - 1, there ? 1 : c.dir, t + c.to, !there);
    }
    drawGate(g);
    drawFolk(g, GUARD, GATE + 24, FLOOR, t, -1, -1, asked);
    if (scene < 0) {
      for (let i = n + 1; i < Math.min(goers.length, n + 3); i++) drawPerson(g, goers[i].people[0], 91 - (i - n) * 9, FLOOR - 1, 1, t);
      if (pause <= 0) goer().people.forEach((p, i) => drawPerson(g, p, -12 + ease(come) * (GATE - 6) - i * 10, FLOOR - 1, 1, t + i, come < 1));
      return;
    }
    if (!crowd.some((c) => c.p === girl)) drawPerson(g, girl, girlX, FLOOR - 1, 1, t, girlX < GATE - 18);
    drawFlyer(g, { ...flyerAt(), lookX: 0.9, lookY: left ? 0 : 0.3, eye: left > 3 ? "closed" : "open", light: 0.9, drag: 0, rotors: true }, t);
  }

  function lights(): Light[] {
    const out: Light[] = [36, 128, 220].map((x) => ({ x, y: 66, r: 78, a: 0.78, tint: "gold" as const }));
    out.push({ x: GATE + 24, y: FLOOR - 7, r: 40, a: 0.8, tint: "ember" }, { x: 40, y: 38, r: 34, a: 0.5, tint: "gold" });
    // sin el tren el andén se apaga, y queda el que cuenta
    if (left > 2) out.splice(0, 3, ...out.slice(0, 3).map((l) => ({ ...l, a: l.a * (1 - span(left, 2, 6) * 0.62) })));
    if (scene >= 0) out.push({ ...flyerAt(), r: 34, a: 0.7, tint: "spark" });
    return out;
  }

  function draw(g: G, sprites: SpriteBank) {
    train.x = CAR + (left ? ease(span(left, 0.4, 5)) * 210 : 0);
    train.from = train.x;
    flyerY += ((left ? 84 : 91) - flyerY) * 0.03;
    set.draw(g, t, sprites, {
      ambient: 0.16, lights: lights(),
      among: (c) => {
        // los tubos del techo
        for (const x of [28, 116, 204]) {
          dot(c, x - 1, 8, PAL.void, 26, 4);
          dot(c, x, 9, PAL.glaze, 24, 2);
        }
        drawRule(c);
        if (!left) {
          const s = put(T.seats, { n: Math.max(0, SEATS - aboard) });
          dot(c, 246 - textWidth(s), 63, PAL.void, textWidth(s) + 8, 11);
          drawText(c, s, 250 - textWidth(s), 66, PAL.gold);
        }
        drawPeople(c);
      },
    });
    if (asked && (scene >= 0 || !talk || talk.s.age > 0.4)) {
      drawSlip(g, scene >= 0 ? T.t8 : goer().note);
      answers().forEach((b, i) => drawButton(g, b, i === pick.sel || touch(), i ? PAL.leaf : PAL.emberLight));
    }
    if (!talk) return;
    const at = { goer: [GATE - 18, FLOOR - 20], guard: [GATE + 24, FLOOR - 20], voice: [128, 40], girl: [Math.min(girlX, GATE - 18), FLOOR - 16], flyer: [flyerAt().x, flyerY - 8] }[talk.who];
    drawSpeech(g, talk.s, at[0], at[1], talk.who === "flyer" ? "d33" : talk.who === "voice" ? "city" : "folk");
  }

  return { step, draw, ending: () => end };
}
