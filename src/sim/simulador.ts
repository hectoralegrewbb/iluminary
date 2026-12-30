import { actionFlash } from "@/game/actionLight";
import { caught, startChase, stepChase, type Chase } from "@/game/chase";
import { allSwitched, applyGates, createDevices, resetDevices, stepDevices, touchesLaser, type Devices } from "@/game/devices";
import { createFoes, touchesFoe, type Foe } from "@/game/foes";
import { createGadgets, stepGadgets, windFor, type Gadgets } from "@/game/gadgets";
import { createFists, stepFists, touchesFist, type Fist } from "@/game/giant/fists";
import { touchesHazard } from "@/game/hazards";
import { T_EMPTY, T_ONEWAY, T_SOLID, T_THORN, TILE, buildGrid, staticGrid, cellAt, type Grid, type LevelDef } from "@/game/levelTypes";
import type { Light } from "@/game/lighting";
import { HERO_H, HERO_W, createPlayer, stepPlayer, type Player, type PlayerInput } from "@/game/player";
import { createSentinels, stepSentinels, touchesSentinel, type Sentinel } from "@/game/sentinels";
import { solidPlatforms, updateCrystals, updateMovers, type Crystal, type Mover, type Stage } from "@/game/stage";
import { createRigs, settleRigs, stepChutes, type Rigs } from "@/game/rigs/rigs";
import { createStreet, stepAwnings, type Street } from "@/game/street/street";
import { strongLightOf } from "@/game/strongLight";
import { HOLDS, breathe, createWater, resetWater, shocked, soakOf, valveChannels, type Water } from "@/game/water/water";

/**
 * Juega un nivel sin dibujarlo, con la misma física y los mismos elementos que el juego,
 * y busca una secuencia de botones que llegue a un punto.
 */

const DT = 1 / 60;

type Flash = Light & { life: number; max: number };

export type World = {
  p: Player;
  t: number;
  flashes: Flash[];
  crystals: number[];
  crumbles: { state: 0 | 1 | 2; t: number }[];
  curtains: number[];
  orbs: number[];
  freeze: number;
  switches: boolean[];
  /** Segundos que le quedan a cada uno, y si ya se tocó. */
  left: number[];
  used: boolean[];
  sentinels: Sentinel[];
  chase: Chase | null;
  /** En qué momento está cada puñetazo. */
  fists: number[];
  pools: { level: number; rising: boolean }[];
  breath: number;
  loads: number[];
  /** Cuánto bajó cada contrapeso. */
  hoists: number[];
};

export type Use = "resorte" | "recarga" | "losa" | "hollin" | "cristal" | "chapa" | "viento" | "corriente" | "estallido" | "muro" | "doble" | "valvula" | "flotador" | "senda" | "toldo" | "tren" | "contrapeso" | "tubo";

export type SolveOptions = {
  /** Cuadros que se mantiene cada decisión: más alto = botones más torpes. */
  hold?: number;
  /** Píxeles extra de peligro alrededor de cables y marañas. */
  grow?: number;
  dash?: boolean;
  /** Lo que no se puede usar. Sirve para saber si una sala lo exige. */
  ban?: Use[];
  maxNodes?: number;
  t0?: number;
};

/** `reach` es el tramo más largo sin pisar suelo firme, en segundos. */
export type Solution = { frames: number; reach: number; presses: number; uses: Set<Use>; nodes: number; path: { x: number; y: number }[]; moves: { move: Move; frames: number }[]; end: World };

/** `sw`: en vez de llegar a un punto, tocar ese interruptor. `whole`: no cuenta hasta haber activado todo. */
export type Target = { x: number; y: number; r: number; sw?: number; whole?: boolean };

export type Move = { moveX: -1 | 0 | 1; up: boolean; down: boolean; jump: boolean; press: boolean; dash: boolean };

type Node = { w: World; g: number; parent: Node | null; uses: number; presses: number; move?: Move; frames?: number };

const USES: Use[] = ["resorte", "recarga", "losa", "hollin", "cristal", "chapa", "viento", "corriente", "estallido", "muro", "doble", "valvula", "flotador", "senda", "toldo", "tren", "contrapeso", "tubo"];
/** Qué se usa al pisar cada plataforma, por la letra de su id. */
const RIDES: Record<string, Use> = { c: "cristal", r: "flotador", z: "senda", v: "tren", k: "contrapeso" };
const bit = (u: Use) => 1 << USES.indexOf(u);

export class LevelSim {
  readonly grid: Grid;
  private readonly gadgets: Gadgets;
  private readonly movers: Mover[];
  private readonly crystals: Crystal[];
  private readonly foes: Foe[];
  private readonly devices: Devices;
  /** Circuitos que abren camino sin ser compuertas: válvulas y sendas. */
  private readonly paths: Set<number>;
  private readonly sleepers: Sentinel[];
  private readonly water: Water;
  private readonly fists: Fist[];
  private readonly street: Street;
  private readonly rigs: Rigs;
  private readonly valves: Set<number>;
  private readonly stage: Stage;

  constructor(readonly def: LevelDef) {
    this.grid = buildGrid(def);
    this.gadgets = createGadgets(def);
    this.movers = def.movers.map((m, i) => ({
      id: `m${i}`, x: m.x * TILE, y: m.y * TILE, w: m.w * TILE, h: m.h * TILE, dx: 0, dy: 0,
      ox: m.x * TILE, oy: m.y * TILE, axis: m.axis, amp: m.amp * TILE, period: m.period, phase: m.phase ?? 0,
    }));
    this.crystals = (def.lightPlats ?? []).map((c, i) => ({ id: `c${i}`, x: c.x * TILE, y: c.y * TILE, w: c.w * TILE, h: 4, energy: 0, flicker: 0 }));
    const still = staticGrid(def);
    this.foes = createFoes(def.foes, still);
    this.devices = createDevices(def.devices, still);
    this.sleepers = createSentinels(def.foes, still);
    this.water = createWater(def.waters, still);
    this.valves = valveChannels(def);
    this.paths = new Set([...this.valves, ...(def.streets ?? []).flatMap((s) => (s.channel ? [s.channel] : []))]);
    this.fists = createFists(def.giants);
    this.street = createStreet(def);
    this.rigs = createRigs(def, this.grid);
    this.stage = { movers: this.movers, crystals: this.crystals, foes: this.foes, water: this.water, devices: this.devices, street: this.street, rigs: this.rigs, gadgets: this.gadgets, t: 0 } as unknown as Stage;
  }

  start(feetX: number, feetY: number, t0: number): World {
    this.devices.switches.forEach((s) => (s.on = false));
    resetDevices(this.devices, this.grid);
    resetWater(this.water, this.devices, { x: feetX * TILE + TILE / 2, y: feetY * TILE }, t0);
    return {
      p: createPlayer(feetX * TILE + TILE / 2, feetY * TILE),
      t: t0,
      flashes: [],
      crystals: this.crystals.map(() => 0),
      crumbles: this.gadgets.crumbles.map(() => ({ state: 0 as const, t: 0 })),
      curtains: this.gadgets.curtains.map(() => 0),
      orbs: this.gadgets.orbs.map(() => 0),
      freeze: 0,
      switches: this.devices.switches.map(() => false),
      left: this.devices.switches.map(() => 0),
      used: this.devices.switches.map(() => false),
      sentinels: this.sleepers,
      chase: startChase(this.def, feetX * TILE, feetX === this.def.spawn.x),
      fists: this.fists.map(() => -1),
      pools: this.water.pools.map((p) => ({ level: p.level, rising: false })),
      breath: 1,
      loads: this.water.rafts.map(() => 0),
      hoists: this.rigs.hoists.map(() => 0),
    };
  }

  private load(w: World) {
    const g = this.gadgets;
    this.stage.t = w.t;
    this.devices.switches.forEach((s, i) => Object.assign(s, { on: w.switches[i], left: w.left[i], used: w.used[i] }));
    this.water.pools.forEach((p, i) => Object.assign(p, w.pools[i]));
    this.water.breath = w.breath;
    this.fists.forEach((f, i) => (f.t = w.fists[i]));
    this.water.rafts.forEach((r, i) => (r.load = w.loads[i]));
    this.rigs.hoists.forEach((h, i) => (h.load = w.hoists[i]));
    settleRigs(this.rigs, w.t);
    updateMovers(this.stage, 0);
    this.crystals.forEach((c, i) => (c.energy = w.crystals[i]));
    g.crumbles.forEach((c, i) => {
      c.state = w.crumbles[i].state;
      c.t = w.crumbles[i].t;
      this.grid.cells[c.ty * this.grid.w + c.tx] = c.state === 2 ? T_EMPTY : T_SOLID;
    });
    g.curtains.forEach((c, i) => {
      c.open = w.curtains[i];
      this.grid.cells[c.ty * this.grid.w + c.tx] = c.open > 0 ? T_EMPTY : T_SOLID;
    });
    g.orbs.forEach((o, i) => (o.cool = w.orbs[i]));
    if (this.devices.gates.length) applyGates(this.devices, this.grid);
  }

  /** Juega `frames` cuadros con los mismos botones. Devuelve null si el robot se pierde. */
  play(from: World, m: Move, frames: number, grow: number, target: Target, ban = 0): { w: World; uses: number; frames: number; hit: boolean } | null {
    this.load(from);
    const p: Player = { ...from.p };
    let flashes = from.flashes.map((f) => ({ ...f }));
    let freeze = from.freeze;
    const sentinels = from.sentinels.map((s) => ({ ...s }));
    const chase = from.chase && { ...from.chase };
    let uses = 0;
    let hit = false;
    let n = 0;
    for (; n < frames; n++) {
      flashes.forEach((f) => (f.life -= DT));
      flashes = flashes.filter((f) => f.life > 0);
      if (freeze > 0) {
        freeze -= DT;
        continue;
      }
      updateMovers(this.stage, DT, p);
      const soak = soakOf(this.water, p);
      const wind = windFor(this.gadgets, this.grid, p);
      if (wind.windUp) uses |= bit("corriente");
      if (wind.windX) uses |= bit("viento");
      const inp: PlayerInput = { ...wind, wet: soak.wet, pour: soak.pour, moveX: m.moveX, up: m.up, down: m.down, jump: m.jump, jumpPressed: m.press && n === 0, dashPressed: m.dash && n === 0 };
      for (const e of stepPlayer(p, inp, this.grid, solidPlatforms(this.stage), DT)) {
        const f = actionFlash(e, p);
        if (f) flashes.push({ x: f.x, y: f.y, r: f.r, a: f.a, tint: f.tint, life: f.life, max: f.life });
        if (e.type === "dash") {
          uses |= bit("estallido");
          freeze = 0.035;
        }
        if (e.type === "walljump") uses |= bit("muro");
        if (e.type === "djump") uses |= bit("doble");
      }
      if (p.rideId) uses |= bit(RIDES[p.rideId[0]] ?? "chapa");
      if (stepAwnings(this.street, p, DT).length) uses |= bit("toldo");
      if (stepChutes(this.rigs, p)) uses |= bit("tubo");
      const strong = strongLightOf(flashes);
      const on = this.valves.size ? this.devices.switches.map((s) => s.on) : [];
      stepDevices(this.devices, this.grid, p, DT, strong);
      if (on.length && this.devices.switches.some((s, i) => s.on && !on[i] && this.valves.has(s.channel))) uses |= bit("valvula");
      const wet = soakOf(this.water, p);
      if (breathe(this.water, wet, DT) || shocked(this.water, wet, this.stage.t)) return null;
      stepSentinels(sentinels, p.x + HERO_W / 2, DT, strong);
      if (chase) stepChase(chase, p, DT);
      if (this.fists.length) stepFists(this.fists, { x: p.x + HERO_W / 2, y: p.y + HERO_H }, DT);
      for (const e of stepGadgets(this.gadgets, this.grid, p, DT, strong, true)) {
        if (e.type === "spring") uses |= bit("resorte");
        if (e.type === "orb") {
          uses |= bit("recarga");
          freeze = Math.max(freeze, 0.03);
          flashes.push({ x: e.x, y: e.y, r: 80, a: 0.9, tint: "spark", life: 0.6, max: 0.6 });
        }
        if (e.type === "crumbleShake") uses |= bit("losa");
        if (e.type === "curtainOpen") uses |= bit("hollin");
      }
      const live = flashes.map((f) => {
        const k = f.life / f.max;
        return { x: f.x, y: f.y, r: f.r * (0.6 + 0.4 * k), a: f.a * k, tint: f.tint };
      });
      if (this.crystals.length) updateCrystals(this.stage, live, DT);
      if (uses & ban) return null;
      if (touchesHazard(this.grid, p, grow) || touchesFoe(this.foes, p, grow) || touchesLaser(this.devices.lasers, this.stage.t, p, grow) || touchesSentinel(sentinels, p, grow) || caught(chase, p) || touchesFist(this.fists, p, grow) || p.y > this.grid.h * TILE + 16) return null;
      const there = target.sw !== undefined ? this.devices.switches[target.sw].on : Math.hypot(p.x + HERO_W / 2 - target.x, p.y + HERO_H / 2 - target.y) < target.r && (!target.whole || allSwitched(this.devices));
      if (there) {
        hit = true;
        n++;
        break;
      }
    }
    return {
      uses,
      frames: n,
      hit,
      w: {
        p,
        t: this.stage.t,
        flashes,
        freeze,
        crystals: this.crystals.map((c) => c.energy),
        crumbles: this.gadgets.crumbles.map((c) => ({ state: c.state, t: c.t })),
        curtains: this.gadgets.curtains.map((c) => c.open),
        orbs: this.gadgets.orbs.map((o) => o.cool),
        switches: this.devices.switches.map((s) => s.on),
        left: this.devices.switches.map((s) => s.left),
        used: this.devices.switches.map((s) => s.used),
        sentinels,
        chase,
        fists: this.fists.map((f) => f.t),
        pools: this.water.pools.map((p) => ({ level: p.level, rising: p.rising })),
        breath: this.water.breath,
        loads: this.water.rafts.map((r) => r.load),
        hoists: this.rigs.hoists.map((h) => h.load),
      },
    };
  }

  /** Distancia en casillas hasta el objetivo esquivando paredes fijas y marañas. */
  private field(target: Target, shut?: number): Float32Array {
    const { w, h } = this.grid;
    const still = buildGrid({ ...this.def, crumbles: [], curtains: [], devices: (this.def.devices ?? []).filter((d) => d.kind === "gate" && (d.channel ?? 1) === shut) });
    const dist = new Float32Array(w * h).fill(Infinity);
    const s = Math.floor(target.y / TILE) * w + Math.floor(target.x / TILE);
    dist[s] = 0;
    const queue = [s];
    for (let i = 0; i < queue.length; i++) {
      const c = queue[i];
      const cx = c % w;
      const cy = (c / w) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = cx + dx;
        const y = cy + dy;
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        const v = cellAt(still, x, y);
        if (v === T_SOLID || v === T_THORN) continue;
        const k = y * w + x;
        if (dist[k] !== Infinity) continue;
        dist[k] = dist[c] + 1;
        queue.push(k);
      }
      // un tubo acerca su boca de entrada a lo que hay en la salida
      for (const t of this.rigs.chutes) {
        if (Math.floor(t.out.x / TILE) !== cx || Math.floor(t.out.y / TILE) !== cy) continue;
        const k = Math.floor(t.y / TILE) * w + Math.floor(t.x / TILE);
        if (dist[k] > dist[c] + 1) {
          dist[k] = dist[c] + 1;
          queue.push(k);
        }
      }
    }
    return dist;
  }

  /**
   * Cuánto falta, en cuadros. Si una compuerta cierra el paso, primero manda a sus interruptores,
   * del más cercano al más lejano, y después al objetivo.
   */
  private guide(root: World, target: Target): (w: World) => number {
    const { w: gw, h: gh } = this.grid;
    const at = (f: Float32Array, x: number, y: number) => {
      const d = f[Math.max(0, Math.min(gh - 1, Math.floor(y / TILE))) * gw + Math.max(0, Math.min(gw - 1, Math.floor(x / TILE)))];
      return d === Infinity ? 400 : d;
    };
    const here = (f: Float32Array, p: Player) => at(f, p.x + HERO_W / 2, p.y + HERO_H / 2);
    const end = this.field(target);
    // subir sobre una tabla lleva su tiempo: si no se lo cuenta, prueba todo lo demás antes de esperar
    const tide = this.water.rafts.length ? this.water.pools.find((k) => k.flood) : undefined;
    const pace = tide ? Math.max(8, (60 * TILE) / tide.speed + 2) : 8;
    const shut = new Set(this.devices.gates.map((g) => g.channel).filter((c) => here(this.field(target, c), root.p) === 400));
    // una válvula del tramo también se busca: mueve el agua que está en el camino
    const from = { x: root.p.x, y: root.p.y };
    const between = (a: number, b: number, v: number) => v > Math.min(a, b) - 48 && v < Math.max(a, b) + 48;
    const wide = this.grid.w >= this.grid.h;
    this.devices.switches.forEach((s) => this.paths.has(s.channel) && (wide ? between(from.x, target.x, s.x) : between(from.y, target.y, s.y)) && shut.add(s.channel));
    const stops = this.devices.switches
      .map((s, i) => ({ i, x: s.x, y: s.y - 6, channel: s.channel, field: this.field({ x: s.x, y: s.y - 6, r: 4 }) }))
      .filter((s) => shut.has(s.channel) && !root.used[s.i])
      .sort((a, b) => here(a.field, root.p) - here(b.field, root.p));
    return (w) => {
      const left = stops.filter((s) => !w.used[s.i]);
      if (!left.length) return here(end, w.p) * pace;
      let d = here(left[0].field, w.p);
      left.forEach((s, k) => (d += at(left[k + 1]?.field ?? end, s.x, s.y)));
      return d * pace;
    };
  }

  private moves(w: World, canDash: boolean): Move[] {
    const p = w.p;
    const list: Move[] = [];
    const base = { up: false, down: false, press: false, dash: false };
    for (const moveX of [1, -1, 0] as const) {
      list.push({ ...base, moveX, jump: false });
      if (!p.grounded && p.jumpCut && p.vy < 0) list.push({ ...base, moveX, jump: true });
      if (p.grounded || p.coyote > 0 || p.wallL || p.wallR || p.jumps > 0) list.push({ ...base, moveX, jump: true, press: true });
    }
    if (p.grounded && !p.rideId) {
      const ty = Math.floor((p.y + HERO_H + 1) / TILE);
      if (cellAt(this.grid, Math.floor((p.x + 4) / TILE), ty) === T_ONEWAY) list.push({ ...base, moveX: 0, jump: true, press: true, down: true });
    }
    if (canDash && !p.grounded && p.dashReady && p.dashT <= 0) {
      for (const moveX of [1, -1] as const) list.push({ ...base, moveX, jump: p.jumpCut && p.vy < 0, dash: true });
    }
    return list;
  }

  /** Suelo que no se mueve, no se cae y no se apaga. */
  isFirm(w: World): boolean {
    if (!w.p.grounded || w.p.rideId) return false;
    const ty = Math.floor((w.p.y + HERO_H + 1) / TILE);
    return !this.gadgets.crumbles.some((c) => c.ty === ty && Math.abs(c.tx * TILE + 4 - w.p.x - HERO_W / 2) < TILE);
  }

  private key(w: World): string {
    const p = w.p;
    let extra = "";
    const close = (x: number, y: number, far: number) => Math.abs(x - p.x) < 170 + far && Math.abs(y - p.y) < 150 + far;
    for (const l of this.devices.lasers) if (l.amp && close(l.home.x, l.home.y, l.len + l.amp)) extra += `|b${Math.floor((w.t / l.period) * 14) % 14}`;
    for (const v of this.rigs.vanes) extra += `|w${v.turn}${Math.floor((w.t % v.period) * 3)}`;
    for (const l of this.devices.lasers) if (l.off > 0 && close(l.x, l.y, l.len)) extra += `|${Math.floor((((w.t / (l.on + l.off)) % 1) * 10))}`;
    w.switches.forEach((on, i) => (extra += on ? `s${Math.ceil(w.left[i] * 5)}` : w.used[i] ? "u" : "-"));
    for (const s of w.sentinels) if (s.state) extra += `|${s.state}${(s.x / 12) | 0},${(s.t * 3) | 0}`;
    w.fists.forEach((t, i) => t >= 0 && t < 1 && close(this.fists[i].x, this.fists[i].y, 0) && (extra += `|p${i}${(t * 6) | 0}`));
    for (const m of this.movers) if (close(m.ox, m.oy, m.amp + m.w)) extra += `|${Math.floor((((w.t % m.period) + m.period) % m.period) / (m.period / 10))}`;
    for (const m of this.foes) if (close(m.x, m.y, m.amp)) extra += `|${Math.floor((((w.t % m.period) + m.period) % m.period) / (m.period / 10))}`;
    for (const c of this.street.crossings) if (close(c.x + c.w / 2, c.y, c.w)) extra += `|${Math.floor((((w.t / (c.on + c.off)) % 1) * 10))}`;
    for (const v of this.rigs.trains) if (close(v.from + (v.dir * v.run) / 2, v.y, v.run / 2 + v.w)) extra += `|${Math.floor((((w.t / v.period + v.phase) % 1) + 1) * 14) % 14}`;
    w.hoists.forEach((k, i) => close(this.rigs.hoists[i].a.x, this.rigs.hoists[i].top, 150) && (extra += `|k${Math.ceil(k * 5)}`));
    if (p.fling) extra += `|f${Math.round(p.fling / 30)}`;
    for (const k of this.water.pools) {
      if (p.x < k.x0 - 170 || p.x > k.x1 + 170) continue;
      if (k.to !== k.base) extra += `|${(k.level / 2) | 0}`;
      if (k.amp) extra += `|${Math.floor((((w.t / k.period) % 1) + 1) * 10) % 10}`;
    }
    w.loads.forEach((k, i) => k > 0.1 && close(this.water.rafts[i].x, this.water.rafts[i].y, 40) && (extra += `|r${i}${Math.ceil(k * 5)}`));
    if (w.breath < 1) extra += `|b${Math.ceil(w.breath * HOLDS * 2)}`;
    for (const f of [...this.water.falls, ...this.water.wires]) if (f.off > 0 && close(f.x, f.y, f.len)) extra += `|${Math.floor((((w.t / (f.on + f.off)) % 1) * 10))}`;
    let near = 0;
    w.crumbles.forEach((c, i) => (near = (near * 31 + (c.state === 0 ? 0 : (i + 1) * c.state)) | 0));
    w.curtains.forEach((c, i) => (near = (near * 31 + (c > 0 ? i + 1 : 0)) | 0));
    w.orbs.forEach((c, i) => (near = (near * 31 + (c > 0 ? i + 7 : 0)) | 0));
    w.crystals.forEach((c, i) => (near = (near * 31 + (c > 0.25 ? i + 13 : 0)) | 0));
    const flags = (p.grounded ? 1 : 0) | (p.dashReady ? 2 : 0) | (p.jumps << 2) | (p.dashT > 0 ? 16 : 0) | (p.jumpCut ? 32 : 0);
    return `${(p.x / 4) | 0},${(p.y / 4) | 0},${Math.round(p.vx / 48)},${Math.round(p.vy / 50)},${flags},${near}${extra}`;
  }

  solve(from: { x: number; y: number } | World, target: Target, opt: SolveOptions = {}): Solution | null {
    const { hold = 5, grow = 0, dash = true, ban = [], maxNodes = 160000, t0 = 0 } = opt;
    const banned = ban.reduce((n, u) => n | bit(u), 0);
    const root0 = "p" in from ? from : this.start(from.x, from.y, t0);
    const h = this.guide(root0, target);
    const root: Node = { w: root0, g: 0, parent: null, uses: 0, presses: 0 };
    const heap = new Heap<Node>();
    heap.push(h(root.w), root);
    const seen = new Set<string>([this.key(root.w)]);
    let nodes = 0;
    while (heap.size && nodes < maxNodes) {
      const cur = heap.pop()!;
      nodes++;
      for (const m of this.moves(cur.w, dash)) {
        const r = this.play(cur.w, m, hold, grow, target, banned);
        if (!r) continue;
        const next: Node = { w: r.w, g: cur.g + r.frames, parent: cur, uses: cur.uses | r.uses, presses: cur.presses + (m.press || m.dash ? 1 : 0), move: m, frames: r.frames };
        if (r.hit) {
          const path: { x: number; y: number }[] = [];
          const moves: Solution["moves"] = [];
          let reach = 0;
          let last = next.g;
          for (let n: Node | null = next; n; n = n.parent) {
            path.push({ x: n.w.p.x + 4, y: n.w.p.y + 7 });
            if (n.move) moves.push({ move: n.move, frames: n.frames ?? 0 });
            if (n.parent && !this.isFirm(n.w)) continue;
            reach = Math.max(reach, last - n.g);
            last = n.g;
          }
          return { frames: next.g, reach: reach / 60, presses: next.presses, uses: new Set(USES.filter((u) => next.uses & bit(u))), nodes, path: path.reverse(), moves: moves.reverse(), end: next.w };
        }
        const k = this.key(r.w);
        if (seen.has(k)) continue;
        seen.add(k);
        heap.push(next.g + h(r.w), next);
      }
    }
    return null;
  }
}

/** El mismo nivel sin un elemento: si igual se termina, ese elemento sobra. */
export function without(def: LevelDef, use: Use): LevelDef {
  switch (use) {
    case "resorte":
      return { ...def, springs: [] };
    case "recarga":
      return { ...def, orbs: [] };
    case "losa":
      return { ...def, crumbles: [] };
    case "cristal":
      return { ...def, lightPlats: [] };
    case "chapa":
      return { ...def, movers: [] };
    case "viento":
      return { ...def, winds: def.winds?.filter((w) => w.dir === "up") };
    case "corriente":
      return { ...def, winds: def.winds?.filter((w) => w.dir !== "up") };
    case "flotador":
      return { ...def, waters: def.waters?.filter((w) => w.kind !== "raft") };
    case "senda":
      return { ...def, streets: def.streets?.filter((s) => s.kind !== "crossing") };
    case "tren":
      return { ...def, rigs: def.rigs?.filter((s) => s.kind !== "train") };
    case "contrapeso":
      return { ...def, rigs: def.rigs?.filter((s) => s.kind !== "hoist") };
    case "tubo":
      return { ...def, rigs: def.rigs?.filter((s) => s.kind !== "chute") };
    case "toldo":
      return { ...def, streets: def.streets?.filter((s) => s.kind !== "awning") };
    default:
      return def;
  }
}

class Heap<T> {
  private keys: number[] = [];
  private items: T[] = [];
  get size() {
    return this.items.length;
  }
  push(k: number, v: T) {
    let i = this.items.length;
    this.keys.push(k);
    this.items.push(v);
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (this.keys[up] <= k) break;
      this.keys[i] = this.keys[up];
      this.items[i] = this.items[up];
      i = up;
    }
    this.keys[i] = k;
    this.items[i] = v;
  }
  pop(): T | undefined {
    const top = this.items[0];
    const k = this.keys.pop()!;
    const v = this.items.pop()!;
    const n = this.items.length;
    if (n === 0) return top;
    let i = 0;
    for (;;) {
      let c = i * 2 + 1;
      if (c >= n) break;
      if (c + 1 < n && this.keys[c + 1] < this.keys[c]) c++;
      if (this.keys[c] >= k) break;
      this.keys[i] = this.keys[c];
      this.items[i] = this.items[c];
      i = c;
    }
    this.keys[i] = k;
    this.items[i] = v;
    return top;
  }
}
