import type { Chase } from "@/game/chase";
import { dot, rand, type Frame } from "@/game/decor/kit";
import { drawTextCentered, textWidth } from "@/game/font";
import { FIST, FIST_TALL, type Fist } from "@/game/giant/fists";
import { FALL, giantLight, type Giant } from "@/game/giant/giant";
import { coreOf, drawCore, drawHand, drawReach, wristOf } from "@/game/giant/handArt";
import { drawEye, drawHead } from "@/game/giant/headArt";
import type { Light } from "@/game/lighting";
import { PAL } from "@/game/palette";

/** El guardián en el nivel: extensores, manos, cabeza y puñetazos. */

const gone = (q: Giant | null, c: Chase | null): boolean => !q || !c || !q.t || c.gone > FALL.crash;
const headAt = (f: Frame, q: Giant) => ({ x: q.root.x - f.camX, y: q.root.y - f.camY });
const looks = (f: Frame, q: Giant) => ({ x: Math.max(-1, Math.min(1, (f.hero.x - q.root.x) / 90)), y: Math.max(-1, Math.min(1, (f.hero.y - q.root.y) / 90)) });

/** Va detrás del piso, para que se apoye bien en cualquier terreno. */
export function drawGiant(f: Frame, q: Giant | null, c: Chase | null) {
  if (!q || !c || gone(q, c)) return;
  const head = headAt(f, q);
  const climbs = c.y !== null || c.gone > 0;
  const arms = q.hands.filter((h) => !h.busy).map((h) => ({ h, x: h.x - f.camX, y: h.y - f.camY, w: wristOf(h.pose, h.turn) }));
  // con las dos manos lejos, los extensores igual llegan a la cabeza
  for (const { x, y, w } of arms) drawReach(f.g, climbs ? { x: head.x + Math.sign(x + w.x - head.x) * 16, y: head.y + 4 } : { x: head.x - 10, y: head.y + 12 }, { x: x + w.x, y: y + w.y }, climbs ? 0 : 16);
  drawHead(f.g, head.x, head.y);
  for (const { h, x, y } of arms) if (h.pose !== "hook") drawHand(f.g, h.pose, x, y, h.turn);
}

/** Lo que va delante del piso: las manos agarradas del borde y los puños. */
export function drawGiantFront(f: Frame, q: Giant | null, c: Chase | null, fists: Fist[]) {
  if (q && !gone(q, c)) for (const h of [...q.hands].reverse()) if (!h.busy && h.pose === "hook") drawHand(f.g, h.pose, h.x - f.camX, h.y - f.camY, h.turn);
  drawFists(f, fists);
}

/** Cuánto bajó el puño, de 0 (arriba) a 1 (en el piso). */
const dropOf = (t: number) => (t < FIST.warn ? 0 : t < FIST.land ? ((t - FIST.warn) / (FIST.land - FIST.warn)) ** 2 : t < FIST.lift ? 1 : 1 - (t - FIST.lift) / (FIST.end - FIST.lift));
const topOf = (f: Frame, k: Fist) => k.y - f.camY - (1 - dropOf(k.t)) * 190;

function drawFists(f: Frame, list: Fist[]) {
  for (const k of list) {
    if (k.t < 0 || k.t >= FIST.end) continue;
    const x = Math.round(k.x - f.camX);
    if (dropOf(k.t) > 0) {
      const y = topOf(f, k);
      const jolt = k.t > FIST.land && k.t < FIST.land + 0.2 ? Math.round(Math.sin(f.t * 90) * 2) : 0;
      drawReach(f.g, { x, y: Math.min(-20, y - 160) }, { x, y: y + wristOf("fist").y });
      drawHand(f.g, "fist", x + jolt, y);
    }
    // grietas
    if (k.t >= FIST.land) for (let i = 0; i < 10; i++) dot(f.g, x + (rand(i + k.x) - 0.5) * k.w * 1.3, k.y - f.camY + rand(i) * 4, PAL.void, 2 + rand(i + 5) * 4, 1);
  }
}

/** Por encima de la oscuridad: los núcleos, el ojo, la marca del puño y lo que dice. */
export function drawGiantGlow(f: Frame, q: Giant | null, c: Chase | null, fists: Fist[]) {
  for (const k of fists) {
    if (k.t >= FIST.warn && k.t < FIST.end) drawCore(f.g, k.x - f.camX + coreOf("fist").x, topOf(f, k) + coreOf("fist").y, 1, f.t);
    if (k.t < 0 || k.t >= FIST.land) continue;
    const x = k.x - f.camX;
    const y = k.y - f.camY;
    const near = k.t / FIST.warn;
    const half = (k.w / 2) * Math.min(1, 0.35 + near * 0.65);
    if (Math.floor(f.t * (8 + near * 14)) % 2) dot(f.g, x - half, y - 1, PAL.rose, half * 2, 1);
    for (const s of [-1, 1]) dot(f.g, x + s * half - (s > 0 ? 2 : 0), y - 5, PAL.rose, 2, 5);
    for (let i = 0; i < 9; i++) dot(f.g, x + (rand(i + k.x) - 0.5) * k.w, y - FIST_TALL * 3 + ((f.t * 160 + i * 31) % (FIST_TALL * 3)), i % 3 ? PAL.ash : PAL.ashDark);
  }
  if (!q || !c || gone(q, c)) return;
  const light = giantLight(c);
  for (const h of q.hands) if (!h.busy && !h.buried) drawCore(f.g, h.x - f.camX + coreOf(h.pose, h.turn).x, h.y - f.camY + coreOf(h.pose, h.turn).y, light, f.t);
  const head = headAt(f, q);
  if (!q.buried) drawEye(f.g, head.x, head.y, looks(f, q), light, f.t, (f.t * 0.31) % 1 < 0.04);
  if (!q.say) return;
  const wide = textWidth(q.say);
  // arriba de la cabeza; si no entra, al costado
  const over = !c.gone && head.y - 46 > 40;
  const x = Math.max(wide / 2 + 6, Math.min(f.w - wide / 2 - 6, over ? head.x + 6 : head.x + 46 + wide / 2));
  const y = over ? head.y - 46 : Math.max(44, head.y - 8);
  dot(f.g, x - wide / 2 - 4, y - 3, PAL.void, wide + 8, 11);
  dot(f.g, x - wide / 2 - 4, y + 8, PAL.rose, wide + 8, 1);
  drawTextCentered(f.g, q.say, x, y, PAL.bone);
}

export function giantLights(q: Giant | null, c: Chase | null, fists: Fist[], t: number): Light[] {
  const out: Light[] = fists.flatMap((k) => (k.t >= 0 && k.t < FIST.end ? [{ x: k.x, y: k.y - 14, r: 48, a: 0.75, tint: "rose" as const }] : []));
  if (!q || !c || gone(q, c)) return out;
  const light = giantLight(c);
  for (const h of q.hands) if (!h.busy && !h.buried) out.push({ x: h.x + coreOf(h.pose, h.turn).x, y: h.y + coreOf(h.pose, h.turn).y, r: 50 + Math.sin(t * 7 + h.x) * 2, a: 0.35 + 0.5 * light, tint: "rose" });
  if (!q.buried) out.push({ x: q.root.x + 6, y: q.root.y, r: 62, a: (0.2 + 0.6 * light) * q.peek, tint: "rose" });
  return out;
}
