import { hasCompany, type Mood } from "@/game/hero/mood";
import { ON_SIGHT, keepId, meetId } from "@/game/logbook/entries";
import { isOut } from "@/game/nature/butterflies";
import type { Stage } from "@/game/stage";
import { isInhabited } from "@/game/tubes";

/** Qué tiene b10s adelante que merezca una ficha. Devuelve los `id` de entries.ts; repetir no molesta. */

const CLOSE = { x: 54, y: 46 };

export function discover(stage: Stage, mood: Mood): string[] {
  const { hero } = stage;
  const out: string[] = [];
  const near = (x: number, y: number) => Math.abs(x - hero.x) < CLOSE.x && Math.abs(y - hero.y) < CLOSE.y;
  const see = (id: string, x: number, y: number) => {
    if (ON_SIGHT.has(id) && near(x, y)) out.push(id);
  };
  for (const l of stage.life) if (l.awake) see(l.kind, l.x + l.ox, l.y);
  for (const p of stage.props) if (!p.dim || p.kind === "fallen" || p.kind === "walker") see(p.kind, p.px, p.py - 6);
  for (const p of stage.props) if (p.kind === "keepsake" && p.load > 0) out.push(keepId(p.variant ?? 0));
  for (const a of stage.automata) see(a.kind, a.x + a.ox, a.y + a.oy);
  for (const f of stage.foes) see(f.kind, f.x, f.y);
  // al que llega viajando se lo anota arriba, no donde arrancó
  for (const v of stage.rigs.trains) see("train", Math.max(v.x, Math.min(hero.x, v.x + v.w)), v.y);
  for (const h of stage.rigs.hoists) if (h.b) see("hoist", h.a.x + h.a.w / 2, h.a.y);
  for (const c of stage.rigs.chutes) see("chute", c.x, c.y);
  for (const v of stage.rigs.vanes) see("vane", v.x, v.y - 20);
  for (const s of stage.sentinels) see("sentinel", s.x, s.y);
  for (const b of stage.nature.birds) see("birds", b.x, b.y);
  for (const b of stage.nature.butterflies) if (isOut(b)) see("butterfly", b.x, b.y);
  if (stage.tubes.some((t) => isInhabited(t) && t.power > 0.5 && near(t.x, t.y - 8))) out.push("m:tube");
  if (hasCompany(mood)) out.push("m:company");
  const { speaker } = stage.cast;
  if (speaker === "flyer") out.push("d33");
  else if (typeof speaker === "object" && speaker?.kind === "worker") out.push(meetId(speaker.def.kind, stage.def.id));
  else if (typeof speaker === "object" && speaker?.kind === "folk") out.push(`folk:${speaker.def.variant ?? 0}`);
  return out;
}
