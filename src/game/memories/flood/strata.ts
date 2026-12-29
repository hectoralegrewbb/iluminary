import type { G } from "@/game/cutKit";
import { box, disc, gear } from "@/game/decor/forge";
import { dot, rand } from "@/game/decor/kit";
import { PAL } from "@/game/palette";

/** El corte del cráter: sótanos, una estación, cloacas y roca. Cada tramo tiene su pared y lo que quedó enterrado. */

type Zone = { from: number; to: number; wall: [string, string, string]; paint: (g: G, x: number, y: number, w: number, h: number) => void };

/** Hiladas de `w`×`h`, trabadas, con tonos mezclados. */
function rows(g: G, x: number, y: number, w: number, h: number, [hi, mid, lo]: [string, string, string], bw: number, bh: number) {
  dot(g, x, y, PAL.void, w, h);
  for (let j = 0; j < h; j += bh) for (let i = (j / bh) % 2 ? -bw / 2 : 0; i < w; i += bw) {
    const r = rand(i * 1.3 + j * 7 + x);
    const from = Math.max(0, i);
    dot(g, x + from, y + j, r > 0.86 ? hi : r > 0.32 ? mid : lo, Math.min(bw - 1, w - from, i + bw - 1 - from), bh - 1);
  }
}
/** Un hueco con techo de medio punto. */
function arch(g: G, cx: number, floor: number, r: number, h: number, rim: string, fill: string) {
  for (let j = 0; j < h; j++) {
    const half = j < r ? Math.sqrt(r * r - (r - j) ** 2) : r;
    dot(g, cx - half - 3, floor - h + j, rim, half * 2 + 6, 1);
    dot(g, cx - half, floor - h + j, fill, half * 2, 1);
  }
}

const ZONES: Zone[] = [
  { from: 190, to: 318, wall: [PAL.brickLight, PAL.brick, PAL.roomDark], paint: (g, x, y, w, h) => {
    // sótanos partidos al medio: empapelado, caldera, frascos y una escalera
    rows(g, x, y, w, h, [PAL.brickLight, PAL.brick, PAL.roomDark], 10, 5);
    for (const [cx, cy, cw, ch, c] of [[4, 14, 74, 42, PAL.room], [16, 70, 62, 44, PAL.kioskDark], [LEFT + 14, 18, 56, 38, PAL.roadDark], [LEFT + 88, 66, 50, 44, PAL.woodDark], [RIGHT + 8, 20, 74, 40, PAL.kioskDark], [RIGHT + 4, 74, 66, 40, PAL.room]] as const) {
      dot(g, cx - 2, y + cy - 2, PAL.stoneLight, cw + 4, ch + 5);
      dot(g, cx, y + cy, c, cw, ch);
      for (let i = 4; i < cw; i += 9) dot(g, cx + i, y + cy, PAL.void, 1, ch);
      dot(g, cx, y + cy, PAL.void, cw, 4);
      const n = Math.floor(rand(cx + cy) * 3);
      if (n === 0) { box(g, cx + 8, y + cy + ch - 26, 20, 26, [PAL.metal, PAL.metalDark, PAL.stoneDark], 0.2); disc(g, cx + 18, y + cy + ch - 12, 4, [PAL.rust, PAL.emberDeep, PAL.void]); dot(g, cx + 16, y + cy, PAL.metalDark, 4, ch - 26); }
      if (n === 1) for (const k of [14, 27]) { dot(g, cx + 6, y + cy + k, PAL.wood, cw - 14, 2); for (let i = 8; i < cw - 12; i += 6) if (rand(i + cx + k) > 0.3) dot(g, cx + i, y + cy + k - 6, [PAL.kiosk, PAL.creamDark, PAL.sparkDark, PAL.paintDark][i % 4], 4, 6); }
      if (n === 2) for (let i = 0; i < 8; i++) { dot(g, cx + 8 + i * 5, y + cy + ch - 4 - i * 4, PAL.wood, 7, 2); dot(g, cx + 9 + i * 5, y + cy + ch - 2 - i * 4, PAL.woodDark, 5, i * 4 + 2); }
    }
  } },
  { from: 318, to: 486, wall: [PAL.tileEdge, PAL.tileLight, PAL.tileDark], paint: (g, x, y, w, h) => {
    // una estación: azulejos, guarda, túnel y el morro de un vagón
    rows(g, x, y, w, h, [PAL.tileLight, PAL.tile, PAL.tileDark], 8, 6);
    dot(g, x, y + 22, PAL.stripe, w, 5);
    dot(g, x, y + 28, PAL.glazeDark, w, 1);
    for (const cx of [130, 220]) arch(g, cx, y + 118, 32, 76, PAL.glazeDark, PAL.tileVoid);
    for (let i = 0; i < 9; i++) dot(g, 104 + i * 4, y + 116 - i * 0.4, PAL.metalDark, 3, 1);
    // el vagón, metido en la pared de la derecha
    box(g, 262, y + 62, 90, 54, [PAL.glaze, PAL.stripe, PAL.tile], 0.08);
    dot(g, 268, y + 70, PAL.night, 20, 17);
    dot(g, 294, y + 70, PAL.night, 22, 17);
    dot(g, 262, y + 94, PAL.line, 90, 3);
    disc(g, 270, y + 106, 3, [PAL.goldDark, PAL.goldDark, PAL.void]);
    dot(g, 250, y + 117, PAL.metal, 90, 2);
    // un cartel sin nombre y un banco, del otro lado
    dot(g, 8, y + 44, PAL.void, 62, 17);
    dot(g, 10, y + 46, PAL.sparkDark, 58, 13);
    for (let i = 0; i < 6; i++) dot(g, 16 + i * 8, y + 50, PAL.glaze, 5, 5);
    dot(g, 14, y + 100, PAL.wood, 42, 3);
    for (const k of [18, 48]) dot(g, k, y + 103, PAL.metalDark, 3, 13);
    dot(g, 0, y + 116, PAL.stoneEdge, 100, 3);
    // tierra entre la estación y la cloaca
    soil(g, x, y + 122, w, h - 122, 3);
  } },
  { from: 486, to: 706, wall: [PAL.sewLight, PAL.sew, PAL.sewDark], paint: (g, x, y, w, h) => {
    // cloacas: bóvedas de piedra, bocas de caño, rejas y sarro
    rows(g, x, y, w, h, [PAL.sewLight, PAL.sew, PAL.sewDark], 16, 9);
    arch(g, 176, y + 92, 44, 80, PAL.sewLight, PAL.sewVoid);
    for (let i = 0; i < 7; i++) dot(g, 138 + i * 12, y + 26, PAL.metalDark, 2, 66);
    dot(g, 134, y + 58, PAL.metalDark, 84, 2);
    for (const [cx, cy, r] of [[46, 60, 26], [300, 116, 24], [128, 168, 15], [214, 176, 18], [40, 176, 18]]) { disc(g, cx, y + cy, r, [PAL.lime, PAL.limeDark, PAL.sew]); disc(g, cx, y + cy, r - 5, [PAL.sewVoid, PAL.sewVoid, PAL.void]); for (let j = 0; j < 40; j++) if (y + cy + r + j < y + h) dot(g, cx - 5 + rand(j) * 10, y + cy + r - 5 + j, PAL.limeDark, 2, 1); }
    for (let j = 0; j < h; j += 7) { dot(g, 78, y + j, PAL.rust, 12, 2); }
    for (const k of [77, 89]) dot(g, k, y, PAL.brick, 2, h);
  } },
  { from: 706, to: 980, wall: [PAL.stoneEdge, PAL.stone, PAL.stoneDark], paint: (g, x, y, w, h) => {
    soil(g, x, y, w, h, 11);
    // lo que la guerra dejó adentro de la roca: un engranaje, un auto, vigas
    gear(g, 34, y + 70, 24, [PAL.metalDark, PAL.stoneLight, PAL.stoneDark]);
    box(g, 268, y + 120, 54, 18, [PAL.rust, PAL.brick, PAL.roomDark], 0.2);
    box(g, 278, y + 108, 32, 14, [PAL.rust, PAL.brick, PAL.roomDark], 0.1);
    dot(g, 282, y + 111, PAL.void, 24, 8);
    for (const k of [276, 308]) disc(g, k, y + 139, 6, [PAL.stoneDark, PAL.night, PAL.void]);
    for (let i = 0; i < 46; i++) { dot(g, 118 + i, y + 40 + i * 0.8, PAL.rustLight, 2, 1); dot(g, 118 + i, y + 41 + i * 0.8, PAL.brick, 2, 4); }
    for (let i = 0; i < 40; i++) { dot(g, 232 - i, y + 150 + i * 0.7, PAL.metalDark, 2, 4); }
  } },
];
const LEFT = 100;
const RIGHT = 250;

/** Vetas de tierra que ondulan, con piedras metidas. */
function soil(g: G, x: number, y: number, w: number, h: number, seed: number) {
  const tones = [PAL.stoneDark, PAL.deep, PAL.roomDark, PAL.stone, PAL.cobble];
  for (let i = 0; i < w; i += 2) for (let j = 0; j < h; j += 2) {
    const wave = j + Math.sin((i + seed * 9) * 0.035) * 9 + Math.sin(i * 0.11 + j * 0.02) * 3;
    const band = Math.floor(wave / 21);
    dot(g, x + i, y + j, rand(i * 3.1 + j * 17.7) > 0.93 ? PAL.stoneLight : tones[Math.abs((band * 7 + seed) % tones.length)], 2, 2);
  }
  for (let i = 0; i < (w * h) / 1500; i++) {
    const [cx, cy, r] = [x + rand(i * 5 + seed) * w, y + 6 + rand(i * 9 + seed) * (h - 14), 3 + Math.floor(rand(i + seed) * 8)];
    for (let j = -r; j <= r; j++) { const half = Math.sqrt(r * r - j * j) * 1.4; dot(g, cx - half - 1, cy + j, PAL.void, half * 2 + 2, 1); dot(g, cx - half, cy + j, j < -r * 0.3 ? PAL.stoneEdge : j < r * 0.4 ? PAL.stoneLight : PAL.stone, half * 2, 1); }
  }
}

export const wallAt = (y: number) => (ZONES.find((z) => y < z.to) ?? ZONES[ZONES.length - 1]).wall;
export const drawStrata = (g: G, w: number) => ZONES.forEach((z) => {
  g.save();
  g.beginPath();
  g.rect(0, z.from, w, z.to - z.from);
  g.clip();
  z.paint(g, 0, z.from, w, z.to - z.from);
  g.restore();
});
