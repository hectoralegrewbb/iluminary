import { span, type G } from "@/game/cutKit";
import { drawFlyer } from "@/game/cast/flyerArt";
import { box, type Metal } from "@/game/decor/forge";
import { dot } from "@/game/decor/kit";
import { drawText } from "@/game/font";
import type { Light } from "@/game/lighting";
import { PAL } from "@/game/palette";
import type { SpriteBank } from "@/game/sprites";
import { GIRL, STAGE_W, button, choose, drawButton, drawPerson, drawSpeech, isRead, person, speech, stepSpeech, type Hand, type Host, type Person, type Play, type Speech } from "@/game/memories/kit";
import { createSet, type SetSpec } from "@/game/memories/set";
import { MEMORY_TEXTS } from "@/game/memories/texts";

/**
 * La última ventana. El revés de b10s: hay que apagar un edificio, puerta por puerta, antes de que pasen
 * los aviones. Nadie pierde: los aviones esperan a que quede una sola.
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
  },
};

type Kind = "couple" | "old" | "music" | "kids" | "seeds" | "girl";
type Flat = { floor: number; side: -1 | 1; kind: Kind; lit: boolean; /** Cuántas veces ya le golpearon. */ knocks: number; /** Lo que tarda en apagar después de contestar. */ wait: number; done: boolean };
const flat = (floor: number, side: -1 | 1, kind: Kind): Flat => ({ floor, side, kind, lit: true, knocks: 0, wait: -1, done: false });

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
  let talk: { who: Flat | "me"; s: Speech } | null = null;
  let t = 0;
  let busy = 0;
  /** Qué se eligió con la última, y desde cuándo. */
  let asking = false;
  const pick = { sel: 1 };
  let kept: boolean | null = null;
  let since = 0;
  let siren = 3;
  let counted = false;
  let end: string[] | null = null;

  /** Los chicos la vuelven a prender apenas ella se da vuelta. */
  const relight = new Map<Flat, number>();

  const girl = flats.find((f) => f.kind === "girl")!;
  const rest = () => flats.filter((f) => f !== girl && !f.done).length;
  const answers = () => [button(T.off, 78, 132, 76), button(T.keep, 178, 132, 84)];
  const flatAt = () => flats.find((f) => f.floor === me.floor && Math.abs(doorX(f) - me.x) < 14 && !me.climb) ?? null;
  const say = (who: Flat | "me", text: string) => (talk = { who, s: speech(text) });

  function knock(f: Flat) {
    if (f.done || f.wait >= 0) return;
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
      if (f.kind === "old") set.stage.props = set.stage.props.filter((p) => p.kind !== "tv");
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

  function step(hand: Hand, dt: number) {
    t += dt;
    for (const [f, left] of relight) {
      relight.set(f, left - dt);
      if (left - dt > 0) continue;
      relight.delete(f);
      f.lit = true;
      audio.switch();
    }
    siren -= dt;
    if (siren <= 0 && kept === null) {
      audio.siren();
      siren = 6.5;
    }
    if (talk) {
      stepSpeech(talk.s, dt, audio);
      if (!asking && isRead(talk.s)) talk = null;
    }
    stepFlats(dt);
    if (kept !== null) return after(dt);
    if (asking) {
      const n = choose(hand, answers(), pick, audio);
      if (n === null || talk!.s.age < 0.6) return;
      asking = false;
      kept = n === 1;
      audio.confirm();
      say("me", kept ? T.keepSay : T.offSay);
      return;
    }
    busy -= dt;
    if (busy > 0) return void (me.moving = false);
    walk(hand, dt);
    const near = flatAt();
    if (near && (hand.pressed("jump") || hand.pressed("confirm") || hand.pressed("dash")) && !me.moving) {
      if (near === girl && rest()) {
        // golpea igual, pero le contesta el volador: que vuelva al final
        audio.knock();
        busy = 0.5;
        say(girl, T.flyer);
      } else knock(near);
    }
  }

  /** Pasan los aviones, y se ve qué quedó encendido. */
  function after(dt: number) {
    since += dt;
    if (since > 1.4 && girl.lit && !kept) {
      girl.lit = false;
      girl.done = true;
      audio.switch();
    }
    if (since > 3 && since - dt <= 3) audio.planes();
    if (since > 6 && !counted) {
      counted = true;
      say(girl, T.flyer);
    }
    if (since > 10.5) end = [kept ? T.endKeep1 : T.endOff1, T.end2];
  }

  // ---------- dibujo ----------

  /** Los reflectores buscan desde abajo, y al final pasan los aviones. */
  function drawSky(g: G) {
    for (const [k, x] of [[0, 6], [1.7, 250]]) {
      const a = Math.sin(t * 0.45 + k) * 0.5 - Math.PI / 2;
      g.globalAlpha = 0.1;
      for (let d = 8; d < 140; d += 2) dot(g, x + Math.cos(a) * d - d * 0.06, 126 + Math.sin(a) * d, PAL.sparkLight, 2 + d * 0.12, 2);
      g.globalAlpha = 1;
    }
  }
  function drawPlanes(g: G) {
    const fly = span(since, 3, 8.5);
    if (kept === null || fly <= 0 || fly >= 1) return;
    for (let i = 0; i < 5; i++) {
      const x = Math.round(-40 + fly * (STAGE_W + 110) - Math.abs(i - 2) * 13);
      const y = 1 + i * 3;
      dot(g, x, y, PAL.stoneDark, 9, 2);
      dot(g, x + 4, y - 3, PAL.stoneDark, 2, 8);
      if (Math.floor(t * 3 + i) % 3 === 0) dot(g, x + 9, y, PAL.emberDark);
    }
  }

  /** La luz propia del volador, cuando se prende solo. */
  const own = () => !girl.lit && since > 6;
  const flyerAt = (f: Flat) => ({ x: middle(f) + 13, y: FLOORS[f.floor] - 16 + Math.sin(t * 3) * 1.5 });

  function drawFlat(g: G, f: Flat) {
    const mid = middle(f);
    const y = FLOORS[f.floor];
    furniture(g, f.kind, mid - 32, y);
    // la lámpara cuelga del techo
    dot(g, mid, y - 32, PAL.void, 1, 5);
    dot(g, mid - 4, y - 27, PAL.void, 9, 4);
    dot(g, mid - 3, y - 27, f.lit ? PAL.gold : PAL.metalDark, 7, 2);
    if (f.lit) dot(g, mid - 1, y - 25, PAL.emberHot, 3, 1);
    const spots = f.kind === "couple" ? [mid - 13, mid + 13] : f.kind === "kids" ? [mid - 4, mid + 12] : f.kind === "music" ? [mid + 4] : f.kind === "girl" ? [mid - 7] : [mid + 2];
    people[f.kind].forEach((p, i) => drawPerson(g, p, spots[i], y - 1, f.side < 0 ? 1 : -1, t + i, f.kind === "kids" && f.lit && Math.sin(t * 2 + i) > 0));
    if (f === girl) {
      const at = flyerAt(f);
      drawFlyer(g, { ...at, lookX: -0.6, lookY: 0.2, eye: own() ? "closed" : "open", light: own() ? 1 : f.lit ? 0.6 : 0.1, drag: 0, rotors: true }, t);
    }
    // la ventana que da a la calle, y la puerta al pasillo
    const wx = f.side < 0 ? 24 : 224;
    dot(g, wx, y - 24, PAL.void, 8, 14);
    dot(g, wx + 1, y - 23, f.lit ? (f === girl && kept ? PAL.goldDark : PAL.gold) : PAL.roomDeep, 6, 12);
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
      if (f.lit) out.push({ x, y: y - 20, r: 43, a: 1, tint: "gold" }, { x: f.side < 0 ? 20 : 236, y: y - 17, r: f === girl && kept ? 7 : 22, a: 0.55, tint: "gold" });
      if (f === girl && own()) {
        const at = flyerAt(f);
        out.push({ ...at, r: 14 + span(since, 6, 8) * 24 + Math.sin(t * 3) * 1.5, a: 0.95, tint: "spark" });
      }
    }
    return out;
  }

  function draw(g: G, sprites: SpriteBank) {
    set.draw(g, t, sprites, {
      ambient: 0.13, lights: lights(), behind: drawSky,
      among: (c) => {
        drawPlanes(c);
        drawStairs(c);
        for (const f of flats) drawFlat(c, f);
        drawPerson(c, nelida, me.x, me.y - 1, me.dir, t, me.moving);
      },
    });
    const near = flatAt();
    if (near && !talk && kept === null && near.wait < 0 && !near.done) {
      const bob = Math.round(Math.sin(t * 5));
      for (let i = 0; i < 3; i++) dot(g, doorX(near) - 2 + i, FLOORS[near.floor] - 30 + i + bob, PAL.gold, 5 - i * 2, 1);
    }
    if (kept === null) {
      drawText(g, `${rest() + (girl.done ? 0 : 1)}`, 7, 6, PAL.gold, 1, PAL.void);
      dot(g, 14, 6, PAL.gold, 4, 5);
    }
    if (talk) {
      const f = talk.who;
      if (f === "me") drawSpeech(g, talk.s, me.x, me.y - 19);
      else drawSpeech(g, talk.s, f === girl ? middle(f) - 5 : middle(f), FLOORS[f.floor] - 19, talk.s.text === T.flyer ? "d33" : "folk");
    }
    if (asking && talk!.s.age > 0.6) answers().forEach((b, i) => drawButton(g, b, i === pick.sel || touch()));
  }

  return { step, draw, ending: () => end };
}

const WOOD: Metal = [PAL.woodLight, PAL.wood, PAL.woodDark];
const DARK: Metal = [PAL.stoneEdge, PAL.stone, PAL.stoneDark];

/** Los muebles de cada casa: alcanzan para saber quién vive. `x` es donde empieza el cuarto, de 64 píxeles. */
function furniture(g: G, kind: Kind, x: number, y: number) {
  const legs = (...at: number[]) => at.forEach((k) => dot(g, x + k, y - 7, PAL.void, 2, 7));
  switch (kind) {
    case "couple":
      legs(24, 38);
      box(g, x + 21, y - 10, 22, 4, WOOD, 0.05);
      for (const k of [25, 36]) dot(g, x + k, y - 11, PAL.bone, 3, 1);
      return;
    case "old":
      // el sillón, frente al televisor
      box(g, x + 38, y - 15, 5, 14, [PAL.room, PAL.roomLight, PAL.roomDark], 0.06);
      box(g, x + 28, y - 8, 14, 8, [PAL.roomLight, PAL.room, PAL.roomDark], 0.06);
      return;
    case "music":
      // piano de pared
      box(g, x + 8, y - 21, 16, 21, DARK, 0.03);
      box(g, x + 22, y - 12, 9, 4, DARK, 0);
      dot(g, x + 23, y - 12, PAL.bone, 7, 1);
      dot(g, x + 26, y - 8, PAL.void, 2, 8);
      dot(g, x + 11, y - 25, PAL.paper, 8, 4);
      return;
    case "kids":
      // la cama de arriba y la de abajo
      for (const k of [6, 28]) dot(g, x + k, y - 24, PAL.void, 2, 24);
      for (const [k, c] of [[21, PAL.spark], [8, PAL.paint]] as const) {
        box(g, x + 6, y - k, 24, 5, WOOD, 0.04);
        dot(g, x + 13, y - k - 2, c, 15, 3);
        dot(g, x + 8, y - k - 2, PAL.bone, 5, 2);
      }
      return;
    case "seeds":
      legs(6, 27);
      box(g, x + 4, y - 10, 27, 4, WOOD, 0.05);
      for (let i = 0; i < 4; i++) {
        box(g, x + 5 + i * 6, y - 15, 6, 5, [PAL.rustLight, PAL.rust, PAL.brick], 0);
        dot(g, x + 8 + i * 6, y - 18 - (i % 2), PAL.mossLight, 1, 3 + (i % 2));
        if (i % 2) dot(g, x + 9 + i * 6, y - 19, PAL.leaf);
      }
      return;
    case "girl":
      box(g, x + 4, y - 7, 18, 7, WOOD, 0.04);
      dot(g, x + 5, y - 9, PAL.bone, 5, 2);
      dot(g, x + 10, y - 9, PAL.goldDark, 11, 3);
  }
}
