import { bar, box, disc, forge, type Metal } from "@/game/decor/forge";
import { rand } from "@/game/decor/kit";
import { corrode, px, shots, smashed } from "@/game/decor/wear";
import { keptCanvas } from "@/game/keptCanvas";
import { PAL } from "@/game/palette";

/** Lo que quedó en los andenes. */

const IRON: Metal = [PAL.metal, PAL.metalDark, PAL.tileDark];
const TEAL: Metal = [PAL.tileEdge, PAL.stripe, PAL.tile];
const YELLOW: Metal = ["#ffd98a", PAL.line, PAL.lineDark];

/** Un coche fuera de la vía, vencido hacia un lado. */
const wagon = () => forge(116, 46, (g) => {
  const lean = (x: number) => Math.round((x / 116) * 7);
  const body = keptCanvas();
  body.width = 116;
  body.height = 40;
  const b = body.getContext("2d")!;
  box(b, 2, 5, 112, 30, [PAL.glaze, "#a3a58f", PAL.glazeDark], 0.08);
  px(b, 6, 3, PAL.void, 104, 3);
  px(b, 7, 4, PAL.glazeDark, 102, 1);
  px(b, 3, 22, PAL.stripe, 110, 5);
  px(b, 3, 22, PAL.tileEdge, 110, 1);
  px(b, 3, 28, PAL.line, 110, 1);
  corrode(b, 3, 6, 110, 28, 22, 31);
  for (const x of [8, 25, 58, 75]) smashed(b, x, 9, 15, 12, x);
  // puertas: una abierta, la otra trabada a la mitad
  px(b, 42, 8, PAL.void, 14, 26);
  px(b, 43, 9, "#8b8f7e", 3, 25);
  px(b, 45, 12, PAL.tileVoid, 1, 9);
  px(b, 92, 8, PAL.void, 14, 26);
  px(b, 93, 9, "#8b8f7e", 6, 25);
  px(b, 95, 12, PAL.tileVoid, 2, 9);
  for (const x of [48, 51]) px(b, x, 9, PAL.metalDark, 1, 5);
  shots(b, [[6, 27], [35, 25], [70, 31], [88, 14], [110, 20]]);
  for (let x = 0; x < 116; x++) g.drawImage(body, x, 0, 1, 40, x, lean(x), 1, 40);
  for (const x of [16, 30, 88, 102]) disc(g, x, 38 + lean(x), 3, IRON);
  px(g, 10, 35, PAL.void, 26, 2);
  px(g, 82, 40, PAL.void, 26, 2);
});

/** Tres molinetes. Al del medio le falta el brazo. */
const turnstile = () => forge(46, 20, (g) => {
  for (const [i, x] of [2, 18, 34].entries()) {
    box(g, x, 4, 9, 16, i === 1 ? TEAL : IRON, 0.12);
    px(g, x + 1, 3, PAL.void, 7, 1);
    px(g, x + 2, 6, PAL.tileVoid, 5, 3);
    px(g, x + 3, 7, i === 2 ? PAL.roseDark : PAL.stripe, 2, 1);
    if (i === 1) continue;
    bar(g, x + 9, 9, x + 14, 11, 1, [PAL.metalLight, PAL.metal, PAL.metalDark]);
    bar(g, x + 9, 9, x + 12, 5, 1, [PAL.metalLight, PAL.metal, PAL.metalDark]);
  }
});

const booth = () => forge(38, 36, (g) => {
  box(g, 1, 5, 36, 31, TEAL, 0.1);
  px(g, 0, 2, PAL.void, 38, 4);
  px(g, 1, 3, PAL.glaze, 36, 1);
  px(g, 1, 4, PAL.glazeDark, 36, 1);
  smashed(g, 5, 9, 28, 13, 8);
  // la ventanilla y el hueco para pasar el boleto
  px(g, 13, 20, PAL.void, 12, 3);
  px(g, 3, 23, PAL.tileEdge, 32, 1);
  corrode(g, 3, 24, 32, 11, 7, 12);
  px(g, 7, 26, PAL.void, 24, 7);
  shots(g, [[33, 26], [3, 31]]);
});

/** El plano de la red: todas las líneas llevan a estaciones que no están. */
const netmap = () => forge(34, 33, (g) => {
  for (const x of [5, 27]) bar(g, x, 22, x, 32, 1, IRON);
  box(g, 1, 1, 32, 23, IRON, 0);
  px(g, 3, 3, PAL.glaze, 28, 19);
  const lines: [string, [number, number][]][] = [
    [PAL.stripe, [[5, 6], [13, 6], [19, 12], [29, 12]]], [PAL.paint, [[8, 19], [8, 11], [16, 4], [27, 4]]],
    [PAL.line, [[4, 15], [14, 15], [20, 19], [29, 19]]],
  ];
  for (const [c, path] of lines) for (let i = 0; i + 1 < path.length; i++) {
    const [[ax, ay], [bx, by]] = [path[i], path[i + 1]];
    const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
    for (let k = 0; k <= n; k++) px(g, ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n, c);
    px(g, bx, by, PAL.void);
  }
  // un pedazo arrancado
  for (let j = 0; j < 9; j++) px(g, 22 + Math.floor(rand(j) * 3), 13 + j, PAL.tileDark, 9 - Math.floor(rand(j) * 3), 1);
});

const signal = () => forge(13, 42, (g) => {
  bar(g, 6, 17, 6, 40, 1, IRON);
  box(g, 1, 1, 11, 18, IRON, 0);
  for (const y of [4, 11]) disc(g, 6, y + 1, 2, [PAL.tileDark, PAL.tileVoid, PAL.void]);
  box(g, 3, 23, 8, 6, YELLOW, 0.1);
  px(g, 3, 39, PAL.void, 8, 3);
});

export const SUBWAY_MAKERS = { wagon, turnstile, booth, netmap, signal };
