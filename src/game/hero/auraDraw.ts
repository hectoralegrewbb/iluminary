import type { Aura, Brush } from "@/game/hero/auras";
import { LEGS, type Suit } from "@/game/hero/suit";

/** Dónde quedó dibujado b10s: el rectángulo en pantalla, el tamaño del dibujo y cómo estaba puesto. */
export type HeroSpot = {
  left: number;
  top: number;
  w: number;
  h: number;
  /** Tamaño del dibujo sin estirar. */
  sw: number;
  sh: number;
  facing: 1 | -1;
  /** Filas que bajó la cabeza (sentado, agachado). */
  drop: number;
  /** Lo que se corrió el tronco haciendo equilibrio. */
  shift: number;
};

const rowsOf = new Map<Suit, string[]>();
function suitRows(suit: Suit): string[] {
  let rows = rowsOf.get(suit);
  if (!rows) rowsOf.set(suit, (rows = [...suit.head, ...suit.torso, ...(suit.legs?.stand ?? LEGS.stand)]));
  return rows;
}

/** Pincel que pinta en las coordenadas del dibujo sobre el lugar donde quedó b10s. */
export function brushOn(g: CanvasRenderingContext2D, spot: HeroSpot, suit: Suit, t: number): Brush {
  const rows = suitRows(suit);
  const pad = (spot.sw - 10) / 2;
  const zx = Math.max(1, Math.round(spot.w / spot.sw));
  const zy = Math.max(1, Math.round(spot.h / spot.sh));
  return {
    t,
    cell: (col, row) => rows[row]?.[col] ?? ".",
    dot(col, row, color) {
      const sx = spot.facing === 1 ? pad + col : spot.sw - 1 - pad - col;
      g.fillStyle = color;
      g.fillRect(spot.left + spot.shift + Math.floor((sx * spot.w) / spot.sw), spot.top + Math.floor(((row + spot.drop) * spot.h) / spot.sh), zx, zy);
    },
  };
}

export function drawShine(g: CanvasRenderingContext2D, spot: HeroSpot, suit: Suit, aura: Aura, t: number) {
  aura.shine(brushOn(g, spot, suit, t));
}
