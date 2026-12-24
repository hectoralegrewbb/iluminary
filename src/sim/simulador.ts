import { actionFlash } from "@/game/actionLight";
import { createFoes, touchesFoe, type Foe } from "@/game/foes";
import { createGadgets, stepGadgets, windFor, type Gadgets } from "@/game/gadgets";
import { touchesHazard } from "@/game/hazards";
import { T_EMPTY, T_ONEWAY, T_SOLID, T_THORN, TILE, buildGrid, staticGrid, cellAt, type Grid, type LevelDef } from "@/game/levelTypes";
import type { Light } from "@/game/lighting";
import { HERO_H, HERO_W, createPlayer, stepPlayer, type Player, type PlayerInput } from "@/game/player";
import { solidPlatforms, updateCrystals, updateMovers, type Crystal, type Mover, type Stage } from "@/game/stage";
import { strongLightOf } from "@/game/strongLight";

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
};

export type Use = "resorte" | "recarga" | "losa" | "hollin" | "cristal" | "chapa" | "viento" | "corriente" | "estallido" | "muro" | "doble";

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

export type Target = { x: number; y: number; r: number };

export type Move = { moveX: -1 | 0 | 1; up: boolean; down: boolean; jump: boolean; press: boolean; dash: boolean };

type Node = { w: World; g: number; parent: Node | null; uses: number; presses: number; move?: Move; frames?: number };

const USES: Use[] = ["resorte", "recarga", "losa", "hollin", "cristal", "chapa", "viento", "corriente", "estallido", "muro", "doble"];
const bit = (u: Use) => 1 << USES.indexOf(u);

export class LevelSim {
  readonly grid: Grid;
  private readonly gadgets: Gadgets;
  private readonly movers: Mover[];
  private readonly crystals: Crystal[];
  private readonly foes: Foe[];
  private readonly stage: Stage;

  constructor(readonly def: LevelDef) {
    this.grid = buildGrid(def);
    this.gadgets = createGadgets(def);
    this.movers = def.movers.map((m, i) => ({
      id: `m${i}`, x: m.x * TILE, y: m.y * TILE, w: m.w * TILE, h: m.h * TILE, dx: 0, dy: 0,
      ox: m.x * TILE, oy: m.y * TILE, axis: m.axis, amp: m.amp * TILE, period: m.period, phase: m.phase ?? 0,
    }));
    this.crystals = (def.lightPlats ?? []).map((c, i) => ({ id: `c${i}`, x: c.x * TILE, y: c.y * TILE, w: c.w * TILE, h: 4, energy: 0, flicker: 0 }));
    this.foes = createFoes(def.foes, staticGrid(def));
    this.stage = { movers: this.movers, crystals: this.crystals, foes: this.foes, t: 0 } as unknown as Stage;
  }

  start(feetX: number, feetY: number, t0: number): World {
    return {
      p: createPlayer(feetX * TILE + TILE / 2, feetY * TILE),
      t: t0,
      flashes: [],
      crystals: this.crystals.map(() => 0),
      crumbles: this.gadgets.crumbles.map(() => ({ state: 0 as const, t: 0 })),
      curtains: this.gadgets.curtains.map(() => 0),
      orbs: this.gadgets.orbs.map(() => 0),
      freeze: 0,
    };
  }

  private load(w: World) {
    const g = this.gadgets;
    this.stage.t = w.t;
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
  }

  /** Juega `frames` cuadros con los mismos botones. Devuelve null si el robot se pierde. */
  play(from: World, m: Move, frames: number, grow: number, target: Target, ban = 0): { w: World; uses: number; frames: number; hit: boolean } | null {
    this.load(from);
    const p: Player = { ...from.p };
    let flashes = from.flashes.map((f) => ({ ...f }));
    let freeze = from.freeze;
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
      updateMovers(this.stage, DT);
      const wind = windFor(this.gadgets, this.grid, p);
      if (wind.windUp) uses |= bit("corriente");
      if (wind.windX) uses |= bit("viento");
      const inp: PlayerInput = { ...wind, moveX: m.moveX, up: m.up, down: m.down, jump: m.jump, jumpPressed: m.press && n === 0, dashPressed: m.dash && n === 0 };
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
      if (p.rideId) uses |= bit(p.rideId[0] === "c" ? "cristal" : "chapa");
      for (const e of stepGadgets(this.gadgets, this.grid, p, DT, strongLightOf(flashes), true)) {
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
      if (touchesHazard(this.grid, p, grow) || touchesFoe(this.foes, p, grow) || p.y > this.grid.h * TILE + 16) return null;
      if (Math.hypot(p.x + HERO_W / 2 - target.x, p.y + HERO_H / 2 - target.y) < target.r) {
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
      },
    };
  }

  /** Distancia en casillas hasta el objetivo esquivando paredes fijas y marañas. */
  private field(target: Target): Float32Array {
    const { w, h } = this.grid;
    const still = buildGrid({ ...this.def, crumbles: [], curtains: [] });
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
    }
    return dist;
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
      for (const [dx, up, down] of [[1, 0, 0], [1, 1, 0], [0, 1, 0], [-1, 1, 0], [-1, 0, 0], [1, 0, 1], [-1, 0, 1]] as [1, 0, 0][]) {
        list.push({ ...base, moveX: dx as -1 | 0 | 1, up: !!up, down: !!down, jump: p.jumpCut && p.vy < 0, dash: true });
      }
    }
    return list;
  }

  /** Suelo que no se mueve, no se cae y no se apaga. */
  private firm(w: World): boolean {
    if (!w.p.grounded || w.p.rideId) return false;
    const ty = Math.floor((w.p.y + HERO_H + 1) / TILE);
    return !this.gadgets.crumbles.some((c) => c.ty === ty && Math.abs(c.tx * TILE + 4 - w.p.x - HERO_W / 2) < TILE);
  }

  private key(w: World): string {
    const p = w.p;
    let extra = "";
    for (const m of [...this.movers, ...this.foes]) extra += `|${Math.floor((((w.t % m.period) + m.period) % m.period) / (m.period / 10))}`;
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
    const dist = this.field(target);
    const { w: gw, h: gh } = this.grid;
    const h = (p: Player) => {
      const x = Math.max(0, Math.min(gw - 1, Math.floor((p.x + HERO_W / 2) / TILE)));
      const y = Math.max(0, Math.min(gh - 1, Math.floor((p.y + HERO_H / 2) / TILE)));
      const d = dist[y * gw + x];
      return (d === Infinity ? 400 : d) * 5 * 1.6;
    };
    const root: Node = { w: "p" in from ? from : this.start(from.x, from.y, t0), g: 0, parent: null, uses: 0, presses: 0 };
    const heap = new Heap<Node>();
    heap.push(h(root.w.p), root);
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
            if (n.parent && !this.firm(n.w)) continue;
            reach = Math.max(reach, last - n.g);
            last = n.g;
          }
          return { frames: next.g, reach: reach / 60, presses: next.presses, uses: new Set(USES.filter((u) => next.uses & bit(u))), nodes, path: path.reverse(), moves: moves.reverse(), end: next.w };
        }
        const k = this.key(r.w);
        if (seen.has(k)) continue;
        seen.add(k);
        heap.push(next.g + h(r.w.p), next);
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
