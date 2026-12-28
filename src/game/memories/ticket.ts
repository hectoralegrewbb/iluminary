import { drawFlyer } from "@/game/cast/flyerArt";
import { STYLE } from "@/game/cast/talk";
import { drawFolk } from "@/game/cast/folkArt";
import { ease, span, type G } from "@/game/cutKit";
import { box } from "@/game/decor/forge";
import { dot } from "@/game/decor/kit";
import { drawText, textWidth, wrapText } from "@/game/font";
import type { Light } from "@/game/lighting";
import { createBeats, type Beat } from "@/game/memories/beats";
import { createSet, type SetSpec } from "@/game/memories/set";
import { PAL } from "@/game/palette";
import type { SpriteBank } from "@/game/sprites";
import { put } from "@/game/texts/words";
import { GIRL, STAGE_W, button, choose, drawButton, drawPerson, drawSpeech, isRead, person, speech, stepSpeech, type Hand, type Host, type Person, type Play, type Speech } from "@/game/memories/kit";
import { MEMORY_TEXTS } from "@/game/memories/texts";

/**
 * Solo ida. El guarda del subte decide quién sube, con una regla que no alcanza. No hay puntos ni castigo:
 * los que se quedan, se quedan a la vista. La última es la nena del volador, y ahí la decisión no es de él:
 * vienen a romper aparatos, y el volador se queda para que el tren salga. La lleva a creer que es un juego.
 * Se los lleva detrás, y cuando el andén está vacío vuelve al molinete.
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
    p.on("bench", 3, 14);
    p.on("bench", 6, 14);
    p.at("train", 21, 10, { w: 20, amp: 0, period: 5 });
  },
};

type Goer = { people: Person[]; say: string; note: string; /** El boleto está en regla. */ fine: boolean };
/** Los que bajan con palos y antorchas. */
const MOB = () => [person("man", { hair: PAL.night, coat: PAL.stoneDark, low: PAL.night, x: PAL.paint }), person("woman", { hair: PAL.woodDark, coat: PAL.brick, low: PAL.night, x: PAL.paint }), person("man", { hair: PAL.rust, coat: PAL.stone, low: PAL.roomDark, x: PAL.paint })];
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
  let talk: { who: "goer" | "guard" | "voice" | "girl" | "flyer" | "mob"; s: Speech } | null = null;
  let asked = false;
  const pick = { sel: 0 };
  let t = 0;
  let stamp = 0;
  let pause = 0;
  /** Ya pasaron todos: sigue la nena. */
  let last = false;
  const beats = createBeats(() => !talk && !asked);
  let girlX = -12;
  let flyerY = 91;
  let left = 0;
  /** Las luces que quedan en el andén, de 1 a 0. */
  let lit = 1;
  let dim = 1;
  /** El volador, cuando se mueve por su cuenta. */
  let flyTo: number | null = null;
  let flyX = 0;
  /** Lo que contestó el guarda; al volador le da lo mismo. */
  let allowed = false;
  const mob = MOB().map((p, i) => ({ p, x: -16 - i * 13, to: -16 - i * 13 }));
  const mobTo = (x: number) => mob.forEach((m, i) => (m.to = x - i * 13));
  /** Golpeado, alumbra a los saltos. */
  let hurt = false;
  let refused = false;
  let end: string[] | null = null;

  const say = (who: NonNullable<typeof talk>["who"], text: string) => (talk = { who, s: speech(text) });
  const answers = () => (left && refused ? [button(T.pass, 128, 129, 74)] : [button(T.stop, 70, 129, 74), button(T.pass, 186, 129, 74)]);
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
      last = true;
      beats.start(scene());
    }
  }

  /** Cuenta en voz alta mientras el andén se vacía. */
  const counts = (text: string, wait: number): Beat => ({ wait, run: () => say("flyer", text) });
  const goHome = (from: number, to: number): Beat => ({ run: () => crowd.forEach((c, i) => { if (c.gone === "bench" && i >= from && i < to) Object.assign(c, { to: -20, dir: -1 }); }), until: (s) => s > 1.2 });

  const scene = (): Beat[] => [
    { until: () => girlX >= GATE - 18 },
    { run: () => say("girl", T.g1) },
    { run: () => { asked = true; pick.sel = 1; } },
    { wait: 0.2, run: () => { allowed ? punch() : audio.zap(1); say("guard", allowed ? T.ruleYes : T.rule); } },
    { wait: 0.3, run: () => { audio.glass(); audio.clang(0.8); mobTo(22); }, until: (s) => s > 1 },
    { run: () => say("mob", T.m1) },
    // cualquiera sea la respuesta, el que decide es él
    { wait: 0.3, run: () => say("flyer", T.flyer1) },
    { wait: 0.3, run: () => say("girl", T.g2) },
    { wait: 0.7, run: () => say("flyer", T.game) },
    { wait: 0.3, run: () => say("girl", T.g3) },
    { wait: 0.2, run: () => say("flyer", T.upTo) },
    { wait: 0.4, run: () => say("girl", T.g4) },
    { wait: 0.8, run: () => say("flyer", T.promise) },
    // y sube
    { wait: 0.5, run: () => { crowd.push({ p: girl, x: girlX, to: DOOR, dir: 1, gone: "train" }); punch(); aboard++; }, until: (s) => s > 2.6 },
    // va hacia ellos, contando fuerte, para que lo sigan a él
    { run: () => (flyTo = 62), until: () => arrived() },
    { run: () => { mobTo(44); say("flyer", T.flyer2); } },
    { run: () => { left = 0.001; audio.leave(); flyTo = -30; }, until: (s) => s > 0.7 },
    { run: () => mobTo(-20), until: (s) => s > 3 },
    { run: () => (dim = 0.55), until: (s) => s > 0.8 },
    goHome(0, 3),
    counts(T.flyer3, 0.4),
    { run: () => (dim = 0.22), until: (s) => s > 0.8 },
    goHome(3, 99),
    { run: () => { audio.clang(0.5); hurt = true; }, until: (s) => s > 3.4 },
    // vuelve solo, golpeado
    { run: () => (flyTo = 40), until: () => arrived() },
    counts(T.flyer4, 0.4),
    counts(T.flyer5, 0.7),
    // vuelve al molinete, y esta vez depende de quien juega
    { wait: 0.4, run: () => (flyTo = GATE - 20), until: () => arrived() },
    { wait: 0.4, run: () => { asked = true; pick.sel = 0; } },
    { wait: 0.4, run: () => { punch(); say("guard", T.go); } },
    { wait: 0.3, run: () => { flyTo = STAGE_W + 40; }, until: (s) => s > 3.4 },
    { run: () => (dim = 0), until: (s) => s > 2.6 },
    { run: () => { const empty = SEATS - aboard; end = [empty > SEATS - 9 ? put(T.end1, { n: empty }) : T.end1Full, T.end2, T.end3]; } },
  ];
  const arrived = () => flyTo !== null && Math.abs(flyX - flyTo) < 1;
  function punch() {
    audio.punch();
    stamp = left ? 4 : 0.5;
  }

  function stepLast(hand: Hand, dt: number) {
    girlX = Math.min(GATE - 18, girlX + 34 * dt);
    if (flyTo === null) flyX = girlX - 15;
    else flyX += Math.sign(flyTo - flyX) * Math.min(Math.abs(flyTo - flyX), (flyTo > GATE ? 44 : flyTo < 0 ? 62 : hurt ? 20 : 40) * dt);
    lit += Math.max(-dt * 0.5, Math.min(dt * 0.5, dim - lit));
    if (asked && !(talk && talk.s.age < 0.5)) {
      const a = left && refused ? (hand.tap || hand.pressed("confirm") || hand.pressed("jump") ? 1 : null) : choose(hand, answers(), pick, audio);
      if (a === null) return;
      talk = null;
      allowed = a === 1;
      if (left && !a) {
        // si no lo deja, espera ahí. No tiene otro lugar adonde ir
        refused = true;
        audio.zap(1);
        return void say("flyer", T.flyer6);
      }
      asked = false;
    }
    beats.step(dt);
  }

  function step(hand: Hand, dt: number) {
    t += dt;
    stamp = Math.max(0, stamp - dt);
    if (left) left += dt;
    for (const m of mob) m.x += Math.sign(m.to - m.x) * Math.min(Math.abs(m.to - m.x), 54 * dt);
    for (const c of crowd) c.x += Math.sign(c.to - c.x) * Math.min(Math.abs(c.to - c.x), 46 * dt);
    if (talk) {
      stepSpeech(talk.s, dt, audio);
      const waits = asked && talk.who !== "voice";
      const skip = (hand.tap || hand.pressed("confirm")) && !asked && talk.s.age > 0.8;
      if (!waits && (isRead(talk.s) || skip)) talk = null;
    }
    if (last) return stepLast(hand, dt);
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

  const flyerAt = () => ({ x: flyX, y: flyerY + Math.sin(t * 3) * 1.5 });

  const glint = () => (hurt ? (Math.sin(t * 11) + Math.sin(t * 4.3) > -0.6 ? 0.7 : 0.15) : 0.9);
  const torch = (m: { x: number; to: number }, i: number) => ({ x: m.x + (m.to < m.x ? -6 : 6), y: FLOOR - 23 - (i % 2) * 2 });
  function drawMob(g: G) {
    mob.forEach((m, i) => {
      if (m.x < -12) return;
      drawPerson(g, m.p, m.x, FLOOR - 1, m.to < m.x ? -1 : 1, t + i, m.x !== m.to);
      const { x, y } = torch(m, i);
      dot(g, x - 1, y, PAL.void, 3, 15);
      dot(g, x, y, i === 1 ? PAL.metalLight : PAL.wood, 1, 14);
      if (i === 1) return;
      const h = 3 + Math.round(Math.sin(t * 12 + i) * 1.4);
      dot(g, x - 1, y - h, PAL.ember, 3, h + 1);
      dot(g, x, y - h + 1, PAL.emberHot, 1, h);
    });
  }

  function drawPeople(g: G) {
    for (const c of crowd) {
      const there = Math.abs(c.x - c.to) < 1;
      if (there && c.gone === "train") continue;
      drawPerson(g, c.p, c.x, there ? FLOOR - 4 : FLOOR - 1, there ? 1 : c.dir, t + c.to, !there);
    }
    drawMob(g);
    drawGate(g);
    drawFolk(g, GUARD, GATE + 24, FLOOR, t, -1, -1, asked);
    if (!last) {
      for (let i = n + 1; i < Math.min(goers.length, n + 3); i++) drawPerson(g, goers[i].people[0], 91 - (i - n) * 9, FLOOR - 1, 1, t);
      if (pause <= 0) goer().people.forEach((p, i) => drawPerson(g, p, -12 + ease(come) * (GATE - 6) - i * 10, FLOOR - 1, 1, t + i, come < 1));
      return;
    }
    if (!crowd.some((c) => c.p === girl)) drawPerson(g, girl, girlX, FLOOR - 1, 1, t, girlX < GATE - 18);
    drawFlyer(g, { ...flyerAt(), lookX: 0.9, lookY: left ? 0 : 0.3, eye: "open", light: glint(), drag: flyTo !== null && !arrived() ? 0.7 : 0, rotors: true }, t);
  }

  function lights(): Light[] {
    const out: Light[] = [36, 128, 220].map((x) => ({ x, y: 66, r: 78, a: 0.78, tint: "gold" as const }));
    out.push({ x: GATE + 24, y: FLOOR - 7, r: 40, a: 0.8, tint: "ember" }, { x: 40, y: 38, r: 34, a: 0.5, tint: "gold" });
    // sin el tren el andén se apaga, y queda el que cuenta
    for (const l of out.slice(0, 3)) l.a *= lit;
    out[4].a *= Math.min(1, lit * 3 + 0.35);
    if (last) out.push({ ...flyerAt(), r: 34, a: 0.75 * glint(), tint: "spark" });
    mob.forEach((m, i) => i !== 1 && m.x > -20 && out.push({ ...torch(m, i), r: 42 + Math.sin(t * 9 + i) * 2, a: 0.9, tint: "ember" }));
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
          dot(c, x, 9, lit > 0.3 ? PAL.glaze : PAL.metalDark, 24, 2);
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
    if (asked && (last || !talk || talk.s.age > 0.4)) {
      drawSlip(g, left ? T.t9 : last ? T.t8 : goer().note);
      answers().forEach((b, i) => drawButton(g, b, i === pick.sel || touch() || (left > 0 && refused), i || (left && refused) ? PAL.leaf : PAL.emberLight));
    }
    if (!talk) return;
    const at = { goer: [GATE - 18, FLOOR - 20], guard: [GATE + 24, FLOOR - 20], voice: [128, 40], girl: [Math.min(girlX, GATE - 18), FLOOR - 16], flyer: [Math.max(8, flyerAt().x), flyerY - 8], mob: [mob[0].x, FLOOR - 20] }[talk.who];
    drawSpeech(g, talk.s, at[0], at[1], talk.who === "flyer" ? "d33" : talk.who === "voice" ? "city" : "folk");
  }

  return { step, draw, song: () => (left > 4 ? "soloIda~" : "soloIda"), ending: () => end };
}
