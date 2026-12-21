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
} as const;

export type PalKey = keyof typeof PAL;

export type Tint = "ember" | "spark" | "gold" | "rose" | "life";

/** Color de la penumbra por tinte (las bandas intermedias de luz se tiñen). */
export const TINT_SHADOW: Record<Tint, [number, number, number]> = {
  ember: [26, 10, 8],
  spark: [6, 16, 30],
  gold: [26, 20, 6],
  rose: [30, 6, 14],
  life: [10, 24, 8],
};

export const TINT_COLOR: Record<Tint, string> = {
  ember: PAL.emberLight,
  spark: PAL.sparkLight,
  gold: PAL.gold,
  rose: PAL.rose,
  life: PAL.firefly,
};

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
