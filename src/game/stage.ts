import { placeRemains } from "@/game/decor/placeRemains";
import { bakeMid, type Jet } from "@/game/structure";
import { createAutomata, type Auto } from "@/game/automata";
import { createCast, type Cast } from "@/game/cast/cast";
import { createCircuits, type Circuits } from "@/game/circuits";
import { findBeacons } from "@/game/beacons";
import { intensityAt, type Light } from "@/game/lighting";
import { createGadgets, type Gadgets } from "@/game/gadgets";
import { startChase, type Chase } from "@/game/chase";
import { createFists, type Fist } from "@/game/giant/fists";
import { createGiant, type Giant } from "@/game/giant/giant";
import { createRepair, type Repair } from "@/game/machine/repair";
import { createDiscs, type Disc } from "@/game/logbook/discs";
import { createTapes, type TapeSpot } from "@/game/logbook/tapes";
import { createLaptops, type Laptop } from "@/game/logbook/laptop";
import { applyGates, createDevices, placeLasers, type Devices } from "@/game/devices";
import { createFoes, placeFoes, type Foe } from "@/game/foes";
import { TILE, buildGrid, staticGrid, type Grid, type LevelDef } from "@/game/levelTypes";
import { spawnLife, type Life } from "@/game/life";
import type { Platform } from "@/game/player";
import { createNature, type Nature } from "@/game/nature";
import { branchPlatforms } from "@/game/nature/branches";
import { wildProps } from "@/game/nature/wild";
import { createProps, type Prop } from "@/game/props";
import { createSentinels, type Sentinel } from "@/game/sentinels";
import { createRigs, rigPlatforms, stepRigs, type Rigs } from "@/game/rigs/rigs";
import { createStreet, openCrossings, placeCrossings, type Street } from "@/game/street/street";
import { bakeBackground, bakeTiles } from "@/game/terrain";
import { themeOf, type Theme } from "@/game/themes";
import { createWater, stepWater, valveChannels, type Water } from "@/game/water/water";
import { dryLand, fishFor } from "@/game/water/fauna";
import { createTubes, isInhabited, type Tube } from "@/game/tubes";

/** Estado vivo de un nivel: plataformas móviles, cristales, checkpoints, chispas y meta. */

export type Mover = Platform & { ox: number; oy: number; axis: "x" | "y"; amp: number; period: number; phase: number };

export type Crystal = { id: string; x: number; y: number; w: number; h: number; energy: number; flicker: number };

export type Checkpoint = { x: number; y: number; on: boolean };

/** Luciérnaga: espera quieta hasta que la encontrás y después te sigue todo el nivel. */
export type Firefly = { x: number; y: number; hx: number; hy: number; taken: boolean; had: boolean; /** b10s ya la notó en este nivel. */ noticed: boolean; bob: number };

export type Stage = {
  index: number;
  def: LevelDef;
  grid: Grid;
  pxW: number;
  pxH: number;
  movers: Mover[];
  crystals: Crystal[];
  checkpoints: Checkpoint[];
  sparks: Firefly[];
  life: Life[];
  /** Bordes marcados con luz tenue, en píxeles. */
  beacons: { x: number; y: number }[];
  gadgets: Gadgets;
  foes: Foe[];
  sentinels: Sentinel[];
  devices: Devices;
  tubes: Tube[];
  /** Personajes que hablan. */
  cast: Cast;
  laptops: Laptop[];
  /** Memorias escondidas en este nivel. */
  discs: Disc[];
  /** Cintas de música en este nivel. */
  tapes: TapeSpot[];
  automata: Auto[];
  circuits: Circuits | null;
  /** Piletas, cascadas y lo que flota. */
  water: Water;
  /** Sendas y toldos. */
  street: Street;
  rigs: Rigs;
  chase: Chase | null;
  /** El robot gigante, si es él quien persigue, y sus puñetazos. */
  giant: Giant | null;
  fists: Fist[];
  /** La máquina del cielo, si acá hay que repararla. */
  repair: Repair | null;
  theme: Theme;
  /** Cuánta vida hay para descubrir. */
  lifeTotal: number;
  props: Prop[];
  /** Lo que se mueve al paso del robot. */
  nature: Nature;
  goal: { x: number; y: number };
  charge: number;
  t: number;
  /** Dónde está el robot: las máquinas y las pantallas lo miran. */
  hero: { x: number; y: number };
} & StageArt;

/** Lo que se hornea una vez por nivel. */
export type StageArt = { tiles: HTMLCanvasElement; bgFar: HTMLCanvasElement; bgNear: HTMLCanvasElement; mid: HTMLCanvasElement | null; jets: Jet[] };

const arts = new Map<LevelDef, StageArt>();
/** El nivel actual y el que sigue: más sería gastar memoria. */
const MAX_ARTS = 2;

/** El arte de un nivel tarda en hornearse. Llamarla antes de tiempo evita el tirón al entrar. */
export function stageArt(def: LevelDef): StageArt {
  let art = arts.get(def);
  if (!art) art = bakeStage(def);
  arts.delete(def);
  arts.set(def, art);
  if (arts.size > MAX_ARTS) arts.delete(arts.keys().next().value!);
  return art;
}

export function bakeStage(def: LevelDef): StageArt {
  const pxW = def.w * TILE;
  const pxH = def.h * TILE;
  return { tiles: bakeTiles(def, staticGrid(def)), bgFar: bakeBackground(def, pxW, pxH, 0.35, "far"), bgNear: bakeBackground(def, pxW, pxH, 0.65, "near"), ...bakeMid(def, staticGrid(def)) };
}

/** Atrás los restos de la guerra; después lo puesto a mano y lo que crece solo. */
const allProps = (def: LevelDef, still: Grid) => [...placeRemains(def, still), ...(def.props ?? []), ...wildProps(def, still)];

export const GOAL_TIME = 0.5;
const CRYSTAL_HOLD = 0.55;

/** `had`: las memorias y cintas que ya encontró. */
export function createStage(def: LevelDef, index: number, takenMask: number, art: StageArt = stageArt(def), had: { discs: number[]; tapes: number[] } = { discs: [], tapes: [] }): Stage {
  const grid = buildGrid(def);
  const still = staticGrid(def);
  const pxW = def.w * TILE;
  const pxH = def.h * TILE;
  const devices = createDevices(def.devices, still);
  applyGates(devices, grid);
  const tubes = createTubes(def.props, still);
  const water = createWater(def.waters, still);
  const valves = valveChannels(def);
  for (const s of devices.switches) s.valve = valves.has(s.channel);
  const ashore = dryLand(spawnLife(def, still), water);
  const life = [...ashore, ...fishFor(def, water, still, ashore)];
  const automata = createAutomata(def, still);
  const movers: Mover[] = def.movers.map((m, i) => ({
    id: `m${i}`,
    x: m.x * TILE,
    y: m.y * TILE,
    w: m.w * TILE,
    h: m.h * TILE,
    dx: 0,
    dy: 0,
    ox: m.x * TILE,
    oy: m.y * TILE,
    axis: m.axis,
    amp: m.amp * TILE,
    period: m.period,
    phase: m.phase ?? 0,
  }));
  const crystals: Crystal[] = (def.lightPlats ?? []).map((c, i) => ({
    id: `c${i}`,
    x: c.x * TILE,
    y: c.y * TILE,
    w: c.w * TILE,
    h: 4,
    energy: 0,
    flicker: 0,
  }));
  return {
    index,
    def,
    grid,
    pxW,
    pxH,
    movers,
    crystals,
    checkpoints: def.checkpoints.map((c) => ({ x: c.x * TILE + TILE / 2, y: c.y * TILE, on: false })),
    sparks: def.sparks.map((s, i) => ({
      x: s.x * TILE + TILE / 2,
      y: s.y * TILE + TILE / 2,
      hx: s.x * TILE + TILE / 2,
      hy: s.y * TILE + TILE / 2,
      taken: false,
      had: ((takenMask >> i) & 1) === 1,
      noticed: false,
      bob: i * 1.7,
    })),
    goal: { x: def.goal.x * TILE + TILE / 2, y: def.goal.y * TILE - 10 },
    life,
    lifeTotal: life.length + tubes.filter(isInhabited).length,
    beacons: findBeacons(def).map((b) => ({ x: b.x * TILE + 1, y: b.y * TILE })),
    gadgets: createGadgets(def),
    foes: createFoes(def.foes, still),
    sentinels: createSentinels(def.foes, still),
    devices,
    tubes,
    cast: createCast(def, automata),
    laptops: createLaptops(def),
    discs: createDiscs(def, had.discs),
    tapes: createTapes(def, had.tapes),
    automata,
    circuits: createCircuits(still, themeOf(def).trace),
    water,
    street: createStreet(def),
    rigs: createRigs(def, still),
    chase: startChase(def, def.spawn.x * TILE, true),
    giant: createGiant(def),
    fists: createFists(def.giants),
    repair: createRepair(def, devices),
    theme: themeOf(def),
    props: createProps(allProps(def, still), still, water),
    nature: createNature(def, still, life),
    charge: 0,
    ...art,
    t: 0,
    hero: { x: def.spawn.x * TILE + TILE / 2, y: def.spawn.y * TILE - 7 },
  };
}

/** La salida duerme mientras la máquina que tiene encima esté rota. */
export const goalAwake = (stage: Stage) => !stage.repair || stage.repair.whole;

const AWAY = { x: -9999, y: -9999 };

/** Avanza el reloj del nivel: chapas y máquinas de guardia. */
/** `p`: el robot, si está jugando. Sin él el agua se mueve sola, como en el inicio y el editor. */
export function updateMovers(stage: Stage, dt: number, p: { x: number; y: number; rideId?: string | null } = AWAY) {
  stage.t += dt;
  stepWater(stage.water, stage.devices, p, stage.t, dt);
  placeFoes(stage.foes, stage.t);
  placeCrossings(stage.street, stage.t, stage.devices);
  placeLasers(stage.devices, stage.t);
  stepRigs(stage.rigs, p.rideId, stage.t, dt);
  if (stage.rigs.vanes[0]) stage.gadgets.turn = stage.rigs.vanes[0].turn;
  for (const m of stage.movers) {
    const off = Math.sin((stage.t / m.period) * Math.PI * 2 + m.phase) * m.amp;
    const nx = m.axis === "x" ? m.ox + off : m.ox;
    const ny = m.axis === "y" ? m.oy + off : m.oy;
    m.dx = nx - m.x;
    m.dy = ny - m.y;
    m.x = nx;
    m.y = ny;
  }
}

/**
 * Los cristales responden solo a luz viva (pasos, saltos, estallidos, destellos).
 * La brasa quieta no los enciende: por eso no podés frenar arriba.
 */
export function updateCrystals(stage: Stage, live: Light[], dt: number): string[] {
  const lit: string[] = [];
  for (const c of stage.crystals) {
    let best = 0;
    for (const fx of [0.1, 0.5, 0.9]) best = Math.max(best, intensityAt(live, c.x + c.w * fx, c.y + 2));
    const was = c.energy > 0;
    if (best > 0.18) c.energy = CRYSTAL_HOLD;
    else c.energy = Math.max(0, c.energy - dt);
    c.flicker += dt * (c.energy < 0.2 ? 30 : 6);
    if (!was && c.energy > 0) lit.push(c.id);
  }
  return lit;
}

export function solidPlatforms(stage: Stage): Platform[] {
  const list: Platform[] = [...stage.movers, ...stage.water.rafts, ...openCrossings(stage.street), ...rigPlatforms(stage.rigs)];
  for (const c of stage.crystals) {
    if (c.energy > 0) list.push({ id: c.id, x: c.x, y: c.y, w: c.w, h: c.h, dx: 0, dy: 0 });
  }
  // el simulador arma niveles sin decoración
  if (stage.props) list.push(...branchPlatforms(stage.props));
  return list;
}

/** Las luciérnagas encontradas orbitan al robot; las que esperan flotan en su lugar. */
export function updateFireflies(stage: Stage, heroX: number, heroY: number, dt: number) {
  stage.sparks.forEach((f, i) => {
    if (f.taken) {
      const a = stage.t * (1.6 + i * 0.3) + i * 2.1;
      const tx = heroX + Math.cos(a) * (9 + i * 2);
      const ty = heroY - 8 + Math.sin(a * 1.3) * 5;
      f.x += (tx - f.x) * Math.min(1, dt * 4);
      f.y += (ty - f.y) * Math.min(1, dt * 4);
    } else {
      f.x = f.hx + Math.sin(stage.t * 1.3 + f.bob) * 3;
      f.y = f.hy + Math.sin(stage.t * 2.1 + f.bob) * 2;
    }
  });
}
