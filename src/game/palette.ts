/** Única paleta del juego. Todo pixel que se dibuja sale de acá. */
export const PAL = {
  void: "#05040a",
  night: "#0d0b17",
  deep: "#16132a",
  stoneDark: "#221d36",
  stone: "#342c4c",
  stoneLight: "#51466e",
  stoneEdge: "#786a96",
  emberDeep: "#5a1e16",
  emberDark: "#9a3a1f",
  ember: "#e0702c",
  emberLight: "#f5b45a",
  emberHot: "#ffe9b0",
  sparkDark: "#1b3f66",
  spark: "#3b9fe0",
  sparkLight: "#9fe6ff",
  roseDark: "#7a1834",
  rose: "#ff4d6d",
  gold: "#ffd25e",
  goldDark: "#9a6a1c",
  bone: "#f4efe4",
  ash: "#9a9286",
  ashDark: "#5a5464",
  moss: "#2f5a46",
  mossLight: "#5f9a6a",
  leaf: "#7fc46a",
  firefly: "#d6ff6a",
  fireflyDark: "#6f8f24",
  metal: "#7d8494",
  metalLight: "#c3c8d2",
  metalDark: "#454a5a",
  rust: "#8a4424",
  rustLight: "#c0683a",
  brick: "#5e2e2a",
  brickLight: "#86443a",
  copper: "#e09a4a",
  skyTop: "#2a4a8a",
  skyMid: "#4a7ac0",
  skyLow: "#9fc8e6",
  skyWarm: "#ffd9a0",
  sun: "#fff4c2",
  // Cloacas
  waterDeep: "#10294c",
  water: "#1b4877",
  waterLight: "#3373ad",
  // Avenida: asfalto azulado, adoquín, chapa pintada y la luz de los árboles mutados
  roadVoid: "#070913",
  roadDeep: "#10131f",
  roadDark: "#191d2e",
  road: "#272c42",
  roadLight: "#434b69",
  roadEdge: "#7f89ab",
  cobble: "#3b3440",
  cobbleLight: "#665a68",
  paint: "#b5453a",
  paintDark: "#6b2530",
  cream: "#d9c9a8",
  creamDark: "#8c7c68",
  kiosk: "#2f6b5e",
  kioskDark: "#1a3d3a",
  petal: "#9a7cf0",
  petalLight: "#cdbaff",
  petalDark: "#4d3a94",
  // Subterráneo: verde petróleo, azulejo crema y la línea amarilla del andén
  tileVoid: "#040a0c",
  tileDeep: "#0a1517",
  tileDark: "#122427",
  tile: "#1d373a",
  tileLight: "#37605f",
  tileEdge: "#86b0a8",
  glaze: "#c9c7ab",
  glazeDark: "#6f7a6b",
  stripe: "#2c8a80",
  line: "#eab43c",
  lineDark: "#80601f",
  // Cloacas: piedra pizarra con sarro
  sewVoid: "#06080f",
  sewDeep: "#0e131b",
  sewDark: "#18202a",
  sew: "#28333d",
  sewLight: "#465661",
  lime: "#d2c493",
  limeDark: "#83784f",
  // Edificios: empapelado bordó y madera
  roomVoid: "#0b0608",
  roomDeep: "#180d11",
  roomDark: "#28151a",
  room: "#432329",
  roomLight: "#70403f",
  wood: "#a06c3c",
  woodLight: "#d8a262",
  woodDark: "#573620",
  paper: "#cdbb96",
  // Cima: azul acero
  roofVoid: "#060a11",
  roofDeep: "#0d151f",
  roofDark: "#172434",
  roof: "#26394e",
  roofLight: "#44617b",
  roofEdge: "#b0cbd8",
  // Ciudad aérea
  hullVoid: "#070a18",
  hullDeep: "#0f1530",
  hullDark: "#1a2347",
  hull: "#2b3868",
  hullLight: "#4a5e96",
  hullEdge: "#9db7e8",
  // Bosque
  barkVoid: "#050d10",
  barkDeep: "#0a1a1f",
  barkDark: "#122a2e",
  bark: "#1d4040",
  barkLight: "#356a5e",
  mossGlow: "#4dffc3",
  mossGlowDark: "#1f8f78",
  violet: "#a77bff",
  violetDark: "#4b2f8a",
} as const;

export type PalKey = keyof typeof PAL;

export type { Tint } from "@/game/elements";
import type { Tint } from "@/game/elements";

/** Color de la penumbra por tinte (las bandas intermedias de luz se tiñen). */
export const TINT_SHADOW: Record<Tint, [number, number, number]> = {
  ember: [26, 10, 8],
  spark: [6, 16, 30],
  gold: [26, 20, 6],
  rose: [30, 6, 14],
  life: [10, 24, 8],
  violet: [18, 8, 30],
  sky: [4, 22, 28],
  rust: [20, 11, 4],
};

export const TINT_COLOR: Record<Tint, string> = {
  ember: PAL.emberLight,
  spark: PAL.sparkLight,
  gold: PAL.gold,
  rose: PAL.rose,
  life: PAL.firefly,
  violet: PAL.violet,
  sky: PAL.sparkLight,
  rust: PAL.rustLight,
};

/** Neones de la ciudad y del bosque: apagado, base, claro y casi blanco. */
export const NEON: Record<Tint, [string, string, string, string]> = {
  life: ["#0f3a2a", "#1fc777", "#5dffa8", "#dcffe9"],
  spark: ["#10264f", "#2b7fe8", "#5fc0ff", "#def3ff"],
  gold: ["#40330f", "#e0b020", "#ffe45c", "#fffbd6"],
  rose: ["#451238", "#e03bb0", "#ff74d8", "#ffe3f7"],
  ember: ["#46210c", "#e8742a", "#ffa455", "#ffecd6"],
  violet: ["#2a1450", "#7a4fe0", "#a77bff", "#efe3ff"],
  sky: ["#0c3a44", "#22b8d0", "#7ce8f5", "#e0fbff"],
  rust: ["#3a1a0c", "#a0522a", "#d87a44", "#ffe2cc"],
};

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
