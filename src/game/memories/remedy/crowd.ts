import type { Sfx } from "@/game/audio";
import type { G } from "@/game/cutKit";
import { box } from "@/game/decor/forge";
import { dot, rand } from "@/game/decor/kit";
import type { Body } from "@/game/memories/flight/body";
import { drawPerson } from "@/game/memories/kit";
import { PEOPLE } from "@/game/memories/town/people";
import { drawCarrier } from "@/game/memories/town/street";
import { PAL } from "@/game/palette";

/** El apuro de la calle: gente que va y viene, robots con pilas de cajas y, arriba, los repartidores que ya no bajan. */

type Mover = { x: number; v: number; h: number; robot: boolean; look: number; stop: number; tilt: number };
const LANES = [{ y: 58, v: -74 }, { y: 82, v: -58 }];
const GAP = 86;

export function createCrowd(audio: Sfx, { w, ground, count, robots }: { w: number; ground: number; count: number; robots: number }) {
  const looks = Array.from({ length: 12 }, (_, i) => PEOPLE.anyone(i));
  const list: Mover[] = Array.from({ length: count + robots }, (_, i) => {
    const robot = i >= count;
    const at = robot ? (i - count + 0.6) / robots : rand(i * 3);
    return { x: 180 + at * (w - 420), v: (rand(i * 7) > 0.5 ? 1 : -1) * (robot ? 17 : 20 + rand(i) * 24), h: robot ? 41 + Math.floor(rand(i) * 3) * 11 : 20, robot, look: i % 12, stop: 0, tilt: 0 };
  });
  let t = 0;
  let cool = 0;

  /** Choques blandos: nadie frena a nadie del todo. */
  function step(b: Body, dt: number) {
    t += dt;
    cool -= dt;
    for (const m of list) {
      m.stop -= dt;
      m.tilt *= Math.exp(-5 * dt);
      if (m.stop <= 0) m.x += m.v * dt;
      if (m.x < 170 || m.x > w - 180) m.v = Math.abs(m.v) * (m.x < 170 ? 1 : -1);
      const half = m.robot ? 8 : 4;
      const dx = b.x - m.x;
      if (Math.abs(dx) > half + b.w / 2 || b.y + b.h / 2 < ground - m.h) continue;
      b.vx += Math.sign(dx || 1) * (m.robot ? 270 : 230) * dt;
      b.vy -= 120 * dt;
      m.tilt = -Math.sign(dx);
      if (m.stop > 0 || cool > 0) continue;
      m.stop = 0.7;
      cool = 0.35;
      if (m.robot) audio.clang(0.4);
      else audio.babble("folk");
    }
    for (const l of LANES) for (let i = 0; i < w / GAP; i++) {
      const x = laneX(l.v, i);
      if (Math.abs(b.x - x) > 13 || Math.abs(b.y - l.y - 2) > 12) continue;
      b.vx += Math.sign(l.v) * 900 * dt;
      b.vy += 260 * dt;
      if (cool <= 0) audio.chirp();
      cool = Math.max(cool, 0.35);
    }
  }
  const laneX = (v: number, i: number) => (((i * GAP + v * t) % w) + w) % w;

  function draw(g: G, from: number, to: number) {
    for (const m of list) {
      if (m.x < from - 20 || m.x > to + 20) continue;
      const dir = m.v > 0 ? 1 : -1;
      if (!m.robot) {
        drawPerson(g, looks[m.look], m.x + m.tilt * 2, ground, dir, t + m.look, m.stop <= 0);
        continue;
      }
      const x = Math.round(m.x);
      const walk = m.stop <= 0 && Math.floor(t * 5) % 2 ? 1 : 0;
      for (const s of [-4, 2]) dot(g, x + s + (s < 0 ? walk : -walk), ground - 5, PAL.void, 4, 5);
      box(g, x - 7, ground - 19, 15, 15, [PAL.metalLight, PAL.metal, PAL.metalDark], 0.05);
      dot(g, x - 4 + dir, ground - 16, PAL.night, 9, 5);
      dot(g, x + dir * 3, ground - 15, PAL.gold, 2, 3);
      for (let j = 19, k = 0; j < m.h; j += 11, k++) {
        const lean = Math.round(m.tilt * k * 1.6 + Math.sin(t * 5 + k) * 0.4 * k * (walk ? 1 : 0.4));
        box(g, x - 7 + lean, ground - j - 11, 15, 11, [PAL.woodLight, PAL.wood, PAL.woodDark], 0);
        dot(g, x + lean - 1, ground - j - 10, PAL.creamDark, 3, 9);
      }
    }
    for (const l of LANES) for (let i = 0; i < w / GAP; i++) {
      const x = laneX(l.v, i);
      if (x > from - 20 && x < to + 20) drawCarrier(g, x, l.y + Math.sin(t * 3 + i) * 1.5, t);
    }
  }
  return { step, draw };
}
