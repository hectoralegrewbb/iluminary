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
export type Idea = "resorte" | "recarga" | "losa" | "hollin" | "cristal" | "chapa" | "viento" | "corriente" | "estallido" | "muro";

/** Máquinas que siguen de guardia: el dron vuela de un lado al otro y el guardia recorre su piso. */
export type FoeKind = "drone" | "guard";
export type FoeDef = Feet & { kind: FoeKind; axis: "x" | "y"; amp: number; period: number; phase?: number };

export type PlantKind = "grass" | "sprout" | "flower" | "mushroom" | "fern" | "mouse" | "snail" | "moth" | "vine";
export type PlantDef = Feet & { kind: PlantKind; variant?: number; len?: number };

/** Lo que solo se ve: restos de la ciudad y efectos. */
export type DecorKind = "sign" | "traffic" | "car" | "mailbox" | "barrel" | "tv" | "bench" | "teddy" | "rubble" | "antenna" | "neon" | "chain" | "hanging";
export type EffectKind = "drip" | "steam" | "sparks" | "embers" | "ash" | "glow";
export type PropTint = "ember" | "spark" | "gold" | "rose" | "life";
export type PropDef = Feet & {
  kind: DecorKind | EffectKind;
  /** Color de la luz (neón, luz suelta). */
  tint?: PropTint;
  /** Lo que dice el neón. */
  text?: string;
  /** Largo en casillas de lo que cuelga. */
  len?: number;
  /** Tamaño en casillas de la zona de brasas o ceniza. */
  w?: number;
  h?: number;
  /** Radio de la luz suelta, en casillas. */
  r?: number;
  blink?: boolean;
  flip?: boolean;
};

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
  /** Capítulo (1 a 5): define el título que aparece al entrar. */
  chapter?: number;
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
  foes?: FoeDef[];
  /** Plantas y bichitos puestos a mano. */
  plants?: PlantDef[];
  /** Sin la vida que crece sola: solo la de `plants`. */
  bare?: boolean;
  props?: PropDef[];
  /** Capítulo del que toma la música, si no es el suyo. */
  sound?: number;
};

export type Grid = { w: number; h: number; cells: Uint8Array };

export function buildGrid(def: LevelDef): Grid {
  const cells = new Uint8Array(def.w * def.h);
  const paint = (list: TRect[], t: number) => {
    for (const r of list) {
      for (let y = r.y; y < r.y + r.h; y++) {
        for (let x = r.x; x < r.x + r.w; x++) {
          if (x >= 0 && y >= 0 && x < def.w && y < def.h) cells[y * def.w + x] = t;
        }
      }
    }
  };
  paint(def.solids, T_SOLID);
  paint(def.oneways, T_ONEWAY);
  paint(def.spikes, T_SPIKE);
  paint(def.thorns, T_THORN);
  paint(def.crumbles ?? [], T_SOLID);
  paint(def.curtains ?? [], T_SOLID);
  return { w: def.w, h: def.h, cells };
}

/** Grilla sin losas ni cortinas: lo que se hornea como terreno fijo. */
export function staticGrid(def: LevelDef): Grid {
  const grid = buildGrid(def);
  for (const r of [...(def.crumbles ?? []), ...(def.curtains ?? [])]) {
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) grid.cells[y * grid.w + x] = T_EMPTY;
  }
  return grid;
}

export function cellAt(grid: Grid, tx: number, ty: number): number {
  // Bordes y techo del mapa son sólidos: no se puede pasar por encima del nivel.
  if (tx < 0 || tx >= grid.w || ty < 0) return T_SOLID;
  if (ty >= grid.h) return T_EMPTY;
  return grid.cells[ty * grid.w + tx];
}
