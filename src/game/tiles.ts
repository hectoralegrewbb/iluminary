import type { GroupId } from "@/game/elements";
import type { LevelDef, TRect } from "@/game/levelTypes";

/**
 * Registro de casillas: la letra con que se guarda cada una, su ficha del editor y en qué lista del
 * nivel va. El orden importa: si dos se superponen en un nivel viejo, gana la última.
 */

export const EMPTY = ".";

export type TileSpec = {
  group: GroupId;
  label: string;
  tip: string;
  /** Color en el plano en miniatura. */
  mini: string;
  /** La miniatura se dibuja suelta, sin piso abajo. */
  solid?: boolean;
  get: (def: LevelDef) => TRect[] | undefined;
  set: (def: LevelDef, rects: TRect[]) => void;
};

const AIR = "#2c4a5c";
const wind = (dir: "up" | "left" | "right") => ({
  get: (d: LevelDef) => d.winds?.filter((w) => w.dir === dir),
  set: (d: LevelDef, r: TRect[]) => void (d.winds = [...(d.winds ?? []), ...r.map((k) => ({ ...k, dir }))]),
});
const belt = (dir: "left" | "right") => ({
  get: (d: LevelDef) => d.belts?.filter((w) => w.dir === dir),
  set: (d: LevelDef, r: TRect[]) => void (d.belts = [...(d.belts ?? []), ...r.map((k) => ({ ...k, dir }))]),
});

export const TILES: Record<string, TileSpec> = {
  "~": { group: "mecanicas", label: "Corriente", tip: "Aire que te sube.", mini: AIR, ...wind("up") },
  ">": { group: "mecanicas", label: "Viento derecha", tip: "Empuja hacia la derecha.", mini: AIR, ...wind("right") },
  "<": { group: "mecanicas", label: "Viento izquierda", tip: "Empuja hacia la izquierda.", mini: AIR, ...wind("left") },
  L: { group: "mecanicas", label: "Cristal de luz", tip: "Solo es sólido mientras lo toca la luz de un salto o un estallido.", mini: "#9fe6ff", solid: true, get: (d) => d.lightPlats, set: (d, r) => void (d.lightPlats = r) },
  "#": { group: "bloques", label: "Bloque", tip: "Sólido. Se puede trepar. Cambia de aspecto según el lugar.", mini: "#6a5c8c", solid: true, get: (d) => d.solids, set: (d, r) => void (d.solids = r) },
  "|": { group: "bloques", label: "Bloque liso", tip: "Sólido, pero no se puede trepar: el robot resbala. Para que nadie se saltee una sala por la pared.", mini: "#8fd3ea", solid: true, get: (d) => d.slicks, set: (d, r) => void (d.slicks = r) },
  "=": { group: "bloques", label: "Viga", tip: "Se atraviesa desde abajo. Abajo + salto para caer.", mini: "#c0683a", solid: true, get: (d) => d.oneways, set: (d, r) => void (d.oneways = r) },
  "^": { group: "bloques", label: "Pinches de piso", tip: "Apoyalos sobre un bloque.", mini: "#ff4d6d", get: (d) => d.spikes, set: (d, r) => void (d.spikes = r) },
  "%": { group: "bloques", label: "Maraña", tip: "Lastima por todos lados. Sirve para techos y paredes.", mini: "#ff4d6d", get: (d) => d.thorns, set: (d, r) => void (d.thorns = r) },
  ")": { group: "mecanicas", label: "Cinta derecha", tip: "Piso que te lleva hacia la derecha.", mini: "#4f8f9c", solid: true, ...belt("right") },
  "(": { group: "mecanicas", label: "Cinta izquierda", tip: "Piso que te lleva hacia la izquierda.", mini: "#4f8f9c", solid: true, ...belt("left") },
  C: { group: "mecanicas", label: "Losa", tip: "Se cae enseguida cuando la pisás y vuelve a los segundos.", mini: "#9a9286", solid: true, get: (d) => d.crumbles, set: (d, r) => void (d.crumbles = r) },
  H: { group: "mecanicas", label: "Hollín", tip: "Pared que se abre con luz fuerte: salto o estallido.", mini: "#3a3350", get: (d) => d.curtains, set: (d, r) => void (d.curtains = r) },
};

export const isTile = (ch: string | undefined): ch is string => ch !== undefined && Object.hasOwn(TILES, ch);
