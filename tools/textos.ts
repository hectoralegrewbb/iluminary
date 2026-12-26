import { missingGlyphs } from "@/game/font";
import { allTexts } from "@/game/texts/catalog";
import custom from "@/game/texts/customTexts.json";
import { readChanges, warnings } from "@/game/texts/store";

/** Los textos corregidos encuentran su original, y todo lo que se lee se puede escribir con la letra del juego. */
export function checkTexts(): boolean {
  const all = allTexts();
  const bad: string[] = [];
  const byId = new Map(all.map((t) => [t.id, t]));
  if (byId.size !== all.length) bad.push(`hay ${all.length - byId.size} id repetidos`);
  for (const c of readChanges(custom)) {
    const t = byId.get(c.id);
    if (!t) bad.push(`${c.id}: ya no existe`);
    else if (t.original !== c.from) bad.push(`${c.id}: el original cambió, la corrección no se aplica`);
    else {
      bad.push(...warnings(c.from, c.to).map((w) => `${c.id}: ${w}`));
      t.set(c.to);
    }
  }
  for (const t of all) {
    const odd = missingGlyphs(t.get().replace(/[{}|]/g, ""));
    if (odd.length) bad.push(`${t.id}: la letra no tiene ${odd.join(" ")}`);
  }
  bad.forEach((b) => console.log(`MAL ${b}`));
  if (!bad.length) console.log(`ok  ${all.length} textos, ${readChanges(custom).length} corregidos`);
  return !bad.length;
}
