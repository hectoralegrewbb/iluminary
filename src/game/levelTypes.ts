import type { Chaser } from "@/game/chase";
import type { KindOf, Role, ThingProps } from "@/game/elements";
export type { Dir } from "@/game/elements";
import type { BackdropId } from "@/game/themes/backdrops";

/**
 * Niveles en unidades de tile (8 px). Cada rect es { x, y, w, h } en tiles.
 * Pinchos: fila de púas que miran hacia arriba. Zarzas: bloque que mata por todos lados.
 * Las posiciones de checkpoint, meta y spawn son "pies": columna y fila del piso que pisan.
 */

export const TILE = 8;

export const T_EMPTY = 0;
export const T_SOLID = 1;
export const T_ONEWAY = 2;
export const T_SPIKE = 3;
export const T_THORN = 4;

export type TRect = { x: number; y: number; w: number; h: number };
export type Feet = { x: number; y: number };

export type MoverDef = TRect & { axis: "x" | "y"; amp: number; period: number; phase?: number };

/** Elemento que un nivel enseña y sin el cual no se puede terminar. */
export type Idea = "resorte" | "recarga" | "losa" | "hollin" | "cristal" | "chapa" | "viento" | "corriente" | "estallido" | "muro" | "valvula" | "flotador" | "senda" | "toldo" | "tren" | "contrapeso" | "tubo";

/** Una cosa con posición propia. Qué datos lleva cada una lo dice el registro de `elements.ts`. */
type Placed<R extends Role> = Feet & { kind: KindOf<R> } & ThingProps;
export type FoeDef = Placed<"foe">;
export type PlantDef = Placed<"plant">;
export type PropDef = Placed<"decor" | "effect">;
export type DeviceDef = Placed<"device">;
export type AutoDef = Placed<"bot">;
export type WaterDef = Placed<"water">;
export type GiantDef = Placed<"giant">;
export type StreetDef = Placed<"street">;
export type RigDef = Placed<"rig">;

/** Aspecto del lugar: escombros, avenida, ciudad aérea o bosque. */
export type ThemeId = "ruins" | "subway" | "sewer" | "avenue" | "office" | "roof" | "city" | "forest";
/** Donde las paredes son viejas y rugosas: una sola alcanza para trepar. */
export const ROUGH: readonly ThemeId[] = ["ruins", "subway", "sewer", "avenue", "office", "roof"];

export type LevelDef = {
  id: number;
  name: string;
  hint: string;
  /** Elemento nuevo que se anuncia al entrar. */
  fresh?: string;
  idea?: Idea;
  /** Lo que dice cada farol al encenderse, en orden. */
  lamps?: string[];
  /** Acento del fondo: cambia el color de las ruinas lejanas. */
  mood: "ember" | "spark" | "moss" | "rose";
  w: number;
  h: number;
  spawn: Feet;
  solids: TRect[];
  oneways: TRect[];
  /** Bloques lisos: sólidos como los demás, pero el robot no se puede agarrar de su costado. */
  slicks?: TRect[];
  spikes: TRect[];
  thorns: TRect[];
  /** Plataformas de luz: solo son sólidas mientras una luz las toca. */
  lightPlats?: TRect[];
  /** Último nivel: la luz del sol se filtra desde arriba. */
  dawn?: boolean;
  checkpoints: Feet[];
  movers: MoverDef[];
  goal: Feet;
  /** Luciérnagas: centro en tiles. */
  sparks: Feet[];
  /** Capítulo de la historia (campaign.ts): define el título que aparece al entrar. */
  chapter?: number;
  /** De dónde salen su música, su ambiente y sus restos. */
  zone?: number;
  /** Resortes: tile donde está el resorte (apoyado en el piso de abajo). */
  springs?: Feet[];
  /** Recargas de luz: devuelven el estallido en el aire. Centro en tiles. */
  orbs?: Feet[];
  /** Losas que se desmoronan cuando te parás encima. */
  crumbles?: TRect[];
  /** Cortinas de hollín: sólidas en la oscuridad, se abren con luz viva. */
  curtains?: TRect[];
  /** Corrientes de aire. */
  winds?: (TRect & { dir: "up" | "left" | "right" })[];
  /** Cintas: piso sólido que lleva hacia un lado. */
  belts?: (TRect & { dir: "left" | "right" })[];
  foes?: FoeDef[];
  devices?: DeviceDef[];
  /** Agua, cascadas, tablas que flotan y cables (water/water.ts). */
  waters?: WaterDef[];
  /** Plantas y bichitos puestos a mano. */
  plants?: PlantDef[];
  /** Sin la vida que crece sola: solo la de `plants`. */
  bare?: boolean;
  props?: PropDef[];
  /** Vida artificial puesta a mano. */
  autos?: AutoDef[];
  /** Zona de la que toma la música, si no es la suya. */
  sound?: number;
  theme?: ThemeId;
  /** Fondo. Si falta, el de siempre para ese aspecto. */
  backdrop?: BackdropId;
  /** Lo que persigue desde la izquierda, en píxeles por segundo, y qué es: un derrumbe si no se dice. */
  chase?: number;
  chaser?: Chaser;
  /** Puñetazos del gigante, dónde trepa y dónde se cae. */
  giants?: GiantDef[];
  /** Sendas y toldos (street/street.ts). */
  streets?: StreetDef[];
  /** Trenes, contrapesos y tubos (rigs/rigs.ts). */
  rigs?: RigDef[];
};

export type Grid = {
  w: number;
  h: number;
  cells: Uint8Array;
  /** 1 donde el bloque es liso. */
  slick: Uint8Array;
};

export function buildGrid(def: LevelDef): Grid {
  const cells = new Uint8Array(def.w * def.h);
  const slick = new Uint8Array(def.w * def.h);
  const paint = (list: TRect[], t: number, into = cells) => {
    for (const r of list) {
      for (let y = r.y; y < r.y + r.h; y++) {
        for (let x = r.x; x < r.x + r.w; x++) {
          if (x >= 0 && y >= 0 && x < def.w && y < def.h) into[y * def.w + x] = t;
        }
      }
    }
  };
  paint(def.solids, T_SOLID);
  paint(def.slicks ?? [], T_SOLID);
  paint(def.slicks ?? [], 1, slick);
  paint(def.oneways, T_ONEWAY);
  paint(def.spikes, T_SPIKE);
  paint(def.thorns, T_THORN);
  paint(def.crumbles ?? [], T_SOLID);
  paint(def.curtains ?? [], T_SOLID);
  paint(def.belts ?? [], T_SOLID);
  paint(gateRects(def), T_SOLID);
  return { w: def.w, h: def.h, cells, slick };
}

/** Casillas que cierra cada compuerta. La posición es la de abajo. */
export function gateRects(def: LevelDef): TRect[] {
  return (def.devices ?? []).filter((d) => d.kind === "gate").map((d) => ({ x: d.x, y: d.y + 1 - (d.h ?? 1), w: d.w ?? 1, h: d.h ?? 1 }));
}

/** Grilla sin losas, cortinas ni compuertas: lo que se hornea como terreno fijo. */
export function staticGrid(def: LevelDef): Grid {
  const grid = buildGrid(def);
  for (const r of [...(def.crumbles ?? []), ...(def.curtains ?? []), ...gateRects(def)]) {
    for (let y = Math.max(0, r.y); y < Math.min(def.h, r.y + r.h); y++) for (let x = r.x; x < Math.min(def.w, r.x + r.w); x++) grid.cells[y * grid.w + x] = T_EMPTY;
  }
  return grid;
}

/** ¿Se puede agarrar el robot del costado de esta casilla? */
export const canGrip = (grid: Grid, tx: number, ty: number) => cellAt(grid, tx, ty) === T_SOLID && !(tx >= 0 && ty >= 0 && tx < grid.w && ty < grid.h && grid.slick[ty * grid.w + tx]);

export function cellAt(grid: Grid, tx: number, ty: number): number {
  // Bordes y techo del mapa son sólidos: no se puede pasar por encima del nivel.
  if (tx < 0 || tx >= grid.w || ty < 0) return T_SOLID;
  if (ty >= grid.h) return T_EMPTY;
  return grid.cells[ty * grid.w + tx];
}
