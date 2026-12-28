import type { ThemeId } from "@/game/levelTypes";
import { NEON, PAL } from "@/game/palette";
import { bake, type ColorMap, type Sprite } from "@/game/pixelArt";

/**
 * Las máquinas de guardia. Todas salen del mismo molde que B10S: contorno oscuro, caja de metal con
 * la luz arriba a la izquierda, pantalla negra con un ojo, antena. Lo que cambia es el color de la
 * chispa: donde él tiene ámbar y celeste, ellas tienen rosa. En los escombros están oxidadas; en la
 * ciudad son los modelos que salieron de fábrica después que él.
 */

/** A a D: chapa, de la más clara a la más oscura. k contorno, p ojo, q ojo apagado, w blanco, x motor. */
const PAINT: Record<ThemeId, ColorMap> = {
  ruins: { S: PAL.stoneEdge, T: PAL.stoneLight, U: PAL.stone, k: PAL.void, A: PAL.rustLight, B: PAL.rustLight, C: PAL.rust, D: PAL.emberDeep, p: PAL.rose, q: PAL.roseDark, w: PAL.bone, x: PAL.metalDark, X: PAL.metal },
  avenue: { S: PAL.roadEdge, T: PAL.roadLight, U: PAL.road, k: PAL.void, A: PAL.cream, B: PAL.paint, C: PAL.paint, D: PAL.paintDark, p: PAL.rose, q: PAL.roseDark, w: PAL.bone, x: PAL.metalDark, X: PAL.metal },
  subway: { S: PAL.tileEdge, T: PAL.tileLight, U: PAL.tile, k: PAL.void, A: PAL.glaze, B: PAL.stripe, C: PAL.stripe, D: PAL.tile, p: PAL.rose, q: PAL.roseDark, w: PAL.bone, x: PAL.metalDark, X: PAL.metal },
  sewer: { S: PAL.lime, T: PAL.sewLight, U: PAL.sew, k: PAL.void, A: PAL.rustLight, B: PAL.limeDark, C: PAL.sewLight, D: PAL.sew, p: PAL.rose, q: PAL.roseDark, w: PAL.bone, x: PAL.metalDark, X: PAL.metal },
  office: { S: PAL.paper, T: PAL.wood, U: PAL.woodDark, k: PAL.void, A: PAL.woodLight, B: PAL.wood, C: PAL.wood, D: PAL.woodDark, p: PAL.rose, q: PAL.roseDark, w: PAL.bone, x: PAL.metalDark, X: PAL.metal },
  roof: { S: PAL.roofEdge, T: PAL.roofLight, U: PAL.roof, k: PAL.void, A: PAL.roofEdge, B: PAL.roofLight, C: PAL.roofLight, D: PAL.roof, p: PAL.rose, q: PAL.roseDark, w: PAL.bone, x: PAL.metalDark, X: PAL.metal },
  city: { k: PAL.void, A: PAL.hullEdge, B: PAL.hullEdge, C: PAL.hullLight, D: PAL.hull, p: PAL.rose, q: PAL.roseDark, w: NEON.rose[3], x: PAL.hullDark, X: PAL.hullLight },
  forest: { k: PAL.void, A: PAL.barkLight, B: PAL.rustLight, C: PAL.rust, D: PAL.emberDeep, p: PAL.rose, q: PAL.roseDark, w: PAL.bone, x: PAL.barkDark, X: PAL.metalDark },
};

const DRONE_BODY = [
  "..kkkkkkkkk..",
  ".kABBBBBBBCk.",
  ".kBkkkkkkkCk.",
  ".kBkkkkwpkCk.",
  ".kBkkkkppkCk.",
  ".kCCCCCCCCDk.",
  "..kkDqpqDkk..",
];

const GUARD_TOP = [
  "......k.....",
  ".....kpk....",
  "......k.....",
  "..kkkkkkkk..",
  ".kABBBBBBCk.",
  ".kBkkkkkkCk.",
  ".kBkkkwpkCk.",
  ".kCCCCCCCDk.",
  "kkkkkkkkkkkk",
  "kACkCppCkACk",
  "kCDkDqqDkCDk",
  "kkkkkkkkkkkk",
];

const ART = {
  droneA: ["XXXXX...XXXXX", "..kXk.k.kXk..", "...k.kpk.k...", ...DRONE_BODY, "...kXk.kXk...", "..kXk...kXk.."],
  droneB: [".xxxxx.xxxxx.", "..kXk.k.kXk..", "...k.kqk.k...", ...DRONE_BODY, "..kXk...kXk..", "...kXk.kXk..."],
  guardA: [...GUARD_TOP, "..kCk..kCk..", "..kDk..kDk..", ".kkkk..kkkk."],
  guardB: [...GUARD_TOP, "...kCkkCk...", "...kDkkDk...", "..kkkk.kkkk."],
  crawlerA: ["....k.....", "...kpk....", ".kkkkkkkk.", "kABBBBBBCk", "kBkkkkkkCk", "kBkkkwpkDk", "kCCCCCCDDk", "kXkkXkkXkk", ".kk.kk.kk."],
  crawlerB: ["....k.....", "...kqk....", ".kkkkkkkk.", "kABBBBBBCk", "kBkkkkkkCk", "kBkkkwpkDk", "kCCCCCCDDk", "kkXkkXkkXk", ".kk.kk.kk."],
  // cargador: el mismo molde que el vigía, ancho y con bodega
  haulerA: ["XXXXXX...XXXXXX", "..kXk.kpk.kXk..", ".kkkkkkkkkkkkk.", "kABBBBBBBBBBBCk", "kBkkkkkkkCCCCCk", "kBkkkwpkkCDkDCk", "kCCCCCCCCCCCCDk", ".kkkkkkkkkkkkk."],
  haulerB: [".xxxxx...xxxxx.", "..kXk.kqk.kXk..", ".kkkkkkkkkkkkk.", "kABBBBBBBBBBBCk", "kBkkkkkkkCCCCCk", "kBkkkwpkkCDkDCk", "kCCCCCCCCCCCCDk", ".kkkkkkkkkkkkk."],
  // lo que suelta: una celda agotada, o un bloque partido
  crate: ["kkkkkkkkk", "kABBBBBCk", "kBkkkkkCk", "kBkqpqkCk", "kBkkkkkCk", "kCCCCCCDk", "kkkkkkkkk"],
  rock: ["..kkkkk..", ".kSSTTUk.", "kSSTkTUUk", "kSTTTkUUk", "kTTkTTUUk", ".kTUUUUk.", "..kkkkk.."],
} satisfies Record<string, string[]>;

export type FoeSprite = keyof typeof ART;

const cache = new Map<ThemeId, Record<FoeSprite, Sprite>>();

export function foeSprites(theme: ThemeId): Record<FoeSprite, Sprite> {
  let bank = cache.get(theme);
  if (!bank) {
    bank = Object.fromEntries(Object.entries(ART).map(([k, rows]) => [k, bake(rows, PAINT[theme])])) as Record<FoeSprite, Sprite>;
    cache.set(theme, bank);
  }
  return bank;
}
