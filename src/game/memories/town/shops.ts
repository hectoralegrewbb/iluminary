import type { G } from "@/game/cutKit";
import { dot, rand } from "@/game/decor/kit";
import type { Tower } from "@/game/memories/town/facade";
import { PAL } from "@/game/palette";

/** Las plantas bajas: ninguna cuadra tiene dos locales iguales seguidos. `y` es la vereda. */

const W = 25;
type Shop = (g: G, x: number, y: number, lit: boolean, n: number) => void;
const awning = (g: G, x: number, y: number, a: string, b: string) => { for (let c = 0; c < W + 2; c += 4) { dot(g, x - 1 + c, y, (c / 4) % 2 ? a : b, 4, 5); dot(g, x - 1 + c, y + 5, (c / 4) % 2 ? a : b, 3, 1); } };
const glow = (g: G, x: number, y: number, w: number, h: number) => { dot(g, x, y, PAL.gold, w, h); dot(g, x, y, PAL.emberHot, w, Math.max(2, Math.floor(h / 4))); };

const SHOPS: Shop[] = [
  // almacén: toldo y cajones
  (g, x, y, lit, n) => {
    if (lit) glow(g, x, y - 20, W, 20);
    else { dot(g, x, y - 20, PAL.night, W, 20); dot(g, x + 2, y - 17, PAL.stoneDark, 7, 6); }
    dot(g, x, y - 7, PAL.wood, W, 7);
    for (let c = 1; c < W - 2; c += 4) dot(g, x + c, y - 11, [PAL.paint, PAL.kiosk, PAL.spark, PAL.cream][(c + n) % 4], 3, 4);
    awning(g, x, y - 24, PAL.cream, n % 2 ? PAL.kiosk : PAL.paint);
  },
  // arcada de piedra
  (g, x, y, lit) => {
    dot(g, x, y - 26, PAL.creamDark, W, 26);
    dot(g, x, y - 26, PAL.cream, W, 1);
    for (let j = 0; j < 22; j++) { const half = j < 9 ? Math.round(Math.sqrt(81 - (9 - j) ** 2)) : 9; dot(g, x + 12 - half, y - 22 + j, lit ? (j < 12 ? PAL.goldDark : PAL.roomDark) : PAL.night, half * 2, 1); }
    if (lit) dot(g, x + 10, y - 17, PAL.emberHot, 4, 3);
    for (let j = 4; j < 26; j += 6) for (const s of [0, W - 3]) dot(g, x + s, y - j, PAL.stoneLight, 3, 1);
  },
  // vidriera con letrero
  (g, x, y, lit, n) => {
    dot(g, x, y - 25, n % 2 ? PAL.paintDark : PAL.sparkDark, W, 6);
    for (let i = 0; i < 4; i++) dot(g, x + 3 + i * 5, y - 23, lit ? PAL.emberHot : PAL.stoneLight, 3, 2);
    if (lit) glow(g, x + 1, y - 18, W - 2, 14);
    else dot(g, x + 1, y - 18, PAL.night, W - 2, 14);
    for (const c of [5, 12, 18]) { dot(g, x + c, y - 11, lit ? PAL.woodDark : PAL.stoneDark, 3, 7); dot(g, x + c, y - 13, lit ? PAL.stoneDark : PAL.stone, 3, 2); }
    dot(g, x, y - 4, PAL.stone, W, 4);
  },
  // persiana baja, con una pintada
  (g, x, y, _lit, n) => {
    dot(g, x, y - 23, PAL.metalDark, W, 3);
    for (let r = 0; r < 20; r += 2) { dot(g, x, y - 20 + r, PAL.stoneLight, W, 1); dot(g, x, y - 19 + r, PAL.stone, W, 1); }
    const c = [PAL.paint, PAL.sparkDark, PAL.goldDark][n % 3];
    for (let i = 0; i < 17; i++) dot(g, x + 4 + i, y - 10 + Math.sin(i * 0.9 + n) * 4, c, 2, 2);
  },
  // entrada con escalones y farolito
  (g, x, y, lit) => {
    dot(g, x, y - 26, PAL.brick, W, 26);
    for (let j = 2; j < 26; j += 4) dot(g, x, y - j, PAL.roomDark, W, 1);
    dot(g, x + 6, y - 22, PAL.cream, 13, 2);
    dot(g, x + 7, y - 20, PAL.woodDark, 11, 16);
    dot(g, x + 8, y - 19, lit ? PAL.gold : PAL.night, 9, 5);
    dot(g, x + 12, y - 14, PAL.void, 1, 10);
    dot(g, x + 15, y - 10, PAL.gold);
    dot(g, x + 5, y - 4, PAL.stoneEdge, 15, 2);
    dot(g, x + 3, y - 2, PAL.stoneLight, 19, 2);
    for (const s of [2, 21]) { dot(g, x + s, y - 18, PAL.metalDark, 2, 1); dot(g, x + s, y - 17, lit ? PAL.emberHot : PAL.stone, 2, 3); }
  },
  // galería angosta: dos puertas y un cartel que sale
  (g, x, y, lit, n) => {
    dot(g, x, y - 24, PAL.kioskDark, W, 24);
    for (const c of [2, 14]) { dot(g, x + c, y - 19, PAL.void, 10, 19); dot(g, x + c + 1, y - 18, lit && c === 2 ? PAL.goldDark : PAL.night, 8, 18); dot(g, x + c + 4, y - 18, PAL.kiosk, 1, 18); }
    if (lit) dot(g, x + 3, y - 18, PAL.gold, 7, 7);
    dot(g, x + 9, y - 32, n % 2 ? PAL.paint : PAL.sparkDark, 8, 9);
    dot(g, x + 11, y - 30, lit ? PAL.emberHot : PAL.stoneLight, 4, 5);
  },
];

export function drawShops(g: G, towers: Tower[], ground: number, shut = 0.35) {
  for (const t of towers) {
    dot(g, t.x, ground - 27, PAL.void, t.w, 27);
    dot(g, t.x, ground - 28, t.paint.trim, t.w, 1);
    const n = Math.max(1, Math.floor((t.w - 4) / 29));
    const gap = (t.w - n * W) / (n + 1);
    for (let k = 0; k < n; k++) {
      const lit = rand(k + t.seed * 5) > shut;
      SHOPS[(k * 5 + t.seed * 2 + (k % 2)) % SHOPS.length](g, Math.round(t.x + gap + k * (W + gap)), ground, lit, k + t.seed);
    }
  }
}

/** Cosas de la vereda, para que no quede pelada. */
export function drawCurb(g: G, from: number, to: number, ground: number, seed: number) {
  for (let x = from + 20, i = 0; x < to - 20; x += 46 + rand(i + seed) * 74, i++) {
    const kind = Math.floor(rand(i * 3 + seed) * 5);
    if (kind === 0) { dot(g, x, ground - 9, PAL.void, 8, 9); dot(g, x + 1, ground - 8, PAL.metalDark, 6, 8); dot(g, x, ground - 10, PAL.metal, 8, 2); }
    if (kind === 1) { dot(g, x + 1, ground - 8, PAL.paintDark, 4, 8); dot(g, x, ground - 6, PAL.paint, 6, 2); dot(g, x + 2, ground - 10, PAL.paint, 2, 2); }
    if (kind === 2) { dot(g, x, ground - 7, PAL.woodDark, 18, 2); dot(g, x, ground - 11, PAL.wood, 18, 2); for (const s of [2, 15]) dot(g, x + s, ground - 5, PAL.metalDark, 2, 5); }
    if (kind === 3) for (const s of [0, 9, 18]) { dot(g, x + s, ground - 7, PAL.metalDark, 3, 7); dot(g, x + s, ground - 7, PAL.creamDark, 3, 2); }
    if (kind === 4) { dot(g, x, ground - 15, PAL.sparkDark, 8, 12); dot(g, x, ground - 15, PAL.spark, 8, 1); dot(g, x + 2, ground - 11, PAL.void, 4, 1); dot(g, x + 1, ground - 3, PAL.metalDark, 6, 3); }
  }
}
