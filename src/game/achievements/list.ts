import { TAPES } from "@/audio/tapes";
import { CHAPTERS, LEVEL_IDS, indexOfLevel } from "@/game/campaign";
import { wardrobe } from "@/game/hero/wardrobe";
import { LEVELS } from "@/game/levels";
import { meetId, type Icon } from "@/game/logbook/entries";
import { DISC_COUNT } from "@/game/logbook/places";
import { countBits } from "@/game/bits";
import type { SaveData } from "@/game/save";

/**
 * Los logros. Todos salen de la partida guardada, así que lo ya jugado también cuenta. El `id` es el nombre
 * con el que se cargan en Steam y en Google Play: una vez publicado no se cambia. No hay por velocidad, por
 * no caerse ni por final.
 */

export type Achievement = {
  id: string;
  name: string;
  /** Qué hay que hacer. */
  tip: string;
  /** No cuenta su condición hasta ganarlo. */
  hidden?: boolean;
  icon: Icon | "disc" | "tape" | "firefly" | "robot";
  /** Cuánto hay y cuánto hace falta. */
  measure: (save: SaveData) => [have: number, goal: number];
};

const CAMPAIGN = LEVELS.slice(0, LEVEL_IDS.length);
const NOTES = LEVELS.flatMap((l) => (l.props ?? []).filter((p) => p.kind === "note").map((p) => `${l.id}:${p.x},${p.y}`));
/** Dónde andan los dos que se extrañan. */
const PAIR = [...new Set(CAMPAIGN.flatMap((l) => (l.autos ?? []).filter((a) => a.text && (a.kind === "collector" || a.kind === "operator")).map((a) => meetId(a.kind, l.id))))];

const once = (done: boolean): [number, number] => [done ? 1 : 0, 1];
const flies = (save: SaveData) => save.levels.slice(0, LEVEL_IDS.length).reduce((n, l) => n + countBits(l.sparks), 0);
/** Terminar un capítulo es terminar su último nivel. */
const chapter = (key: string) => {
  const last = indexOfLevel(CHAPTERS.find((c) => c.key === key)!.levels.at(-1)!);
  return (save: SaveData) => once(save.levels[last]?.bestAttempts != null);
};

export const ACHIEVEMENTS: Achievement[] = [
  { id: "ESCOMBROS", name: "Encendido", tip: "Terminá Escombros.", icon: { kind: "hanging", len: 2, blink: false }, measure: chapter("escombros") },
  { id: "SUBTERRANEO", name: "Próximo tren", tip: "Terminá Subterráneo.", icon: { kind: "wagon" }, measure: chapter("subterraneo") },
  { id: "CLOACAS", name: "Con el agua hasta acá", tip: "Terminá Cloacas.", icon: { kind: "pipe" }, measure: chapter("cloacas") },
  { id: "AVENIDA", name: "Onda verde", tip: "Terminá Avenida.", icon: { kind: "traffic" }, measure: chapter("avenida") },
  { id: "EDIFICIOS", name: "Planta alta", tip: "Terminá Edificios en ruinas.", icon: { kind: "desk" }, measure: chapter("edificios") },
  { id: "CIMA", name: "Sin baranda", tip: "Terminá Cima de los edificios.", icon: { kind: "watertank" }, measure: chapter("cima") },
  { id: "NAVES", name: "Personal no autorizado", tip: "Terminá Naves.", hidden: true, icon: { kind: "lens" }, measure: chapter("naves") },
  { id: "CIELOS", name: "Salida de emergencia", tip: "Terminá Ciudad en los cielos.", hidden: true, icon: { kind: "tube", mode: "broken", tint: "spark" }, measure: chapter("cielos") },
  { id: "BOSQUE", name: "Cielo abierto", tip: "Terminá Bosque.", hidden: true, icon: { kind: "glowtree" }, measure: chapter("bosque") },
  { id: "RESCATE", name: "Ciento seis", tip: "Sacaste a D33 de la jaula.", hidden: true, icon: { kind: "cage" }, measure: (s) => once(s.freed || s.seen.includes("m:rescue")) },
  { id: "LUCES_50", name: "Cincuenta luces", tip: "Juntá 50 luciérnagas.", icon: "firefly", measure: (s) => [flies(s), 50] },
  { id: "LUCES_TODAS", name: "No falta ninguna", tip: "Juntá todas las luciérnagas.", icon: "firefly", measure: (s) => [flies(s), LEVEL_IDS.length * 3] },
  { id: "RINCONES", name: "Rincón completo", tip: "Juntá las tres luciérnagas en 10 niveles.", icon: { kind: "campfire" }, measure: (s) => [s.levels.filter((l) => l.sparks === 7).length, 10] },
  { id: "MEMORIAS", name: "Memoria llena", tip: "Mirá las diez memorias hasta el final.", icon: "disc", measure: (s) => [s.memories.length, DISC_COUNT] },
  { id: "CINTAS", name: "Lado B", tip: "Encontrá todas las cintas.", icon: "tape", measure: (s) => [s.tapes.length, TAPES.length] },
  { id: "CARTELES", name: "Letra chica", tip: "Leé todos los carteles.", icon: { kind: "note" }, measure: (s) => [NOTES.filter((n) => s.notes.includes(n)).length, NOTES.length] },
  { id: "EXTRANO", name: "Extraño", tip: "Escuchaste a los dos en todos los lugares. Ellos no.", hidden: true, icon: { kind: "collector" }, measure: (s) => [PAIR.filter((p) => s.seen.includes(p)).length, PAIR.length] },
  { id: "QUIETO", name: "Quieto", tip: "Dejá que una mariposa se te pose.", icon: { kind: "butterfly" }, measure: (s) => once(s.seen.includes("m:company")) },
  { id: "VESTUARIO", name: "Nada que ponerme", tip: "Abrí todo el vestuario.", icon: "robot", measure: (s) => { const all = wardrobe(s); return [all.filter((k) => k.open).length, all.length]; } },
  { id: "EDITOR", name: "Obra propia", tip: "Hacé un nivel en el editor y terminalo.", icon: { kind: "gears" }, measure: (s) => once(s.levels.slice(LEVEL_IDS.length).some((l) => l.bestAttempts !== null)) },
];

export type Standing = Achievement & { have: number; goal: number; won: boolean };
/** Cómo viene cada uno. El que ya se ganó queda, aunque después cambie lo que pide. */
export const standings = (save: SaveData): Standing[] =>
  ACHIEVEMENTS.map((a) => {
    const [have, goal] = a.measure(save);
    return { ...a, have: Math.min(have, goal), goal, won: save.achievements.includes(a.id) || have >= goal };
  });
