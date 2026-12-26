import type { Chase } from "@/game/chase";
import { dot, rand, type Frame } from "@/game/decor/kit";
import { drawTextCentered, textWidth } from "@/game/font";
import { FIST, FIST_TALL, type Fist } from "@/game/giant/fists";
import { FALL, HIP, giantLight, type Giant } from "@/game/giant/giant";
import { LEN, bendAt, drawBody, drawEye, drawFoot, drawHand, drawLimb, drawReach, drawSkull, drawStump } from "@/game/giant/giantArt";
import type { Light } from "@/game/lighting";
import { PAL } from "@/game/palette";

/** El gigante en el nivel: corre, trepa, pega y se cae. */

const TAU = Math.PI * 2;
type Pose = { hipX: number; hipY: number; chest: { x: number; y: number }; head: { x: number; y: number }; look: number };

function poseOf(f: Frame, q: Giant): Pose {
  const bob = Math.abs(Math.sin(q.stride * TAU)) * 6 * (1 - q.climbing);
  const hipX = q.x - f.camX;
  // al aparecer sale de atrás del piso
  const hipY = q.y - f.camY - bob + (1 - q.up) * (1 - q.up) * 150;
  const lean = 12 * (1 - q.climbing);
  const chest = { x: hipX + lean, y: hipY - 42 };
  const look = Math.max(-1, Math.min(1, (f.hero.x - q.x) / 120));
  return { hipX, hipY, chest, head: { x: chest.x + 14 * (1 - q.climbing) + 4, y: chest.y - 38 + Math.sin(q.stride * TAU * 2) * 1.5 }, look };
}

function drawLeg(f: Frame, p: Pose, q: Giant, phase: number, back: boolean) {
  const a = (q.stride + phase) * TAU;
  const lift = Math.max(0, Math.sin(a));
  const hip = { x: p.hipX + (back ? 8 : -6), y: p.hipY };
  const base = q.y - f.camY + HIP;
  const foot = q.climbing > 0.5
    ? { x: p.hipX + (back ? 26 : -26), y: p.hipY + 48 + Math.sin(a) * 14 }
    : { x: p.hipX + Math.cos(a) * 34, y: base - lift * 20 + (1 - q.up) * 150 };
  const { joint, end } = bendAt(hip, foot, LEN.thigh, LEN.shin, back || q.climbing < 0.5 ? -1 : 1);
  drawLimb(f.g, "shin", joint, end, back);
  drawLimb(f.g, "thigh", hip, joint, back);
  drawFoot(f.g, end.x + 4, end.y + 4, back);
}

/** El brazo entero busca a b10s: se estira y se cierra con cada paso. */
function drawArm(f: Frame, p: Pose, q: Giant, c: Chase) {
  const a = q.stride * TAU;
  const shoulder = { x: p.chest.x + 30, y: p.chest.y - 16 };
  const swing = Math.sin(a);
  const hero = { x: f.hero.x - f.camX, y: f.hero.y - f.camY };
  let to = { x: c.x - f.camX - 8 + swing * 12, y: Math.max(shoulder.y - 30, Math.min(shoulder.y + 60, hero.y)) - 6 - Math.max(0, swing) * 10 };
  if (c.y !== null) to = { x: p.chest.x + 34, y: c.y - f.camY + 14 + swing * 16 };
  if (c.gone) to = c.gone < FALL.lets ? { x: c.edge! - f.camX - 6, y: q.y - f.camY - 92 + Math.min(1, c.gone * 2) * 34 } : { x: shoulder.x + 20, y: shoulder.y - 70 };
  const { joint, end } = bendAt(shoulder, to, LEN.upper, LEN.fore, 1);
  drawLimb(f.g, "upper", shoulder, joint);
  drawLimb(f.g, "fore", joint, end);
  drawHand(f.g, end.x + 5, end.y, c.gone ? 1 : swing > 0.3 ? 1 : 0);
}

/** Va detrás del piso: así pisa bien en cualquier terreno. */
export function drawGiant(f: Frame, q: Giant | null, c: Chase | null) {
  if (!q || !c || q.up <= 0 || c.gone > FALL.crash) return;
  const p = poseOf(f, q);
  if (p.hipX < -140 || p.hipX > f.w + 140) return;
  const light = giantLight(c);
  const swing = Math.sin(q.stride * TAU);
  drawStump(f.g, p.chest.x - 34, p.chest.y - 14, f.t, c.gone ? Math.sin(f.t * 5) : swing);
  drawLeg(f, p, q, 0.5, true);
  drawSmoke(f, p, light);
  drawBody(f.g, p.chest.x, p.chest.y, light, f.t);
  drawLeg(f, p, q, 0, false);
  drawSkull(f.g, p.head.x, p.head.y, light, p.look, f.t);
  drawArm(f, p, q, c);
}

function drawSmoke(f: Frame, p: Pose, light: number) {
  for (let i = 0; i < 12; i++) {
    const k = (f.t * (0.5 + rand(i) * 0.4) + i / 12) % 1;
    const x = p.chest.x - 30 - k * 34 + Math.sin(i * 3 + f.t * 2) * 4;
    dot(f.g, x, p.chest.y - 30 - k * 44, light > 0.3 && k < 0.18 ? PAL.ember : k < 0.5 ? PAL.stoneDark : PAL.deep, 2 + k * 6, 2 + k * 5);
  }
}

/** El puño que cae adelante, con su brazo estirado desde arriba. */
export function drawFists(f: Frame, list: Fist[]) {
  for (const k of list) {
    if (k.t < 0 || k.t >= FIST.end) continue;
    const x = Math.round(k.x - f.camX);
    const y = Math.round(k.y - f.camY);
    const drop = k.t < FIST.warn ? 0 : k.t < FIST.land ? ((k.t - FIST.warn) / (FIST.land - FIST.warn)) ** 2 : k.t < FIST.lift ? 1 : 1 - (k.t - FIST.lift) / (FIST.end - FIST.lift);
    const jolt = k.t > FIST.land && k.t < FIST.land + 0.2 ? Math.round(Math.sin(f.t * 90) * 2) : 0;
    const top = y - 14 - (1 - drop) * 190;
    if (drop > 0) {
      drawReach(f.g, { x: x - 110, y: top - 150 }, { x: x - 2, y: top - 14 });
      drawHand(f.g, x + jolt, top, 1, true);
    }
    // grietas
    if (k.t >= FIST.land) for (let i = 0; i < 10; i++) dot(f.g, x + (rand(i + k.x) - 0.5) * k.w * 1.3, y + rand(i) * 4, PAL.void, 2 + rand(i + 5) * 4, 1);
  }
}

/** Por encima de la oscuridad: el ojo, el horno, la sombra del puño y lo que dice. */
export function drawGiantGlow(f: Frame, q: Giant | null, c: Chase | null, fists: Fist[]) {
  for (const k of fists) {
    if (k.t < 0 || k.t >= FIST.land) continue;
    const x = k.x - f.camX;
    const y = k.y - f.camY;
    const near = k.t / FIST.warn;
    const half = (k.w / 2) * Math.min(1, 0.35 + near * 0.65);
    if (Math.floor(f.t * (8 + near * 14)) % 2) dot(f.g, x - half, y - 1, PAL.rose, half * 2, 1);
    for (const s of [-1, 1]) dot(f.g, x + s * half - (s > 0 ? 2 : 0), y - 5, PAL.rose, 2, 5);
    for (let i = 0; i < 9; i++) dot(f.g, x + (rand(i + k.x) - 0.5) * k.w, y - FIST_TALL * 3 + ((f.t * 160 + i * 31) % (FIST_TALL * 3)), i % 3 ? PAL.ash : PAL.ashDark);
  }
  if (!q || !c || q.up <= 0 || c.gone > FALL.crash) return;
  const p = poseOf(f, q);
  const light = giantLight(c);
  drawEye(f.g, p.head.x, p.head.y, light, p.look, f.t);
  if (!q.say) return;
  const wide = textWidth(q.say);
  const x = Math.max(wide / 2 + 6, Math.min(f.w - wide / 2 - 6, p.head.x + 6));
  const y = Math.max(8, Math.min(f.h - 20, p.head.y - 44));
  dot(f.g, x - wide / 2 - 4, y - 3, PAL.void, wide + 8, 11);
  dot(f.g, x - wide / 2 - 4, y + 8, PAL.rose, wide + 8, 1);
  drawTextCentered(f.g, q.say, x, y, PAL.bone);
}

export function giantLights(q: Giant | null, c: Chase | null, fists: Fist[], t: number): Light[] {
  const out: Light[] = fists.flatMap((k) => (k.t >= 0 && k.t < FIST.lift ? [{ x: k.x, y: k.y - 10, r: 44, a: 0.75, tint: "rose" as const }] : []));
  if (!q || !c || q.up <= 0 || c.gone > FALL.crash) return out;
  const light = giantLight(c);
  const y = q.y + (1 - q.up) * 90;
  out.push({ x: q.x + 16, y: y - 48, r: (86 + Math.sin(t * 9) * 4) * (0.35 + light * 0.65), a: 0.85 * light, tint: "ember" });
  out.push({ x: q.x + 38, y: y - 82, r: 52, a: 0.8 * light, tint: "rose" });
  out.push({ x: q.x + 6, y: y + 14, r: 56, a: 0.55 * light, tint: "ember" });
  return out;
}
