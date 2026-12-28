import type { Thing } from "@/game/levelDoc";
import { penOn, type Pen } from "@/game/sketch";

/**
 * Los escondites de las memorias: un lugar por disco, cavado en el nivel ya armado. Cada uno pide lo que
 * enseña su capítulo, con algo que lastima en el medio, y termina en el cuarto de quien cuenta. Las
 * posiciones son las del mapa entero: cavar no corre nada de lo que ya estaba, y si hace falta lugar el
 * mapa crece solo para abajo. `npm run validar` comprueba que se entre y que se pueda volver.
 */

type Vault = {
  /** Filas que se agregan abajo. */
  deep?: number;
  /** Dónde queda el disco, apoyado en el piso. */
  disc: [x: number, y: number];
  dig: (p: Pen) => void;
  /** Cambia algo que ya estaba. */
  tune?: (things: Thing[]) => Thing[];
};

const air = (p: Pen, x0: number, y0: number, x1: number, y1: number) => p.fill(x0, y0, x1, y1, ".");

/** Por id de nivel. */
export const VAULTS: Record<number, Vault> = {
  // Grietas: "lo que se ve oscuro puede tener piso". Una de las grietas lo tiene; volver es subir rebotando.
  5: {
    deep: 16, disc: [84, 59],
    dig: (p) => {
      p.fill(77, 60, 96, 64);
      air(p, 82, 54, 93, 59);
      p.fill(91, 50, 93, 53);
      p.row(91, 93, 49, "^");
      p.fill(82, 40, 82, 41, "%");
      p.fill(85, 46, 85, 47, "%");
      p.on("mailbox", 92, 60);
      p.on("bench", 88, 60);
      p.at("hanging", 90, 54, { len: 2, blink: false });
    },
  },
  // Resortes: hay un agujero en el techo, justo encima del andamio.
  10: {
    disc: [50, 6],
    dig: (p) => {
      air(p, 48, 2, 69, 6);
      air(p, 64, 7, 69, 8);
      p.row(66, 66, 20, "S");
      p.on("radio", 53, 7);
      p.on("bench", 56, 7);
      p.at("clothes", 57, 2);
      p.at("hanging", 52, 2, { len: 1, blink: false });
    },
  },
  // Andén cerrado: una ventana en la pared del pozo, a un salto de los cables.
  208: {
    deep: 6, disc: [83, 46],
    dig: (p) => {
      air(p, 71, 40, 84, 42);
      air(p, 74, 43, 84, 46);
      p.on("booth", 79, 47);
      p.on("turnstile", 76, 47);
      p.at("hanging", 77, 40, { len: 1, blink: false });
    },
  },
  // Dos válvulas: al vaciar la pileta, queda a la vista un caño que va para atrás.
  212: {
    disc: [4, 36],
    dig: (p) => {
      air(p, 13, 33, 22, 36);
      air(p, 2, 32, 12, 36);
      p.row(14, 16, 36, "^");
      p.row(19, 21, 36, "^");
      p.on("barrel", 8, 37);
      p.on("gauge", 6, 37);
      p.at("hanging", 6, 32, { len: 1, blink: false });
    },
    tune: (list) => list.map((t) => (t.kind === "water" && t.x === 23 ? { ...t, x: 2, w: 49 } : t)),
  },
  // Autopista: la cochera del 10, detrás de tres persianas.
  219: {
    disc: [292, 61],
    dig: (p) => {
      air(p, 259, 57, 276, 61);
      air(p, 277, 53, 294, 61);
      p.at("press", 262, 57, { w: 3, amp: 4, period: 2.6, phase: 0 });
      p.at("press", 267, 57, { w: 3, amp: 4, period: 2.6, phase: 0.35 });
      p.at("press", 272, 57, { w: 3, amp: 4, period: 2.6, phase: 0.7 });
      p.on("bus", 280, 62);
      p.on("busstop", 290, 62);
      p.at("hanging", 285, 53, { len: 2, blink: false });
    },
  },
  // Cuarto B: el hollín tapa una puerta en la pared del pozo. Alguien dejó la luz prendida.
  221: {
    disc: [164, 33],
    dig: (p) => {
      air(p, 181, 28, 184, 30);
      air(p, 162, 28, 180, 33);
      p.fill(184, 28, 184, 30, "H");
      p.fill(181, 28, 181, 30, "H");
      p.on("tv", 175, 34);
      p.on("teddy", 167, 34);
      p.on("potplant", 178, 34);
      p.at("hanging", 171, 28, { len: 2, blink: false });
    },
  },
  // Ventilación: el aire que sube no termina donde uno se baja.
  29: {
    disc: [68, 9],
    dig: (p) => {
      air(p, 45, 5, 54, 15);
      air(p, 55, 5, 70, 9);
      p.fill(48, 9, 51, 24, "~");
      p.row(48, 49, 14, "%");
      p.row(50, 51, 10, "%");
      p.on("dish", 62, 10);
      p.on("bench", 65, 10);
      p.at("hanging", 66, 5, { len: 1, blink: false });
    },
  },
  // Turno noche: al fondo del hueco de carga queda un taller andando solo.
  234: {
    deep: 6, disc: [160, 61],
    dig: (p) => {
      p.fill(99, 62, 176, 67);
      air(p, 99, 58, 108, 61);
      p.row(118, 145, 62, "(");
      for (const [i, x] of [120, 127, 134].entries()) p.at("laser", x, 57, { dir: "down", on: 1, off: 1.3, phase: i * 0.33 });
      p.at("press", 140, 57, { w: 3, amp: 4, period: 2.4, phase: 0.2 });
      p.on("console", 150, 62);
      p.on("screens", 156, 62);
      p.on("rack", 163, 62);
      // la salida está antes de los rayos: la cinta ayuda a volver
      air(p, 113, 56, 115, 56);
      p.row(113, 115, 55, "=");
      p.fill(113, 56, 115, 61, "~");
    },
  },
  // Doble fondo: el fondo tenía otro fondo.
  244: {
    deep: 12, disc: [35, 86],
    dig: (p) => {
      p.row(50, 53, 74, "H");
      air(p, 50, 75, 53, 79);
      air(p, 28, 80, 56, 86);
      p.at("press", 45, 80, { w: 3, amp: 6, period: 2.4, phase: 0 });
      p.at("press", 39, 80, { w: 3, amp: 6, period: 2.4, phase: 0.5 });
      p.at("chute", 30, 86, { variant: 0, channel: 5, dir: "up" });
      p.at("chute", 36, 73, { variant: 1, channel: 5, dir: "up" });
      p.on("console", 37, 87);
    },
  },
  // El cielo: un hueco en la caída. Se ve pasar una sola vez.
  53: {
    disc: [74, 66],
    dig: (p) => {
      air(p, 72, 60, 91, 66);
      air(p, 92, 63, 94, 66);
      p.fill(95, 58, 95, 61, "%");
      p.fill(95, 68, 95, 71, "%");
      p.on("tent", 78, 67);
      p.on("campfire", 85, 67);
      p.on("teddy", 76, 67);
      p.on("mural", 81, 67);
    },
  },
};

/** Cava el escondite de un nivel, si tiene. No toca el mapa que recibe. */
export function digVault(id: number, map: string[], things: Thing[]): { map: string[]; things: Thing[] } {
  const v = VAULTS[id];
  if (!v) return { map, things };
  const grid = [...map, ...Array.from({ length: v.deep ?? 0 }, () => map[map.length - 1])].map((r) => [...r]);
  const more: Thing[] = [];
  v.dig(penOn(grid, more));
  return { map: grid.map((r) => r.join("")), things: [...(v.tune?.(things) ?? things), ...more] };
}
