import { TILE, type DecorKind, type EffectKind, type Feet, type FoeKind, type Idea, type LevelDef, type PlantKind, type PropTint, type TRect } from "@/game/levelTypes";

/**
 * Formato de los niveles que se arman en el editor. Las casillas van en un mapa de texto (la misma
 * leyenda de compose.ts) y todo lo que tiene posición propia va en `things`. La posición de cada
 * cosa es la casilla que ocupa: la de abajo si se apoya, la de arriba si cuelga.
 */

/** # sólido · = viga · ^ cable · % maraña · L cristal · C losa · H hollín · ~ < > aire */
export const TILE_CHARS = "#=^%LCH~<>";
export const EMPTY = ".";

export type ThingKind = "start" | "goal" | "lamp" | "firefly" | "spring" | "orb" | "mover" | FoeKind | PlantKind | DecorKind | EffectKind;

export type Thing = Feet & {
  kind: ThingKind;
  /** Lo que dice el farol o el neón. */
  text?: string;
  w?: number;
  h?: number;
  axis?: "x" | "y";
  amp?: number;
  period?: number;
  phase?: number;
  variant?: number;
  len?: number;
  tint?: PropTint;
  r?: number;
  blink?: boolean;
  flip?: boolean;
};

export type LevelDoc = {
  version: 1;
  /** Identifica al nivel entre los borradores del editor y el archivo del juego. */
  key: string;
  name: string;
  hint: string;
  fresh?: string;
  idea?: Idea;
  mood: LevelDef["mood"];
  /** Capítulo (1 a 5): decide la música. */
  chapter: number;
  dawn: boolean;
  /** El robot ya tiene el estallido. */
  dash: boolean;
  /** Las plantas y bichitos crecen solos sobre los pisos. */
  autoLife: boolean;
  /** Semilla de las ruinas del fondo y de la vida que crece sola. */
  seed: number;
  /** Lugar en el juego: número de nivel que reemplaza, o 0 si va al final como nuevo. */
  slot?: number;
  map: string[];
  things: Thing[];
};

export const LIMITS = { minW: 20, maxW: 400, minH: 14, maxH: 260, fireflies: 3, things: 2000 };

export const FOE_KINDS: FoeKind[] = ["drone", "guard"];
export const PLANT_KINDS: PlantKind[] = ["grass", "sprout", "flower", "mushroom", "fern", "mouse", "snail", "moth", "vine"];
export const DECOR_KINDS: DecorKind[] = ["sign", "traffic", "car", "mailbox", "barrel", "tv", "bench", "teddy", "rubble", "antenna", "neon", "chain", "hanging"];
export const EFFECT_KINDS: EffectKind[] = ["drip", "steam", "sparks", "embers", "ash", "glow"];
const CORE_KINDS: ThingKind[] = ["start", "goal", "lamp", "firefly", "spring", "orb", "mover"];
const ALL_KINDS = new Set<string>([...CORE_KINDS, ...FOE_KINDS, ...PLANT_KINDS, ...DECOR_KINDS, ...EFFECT_KINDS]);

export const newKey = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

const isOneOf = <T extends string>(list: readonly T[], k: string): k is T => (list as readonly string[]).includes(k);

export function mapRuns(map: string[], ch: string): TRect[] {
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

/** Orden del recorrido: del inicio hacia la salida, a lo largo del lado más largo del nivel. */
function along(doc: LevelDoc) {
  const axis = doc.map.length > doc.map[0].length ? "y" : "x";
  const at = (k: ThingKind) => doc.things.find((t) => t.kind === k)?.[axis] ?? 0;
  const dir = Math.sign(at("goal") - at("start")) || 1;
  return (a: Feet, b: Feet) => (a[axis] - b[axis]) * dir || a.x - b.x || a.y - b.y;
}

export function lampsInOrder(doc: LevelDoc): Thing[] {
  return doc.things.filter((t) => t.kind === "lamp").sort(along(doc));
}

/** Pasa el documento al formato del juego. Tolera niveles a medio hacer: sin inicio usa la esquina. */
export function docToDef(doc: LevelDoc): LevelDef {
  const { map, things } = doc;
  const all = (kind: ThingKind) => things.filter((t) => t.kind === kind);
  const feet = (t: Feet): Feet => ({ x: t.x, y: t.y + 1 });
  const lamps = lampsInOrder(doc);
  return {
    id: doc.seed,
    name: doc.name,
    hint: doc.hint,
    fresh: doc.fresh || undefined,
    idea: doc.idea,
    lamps: lamps.map((l) => l.text ?? ""),
    dawn: doc.dawn,
    mood: doc.mood,
    chapter: doc.chapter,
    w: map[0].length,
    h: map.length,
    spawn: feet(all("start")[0] ?? { x: 2, y: 2 }),
    goal: feet(all("goal")[0] ?? { x: -20, y: -20 }),
    solids: mapRuns(map, "#"),
    oneways: mapRuns(map, "="),
    spikes: mapRuns(map, "^"),
    thorns: mapRuns(map, "%"),
    lightPlats: mapRuns(map, "L"),
    crumbles: mapRuns(map, "C"),
    curtains: mapRuns(map, "H"),
    winds: [
      ...mapRuns(map, "~").map((r) => ({ ...r, dir: "up" as const })),
      ...mapRuns(map, "<").map((r) => ({ ...r, dir: "left" as const })),
      ...mapRuns(map, ">").map((r) => ({ ...r, dir: "right" as const })),
    ],
    springs: all("spring").map(({ x, y }) => ({ x, y })),
    orbs: all("orb").map(({ x, y }) => ({ x, y })),
    checkpoints: lamps.map(feet),
    movers: all("mover").map((m) => ({ x: m.x, y: m.y, w: m.w ?? 4, h: 1, axis: m.axis ?? "x", amp: m.amp ?? 3, period: m.period ?? 3, phase: m.phase ?? 0 })),
    sparks: all("firefly").slice(0, LIMITS.fireflies).map(({ x, y }) => ({ x, y })),
    foes: things.flatMap((t) => (isOneOf(FOE_KINDS, t.kind) ? [{ kind: t.kind, x: t.x, y: t.y, axis: t.axis ?? "x", amp: t.amp ?? 4, period: t.period ?? 4, phase: t.phase ?? 0 }] : [])),
    plants: things.flatMap((t) => (isOneOf(PLANT_KINDS, t.kind) ? [{ kind: t.kind, x: t.x, y: t.y, variant: t.variant, len: t.len }] : [])),
    bare: !doc.autoLife,
    props: things.flatMap(({ kind, ...rest }) => (isOneOf(DECOR_KINDS, kind) || isOneOf(EFFECT_KINDS, kind) ? [{ ...rest, kind }] : [])),
  };
}

/** Abre un nivel del juego para editarlo. */
export function defToDoc(def: LevelDef, dash: boolean): LevelDoc {
  const grid = Array.from({ length: def.h }, () => Array.from({ length: def.w }, () => EMPTY));
  const paint = (list: TRect[] | undefined, ch: string) => {
    for (const r of list ?? []) for (let y = Math.max(0, r.y); y < Math.min(def.h, r.y + r.h); y++) for (let x = Math.max(0, r.x); x < Math.min(def.w, r.x + r.w); x++) grid[y][x] = ch;
  };
  // mismo orden que buildGrid: lo último tapa a lo anterior
  for (const w of def.winds ?? []) paint([w], w.dir === "up" ? "~" : w.dir === "left" ? "<" : ">");
  paint(def.lightPlats, "L");
  paint(def.solids, "#");
  paint(def.oneways, "=");
  paint(def.spikes, "^");
  paint(def.thorns, "%");
  paint(def.crumbles, "C");
  paint(def.curtains, "H");
  const cell = (f: Feet) => ({ x: f.x, y: f.y - 1 });
  const things: Thing[] = [
    { kind: "start", ...cell(def.spawn) },
    { kind: "goal", ...cell(def.goal) },
    ...def.checkpoints.map((c, i) => ({ kind: "lamp" as const, ...cell(c), text: def.lamps?.[i] ?? "" })),
    ...def.sparks.map((s) => ({ kind: "firefly" as const, x: s.x, y: s.y })),
    ...(def.springs ?? []).map((s) => ({ kind: "spring" as const, x: s.x, y: s.y })),
    ...(def.orbs ?? []).map((s) => ({ kind: "orb" as const, x: s.x, y: s.y })),
    ...def.movers.map((m) => ({ kind: "mover" as const, x: m.x, y: m.y, w: m.w, axis: m.axis, amp: m.amp, period: m.period, phase: m.phase ?? 0 })),
    ...(def.foes ?? []).map((f) => ({ ...f })),
    ...(def.plants ?? []).map((p) => ({ ...p })),
    ...(def.props ?? []).map((p) => ({ ...p })),
  ];
  return {
    version: 1,
    key: newKey(),
    name: def.name,
    hint: def.hint,
    fresh: def.fresh,
    idea: def.idea,
    mood: def.mood,
    chapter: Math.min(5, def.sound ?? def.chapter ?? 1),
    dawn: !!def.dawn,
    dash,
    autoLife: !def.bare,
    seed: def.id,
    map: grid.map((r) => r.join("")),
    things,
  };
}

/** Nivel en blanco: piso, inicio y salida, listo para probar. */
export function blankDoc(w = 60, h = 26): LevelDoc {
  const floor = h - 6;
  return {
    version: 1,
    key: newKey(),
    name: "Nivel nuevo",
    hint: "",
    mood: "ember",
    chapter: 1,
    dawn: false,
    dash: true,
    autoLife: true,
    seed: 100 + Math.floor(Math.random() * 900),
    map: Array.from({ length: h }, (_, y) => (y >= floor ? "#".repeat(w) : `#${EMPTY.repeat(w - 2)}#`)),
    things: [
      { kind: "start", x: 4, y: floor - 1 },
      { kind: "goal", x: w - 6, y: floor - 1 },
    ],
  };
}

// ---------- Lectura segura ----------

const MOODS = ["ember", "spark", "moss", "rose"] as const;
const IDEAS: Idea[] = ["resorte", "recarga", "losa", "hollin", "cristal", "chapa", "viento", "corriente", "estallido", "muro"];
const TINTS: PropTint[] = ["ember", "spark", "gold", "rose", "life"];

const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const num = (v: unknown, min: number, max: number): number | undefined => (typeof v === "number" && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : undefined);
const int = (v: unknown, min: number, max: number) => {
  const n = num(v, min, max);
  return n === undefined ? undefined : Math.round(n);
};

function parseThing(raw: unknown, w: number, h: number): Thing | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const x = int(r.x, 0, w - 1);
  const y = int(r.y, 0, h - 1);
  if (typeof r.kind !== "string" || !ALL_KINDS.has(r.kind) || x === undefined || y === undefined) return null;
  const t: Thing = { kind: r.kind as ThingKind, x, y };
  if (typeof r.text === "string") t.text = text(r.text, 160);
  if (r.axis === "x" || r.axis === "y") t.axis = r.axis;
  if (typeof r.tint === "string" && isOneOf(TINTS, r.tint)) t.tint = r.tint;
  if (typeof r.blink === "boolean") t.blink = r.blink;
  if (typeof r.flip === "boolean") t.flip = r.flip;
  const put = (key: "w" | "h" | "amp" | "period" | "phase" | "variant" | "len" | "r", v: number | undefined) => {
    if (v !== undefined) t[key] = v;
  };
  put("w", int(r.w, 1, 60));
  put("h", int(r.h, 1, 60));
  put("amp", num(r.amp, 0, 40));
  put("period", num(r.period, 0.8, 20));
  put("phase", num(r.phase, -7, 7));
  put("variant", int(r.variant, 0, 2));
  put("len", int(r.len, 1, 30));
  put("r", num(r.r, 1, 12));
  return t;
}

/** Lee un archivo de nivel. Descarta lo que no entiende y avisa con un error claro si no es un nivel. */
export function parseDoc(raw: unknown): LevelDoc {
  const r = raw as Record<string, unknown> | null;
  if (!r || typeof r !== "object" || !Array.isArray(r.map) || !Array.isArray(r.things)) throw new Error("El archivo no es un nivel de Iluminary.");
  const rows = r.map.filter((row): row is string => typeof row === "string").slice(0, LIMITS.maxH);
  const w = Math.min(LIMITS.maxW, Math.max(0, ...rows.map((row) => row.length)));
  if (rows.length < 4 || w < 4) throw new Error("El mapa del nivel está vacío o es demasiado chico.");
  const map = rows.map((row) => Array.from({ length: w }, (_, i) => (TILE_CHARS.includes(row[i] ?? EMPTY) ? row[i] : EMPTY)).join(""));
  const slot = int(r.slot, 0, 99);
  return {
    version: 1,
    key: text(r.key, 24).replace(/[^a-z0-9]/gi, "") || newKey(),
    name: text(r.name, 40) || "Sin nombre",
    hint: text(r.hint, 160),
    fresh: text(r.fresh, 40) || undefined,
    idea: typeof r.idea === "string" && isOneOf(IDEAS, r.idea) ? r.idea : undefined,
    mood: typeof r.mood === "string" && isOneOf(MOODS, r.mood) ? r.mood : "ember",
    chapter: int(r.chapter, 1, 5) ?? 1,
    dawn: r.dawn === true,
    dash: r.dash !== false,
    autoLife: r.autoLife !== false,
    seed: int(r.seed, 0, 99999) ?? 1,
    ...(slot === undefined ? {} : { slot }),
    map,
    things: r.things.slice(0, LIMITS.things).flatMap((t) => parseThing(t, w, map.length) ?? []),
  };
}

/** Lo que falta para que el nivel se pueda jugar. */
export function docProblems(doc: LevelDoc): string[] {
  const out: string[] = [];
  const count = (k: ThingKind) => doc.things.filter((t) => t.kind === k).length;
  if (!count("start")) out.push("Falta el inicio.");
  if (!count("goal")) out.push("Falta la salida.");
  return out;
}

export const thingCenter = (t: Feet) => ({ x: t.x * TILE + TILE / 2, y: t.y * TILE + TILE / 2 });
