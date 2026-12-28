import { SOUNDS } from "@/game/campaign";
import type { Chaser } from "@/game/chase";
import { isBackdrop, type BackdropId } from "@/game/themes/backdrops";
import { ELEMENTS, defaultsOf, isKind, isRole, readProps, specOf, type ThingKind, type ThingProps } from "@/game/elements";
import type { Feet, Idea, LevelDef, TRect, ThemeId } from "@/game/levelTypes";
import { EMPTY, TILES, isTile } from "@/game/tiles";

export { EMPTY } from "@/game/tiles";
export type { ThingKind } from "@/game/elements";

/**
 * Formato de los niveles que se arman en el editor. Las casillas van en un mapa de texto (las letras
 * de tiles.ts) y todo lo que tiene posición propia va en `things` (los elementos de elements.ts).
 * La posición de cada cosa es la casilla que ocupa: la de abajo si se apoya, la de arriba si cuelga.
 */

export type Thing = Feet & { kind: ThingKind } & ThingProps;

export type LevelDoc = {
  /** 2: la fase va en vueltas (0 a 1). En la 1 iba en radianes. */
  version: 2;
  /** Identifica al nivel entre los borradores del editor y el archivo del juego. */
  key: string;
  name: string;
  hint: string;
  fresh?: string;
  idea?: Idea;
  mood: LevelDef["mood"];
  theme: ThemeId;
  backdrop?: BackdropId;
  /** Capítulo del que toma la música. */
  chapter: number;
  dawn: boolean;
  /** Velocidad del derrumbe que persigue, en píxeles por segundo. 0 = no hay. */
  chase: number;
  /** Qué persigue. */
  chaser: Chaser;
  /** El robot ya tiene el estallido. */
  dash: boolean;
  /** Las plantas y bichitos crecen solos sobre los pisos. */
  autoLife: boolean;
  /** Semilla de las ruinas del fondo y de la vida que crece sola. */
  seed: number;
  /** Lugar en el juego: id del nivel que reemplaza (campaign.ts), o 0 si va al final como nuevo. */
  slot?: number;
  map: string[];
  things: Thing[];
};

export const LIMITS = { minW: 20, maxW: 640, minH: 14, maxH: 260, things: 2000, chase: 90, sounds: SOUNDS.length };

const TURN = Math.PI * 2;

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

/** Reparte las cosas en las listas del nivel. También lo usan las salas dibujadas en código. */
export function placeThings(def: LevelDef, things: Thing[]) {
  def.foes ??= [];
  def.plants ??= [];
  def.props ??= [];
  def.devices ??= [];
  def.waters ??= [];
  def.giants ??= [];
  def.streets ??= [];
  def.rigs ??= [];
  def.autos ??= [];
  def.springs ??= [];
  def.orbs ??= [];
  for (const raw of things) {
    const t = { ...defaultsOf(raw.kind), ...raw };
    const { kind } = t;
    if (isRole(kind, "foe")) def.foes.push({ ...t, kind });
    else if (isRole(kind, "plant")) def.plants.push({ ...t, kind });
    else if (isRole(kind, "decor") || isRole(kind, "effect")) def.props.push({ ...t, kind });
    else if (isRole(kind, "bot")) def.autos.push({ ...t, kind });
    else if (isRole(kind, "device")) def.devices.push({ ...t, kind });
    else if (isRole(kind, "water")) def.waters.push({ ...t, kind });
    else if (isRole(kind, "giant")) def.giants.push({ ...t, kind });
    else if (isRole(kind, "street")) def.streets.push({ ...t, kind });
    else if (isRole(kind, "rig")) def.rigs.push({ ...t, kind });
    else if (kind === "spring") def.springs.push({ x: t.x, y: t.y });
    else if (kind === "orb") def.orbs.push({ x: t.x, y: t.y });
    else if (kind === "firefly") def.sparks.push({ x: t.x, y: t.y });
    else if (kind === "mover") def.movers.push({ x: t.x, y: t.y, w: t.w ?? 4, h: 1, axis: t.axis ?? "x", amp: t.amp ?? 3, period: t.period ?? 3, phase: (t.phase ?? 0) * TURN });
  }
}

/** Pasa el documento al formato del juego. Tolera niveles a medio hacer: sin inicio usa la esquina. */
export function docToDef(doc: LevelDoc): LevelDef {
  const { map, things } = doc;
  const feet = (t: Feet): Feet => ({ x: t.x, y: t.y + 1 });
  const one = (kind: ThingKind, base: Feet) => feet(things.find((t) => t.kind === kind) ?? base);
  const lamps = lampsInOrder(doc);
  const def: LevelDef = {
    id: doc.seed,
    name: doc.name,
    hint: doc.hint,
    fresh: doc.fresh || undefined,
    idea: doc.idea,
    lamps: lamps.map((l) => l.text ?? ""),
    dawn: doc.dawn,
    mood: doc.mood,
    theme: doc.theme,
    backdrop: doc.backdrop,
    zone: doc.chapter,
    chase: doc.chase || undefined,
    chaser: doc.chaser === "giant" ? "giant" : undefined,
    w: map[0].length,
    h: map.length,
    spawn: one("start", { x: 2, y: 2 }),
    goal: one("goal", { x: -20, y: -20 }),
    solids: [],
    oneways: [],
    spikes: [],
    thorns: [],
    checkpoints: lamps.map(feet),
    movers: [],
    sparks: [],
    bare: !doc.autoLife,
  };
  for (const [ch, tile] of Object.entries(TILES)) tile.set(def, mapRuns(map, ch));
  placeThings(def, things);
  def.sparks = def.sparks.slice(0, ELEMENTS.firefly.limit);
  return def;
}

/** Abre un nivel del juego para editarlo. */
export function defToDoc(def: LevelDef, dash: boolean): LevelDoc {
  const grid = Array.from({ length: def.h }, () => Array.from({ length: def.w }, () => EMPTY));
  for (const [ch, tile] of Object.entries(TILES)) {
    for (const r of tile.get(def) ?? []) for (let y = Math.max(0, r.y); y < Math.min(def.h, r.y + r.h); y++) for (let x = Math.max(0, r.x); x < Math.min(def.w, r.x + r.w); x++) grid[y][x] = ch;
  }
  const cell = (f: Feet) => ({ x: f.x, y: f.y - 1 });
  const at = (kind: ThingKind, list: Feet[] | undefined) => (list ?? []).map(({ x, y }) => ({ kind, x, y }));
  const things: Thing[] = [
    { kind: "start", ...cell(def.spawn) },
    { kind: "goal", ...cell(def.goal) },
    ...def.checkpoints.map((c, i) => ({ kind: "lamp" as const, ...cell(c), text: def.lamps?.[i] ?? "" })),
    ...at("firefly", def.sparks),
    ...at("spring", def.springs),
    ...at("orb", def.orbs),
    ...def.movers.map((m) => ({ kind: "mover" as const, x: m.x, y: m.y, w: m.w, axis: m.axis, amp: m.amp, period: m.period, phase: ((((m.phase ?? 0) / TURN) % 1) + 1) % 1 })),
    ...[...(def.devices ?? []), ...(def.waters ?? []), ...(def.giants ?? []), ...(def.streets ?? []), ...(def.rigs ?? []), ...(def.foes ?? []), ...(def.plants ?? []), ...(def.autos ?? []), ...(def.props ?? [])].map((t) => ({ ...t })),
  ];
  return {
    version: 2,
    key: newKey(),
    name: def.name,
    hint: def.hint,
    fresh: def.fresh,
    idea: def.idea,
    mood: def.mood,
    theme: def.theme ?? "ruins",
    backdrop: def.backdrop,
    chapter: Math.min(LIMITS.sounds, def.sound ?? def.zone ?? 1),
    dawn: !!def.dawn,
    chase: def.chase ?? 0,
    chaser: def.chaser ?? "fire",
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
    version: 2,
    key: newKey(),
    name: "Nivel nuevo",
    hint: "",
    mood: "ember",
    theme: "ruins",
    chapter: 1,
    dawn: false,
    chase: 0,
    chaser: "fire",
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
const THEMES: ThemeId[] = ["ruins", "subway", "sewer", "avenue", "office", "roof", "city", "forest"];
const IDEAS: Idea[] = ["resorte", "recarga", "losa", "hollin", "cristal", "chapa", "viento", "corriente", "estallido", "muro", "valvula", "flotador", "senda", "toldo", "tren", "contrapeso", "tubo"];

const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const int = (v: unknown, min: number, max: number) => (typeof v === "number" && Number.isFinite(v) ? Math.round(Math.max(min, Math.min(max, v))) : undefined);

function parseThing(raw: unknown, w: number, h: number, old: boolean): Thing | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  // un tren puede esperar afuera del mapa, del otro lado del túnel
  const out = r.kind === "train" ? 40 : 0;
  const x = int(r.x, -out, w - 1 + out);
  const y = int(r.y, 0, h - 1);
  if (!isKind(r.kind) || x === undefined || y === undefined) return null;
  const phase = old && typeof r.phase === "number" ? (((r.phase / TURN) % 1) + 1) % 1 : r.phase;
  return { kind: r.kind, x, y, ...readProps(r.kind, { ...r, phase }) };
}

/** Lee un archivo de nivel. Descarta lo que no entiende y avisa con un error claro si no es un nivel. */
export function parseDoc(raw: unknown): LevelDoc {
  const r = raw as Record<string, unknown> | null;
  if (!r || typeof r !== "object" || !Array.isArray(r.map) || !Array.isArray(r.things)) throw new Error("El archivo no es un nivel de Iluminary.");
  const rows = r.map.filter((row): row is string => typeof row === "string").slice(0, LIMITS.maxH);
  const w = Math.min(LIMITS.maxW, Math.max(0, ...rows.map((row) => row.length)));
  if (rows.length < 4 || w < 4) throw new Error("El mapa del nivel está vacío o es demasiado chico.");
  const map = rows.map((row) => Array.from({ length: w }, (_, i) => (isTile(row[i]) ? row[i] : EMPTY)).join(""));
  const slot = int(r.slot, 0, 999);
  const old = r.version !== 2;
  return {
    version: 2,
    key: text(r.key, 24).replace(/[^a-z0-9]/gi, "") || newKey(),
    name: text(r.name, 40) || "Sin nombre",
    hint: text(r.hint, 160),
    fresh: text(r.fresh, 40) || undefined,
    idea: typeof r.idea === "string" && isOneOf(IDEAS, r.idea) ? r.idea : undefined,
    mood: typeof r.mood === "string" && isOneOf(MOODS, r.mood) ? r.mood : "ember",
    theme: typeof r.theme === "string" && isOneOf(THEMES, r.theme) ? r.theme : "ruins",
    backdrop: isBackdrop(r.backdrop) ? r.backdrop : undefined,
    chapter: int(r.chapter, 1, LIMITS.sounds) ?? 1,
    dawn: r.dawn === true,
    chase: int(r.chase, 0, LIMITS.chase) ?? 0,
    chaser: r.chaser === "giant" ? "giant" : "fire",
    dash: r.dash !== false,
    autoLife: r.autoLife !== false,
    seed: int(r.seed, 0, 99999) ?? 1,
    ...(slot === undefined ? {} : { slot }),
    map,
    things: r.things.slice(0, LIMITS.things).flatMap((t) => parseThing(t, w, map.length, old) ?? []),
  };
}

/** Lo que falta para que el nivel se pueda jugar. */
export function docProblems(doc: LevelDoc): string[] {
  const out: string[] = [];
  const count = (k: ThingKind) => doc.things.filter((t) => t.kind === k).length;
  if (!count("start")) out.push("Falta el inicio.");
  if (!count("goal")) out.push("Falta la salida.");
  for (const kind of new Set(doc.things.map((t) => t.kind))) {
    const { limit, label } = specOf(kind);
    if (limit && count(kind) > limit) out.push(`${label}: hay más de ${limit}.`);
  }
  return out;
}
