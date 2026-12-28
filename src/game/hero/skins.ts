import { PAL } from "@/game/palette";
import type { Suit } from "@/game/hero/suit";

/**
 * Apariencias de b10s. Para sumar una alcanza con agregarla acá: aparece sola en el vestuario, con su
 * condición y su avance. Son solo dibujo: ninguna cambia cómo se juega.
 */

export type Need =
  | { kind: "always" }
  | { kind: "fireflies"; n: number }
  | { kind: "life"; n: number }
  /** Niveles con las tres luciérnagas. */
  | { kind: "perfect"; n: number }
  /** Memorias vistas hasta el final. */
  | { kind: "memories"; n: number }
  /** Haber terminado ese nivel. */
  | { kind: "level"; n: number };

export type Skin = { id: string; name: string; tip: string; need: Need; suit: Suit; /** Chispas que deja al correr. */ trail: [string, string] };

const EMBER: [string, string] = [PAL.emberLight, PAL.ember];
const STEEL = { k: PAL.void, v: PAL.void, l: PAL.metalLight, s: PAL.metal, d: PAL.metalDark, y: PAL.emberLight, r: PAL.ember, e: PAL.sparkLight, b: PAL.spark };

/** La rueda ocupa el torso y las patas; al rodar cambian los rayos. */
const WHEEL = [".wkkdkkw..", ".wddgddw..", ".wkkdkkw..", "..wwwww..."];
const WHEEL_TURN = [".wdkkkdw..", ".wkkgkkw..", ".wdkkkdw..", "..wwwww..."];

export const SKINS: Skin[] = [
  {
    id: "b10s", name: "b10s", tip: "Como despertó.", need: { kind: "always" }, trail: EMBER,
    suit: {
      head: ["....k.....", "...kyk....", "....k.....", ".kkkkkkk..", "kllllllsk.", "klvvvvvsk.", "klvvvebsk.", "kllllllsk."],
      torso: [".kssyrsk..", ".ksdrydk.."],
      colors: STEEL, arm: [PAL.metal, PAL.metalLight],
    },
  },
  {
    id: "oxido", name: "Óxido", tip: "Cien inviernos bajo la lluvia.", need: { kind: "fireflies", n: 12 }, trail: [PAL.rustLight, PAL.rust],
    suit: {
      head: ["..k.......", ".kyk......", "..kk......", ".kkkkkkk..", "kllMlllsk.", "klvvvvvsk.", "kMvvvebsk.", "kllllMgsk."],
      torso: [".kMsyrsk..", ".ksdrygk.."],
      colors: { ...STEEL, l: PAL.rustLight, s: PAL.rust, d: PAL.brick, M: PAL.metal, g: PAL.mossLight, e: PAL.emberHot, b: PAL.gold }, arm: [PAL.rust, PAL.rustLight],
    },
  },
  {
    id: "brote", name: "Maceta", tip: "Algo le empezó a crecer.", need: { kind: "life", n: 120 }, trail: [PAL.leaf, PAL.mossLight],
    suit: {
      head: [".gg..gg...", "..ggggg...", "....G.....", "kkkkkkkkk.", "ktttttlsk.", ".kvvvvvk..", ".kvvvebk..", ".kllllsk.."],
      torso: ["..klssk...", "..kssdk..."],
      colors: { ...STEEL, t: PAL.copper, l: PAL.rustLight, s: PAL.rust, d: PAL.brick, g: PAL.leaf, G: PAL.mossLight, e: PAL.firefly, b: PAL.leaf }, arm: [PAL.moss, PAL.leaf],
    },
  },
  {
    id: "buzo", name: "Escafandra", tip: "Para lo hondo de la ciudad.", need: { kind: "fireflies", n: 30 }, trail: [PAL.sparkLight, PAL.spark],
    suit: {
      head: ["....k.....", "...kck....", "..kkkkk...", ".kcCCcck..", "kcCvvvcdk.", "kCvvvvvdk.", "kCvvvebdk.", "kcdvvvddk."],
      torso: [".kkcccdk..", ".kttTttk.."],
      colors: { ...STEEL, c: PAL.copper, C: PAL.emberHot, d: PAL.goldDark, s: PAL.sparkDark, t: PAL.sparkDark, T: PAL.gold, v: PAL.deep }, arm: [PAL.sparkDark, PAL.copper],
    },
  },
  {
    id: "monociclo", name: "Rodante", tip: "Cambió las patas por una rueda. No se arrepiente.", need: { kind: "perfect", n: 8 }, trail: [PAL.gold, PAL.goldDark],
    suit: {
      head: ["..k...k...", "...k.k....", ".kkkkkkk..", "kaaaaaack.", "kavvvvvck.", "kavvvvvck.", "kavvvebck.", "kkkkkkkkk."],
      torso: ["..wwwww...", ".wkkkkkw.."],
      legs: { stand: WHEEL, tap: WHEEL_TURN, sit: WHEEL.slice(2), runA: WHEEL, runB: WHEEL_TURN, runC: WHEEL, jump: WHEEL_TURN, fall: WHEEL },
      colors: { ...STEEL, a: PAL.mossGlowDark, c: PAL.bark, w: PAL.ash, d: PAL.ashDark, g: PAL.gold, e: PAL.emberHot, b: PAL.gold }, arm: [PAL.ashDark, PAL.mossGlowDark],
    },
  },
  {
    id: "portatil", name: "Cuatro tonos", tip: "Funciona con pilas. Con muchas.", need: { kind: "fireflies", n: 50 }, trail: [PAL.firefly, PAL.fireflyDark],
    suit: {
      head: ["..........", "..kkkkk...", "..kllsk...", "kkkkkkkkk.", "kllllllsk.", "klvvvvvsk.", "klvvvebsk.", "kllllllsk."],
      torso: [".kslslsk..", ".ksslssk.."],
      colors: { k: PAL.barkDark, v: PAL.moss, l: PAL.firefly, s: PAL.fireflyDark, d: PAL.moss, e: PAL.firefly, b: PAL.fireflyDark }, arm: [PAL.fireflyDark, PAL.firefly],
    },
  },
  {
    id: "caballero", name: "Yelmo", tip: "No le preguntes por la espada.", need: { kind: "life", n: 500 }, trail: [PAL.rose, PAL.roseDark],
    suit: {
      head: ["..ppp.....", ".pPpppp...", ".PkkkkPp..", ".kllllsk..", "klllllssk.", "kkvvvvvkk.", "klvvvebsk.", ".ksksksk.."],
      torso: [".ksPpPsk..", ".ksPgPsk.."],
      colors: { ...STEEL, p: PAL.rose, P: PAL.roseDark, g: PAL.gold, e: PAL.emberHot, b: PAL.gold }, arm: [PAL.metal, PAL.metalLight],
    },
  },
  {
    id: "mago", name: "Conjuro", tip: "Nivel 1 de magia. Nivel 99 de paciencia.", need: { kind: "level", n: 35 }, trail: [PAL.violet, PAL.sparkLight],
    suit: {
      head: ["......k...", "....kVk...", "...kpVVk..", "..kVgVVk..", "kkkkkkkkk.", ".kvvvvvk..", ".kvvvebk..", ".kwwwwwk.."],
      torso: [".kVwwwVk..", ".kVVwVVk.."],
      colors: { ...STEEL, V: PAL.violetDark, p: PAL.violet, g: PAL.gold, w: PAL.bone, s: PAL.violetDark, d: PAL.violetDark, e: PAL.firefly, b: PAL.leaf }, arm: [PAL.violetDark, PAL.bone],
    },
  },
  {
    id: "recreativa", name: "Ficha", tip: "Inserte moneda para continuar.", need: { kind: "fireflies", n: 90 }, trail: [PAL.gold, PAL.rose],
    suit: {
      head: ["kkkkkkkkk.", "kgpgpgpgk.", "kkkkkkkkk.", "kaaaaaaak.", "kavvvvvak.", "kavvvvvak.", "kavvvebak.", "kkkkkkkkk."],
      torso: ["kakpkgkak.", ".kaaaaak.."],
      colors: { ...STEEL, a: PAL.violetDark, g: PAL.gold, p: PAL.rose, s: PAL.violetDark, v: PAL.night, e: PAL.firefly, b: PAL.fireflyDark }, arm: [PAL.violetDark, PAL.rose],
    },
  },
  {
    id: "astronauta", name: "Órbita", tip: "Llegó más arriba que nadie.", need: { kind: "level", n: 45 }, trail: [PAL.bone, PAL.ash],
    suit: {
      head: ["..........", "......r...", "..kkkkkk..", ".kwwwwwk..", "kwvvvvvak.", "kwvvvvvak.", "kwvvvebak.", ".kwwwaak.."],
      torso: ["kwkwrwakk.", "kwkwwaakk."],
      colors: { ...STEEL, w: PAL.bone, a: PAL.ash, s: PAL.ash, d: PAL.bone, v: PAL.goldDark, e: PAL.sun, b: PAL.gold }, arm: [PAL.bone, PAL.ash],
    },
  },
  {
    id: "luciernaga", name: "Una más", tip: "Las otras ya lo tratan como de la familia.", need: { kind: "fireflies", n: 140 }, trail: [PAL.firefly, PAL.leaf],
    suit: {
      head: [".F.....F..", "..k...k...", "..kkkkk...", ".knnnnnk..", "knvvvvvsk.", "knvvvebsk.", ".knnnssk..", ".wkkkkkw.."],
      torso: ["wkfFFFfkw.", ".kfFFFfk.."],
      colors: { ...STEEL, n: PAL.stoneEdge, s: PAL.stoneLight, d: PAL.stone, f: PAL.fireflyDark, F: PAL.firefly, w: PAL.hullEdge, e: PAL.bone, b: PAL.firefly }, arm: [PAL.stoneLight, PAL.stoneEdge],
    },
  },
  {
    id: "amanecer", name: "Amanecer", tip: "Se acuerda del sol.", need: { kind: "level", n: 53 }, trail: [PAL.sun, PAL.gold],
    suit: {
      head: ["....y.....", ".y..y..y..", "..y.y.y...", ".kkkkkkk..", "kllllllsk.", "klvvvvvsk.", "klvvvebsk.", "kllllllsk."],
      torso: [".kssyrsk..", ".ksdrydk.."],
      colors: { ...STEEL, l: PAL.emberHot, s: PAL.gold, d: PAL.goldDark, y: PAL.sun, r: PAL.ember, v: PAL.emberDeep, e: PAL.bone, b: PAL.skyLow }, arm: [PAL.gold, PAL.emberHot],
    },
  },
  {
    id: "porteria", name: "Portería", tip: "Pasa cada noche, puerta por puerta.", need: { kind: "memories", n: 5 }, trail: [PAL.emberHot, PAL.gold],
    suit: {
      head: ["....k.....", "...kyk....", "..kkkkkk..", ".kppppppk.", "kllllllsk.", "klvvvvvsk.", "klvvvebsk.", "kllllllsk."],
      torso: [".kspppsk..", ".kspyppk.."],
      colors: { ...STEEL, l: PAL.roofLight, s: PAL.roof, d: PAL.stoneDark, p: PAL.paper, y: PAL.emberHot, e: PAL.emberHot, b: PAL.gold }, arm: [PAL.roof, PAL.roofLight],
    },
  },
  {
    id: "piedraLibre", name: "Piedra libre", tip: "Para él y para todos sus compañeros.", need: { kind: "memories", n: 10 }, trail: [PAL.gold, PAL.paint],
    suit: {
      head: ["..........", "hh.....hh.", "hhkkkkkhh.", ".khhhhhk..", "kllllllsk.", "klvvvvvsk.", "klvvvebsk.", "kllllllsk."],
      torso: [".kssysssk.", ".kdprpdk.."],
      colors: { ...STEEL, h: PAL.wood, l: PAL.woodLight, s: PAL.gold, d: PAL.goldDark, p: PAL.paint, y: PAL.emberHot, r: PAL.paintDark, e: PAL.sparkLight, b: PAL.spark }, arm: [PAL.goldDark, PAL.gold],
    },
  },
];

export const skinOf = (id: string | undefined): Skin => SKINS.find((s) => s.id === id) ?? SKINS[0];
