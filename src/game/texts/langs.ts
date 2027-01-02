/**
 * Los idiomas del juego. El español es el del código; el resto son archivos en texts/lang/<code>.json, con el
 * mismo formato que customTexts.json: por cada texto, su id, el español que se tradujo (`from`) y la traducción (`to`).
 * Sumar un idioma es sumar su archivo (`npm run validar -- plantilla <code>` arma uno vacío).
 */

export type Lang = {
  code: string;
  /** Su nombre, en su idioma. */
  name: string;
  /** El mismo nombre con letras que la fuente tiene, para cuando no tiene las suyas. */
  latin: string;
  /** Cómo lo nombra Steam (`getCurrentGameLanguage`). */
  steam: string[];
};

/** En el orden del plan: tanda 1 (la demo) y tanda 2 (el lanzamiento). */
export const LANGS: Lang[] = [
  { code: "es", name: "Español", latin: "Español", steam: ["spanish", "latam"] },
  { code: "en", name: "English", latin: "English", steam: ["english"] },
  { code: "zh-CN", name: "简体中文", latin: "Chinese (simplified)", steam: ["schinese"] },
  { code: "ru", name: "Русский", latin: "Russkiy", steam: ["russian"] },
  { code: "pt-BR", name: "Português (Brasil)", latin: "Português (Brasil)", steam: ["brazilian", "portuguese"] },
  { code: "de", name: "Deutsch", latin: "Deutsch", steam: ["german"] },
  { code: "fr", name: "Français", latin: "Français", steam: ["french"] },
  { code: "ja", name: "日本語", latin: "Nihongo", steam: ["japanese"] },
  { code: "pl", name: "Polski", latin: "Polski", steam: ["polish"] },
  { code: "ko", name: "한국어", latin: "Hangugeo", steam: ["koreana"] },
  { code: "tr", name: "Türkçe", latin: "Türkçe", steam: ["turkish"] },
  { code: "zh-TW", name: "繁體中文", latin: "Chinese (traditional)", steam: ["tchinese"] },
];

/** Textos largos y marcados, para ver qué se sale de la pantalla y qué quedó sin pasar por la lista. Solo con ?idioma=prueba. */
export const PSEUDO: Lang = { code: "prueba", name: "Prueba larga", latin: "Prueba larga", steam: [] };

export const langOf = (code: string): Lang | undefined => [...LANGS, PSEUDO].find((l) => l.code === code);

/** Lo que Steam o el navegador dicen, llevado a un idioma del juego. */
function toCode(said: string): string | null {
  const low = said.trim().toLowerCase().replace("_", "-");
  const bySteam = LANGS.find((l) => l.steam.includes(low));
  if (bySteam) return bySteam.code;
  if (/^zh-(tw|hk|mo|hant)/.test(low)) return "zh-TW";
  if (low.startsWith("zh")) return "zh-CN";
  if (low.startsWith("pt")) return "pt-BR";
  return LANGS.find((l) => l.code.toLowerCase() === low.split("-")[0])?.code ?? null;
}

/**
 * El primero de lo que pide el sistema que el juego tenga. Si no tiene ninguno, inglés si ya está, si no español.
 * `said`: el idioma de Steam primero, después los del navegador.
 */
export function pickLanguage(said: readonly string[], have: readonly string[]): string {
  for (const s of said) {
    const code = toCode(s);
    if (code && have.includes(code)) return code;
  }
  return have.includes("en") ? "en" : "es";
}

/** La prueba: cada texto un tercio más largo y entre «», así lo que no cambia se nota. Las {claves} y los | quedan. */
export function pseudo(text: string): string {
  if (!text.trim()) return text;
  return text
    .split("|")
    .map((part) => `«${part.trim()} ${"=".repeat(Math.max(1, Math.ceil(part.trim().length / 3)))}»`)
    .join("|");
}
