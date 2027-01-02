import { missingGlyphs, setTextLocale } from "@/game/font";
import { allTexts } from "@/game/texts/catalog";
import { LANGS, PSEUDO, langOf, pickLanguage, pseudo, type Lang } from "@/game/texts/langs";
import { readChanges } from "@/game/texts/store";
import { platform, storage } from "@/platform";

/**
 * El idioma en que se lee el juego. Cada traducción se baja recién cuando se elige, y se escribe en los mismos
 * objetos que el editor de textos: el juego lee siempre de ahí, así que cambia en el momento.
 * Lo que un idioma no tiene traducido se lee en español.
 */

const KEY = "iluminary-idioma";
const files = import.meta.glob<{ default: unknown }>("./lang/*.json");
const fileOf = (code: string) => files[`./lang/${code}.json`];

const asked = typeof location === "undefined" ? null : new URLSearchParams(location.search).get("idioma");
/** La prueba larga se ofrece solo a quien entró con ?idioma=prueba. */
const withPseudo = asked === PSEUDO.code;

/** Los que se pueden elegir: el español y los que tienen archivo. */
export const languages = (): Lang[] => [...LANGS.filter((l) => l.code === "es" || fileOf(l.code)), ...(withPseudo ? [PSEUDO] : [])];

let current = "es";
export const currentLanguage = (): Lang => langOf(current)!;

function saved(): string | null {
  try {
    return storage.get(KEY);
  } catch {
    return null;
  }
}

/** El que se abre: el de ?idioma=, el elegido en Opciones, o el de Steam y el sistema. */
export function startLanguage(): string {
  const have = languages().map((l) => l.code);
  const chosen = [asked, saved()].find((c) => c && have.includes(c));
  if (chosen) return chosen;
  const system = typeof navigator === "undefined" ? [] : navigator.languages ?? [navigator.language];
  return pickLanguage([platform.language?.() ?? "", ...system].filter(Boolean), have);
}

/** El español tal como quedó después de las correcciones: a eso se vuelve. */
const spanish = new Map<string, string>();

async function tableOf(code: string): Promise<Map<string, string>> {
  if (code === "es") return new Map();
  if (code === PSEUDO.code) return new Map([...spanish].map(([id, text]) => [id, pseudo(text)]));
  const load = fileOf(code);
  if (!load) return new Map();
  try {
    return new Map(readChanges((await load()).default).filter((c) => c.to.trim()).map((c) => [c.id, c.to]));
  } catch {
    return new Map();
  }
}

/** Pone el juego en ese idioma. Va después de applyTexts, que deja el español corregido. */
export async function useLanguage(code: string): Promise<void> {
  if (!spanish.size) for (const t of allTexts()) spanish.set(t.id, t.get());
  const table = await tableOf(code);
  for (const t of allTexts()) t.set(table.get(t.id) ?? spanish.get(t.id) ?? t.original);
  current = langOf(code) ? code : "es";
  setTextLocale(current === "es" || current === PSEUDO.code ? undefined : current);
  if (typeof document !== "undefined") document.documentElement.lang = current === PSEUDO.code ? "es" : current;
  if (import.meta.env.DEV && table.size) warnGlyphs(table);
}

/** Elegido en Opciones: queda guardado. */
export function chooseLanguage(code: string): Promise<void> {
  try {
    storage.set(KEY, code);
  } catch {
    // sin guardar datos vale solo esta vez
  }
  return useLanguage(code);
}

/** El siguiente de la lista, para el botón de Opciones. */
export const nextLanguage = (): string => {
  const list = languages();
  return list[(list.findIndex((l) => l.code === current) + 1) % list.length].code;
};

/** Cómo se muestra el nombre: con sus letras si la fuente las tiene. */
export const languageLabel = (l: Lang): string => (missingGlyphs(l.name).length ? l.latin : l.name);

/** Mientras se prueba (npm run dev), avisa en la consola qué letras faltan. El chequeo completo: npm run validar -- idiomas. */
function warnGlyphs(table: Map<string, string>) {
  const odd = new Set([...table.values()].flatMap((t) => missingGlyphs(t.replace(/[{}|]/g, ""))));
  if (odd.size) console.warn(`La letra del juego no tiene ${odd.size} de las que usa este idioma: ${[...odd].slice(0, 40).join(" ")}`);
}
