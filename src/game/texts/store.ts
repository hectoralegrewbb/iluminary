import { missingGlyphs } from "@/game/font";
import { allTexts, type TextItem } from "@/game/texts/catalog";
import custom from "@/game/texts/customTexts.json";

/**
 * Los textos corregidos. Van en dos capas: los publicados (customTexts.json, los ve todo el mundo) y los
 * de este navegador, que mandan. Cada cambio recuerda el texto que reemplaza: si ese cambió por otro lado,
 * no se aplica y queda aparte, para no pisar algo nuevo con una corrección vieja.
 */

/** `was`: cómo vino escrito, si al publicarlo se corrigió. */
export type Change = { id: string; from: string; to: string; was?: string };

const KEY = "iluminary-textos-v1";
const ON_KEY = "iluminary-textos-panel";
const EDITOR_KEY = "iluminary-editor-v1";

export function readChanges(raw: unknown): Change[] {
  const list = (raw as { texts?: unknown } | null)?.texts;
  if (!Array.isArray(list)) throw new Error("El archivo no tiene textos.");
  return list.flatMap((c: Partial<Change> | null) => (typeof c?.id === "string" && typeof c.from === "string" && typeof c.to === "string" ? [{ id: c.id, from: c.from, to: c.to.slice(0, 600), ...(typeof c.was === "string" && { was: c.was }) }] : []));
}

function saved(): Change[] {
  try {
    return readChanges(JSON.parse(localStorage.getItem(KEY) ?? '{"texts":[]}'));
  } catch {
    return [];
  }
}

const published = new Map<string, Change>();
const own = new Map<string, Change>();

const byId = () => new Map(allTexts().map((t) => [t.id, t]));
const wanted = (t: TextItem) => [own.get(t.id), published.get(t.id)].find((c) => c?.from === t.original)?.to ?? t.original;

/** Pone los textos corregidos en su lugar. Va una vez, antes de arrancar. */
export function applyTexts() {
  for (const c of readChanges(custom)) published.set(c.id, c);
  // lo propio que ya se publicó, tal cual o corregido, deja de mandar
  const taken = ({ id, from, to }: Change) => {
    const p = published.get(id);
    return p?.from === from && (p.to === to || p.was === to);
  };
  for (const c of saved()) if (!taken(c)) own.set(c.id, c);
  if (!published.size && !own.size) return;
  for (const t of allTexts()) t.set(wanted(t));
}

function store(): boolean {
  try {
    if (own.size) localStorage.setItem(KEY, JSON.stringify({ texts: [...own.values()] }));
    else localStorage.removeItem(KEY);
    return true;
  } catch {
    return false;
  }
}

/** Escribe un texto. Devuelve falso si el navegador no deja guardar. */
export function writeText(t: TextItem, to: string): boolean {
  t.set(to);
  const base = published.get(t.id);
  if (to === (base?.from === t.original ? base.to : t.original)) own.delete(t.id);
  else own.set(t.id, { id: t.id, from: t.original, to });
  return store();
}

export const isChanged = (t: TextItem) => t.get() !== t.original;

/** Todo lo que difiere del código: lo que va en customTexts.json. */
export const changes = (): Change[] => allTexts().filter(isChanged).map((t) => ({ id: t.id, from: t.original, to: t.get() }));

/** Correcciones propias que ya no tienen dónde ir. */
export function lost(): Change[] {
  const items = byId();
  return [...own.values()].filter((c) => {
    const t = items.get(c.id);
    return !t || (t.original !== c.from && t.original !== c.to);
  });
}

export function forget(id: string) {
  own.delete(id);
  store();
}

/** Suma un archivo. Devuelve cuántos entraron y cuántos no encontraron su texto. */
export function mergeChanges(list: Change[]): { done: number; out: number } {
  const items = byId();
  let [done, out] = [0, 0];
  for (const c of list) {
    if (c.from === c.to) continue;
    const t = items.get(c.id);
    if (t?.original === c.from) {
      writeText(t, c.to);
      done++;
    } else out++;
  }
  return { done, out };
}

const holes = (text: string) => [...text.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort();

/** Lo que va a salir mal en pantalla. */
export function warnings(original: string, text: string): string[] {
  const odd = missingGlyphs(text.replace(/[{}|]/g, ""));
  const had = new Set(holes(original));
  const has = new Set(holes(text));
  const CONTROLS = ["{salto}", "{luz}", "{abajo}", "{arriba}", "{luces}", "{faltan}", "{carteles}"];
  return [
    ...(odd.length ? [`La letra del juego no tiene ${odd.join(" ")}: sale como un signo de pregunta.`] : []),
    ...[...had].filter((h) => !has.has(h)).map((h) => `Falta ${h}, que el juego cambia por su valor.`),
    ...[...has].filter((h) => !had.has(h) && !CONTROLS.includes(h)).map((h) => `${h} no significa nada: va a salir escrito así.`),
  ];
}

/** El panel se ofrece en Opciones solo a quien lo abrió una vez con ?textos, o ya usa el editor de niveles. */
export const offersPanel = () => {
  try {
    return [ON_KEY, EDITOR_KEY, KEY].some((k) => localStorage.getItem(k) !== null);
  } catch {
    return false;
  }
};
export function rememberPanel() {
  try {
    localStorage.setItem(ON_KEY, "1");
  } catch {
    // sin guardar datos, se abre igual esta vez
  }
}
