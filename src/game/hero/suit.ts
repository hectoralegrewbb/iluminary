import { bake, type ColorMap, type Sprite } from "@/game/pixelArt";

/**
 * El cuerpo de b10s por partes. Cada apariencia dibuja cabeza, torso y patas; de ahí salen todas las
 * poses: mover el ojo dentro del visor, correr la cabeza, agacharse o sentarse. Así una apariencia
 * nueva ya sabe hacer todo sin dibujar cuadro por cuadro.
 */

export type Eye = "front" | "up" | "back" | "backUp" | "closed" | "happy" | "camera";
export type Legs = "stand" | "tap" | "sit" | "runA" | "runB" | "runC" | "jump" | "fall" | "feel" | "edge" | "slip" | "heel" | "twig";
export type Stance = Legs | "sunk";
/** Hacia dónde se asoma la cabeza, según a dónde mira el cuerpo. */
export type Lean = -1 | 0 | 1;

/**
 * Todo mide 10 de ancho. En la cabeza, `v` es el visor y `e`, `b` el ojo (claro y oscuro).
 * La cabeza lleva 8 filas, el torso 2 y las patas 4 (sentado, 2).
 */
export type Suit = { head: string[]; torso: [string, string]; legs?: Partial<Record<Legs, string[]>>; colors: ColorMap; /** Filas de arriba que son adorno (antena, sombrero, hojas): se bambolean un poco después que la cabeza. */ top?: number; /** Anda en rueda: hace equilibrio yendo y viniendo. */ rolls?: boolean; /** Brazo y mano. */ arm: [string, string] };

const BLANK = "..........";

export const LEGS: Record<Legs, string[]> = {
  stand: [".ksssssk..", "..kd.dk...", "..kd.dk...", ".kkk.kkk.."],
  tap: [".ksssssk..", "..kd.dk...", "..kd.kdk..", ".kkk..kk.."],
  sit: [".ksssssk..", ".kkkdkkdk."],
  runA: [".ksssssk..", "..kd.kd...", ".kd...kd..", ".kk....kk."],
  runB: [".ksssssk..", "..kd.dk...", "..kdkdk...", "..kkkkk..."],
  runC: [".ksssssk..", "...kd.kd..", "..kd...kd.", "..kk...kk."],
  jump: [".ksssssk..", ".kdk.kdk..", "..kk.kk...", BLANK],
  fall: [".ksssssk..", "kd.....dk.", "kd.....dk.", "k.......k."],
  // en el borde, un pie firme y el otro buscando piso, adelante o atrás; `feel` y `slip` son el paso previo
  feel: [".ksssssk..", "..kd.kd...", "..kd..kd..", ".kkk..kk.."],
  slip: [".ksssssk..", "..kd.dk...", ".kd..dk...", ".kk.kkk..."],
  edge: [".ksssssk..", "..kd..kd..", "..kd...kd.", ".kkk....k."],
  heel: [".ksssssk..", ".kd..dk...", "kd...dk...", "k...kkk..."],
  // los dos pies en la misma línea
  twig: [".ksssssk..", "..kddk....", "..kdkd....", ".kkkkkk..."],
};

type Cell = { x: number; y: number; c: string };

/** Redibuja el ojo en otro lugar del visor. Lo que caería afuera se queda en su fila. */
function setEye(head: string[], eye: Eye): string[] {
  if (eye === "front") return head;
  const rows = head.map((r) => [...r]);
  const cells: Cell[] = rows.flatMap((r, y) => r.flatMap((c, x) => (c === "e" || c === "b" ? [{ x, y, c }] : [])));
  for (const c of cells) rows[c.y][c.x] = "v";
  if (eye === "closed" || !cells.length) return rows.map((r) => r.join(""));
  const visor = (x: number, y: number) => rows[y]?.[x] !== undefined && "veb".includes(rows[y][x]);
  const put = (x: number, y: number, c: string) => {
    if (visor(x, y)) rows[y][x] = c;
  };
  const row = cells[0].y;
  const open = rows[row].flatMap((c, x) => (c === "v" ? [x] : []));
  const [left, right] = [open[0], open[open.length - 1]];
  if (eye === "camera") {
    const mid = Math.round((left + right) / 2);
    put(mid - 1, row, "e");
    put(mid + 1, row, "e");
  } else if (eye === "happy") {
    const x = cells[0].x;
    put(x - 1, row, "e");
    put(x, visor(x, row - 1) ? row - 1 : row, "e");
    put(x + 1, row, "e");
  } else {
    const lift = eye === "up" || eye === "backUp" ? 1 : 0;
    const back = eye === "back" || eye === "backUp";
    for (const c of cells) {
      const x = back ? left + right - c.x : c.x - lift;
      put(x, visor(x, c.y - lift) ? c.y - lift : c.y, c.c);
    }
  }
  return rows.map((r) => r.join(""));
}

export type HeroArt = {
  suit: Suit;
  pose: (eye: Eye, stance?: Stance, lean?: Lean) => Sprite;
  /** Lo más alto de la cabeza: a cuánto está de los pies y del centro. */
  crown: { up: number; side: number };
};

export function createHeroArt(suit: Suit): HeroArt {
  const cache = new Map<string, Sprite>();
  const legs = (l: Legs) => suit.legs?.[l] ?? suit.legs?.stand ?? LEGS[l];
  const top = suit.head.findIndex((r) => /[^.]/.test(r));
  return {
    suit,
    crown: { up: 14 - top, side: suit.head[top].search(/[^.]/) - 4 },
    pose(eye, stance = "stand", lean = 0) {
      const key = `${eye}:${stance}:${lean}`;
      const hit = cache.get(key);
      if (hit) return hit;
      // un píxel de margen a cada lado, para que la cabeza corrida no se corte
      const pad = lean ? 1 : 0;
      const wide = (r: string, by = 0) => ".".repeat(pad + by) + r + ".".repeat(pad - by);
      const head = setEye(suit.head, eye).map((r) => wide(r, lean));
      const body = (rows: string[]) => rows.map((r) => wide(r));
      const rows =
        stance === "sunk" ? [...body([BLANK]), ...head, ...body([suit.torso[1], ...legs("stand")])]
        : stance === "sit" ? [...body([BLANK, BLANK]), ...head, ...body([...suit.torso, ...(suit.legs?.sit ?? (suit.legs?.stand ? suit.legs.stand.slice(2) : LEGS.sit))])]
        : [...head, ...body([...suit.torso, ...legs(stance)])];
      const s = bake(rows, suit.colors);
      cache.set(key, s);
      return s;
    },
  };
}
