/** Lo que pasa en el entorno y merece verse u oírse. La lógica avisa; `feedback.ts` lo decora. */
export type NatureEvent = {
  type: "rustle" | "petals" | "spores" | "chime" | "leaves" | "beam" | "flutter" | "clink" | "slip" | "zap" | "clang" | "splinter" | "dust" | "snap" | "yield" | "fill" | "glow" | "brush" | "grab" | "cut";
  x: number;
  y: number;
  /** De 0 a 1. */
  power: number;
};
