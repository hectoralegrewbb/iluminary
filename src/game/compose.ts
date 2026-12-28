import { slickWalls } from "@/game/grip";
import { placeThings, type Thing } from "@/game/levelDoc";
import { digVault } from "@/game/vaults";
import { ROUGH, type Feet, type Idea, type LevelDef, type MoverDef, type TRect, type ThemeId } from "@/game/levelTypes";

/**
 * Arma niveles uniendo piezas dibujadas en texto. Cada pieza se apoya en el piso de la anterior:
 * la fila de entrada es la del primer '#' en la columna izquierda y la de salida, en la derecha.
 *
 * Leyenda: # sólido · = viga fina · ^ cable pelado · % maraña · P inicio · F farol · G salida
 * * luciérnaga · L cristal de luz · S resorte · O recarga de luz · C losa · H cortina de hollín
 * ~ corriente que sube · > viento a la derecha · < viento a la izquierda · M chapa móvil
 * ) ( cinta a la derecha y a la izquierda
 * | bloque liso: no se puede trepar
 * @ techo: sólido que sigue hacia arriba hasta el borde del mapa (no cuenta como piso de entrada o salida)
 */

export type Chunk = {
  rows: string[];
  /** Una entrada por cada chapa móvil (tira de M), en orden de lectura. */
  moves?: { axis: "x" | "y"; amp: number; period: number; phase?: number }[];
  /** Cosas con posición propia, en casillas de la pieza. */
  things?: Thing[];
};

export type LevelSpec = {
  name: string;
  hint: string;
  mood: LevelDef["mood"];
  /** De dónde salen su música, su ambiente y sus restos (campaign.ts). */
  zone: number;
  chunks: string[];
  fresh?: string;
  idea?: Idea;
  /** Un texto por cada `rest`, en orden. */
  lamps?: string[];
  /** Torre: las piezas se apilan de abajo hacia arriba en vez de unirse de costado. */
  tower?: boolean;
  /** El sol se filtra desde arriba. */
  dawn?: boolean;
  theme?: ThemeId;
  backdrop?: LevelDef["backdrop"];
  /** Música, si no es la de su zona. */
  sound?: number;
  /** Velocidad de lo que persigue, y qué es. */
  chase?: number;
  chaser?: LevelDef["chaser"];
  /** A cielo abierto: las salas no llevan techo. */
  open?: boolean;
};

const TOP_PAD = 6;
const OPEN_PAD = 9;
const BOTTOM_PAD = 3;
const HEADROOM = 5;

type Placed = { chunk: Chunk; ox: number; oy: number };

function firstSolidRow(rows: string[], col: number): number {
  for (let r = 0; r < rows.length; r++) if (rows[r][col] === "#") return r;
  throw new Error(`Pieza sin piso en la columna ${col}`);
}

function width(rows: string[]) {
  return Math.max(...rows.map((r) => r.length));
}

/** Une las piezas y devuelve el mapa de texto completo y las chapas móviles. */
export function composeMap(ids: string[], chunks: Record<string, Chunk>, open = false): { map: string[]; movers: MoverDef[]; things: Thing[] } {
  const placed: Placed[] = [];
  let x = 1;
  let floor = 0;
  for (const id of ids) {
    const chunk = chunks[id];
    if (!chunk) throw new Error(`Pieza desconocida: ${id}`);
    const rows = chunk.rows;
    const w = width(rows);
    const entry = firstSolidRow(rows, 0);
    const exit = firstSolidRow(rows, w - 1);
    const oy = floor - entry;
    placed.push({ chunk, ox: x, oy });
    floor = oy + exit;
    x += w;
  }
  const minY = Math.min(...placed.map((p) => p.oy)) - (open ? OPEN_PAD : TOP_PAD);
  const maxY = Math.max(...placed.map((p) => p.oy + p.chunk.rows.length)) + BOTTOM_PAD;
  const W = x + 1;
  const H = maxY - minY;
  const grid: string[][] = Array.from({ length: H }, () => Array.from({ length: W }, () => "."));
  const movers: MoverDef[] = [];
  for (const p of placed) {
    const rows = p.chunk.rows;
    const w = width(rows);
    const top = p.oy - minY;
    let moverIdx = 0;
    for (let r = 0; r < rows.length; r++) {
      for (let c = 0; c < w; c++) {
        const ch = rows[r][c] ?? ".";
        if (ch === "M") {
          if (c === 0 || rows[r][c - 1] !== "M") {
            let len = 1;
            while (rows[r][c + len] === "M") len++;
            const mv = p.chunk.moves?.[moverIdx++] ?? { axis: "x" as const, amp: 3, period: 3 };
            movers.push({ x: p.ox + c, y: top + r, w: len, h: 1, ...mv });
          }
          continue;
        }
        if (ch === "@") {
          for (let y = 0; y <= top + r; y++) grid[y][p.ox + c] = "#";
          continue;
        }
        if (ch !== "." && ch !== " ") grid[top + r][p.ox + c] = ch;
      }
    }
    // Techo: deja HEADROOM filas libres sobre la pieza y cierra el resto; las paredes que tocan
    // el borde de arriba de la pieza siguen hasta el techo. Así no se saltea el nivel por arriba.
    // A cielo abierto no hay techo, pero lo que cuelga del borde sigue igual: si no, se camina por encima.
    const ledge = (c: number) => {
      // tira de '#' arriba de todo pegada al borde: es el piso de entrada o de salida, no una pared
      let a = c, b = c;
      while (a > 0 && rows[0][a - 1] === "#") a--;
      while (b < w - 1 && rows[0][b + 1] === "#") b++;
      return a === 0 || b === w - 1;
    };
    for (let c = 0; c < w; c++) {
      const wall = rows[0][c] === "#" && !ledge(c);
      for (let y = 0; y < top; y++) if (wall || (!open && y < top - HEADROOM)) grid[y][p.ox + c] = "#";
    }
    const last = rows[rows.length - 1];
    for (let c = 0; c < w; c++) {
      if (last[c] !== "#") continue;
      for (let y = top + rows.length; y < H; y++) grid[y][p.ox + c] = "#";
    }
  }
  for (let y = 0; y < H; y++) {
    grid[y][0] = "#";
    grid[y][W - 1] = "#";
  }
  const things = placed.flatMap((p) => (p.chunk.things ?? []).map((t) => ({ ...t, x: t.x + p.ox, y: t.y + p.oy - minY })));
  return { map: grid.map((r) => r.join("")), movers, things };
}

/** Apila piezas del mismo ancho, la primera abajo. Las chapas se numeran dentro de cada pieza. */
export function stackMap(ids: string[], chunks: Record<string, Chunk>): { map: string[]; movers: MoverDef[]; things: Thing[] } {
  const map: string[] = [];
  const movers: MoverDef[] = [];
  const things: Thing[] = [];
  for (const id of [...ids].reverse()) {
    const chunk = chunks[id];
    if (!chunk) throw new Error(`Pieza desconocida: ${id}`);
    if (map.length && width(chunk.rows) !== map[0].length) throw new Error(`La pieza ${id} no tiene el ancho de la torre`);
    runs(chunk.rows, "M").forEach((m, i) => movers.push({ axis: "x", amp: 3, period: 3, ...chunk.moves?.[i], ...m, y: m.y + map.length }));
    things.push(...(chunk.things ?? []).map((t) => ({ ...t, y: t.y + map.length })));
    map.push(...chunk.rows.map((r) => r.replace(/M/g, ".")));
  }
  return { map, movers, things };
}

function runs(map: string[], ch: string): TRect[] {
  const out: TRect[] = [];
  map.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      if (row[x] !== ch) {
        x++;
        continue;
      }
      let len = 1;
      while (row[x + len] === ch) len++;
      out.push({ x, y, w: len, h: 1 });
      x += len;
    }
  });
  return out;
}

function points(map: string[], ch: string) {
  const out: { x: number; y: number }[] = [];
  map.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] === ch) out.push({ x, y });
  });
  return out;
}

/** Elige hasta tres luciérnagas repartidas a lo largo del nivel. */
function pickThree<T>(list: T[]): T[] {
  if (list.length <= 3) return list;
  return [0, Math.floor((list.length - 1) / 2), list.length - 1].map((i) => list[i]);
}

export function composeLevel(id: number, spec: LevelSpec, chunks: Record<string, Chunk>): LevelDef {
  const built = spec.tower ? stackMap(spec.chunks, chunks) : composeMap(spec.chunks, chunks, spec.open);
  const { movers } = built;
  const { map, things } = digVault(id, built.map, built.things);
  /** Orden del recorrido: hacia la derecha o, en una torre, hacia arriba. */
  const along = (a: Feet, b: Feet) => (spec.tower ? b.y - a.y : a.x - b.x);
  const feet = (ch: string) => points(map, ch).map((p) => ({ x: p.x, y: p.y + 1 }));
  const spawn = feet("P")[0];
  const goal = feet("G")[0];
  if (!spawn || !goal) throw new Error(`Nivel ${spec.name} sin inicio o salida`);
  const sparks = pickThree(points(map, "*").sort(along));
  const def: LevelDef = {
    id,
    name: spec.name,
    hint: spec.hint,
    fresh: spec.fresh,
    idea: spec.idea,
    lamps: spec.lamps,
    dawn: spec.dawn,
    mood: spec.mood,
    zone: spec.zone,
    w: map[0].length,
    h: map.length,
    spawn,
    solids: runs(map, "#"),
    slicks: runs(map, "|"),
    oneways: runs(map, "="),
    spikes: runs(map, "^"),
    thorns: runs(map, "%"),
    lightPlats: runs(map, "L"),
    crumbles: runs(map, "C"),
    curtains: runs(map, "H"),
    winds: [
      ...runs(map, "~").map((r) => ({ ...r, dir: "up" as const })),
      ...runs(map, "<").map((r) => ({ ...r, dir: "left" as const })),
      ...runs(map, ">").map((r) => ({ ...r, dir: "right" as const })),
    ],
    springs: points(map, "S"),
    orbs: points(map, "O"),
    checkpoints: feet("F").sort(along),
    movers,
    goal,
    sparks,
    belts: [
      ...runs(map, ")").map((r) => ({ ...r, dir: "right" as const })),
      ...runs(map, "(").map((r) => ({ ...r, dir: "left" as const })),
    ],
    theme: spec.theme,
    backdrop: spec.backdrop,
    sound: spec.sound,
    chase: spec.chase,
    chaser: spec.chaser,
  };
  placeThings(def, things);
  // en los escombros se enseña a trepar una pared sola; de ahí en más, solo entre dos
  if (!ROUGH.includes(spec.theme ?? "ruins")) {
    const rows = map.map((r) => [...r]);
    for (const r of slickWalls(def)) for (let y = r.y; y < r.y + r.h; y++) if (rows[y][r.x] === "#") rows[y][r.x] = "|";
    const smooth = rows.map((r) => r.join(""));
    def.solids = runs(smooth, "#");
    def.slicks = runs(smooth, "|");
  }
  return def;
}
