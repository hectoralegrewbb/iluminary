import { fade, type G } from "@/game/cutKit";
import { drawFlyer } from "@/game/cast/flyerArt";
import { dot } from "@/game/decor/kit";
import { drawText, drawTextCentered } from "@/game/font";
import type { Light } from "@/game/lighting";
import { PAL } from "@/game/palette";
import type { SpriteBank } from "@/game/sprites";
import { GIRL, STAGE_H, STAGE_W, button, choose, drawButton, drawPerson, drawSpeech, isRead, person, speech, stepSpeech, type Hand, type Host, type Person, type Play, type Speech } from "@/game/memories/kit";
import { createBeats, type Beat } from "@/game/memories/beats";
import { drawAsleep, drawHome, type Kind } from "@/game/memories/homes";
import { RISES, ROOF, createLaunch } from "@/game/memories/launch";
import { createSet, type SetSpec } from "@/game/memories/set";
import { MEMORY_TEXTS } from "@/game/memories/texts";

/**
 * La última ventana. El revés de b10s: hay que apagar un edificio, puerta por puerta, para ver subir la primera
 * ciudad aérea. Se cuenta a oscuras entre todos, se la mira desde la terraza (launch.ts), se vuelve a prender
 * puerta por puerta, y años más tarde no queda a quién golpearle.
 */

const T = MEMORY_TEXTS.doorkeeper;
/** Los pisos, en píxeles, y las dos puertas de cada uno. */
const FLOORS = [48, 88, 128];
const HALL = { a: 104, b: 152 };
const LEFT = { a: 32, b: 96 };
const RIGHT = { a: 160, b: 224 };
const SPEED = 58;
const CLIMB = 46;
const STAIRS = 128;

/** Un corte del edificio: tres pisos de dos casas, con la escalera en el medio y la noche a los costados. */
const BUILDING: SetSpec = {
  look: { theme: "office", backdrop: "boulevard", seed: 71 },
  draw: (p) => {
    p.fill(3, 1, 28, 1);
    p.ground(0, 31, 16);
    for (const x of [3, 28]) p.fill(x, 1, x, 16);
    for (const y of [6, 11]) {
      p.fill(3, y, 28, y);
      p.row(15, 16, y, "=");
    }
    for (const y of [2, 7, 12]) for (const x of [12, 19]) p.fill(x, y, x, y);
    p.on("tv", 5, 16);
    p.on("teddy", 26, 6);
    p.on("mailbox", 14, 16);
    // en esa época barrían solos
    p.at("sweeper", 17, 15, { amp: 1 });
  },
};

/** Apagar, contar con la nena, mirar desde la terraza, volver a prender, la mesa y el edificio vacío. */
type Phase = "off" | "count" | "roof" | "on" | "table" | "alone";
type Flat = { floor: number; side: -1 | 1; kind: Kind; lit: boolean; /** Cuántas veces ya le golpearon. */ knocks: number; /** Lo que alumbra su voz en la oscuridad. */ voice: number; /** Lo que tarda en apagar después de contestar. */ wait: number; done: boolean };
const flat = (floor: number, side: -1 | 1, kind: Kind): Flat => ({ floor, side, kind, lit: true, knocks: 0, voice: 0, wait: -1, done: false });

/** Qué contesta cada uno a cada golpe, y si con ese apaga (`off` en segundos). */
const ANSWERS: Record<Exclude<Kind, "girl">, { say: keyof typeof T; off?: number; back?: boolean }[]> = {
  couple: [{ say: "couple", off: 1.6 }],
  old: [{ say: "old" }, { say: "old2" }, { say: "old3", off: 1.4 }],
  music: [{ say: "music", off: 5.2 }],
  kids: [{ say: "kids", off: 0.8, back: true }, { say: "kids2", off: 1.4 }],
  seeds: [{ say: "seeds" }, { say: "seeds2", off: 1.4 }],
};

const doorX = (f: Flat) => (f.side < 0 ? HALL.a : HALL.b);
const middle = (f: Flat) => (f.side < 0 ? (LEFT.a + LEFT.b) / 2 : (RIGHT.a + RIGHT.b) / 2);

export function createDoorkeeper({ audio, touch }: Host): Play {
  const set = createSet(BUILDING);
  const nelida = person("woman", { hair: PAL.ash, coat: PAL.roofLight, low: PAL.roof, x: PAL.paper });
  const people: Record<Kind, Person[]> = {
    couple: [person("man", { hair: PAL.woodDark, coat: PAL.brickLight, low: PAL.stone }), person("woman", { hair: PAL.emberDeep, coat: PAL.paintDark, low: PAL.brick })],
    old: [person("old", { hair: PAL.ash, coat: PAL.moss, low: PAL.stoneDark })],
    music: [person("man", { hair: PAL.night, coat: PAL.creamDark, low: PAL.stoneDark, x: PAL.paintDark })],
    kids: [person("kid", { hair: PAL.emberDeep, coat: PAL.goldDark, low: PAL.roof }), person("kid", { hair: PAL.woodDark, coat: PAL.mossLight, low: PAL.stone })],
    seeds: [person("woman", { hair: PAL.woodDark, coat: PAL.mossLight, low: PAL.moss, x: PAL.paper })],
    girl: [GIRL()],
  };
  const flats = [flat(2, -1, "old"), flat(2, 1, "couple"), flat(1, -1, "kids"), flat(1, 1, "music"), flat(0, -1, "seeds"), flat(0, 1, "girl")];
  const me = { x: 128, y: FLOORS[2], floor: 2, dir: 1 as 1 | -1, moving: false, climb: 0 };
  let goal: { x: number; floor: number; flat: Flat | null } | null = null;
  /** `alba`: la voz que sale de todos los parlantes. */
  let talk: { who: Flat | "me" | "alba"; s: Speech } | null = null;
  let t = 0;
  let busy = 0;
  /** Qué se eligió con la última, y desde cuándo. */
  let asking = false;
  const pick = { sel: 1 };
  let kept: boolean | null = null;
  let end: string[] | null = null;
  let phase: Phase = "off";
  const beats = createBeats(() => !talk);
  /** Los que contestan a la vez, cada uno desde su casa. */
  let chorus: { f: Flat; s: Speech }[] = [];
  /** Adentro de una casa: detrás de la cama o de la mesa. */
  let seat: number | null = null;
  /** Falta que quien juega cuente. */
  let counting = false;
  /** Desde cuándo tiembla todo: los motores arrancan antes de que se la vea. */
  let engines = -1;
  /** Desde cuándo se la ve subir. */
  let risen = -1;
  let glow = 0;
  let dark = 0;
  let darker = 0;
  const home = { plates: 2, bloom: false };
  const television = set.stage.props.filter((p) => p.kind === "tv");
  const tv = (on: boolean) => (set.stage.props = [...set.stage.props.filter((p) => p.kind !== "tv"), ...(on ? television : [])]);

  /** Los chicos la vuelven a prender apenas ella se da vuelta. */
  const relight = new Map<Flat, number>();

  const girl = flats.find((f) => f.kind === "girl")!;
  const rest = () => flats.filter((f) => f !== girl && !f.done).length;
  const answers = () => [button(T.off, 78, 132, 76), button(T.keep, 178, 132, 84)];
  const flatAt = () => flats.find((f) => f.floor === me.floor && Math.abs(doorX(f) - me.x) < 14 && !me.climb) ?? null;
  const say = (who: Flat | "me" | "alba", text: string) => (talk = { who, s: speech(text) });

  function knock(f: Flat) {
    if (phase === "alone") {
      me.dir = f.side;
      audio.knock();
      busy = 0.9;
      if (f === girl) lastWindow();
      return;
    }
    if (phase !== "off" || f.done || f.wait >= 0) return;
    me.dir = f.side;
    audio.knock();
    busy = 0.55;
    if (f === girl) {
      // la última es la última: si todavía queda otra, se espera
      say(f, T.girl);
      asking = true;
      return;
    }
    const list = ANSWERS[f.kind as Exclude<Kind, "girl">];
    const a = list[Math.min(f.knocks, list.length - 1)];
    f.knocks++;
    say(f, T[a.say]);
    if (a.off !== undefined) f.wait = a.off;
  }

  function stepFlats(dt: number) {
    for (const f of flats) {
      if (f.wait < 0) continue;
      f.wait -= dt;
      if (f.wait > 0) continue;
      f.wait = -1;
      f.lit = false;
      audio.switch();
      if (f.kind === "old") tv(false);
      const a = ANSWERS[f.kind as Exclude<Kind, "girl">]?.[f.knocks - 1];
      if (f.kind === "music") say(f, T.music2);
      if (a?.back) relight.set(f, 2.2);
      else f.done = true;
    }
  }

  function walk(hand: Hand, dt: number) {
    let dx = (hand.held("right") ? 1 : 0) - (hand.held("left") ? 1 : 0);
    let dy = (hand.held("down") ? 1 : 0) - (hand.held("up") ? 1 : 0);
    if (dx || dy) goal = null;
    if (hand.tap) {
      const floor = FLOORS.findIndex((y) => hand.tap!.y <= y + 2 && hand.tap!.y > y - 38);
      if (floor >= 0) {
        const side = hand.tap.x < 112 ? -1 : hand.tap.x > 144 ? 1 : 0;
        const f = flats.find((k) => k.floor === floor && k.side === side) ?? null;
        goal = { floor, flat: f, x: f ? doorX(f) - f.side * 9 : STAIRS };
      }
    }
    if (goal && !me.climb) {
      if (goal.floor !== me.floor) {
        if (Math.abs(me.x - STAIRS) > 3) dx = Math.sign(STAIRS - me.x);
        else dy = Math.sign(goal.floor - me.floor);
      } else if (Math.abs(goal.x - me.x) > 1.5) dx = Math.sign(goal.x - me.x);
      else {
        const f = goal.flat;
        goal = null;
        if (f) knock(f);
      }
    }
    me.moving = false;
    if (me.climb) {
      const to = FLOORS[me.floor];
      me.y += Math.sign(to - me.y) * Math.min(Math.abs(to - me.y), CLIMB * dt);
      me.moving = true;
      if (me.y === to) me.climb = 0;
      return;
    }
    if (dy && Math.abs(me.x - STAIRS) < 9 && FLOORS[me.floor + dy] !== undefined) {
      me.floor += dy;
      me.climb = dy;
      me.x = STAIRS;
      return;
    }
    // subir desde cualquier lado del pasillo: primero va hasta la escalera
    if (dy && !dx && FLOORS[me.floor + dy] !== undefined) dx = Math.sign(STAIRS - me.x);
    if (!dx) return;
    me.dir = dx as 1 | -1;
    me.moving = true;
    me.x = Math.max(HALL.a + 7, Math.min(HALL.b - 7, me.x + dx * SPEED * dt));
  }

  // ---------- después de la última ----------

  const inside = (x: number) => ({ run: () => (seat = x), until: () => Math.abs(me.x - x) < 1 });
  const answer = (kind: Kind, text: string): Beat => ({ wait: 0.15, run: () => voice(flats.find((f) => f.kind === kind)!, text), until: (s) => s > 0.75 });
  const count = (text: string): Beat[] => [
    { wait: 0.3, run: () => (counting = true), until: (s) => !counting || s > 7 },
    { run: () => { counting = false; say("me", text); }, until: (s) => s > 1 },
  ];
  function voice(f: Flat, text: string) {
    f.voice = 1;
    chorus.push({ f, s: speech(text) });
    audio.crystal();
  }
  function change(to: Phase) {
    phase = to;
    talk = null;
    goal = null;
    seat = null;
    me.climb = 0;
  }

  /** Se cuenta a oscuras. Empiezan dos y termina contando todo el edificio. */
  const countBeats = (): Beat[] => [
    {},
    { wait: 0.4, run: () => { audio.switch(); if (!kept) girl.lit = false; } },
    ...(kept ? [] : [
      { wait: 1, run: () => { glow = 0.01; say(girl, T.flyer); } },
      { wait: 0.3, run: () => say(girl, T.selfLit) },
    ]),
    { wait: 0.7, run: () => { audio.chime(1); say("alba", T.alba2); } },
    { run: () => say(girl, T.scared) },
    inside(middle(girl) - 15),
    { wait: 0.3, run: () => say("me", T.together) },
    { wait: 0.3, run: () => { engines = 0; audio.planes(); }, until: (s) => s > 1.4 },
    { run: () => say(girl, T.n1), until: (s) => s > 1.1 },
    { run: () => say("me", T.n2), until: (s) => s > 1.1 },
    ...count(T.n3),
    ...count(T.n4),
    { wait: 0.9, run: () => (talk = null) },
    answer("old", T.n5), answer("music", T.n6), answer("kids", T.n7), answer("seeds", T.n8), answer("couple", T.n9),
    { wait: 0.5, run: () => { talk = null; chorus = []; flats.forEach((f) => voice(f, T.n10)); }, until: (s) => s > 2.6 },
    { wait: 0.8, run: () => { chorus = []; say(flats.find((f) => f.kind === "kids")!, T.up); } },
    { run: () => (darker = 1), until: () => dark >= 1 },
    { run: () => { change("roof"); risen = 0; darker = 0; audio.leave(); }, until: () => risen > 6.6 },
    ...([["kids", T.r1], ["seeds", T.r2], ["couple", T.r3]] as const).map(([kind, text]): Beat => ({ wait: 0.5, run: () => say(flats.find((f) => f.kind === kind)!, text) })),
    { until: () => risen > RISES * 0.8 },
    { run: () => say(girl, T.r4) },
    { wait: 0.7, run: () => say("me", T.r5) },
    { until: (s) => s > 1.6 },
    { run: () => (darker = 1), until: () => dark >= 1 },
    { run: () => { change("count"); darker = 0; engines = -1; Object.assign(me, { x: HALL.b - 9, dir: -1 }); }, until: () => dark <= 0.1 },
    { run: () => say(flats[0], T.oldLate) },
    { wait: 0.4, run: () => say("me", T.over) },
    { run: () => { change("on"); girl.done = true; for (const f of flats) if (f !== girl) f.done = false; } },
  ];

  /** Esta vez no hace falta golpear: la luz vuelve donde ella pasa. */
  function light(f: Flat) {
    const all = flats.every((k) => k.done || k === f);
    if (f.kind === "couple") {
      if (!f.lit) {
        f.lit = true;
        home.plates = 3;
        audio.switch();
        if (!all) say(f, T.coupleOn);
      }
      if (!all) return;
      f.done = true;
      change("table");
      beats.start([
        { wait: 0.3, run: () => say(f, T.plates) },
        inside(middle(f)),
        { until: (s) => s > 4.2 },
        { run: () => (darker = 1), until: (s) => s > 1.8 },
        { run: empty, until: (s) => s > 1.2 },
      ]);
      return;
    }
    f.done = true;
    if (f.kind === "kids") return void say("me", T.kidsOn);
    f.lit = true;
    audio.switch();
    if (f.kind === "old") tv(true);
    if (f.kind === "seeds") home.bloom = true;
    say(f, f.kind === "old" ? T.oldOn : f.kind === "seeds" ? T.seedsOn : T.musicOn);
  }

  /** Muchos años después. Queda ella, y queda el osito. */
  function empty() {
    change("alone");
    tv(false);
    Object.assign(home, { plates: 0, bloom: false });
    for (const f of flats) Object.assign(f, { lit: false, done: true, voice: 0 });
    girl.done = false;
    Object.assign(me, { x: 118, y: FLOORS[2], floor: 2, dir: 1 });
    darker = 0;
  }
  function lastWindow() {
    girl.done = true;
    beats.start([
      { wait: 1.4, run: () => audio.knock(), until: (s) => s > 1.6 },
      inside(middle(girl) - 1),
      { wait: 0.9, run: () => { girl.lit = true; audio.switch(); }, until: (s) => s > 4.6 },
      { run: () => (end = [T.end1, T.end2, T.end3]) },
    ]);
  }

  say("alba", T.alba);

  /** Los pasos que da sola, adentro de una casa. */
  function stepSeat(dt: number) {
    me.moving = seat !== null && Math.abs(seat - me.x) >= 1;
    if (seat === null || !me.moving) return;
    me.dir = seat > me.x ? 1 : -1;
    me.x += me.dir * Math.min(Math.abs(seat - me.x), 34 * dt);
  }

  function step(hand: Hand, dt: number) {
    t += dt;
    const go = hand.pressed("jump") || hand.pressed("confirm") || hand.pressed("dash");
    for (const [f, left] of relight) {
      relight.set(f, left - dt);
      if (left - dt > 0) continue;
      relight.delete(f);
      f.lit = true;
      audio.switch();
    }
    if (engines >= 0) engines += dt;
    if (risen >= 0) risen += dt;
    if (glow) glow = Math.min(1, glow + dt * 0.5);
    dark += Math.max(-dt * 0.8, Math.min(dt * 0.8, darker - dark));
    for (const f of flats) f.voice = Math.max(0, f.voice - dt * 0.3);
    for (const c of chorus) stepSpeech(c.s, dt, audio);
    chorus = chorus.filter((c) => c.s.age < 2.4);
    if (talk) {
      stepSpeech(talk.s, dt, audio);
      const skip = phase !== "off" && !counting && (go || hand.tap) && talk.s.age > 0.8;
      if (!asking && (isRead(talk.s) || skip)) talk = null;
    }
    stepFlats(dt);
    if (asking) {
      const n = choose(hand, answers(), pick, audio);
      if (n === null || talk!.s.age < 0.6) return;
      asking = false;
      kept = n === 1;
      audio.confirm();
      change("count");
      say("me", kept ? T.keepSay : T.offSay);
      return beats.start(countBeats());
    }
    if (counting && (go || hand.tap)) {
      counting = false;
      return;
    }
    if (beats.busy()) {
      stepSeat(dt);
      return beats.step(dt);
    }
    busy -= dt;
    if (busy > 0) return void (me.moving = false);
    walk(hand, dt);
    const near = flatAt();
    if (!near) return;
    if (phase === "on") return void (near.done || light(near));
    if (!go || me.moving) return;
    if (phase === "alone") return knock(near);
    if (near === girl && rest()) {
      // golpea igual, pero le contesta el volador: que vuelva al final
      audio.knock();
      busy = 0.5;
      say(girl, T.flyer);
    } else knock(near);
  }

  // ---------- dibujo ----------

  /** Los reflectores de la fiesta. */
  function drawSky(g: G) {
    for (const [k, x] of [[0, 6], [1.7, 250]]) {
      const a = Math.sin(t * 0.45 + k) * 0.5 - Math.PI / 2;
      g.globalAlpha = 0.1;
      for (let d = 8; d < 140; d += 2) dot(g, x + Math.cos(a) * d - d * 0.06, 126 + Math.sin(a) * d, PAL.sparkLight, 2 + d * 0.12, 2);
      g.globalAlpha = 1;
    }
  }
  /** Cuánto tiembla el edificio con los motores. */
  const quake = () => (engines < 0 ? 0 : Math.max(0, 1 - Math.abs(engines - 12) / 6));
  function drawDust(g: G) {
    if (quake() <= 0) return;
    for (let i = 0; i < 26; i++) {
      const fall = (t * (0.5 + (i % 5) * 0.09) + i * 0.37) % 1;
      const floor = FLOORS[i % 3];
      if ((i % 7) / 7 < quake()) dot(g, (i % 2 ? RIGHT.a : LEFT.a) + ((i * 23) % 60), floor - 33 + fall * 31, PAL.stoneLight, 1, i % 4 ? 1 : 2);
    }
  }

  const flyerAt = (f: Flat) => ({ x: middle(f) + 13, y: FLOORS[f.floor] - 16 + Math.sin(t * 3) * 1.5 });
  const sleeps = (f: Flat) => phase === "on" || phase === "table" ? f.kind === "kids" || f === girl : false;

  /** La cortina corrida: de afuera se ve apenas. */
  const shaded = () => kept === true && phase !== "alone";

  function drawFlat(g: G, f: Flat) {
    const mid = middle(f);
    const y = FLOORS[f.floor];
    drawHome(g, f.kind, mid - 32, y, home);
    // la lámpara cuelga del techo
    dot(g, mid, y - 32, PAL.void, 1, 5);
    dot(g, mid - 4, y - 27, PAL.void, 9, 4);
    dot(g, mid - 3, y - 27, f.lit ? PAL.gold : PAL.metalDark, 7, 2);
    if (f.lit) dot(g, mid - 1, y - 25, PAL.emberHot, 3, 1);
    const spots = f.kind === "couple" ? [mid - 13, mid + 13] : f.kind === "kids" ? [mid - 4, mid + 12] : f.kind === "music" ? [mid + 4] : f.kind === "girl" ? [mid - 7] : [mid + 2];
    if (sleeps(f)) drawAsleep(g, f.kind, mid - 32, y);
    else if (phase !== "alone") people[f.kind].forEach((p, i) => drawPerson(g, p, spots[i], y - 1, f.side < 0 ? 1 : -1, t + i, f.kind === "kids" && f.lit && Math.sin(t * 2 + i) > 0));
    if (f === girl && phase !== "alone") drawFlyer(g, { ...flyerAt(f), lookX: -0.6, lookY: 0.2, eye: sleeps(f) || (glow > 0 && glow < 1) ? "closed" : "open", light: Math.max(glow, f.lit ? 0.6 : 0.1), drag: 0, rotors: true }, t);
    // la ventana que da a la calle, y la puerta al pasillo
    const wx = f.side < 0 ? 24 : 224;
    dot(g, wx, y - 24, PAL.void, 8, 14);
    dot(g, wx + 1, y - 23, f.lit ? (f === girl && shaded() ? PAL.goldDark : PAL.gold) : PAL.roomDeep, 6, 12);
    dot(g, wx + 4, y - 23, PAL.void, 1, 12);
    const dx = f.side < 0 ? 99 : 153;
    dot(g, dx, y - 24, PAL.void, 4, 24);
    dot(g, dx + 1, y - 23, PAL.wood, 2, 23);
    dot(g, dx + 1, y - 12, PAL.gold, 1, 2);
  }

  function drawStairs(g: G) {
    for (const [i, y] of [FLOORS[2], FLOORS[1]].entries()) for (let j = 0; j < 40; j += 4) {
      const x = STAIRS - 9 + (i ? 14 - j / 3 : j / 3);
      dot(g, x, y - j - 1, PAL.void, 7, 3);
      dot(g, x + 1, y - j - 1, PAL.woodDark, 5, 1);
    }
  }

  function lights(): Light[] {
    const out: Light[] = [{ x: me.x + me.dir * 6, y: me.y - 8, r: 25, a: 0.75, tint: "ember" }];
    for (const f of flats) {
      const [x, y] = [middle(f), FLOORS[f.floor]];
      if (f.lit) out.push({ x, y: y - 20, r: 43, a: 1, tint: "gold" }, { x: f.side < 0 ? 20 : 236, y: y - 17, r: f === girl && shaded() ? 7 : phase === "alone" ? 40 : 22, a: 0.55, tint: "gold" });
      if (f.voice > 0) out.push({ x, y: y - 12, r: 16 + f.voice * 16, a: 0.4 + f.voice * 0.5, tint: "ember" });
      if (sleeps(f)) out.push({ x: x - 16, y: y - 16, r: 20, a: 0.4, tint: "spark" });
      if (f === girl && glow && phase !== "alone") out.push({ ...flyerAt(f), r: 14 + glow * 24 + Math.sin(t * 3) * 1.5, a: 0.95, tint: "spark" });
    }
    return out;
  }

  /** En la terraza están todos, de izquierda a derecha. */
  const ROW: [Kind, number][] = [["seeds", 34], ["old", 56], ["kids", 78], ["kids", 92], ["couple", 172], ["couple", 186], ["music", 212]];
  const seen: Partial<Record<Kind, number>> = {};
  const launch = createLaunch([
    ...ROW.map(([kind, x]) => {
      const n = seen[kind] ?? 0;
      seen[kind] = n + 1;
      return { p: people[kind][n], x };
    }),
    { p: people.girl[0], x: 116 }, { p: nelida, x: 136 },
  ], 104);
  const roofX = (who: Flat | "me" | "alba") => (who === "me" ? 136 : who === "alba" ? 128 : who === girl ? 116 : ROW.find(([kind]) => kind === who.kind)![1]);

  function drawRoof(g: G, sprites: SpriteBank) {
    launch.draw(g, risen, t, sprites);
    if (talk) drawSpeech(g, talk.s, roofX(talk.who), ROOF - 20);
    fade(g, STAGE_W, STAGE_H, dark);
  }

  function draw(g: G, sprites: SpriteBank) {
    if (phase === "roof") return drawRoof(g, sprites);
    g.save();
    g.translate(Math.round(Math.sin(t * 47) * quake() * 0.9), 0);
    // sentada en la cama o a la mesa queda detrás del mueble
    const sat = seat !== null && !me.moving && Math.abs(me.x - 128) > 40 && phase !== "alone";
    const drawMe = (c: G) => drawPerson(c, nelida, me.x, me.y - (sat ? 4 : 1), phase === "alone" && seat !== null && !me.moving ? -1 : me.dir, t, me.moving);
    set.draw(g, t, sprites, {
      ambient: 0.13, lights: lights(), behind: drawSky,
      among: (c) => {
        drawStairs(c);
        if (sat) drawMe(c);
        for (const f of flats) drawFlat(c, f);
        if (!sat) drawMe(c);
        drawDust(c);
      },
    });
    const free = !beats.busy() && !asking;
    const pending = (f: Flat) => phase === "off" ? f === flatAt() && !talk && f.wait < 0 && !f.done : !f.done && !(f.kind === "couple" && f.lit && rest() > 1);
    for (const f of flats) {
      if (!free || !pending(f)) continue;
      const bob = Math.round(Math.sin(t * 5));
      for (let i = 0; i < 3; i++) dot(g, doorX(f) - 2 + i, FLOORS[f.floor] - 30 + i + bob, PAL.gold, 5 - i * 2, 1);
    }
    if (kept === null) {
      drawText(g, `${rest() + (girl.done ? 0 : 1)}`, 7, 6, PAL.gold, 1, PAL.void);
      dot(g, 14, 6, PAL.gold, 4, 5);
    }
    for (const c of chorus) drawSpeech(g, c.s, middle(c.f), FLOORS[c.f.floor] - 19);
    if (talk) {
      const f = talk.who;
      if (f === "me") drawSpeech(g, talk.s, me.x, me.y - 19);
      else if (f === "alba") drawSpeech(g, talk.s, 128, 30, "city");
      else drawSpeech(g, talk.s, f === girl ? middle(f) - 5 : middle(f), FLOORS[f.floor] - 19, talk.s.text === T.flyer ? "d33" : "folk");
    }
    if (asking && talk!.s.age > 0.6) answers().forEach((b, i) => drawButton(g, b, i === pick.sel || touch()));
    if (counting && t % 0.9 < 0.6) drawTextCentered(g, touch() ? T.countTouch : T.count, STAGE_W / 2, 140, PAL.sparkLight, 1, PAL.void);
    g.restore();
    fade(g, STAGE_W, STAGE_H, dark);
  }

  const song = () => (phase === "off" ? "apagon" : phase === "count" ? "apagon~" : phase === "roof" ? "vecinos" : phase === "alone" ? "valija~" : "vecinos");
  return { step, draw, song, ending: () => end };
}
