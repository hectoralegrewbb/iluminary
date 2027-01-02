import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { missingGlyphs } from "@/game/font";
import { allTexts, type TextItem } from "@/game/texts/catalog";
import { LANGS, langOf } from "@/game/texts/langs";
import { applyTexts, readChanges, warnings } from "@/game/texts/store";

/**
 * Las traducciones (src/game/texts/lang/<code>.json).
 *   npm run validar -- idiomas          cómo está cada idioma: cuánto falta, qué quedó viejo y qué letras no tiene la fuente
 *   npm run validar -- idiomas en       solo uno, con cada texto que tiene problemas
 *   npm run validar -- plantilla pt-BR  arma o completa el archivo de ese idioma para pasárselo a quien traduce
 */

const DIR = "src/game/texts/lang";
const fileOf = (code: string) => `${DIR}/${code}.json`;

/** Lo que va en el archivo. `where` y `ahora` son ayuda para quien traduce: el juego no los lee. */
type Row = { id: string; where: string; from: string; to: string; ahora?: string };

function spanish(): TextItem[] {
  applyTexts();
  return allTexts();
}

function rowsOf(code: string): Row[] {
  if (!existsSync(fileOf(code))) return [];
  const raw = JSON.parse(readFileSync(fileOf(code), "utf8")) as { texts?: Partial<Row>[] };
  const where = new Map((raw.texts ?? []).map((r) => [r.id, r.where ?? ""]));
  return readChanges(raw).map((c) => ({ id: c.id, where: where.get(c.id) ?? "", from: c.from, to: c.to }));
}

function checkOne(code: string, texts: TextItem[], detail: boolean): boolean {
  const rows = rowsOf(code);
  const byId = new Map(texts.map((t) => [t.id, t]));
  const done = rows.filter((r) => r.to.trim() && byId.has(r.id));
  const gone = rows.filter((r) => !byId.has(r.id));
  const stale = done.filter((r) => byId.get(r.id)!.get() !== r.from);
  const bad: string[] = [];
  const letters = new Map<string, number>();
  for (const r of done) {
    for (const ch of missingGlyphs(r.to.replace(/[{}|]/g, ""))) letters.set(ch, (letters.get(ch) ?? 0) + 1);
    // las letras se cuentan aparte, juntas
    bad.push(...warnings(r.from, r.to).filter((w) => !w.startsWith("La letra")).map((w) => `${r.id}: ${w}`));
  }
  const name = langOf(code)?.latin ?? code;
  const missing = texts.filter((t) => t.get().trim()).length - done.length;
  console.log(`${bad.length || letters.size ? "MAL" : "ok "} ${code.padEnd(6)} ${name.padEnd(22)} ${done.length}/${done.length + missing} traducidos` +
    `${missing ? `, ${missing} se leen en español` : ""}${stale.length ? `, ${stale.length} viejos` : ""}${gone.length ? `, ${gone.length} ya no existen` : ""}`);
  if (letters.size) {
    const list = [...letters].sort((a, b) => b[1] - a[1]);
    console.log(`    la letra no tiene ${list.length}: ${list.slice(0, 60).map(([ch, n]) => `${ch}(${n})`).join(" ")}${list.length > 60 ? " ..." : ""}`);
  }
  if (detail) {
    bad.forEach((b) => console.log(`    ${b}`));
    stale.forEach((r) => console.log(`    viejo ${r.id}: se tradujo "${r.from}", ahora dice "${byId.get(r.id)!.get()}"`));
    gone.forEach((r) => console.log(`    ya no existe ${r.id}`));
  } else if (bad.length) console.log(`    ${bad.length} con {claves} rotas: npm run validar -- idiomas ${code}`);
  return !bad.length && !letters.size;
}

export function checkLanguages(only?: string): boolean {
  const texts = spanish();
  const codes = existsSync(DIR) ? readdirSync(DIR).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)) : [];
  const unknown = codes.filter((c) => !langOf(c));
  unknown.forEach((c) => console.log(`MAL ${fileOf(c)}: ese idioma no está en langs.ts`));
  const list = only ? [only] : codes.filter((c) => langOf(c));
  if (!list.length) console.log(`Todavía no hay traducciones. Para empezar una: npm run validar -- plantilla en (los idiomas: ${LANGS.map((l) => l.code).join(" ")})`);
  let ok = !unknown.length;
  for (const code of list) if (!checkOne(code, texts, Boolean(only))) ok = false;
  return ok;
}

/** Arma o completa el archivo: lo traducido queda, lo nuevo entra vacío y lo que cambió en español trae cómo dice ahora. */
export function writeTemplate(code: string): boolean {
  if (!langOf(code) || code === "es") {
    console.log(`MAL "${code}" no es un idioma para traducir. Los de langs.ts: ${LANGS.filter((l) => l.code !== "es").map((l) => l.code).join(" ")}`);
    return false;
  }
  const had = new Map(rowsOf(code).map((r) => [r.id, r]));
  const rows: Row[] = spanish()
    .filter((t) => t.get().trim())
    .map((t) => {
      const old = had.get(t.id);
      const row: Row = { id: t.id, where: t.where, from: old?.to ? old.from : t.get(), to: old?.to ?? "" };
      return old?.to && old.from !== t.get() ? { ...row, ahora: t.get() } : row;
    });
  writeFileSync(fileOf(code), `${JSON.stringify({ lang: code, texts: rows }, null, 1)}\n`);
  const empty = rows.filter((r) => !r.to).length;
  console.log(`ok  ${fileOf(code)}: ${rows.length} textos, ${empty} por traducir, ${rows.filter((r) => r.ahora).length} para revisar ("ahora")`);
  return true;
}
