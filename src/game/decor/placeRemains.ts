import { SEWER } from "@/game/campaign";
import { specOf, type KindOf } from "@/game/elements";
import { ROUGH, T_EMPTY, T_SOLID, cellAt, type Grid, type LevelDef, type PropDef, type ThemeId } from "@/game/levelTypes";
import { themeOf } from "@/game/themes";
import { hash } from "@/game/themes/kit";

/**
 * Reparte los restos en los niveles de escombros. No mueve ni tapa lo que ya estaba: van detrás de
 * todo y lejos de faroles, trampas y máquinas. Cada zona cuenta otra parte: la calle, la avenida, el subte,
 * el invernadero y, cerca de la superficie, la guerra.
 */

type Remain = Partial<PropDef> & { kind: KindOf<"decor"> };
/** Lo que se busca primero, lo mediano y lo que rellena. */
type Kit = { big: Remain[]; mid: Remain[]; small: Remain[]; /** Lo que cuelga del techo. Sin esto, neones rotos. */ hang?: Remain[] };

const SEATED: Remain = { kind: "fallen", variant: 0 };
const HEAD: Remain = { kind: "fallen", variant: 1 };
const HAND: Remain = { kind: "fallen", variant: 2 };
const poster = (text: string): Remain => ({ kind: "billboard", text });

/** Por zona. Las que no tienen, usan los del ascenso. */
const KITS: Kit[] = [
  { big: [poster("EL FUTURO ES HOY"), HEAD, { kind: "digger" }], mid: [SEATED, { kind: "car" }, { kind: "sign" }, { kind: "tv" }, { kind: "gears" }], small: [{ kind: "teddy" }, { kind: "mailbox" }, SEATED, { kind: "rubble" }, { kind: "helmet" }] },
  { big: [{ kind: "digger" }, poster("MAS LUZ PARA TODOS"), HEAD], mid: [{ kind: "car" }, { kind: "vending" }, { kind: "traffic" }, SEATED, { kind: "bench" }, { kind: "neon", text: "BAR", tint: "ember" }], small: [{ kind: "barrel" }, { kind: "traffic" }, { kind: "sign" }, SEATED, { kind: "mailbox" }] },
  { big: [poster("PROXIMO TREN"), { kind: "walker" }, HEAD], mid: [{ kind: "vending" }, { kind: "screens" }, { kind: "bench" }, { kind: "generator" }, HAND], small: [SEATED, { kind: "sign" }, { kind: "barrel" }, { kind: "helmet" }, { kind: "gears" }] },
  { big: [HEAD, { kind: "digger" }, { kind: "walker" }], mid: [{ kind: "generator" }, HAND, { kind: "screens" }, { kind: "gears" }], small: [{ kind: "helmet" }, SEATED, { kind: "barrel" }, { kind: "rubble" }] },
  { big: [{ kind: "walker" }, poster("CONSTRUIMOS LA PAZ"), { kind: "digger" }], mid: [HAND, { kind: "antenna" }, HEAD, { kind: "generator" }, { kind: "screens" }], small: [SEATED, { kind: "helmet" }, { kind: "rubble" }, { kind: "gears" }] },
];
/** Las cloacas: lo que arrastró el agua. */
const DRAINED: Kit = {
  big: [poster("AGUA PARA ARRIBA"), HEAD, { kind: "generator" }],
  mid: [{ kind: "car" }, { kind: "generator" }, HAND, { kind: "grating" }, { kind: "vending" }],
  small: [{ kind: "barrel" }, SEATED, { kind: "grating" }, { kind: "teddy" }, { kind: "tv" }, { kind: "rubble" }],
  hang: [{ kind: "chain", len: 3 }, { kind: "brokenNeon", text: "NO BEBER", tint: "rose" }, { kind: "chain", len: 5 }, { kind: "brokenNeon", text: "DESAGUE 7", tint: "gold" }],
};
/** La avenida: más ancha y más entera que los escombros. */
const STREET: Kit = {
  big: [{ kind: "bus" }, poster("LLEGUE ANTES"), { kind: "bus", variant: 1 }, { kind: "walker" }, poster("VUELVA PRONTO")],
  mid: [{ kind: "newsstand" }, { kind: "busstop" }, { kind: "car" }, { kind: "vending" }, SEATED],
  small: [{ kind: "traffic" }, { kind: "mailbox" }, { kind: "phone" }, { kind: "bench" }, { kind: "barrel" }, { kind: "sign" }],
};
/** El subte: lo del andén y algún coche que no llegó. */
const STATION: Kit = {
  big: [{ kind: "wagon" }, { kind: "booth" }, { kind: "netmap" }, poster("PROXIMO TREN")],
  mid: [{ kind: "turnstile" }, { kind: "netmap" }, { kind: "vending" }, { kind: "bench" }, SEATED, { kind: "booth" }],
  small: [{ kind: "signal" }, { kind: "bench" }, { kind: "helmet" }, { kind: "barrel" }, SEATED],
  hang: ["SALIDA", "ANDEN 2", "SUBTE", "NO CRUZAR"].map((text, i): Remain => ({ kind: "brokenNeon", text, tint: i % 2 ? "gold" : "spark" })),
};
/** Oficinas y departamentos, como quedaron. */
const OFFICES: Kit = {
  big: [{ kind: "lift" }, { kind: "desk" }, { kind: "files" }, { kind: "potplant" }],
  mid: [{ kind: "desk" }, { kind: "copier" }, { kind: "potplant" }, { kind: "files" }, { kind: "screens" }, SEATED],
  small: [{ kind: "cooler" }, { kind: "tv" }, { kind: "copier" }, { kind: "teddy" }, SEATED],
  hang: [{ kind: "fluo", len: 1 }, { kind: "fluo", len: 2 }],
};
/** Las terrazas. */
const TERRACE: Kit = {
  big: [{ kind: "watertank" }, { kind: "clothes", w: 10 }, { kind: "dovecote" }, { kind: "dish" }, { kind: "walker" }, poster("CONSTRUIMOS LA PAZ")],
  mid: [{ kind: "chimney" }, { kind: "dish" }, { kind: "antenna" }, { kind: "dovecote" }, { kind: "clothes", w: 8 }],
  small: [{ kind: "vent" }, { kind: "antenna" }, { kind: "vent" }, { kind: "helmet" }, SEATED],
  // lo que cuelga acá, cuelga de la tapa
  hang: [{ kind: "chain", len: 3 }, { kind: "chain", len: 5 }],
};
const BY_THEME: Partial<Record<ThemeId, Kit>> = { avenue: STREET, sewer: DRAINED, subway: STATION, office: OFFICES, roof: TERRACE };
const SIGNS: Remain[] = [
  { kind: "brokenNeon", text: "HOTEL", tint: "rose" }, { kind: "brokenNeon", text: "CINE", tint: "gold" }, { kind: "brokenNeon", text: "ABIERTO", tint: "life" },
  { kind: "brokenNeon", text: "FARMACIA", tint: "life" }, { kind: "brokenNeon", text: "PIZZA", tint: "ember" }, { kind: "brokenNeon", text: "BAILE", tint: "rose" },
];

/** Los que llevan algo escrito, para poder editarlo. */
export const WRITTEN: Remain[] = [...new Set([...KITS, ...Object.values(BY_THEME)].flatMap((k) => [...k.big, ...k.mid, ...k.small]).concat(SIGNS))].filter((r) => r.text);

/** Aire entre dos del mismo tamaño, en casillas: cada máquina grande tiene que ser un hallazgo. */
type Size = "big" | "mid" | "small";
const GAPS: Record<Size, number> = { big: 38, mid: 20, small: 15 };
const CHANCE: Record<Size, number> = { big: 1, mid: 0.5, small: 0.25 };
/** Aire entre dos restos cualesquiera, además de lo que ocupan. */
const APART = 3;
/** Dos iguales nunca entran juntos en pantalla. */
const TWINS = 48;
const SIGN_CHANCE = 0.05;
const SIGN_GAP = 18;

const alike = (a: Pick<PropDef, "kind" | "variant">, b: Remain) => a.kind === b.kind && (a.variant ?? 0) === (b.variant ?? 0);

export type Leftover = PropDef & { /** Alumbra poco: no despierta plantas ni ayuda a jugar. */ dim: true };

export function placeRemains(def: LevelDef, grid: Grid): Leftover[] {
  if (def.bare || !ROUGH.includes(themeOf(def).id)) return [];
  const out: Leftover[] = [];
  const solid = (x: number, y: number) => x >= 0 && x < grid.w && y >= 0 && y < grid.h && cellAt(grid, x, y) === T_SOLID;
  const open = (x: number, y: number) => x >= 0 && x < grid.w && cellAt(grid, x, y) === T_EMPTY;
  const kept = [def.spawn, def.goal, ...def.checkpoints].map((r) => ({ x: r.x, y: r.y - 1 }));
  const busy = [...kept, ...(def.props ?? []), ...(def.springs ?? []), ...(def.orbs ?? []), ...(def.foes ?? []), ...(def.devices ?? [])];
  const halfOf = (r: Remain) => (specOf(r.kind).size[0] * (r.variant === 1 ? 1.7 : 1)) / 2;
  /** En la avenida lo puesto a mano es ancho (colectivos, árboles) y también pide lugar. */
  const girth = (b: object) => (kit === STREET && "kind" in b && (b.kind === "bus" || b.kind === "tree" || b.kind === "newsstand" || b.kind === "busstop") ? halfOf(b as Remain) : 0);
  const clear = (x: number, y: number, half: number, h: number, gap: number, like: (o: PropDef) => boolean) =>
    busy.every((b) => Math.abs(b.x - x) > half + 1.5 + girth(b) || b.y > y + 1 || b.y < y - h) &&
    out.every((o) => Math.abs(o.y - y) > 8 || Math.abs(o.x - x) > Math.max(half + halfOf(o as Remain) + APART, like(o) ? gap : 0));
  const seed = def.id * 53;
  const kit = BY_THEME[themeOf(def).id] ?? (def.zone === SEWER ? DRAINED : KITS[Math.min(KITS.length, Math.max(1, def.zone ?? 1)) - 1]);

  const used = (r: Remain) => out.filter((o) => alike(o, r)).length;

  const stand = (size: Size) => {
    const table = kit[size];
    const same = (o: PropDef) => table.some((r) => r.kind === o.kind);
    let turn = Math.floor(hash(seed, size.length) * table.length);
    for (let y = 2; y < grid.h - 1; y++) {
      for (let x = 2; x < grid.w - 2; x++) {
        if (!open(x, y) || !solid(x, y + 1) || hash(x * 7 + seed, y * 13 + size.length) > CHANCE[size]) continue;
        // primero lo que menos se vio en el nivel; si es muy grande para el lugar, sigue con otro
        for (const pick of table.map((_, k) => table[(turn + k) % table.length]).sort((a, b) => used(a) - used(b))) {
          if (out.some((o) => alike(o, pick) && Math.hypot(o.x - x, o.y - y) < TWINS)) continue;
          const half = halfOf(pick);
          const reach = Math.floor(half);
          const tall = Math.ceil(specOf(pick.kind).size[1]);
          const cols = Array.from({ length: reach * 2 + 1 }, (_, i) => x - reach + i);
          if (!cols.every((c) => solid(c, y + 1) && Array.from({ length: tall }, (_, j) => y - j).every((r) => open(c, r)))) continue;
          if (!clear(x, y, half, tall, GAPS[size], same)) continue;
          turn++;
          out.push({ ...pick, x, y, flip: hash(x, y + seed) > 0.5, dim: true });
          break;
        }
      }
    }
  };
  const hangSign = (x: number, y: number) => {
    const list = kit.hang ?? SIGNS;
    const pick = list[Math.floor(hash(x + seed, y) * list.length)];
    const half = Math.ceil(((pick.text?.length ?? 5) * 4 + 8) / 16);
    const cols = Array.from({ length: half * 2 + 1 }, (_, i) => x - half + i);
    if (!cols.every((c) => solid(c, y - 1) && [0, 1, 2, 3, 4, 5].every((j) => open(c, y + j)))) return;
    if (clear(x, y + 2, half, 5, SIGN_GAP, (o) => o.kind === pick.kind)) out.push({ len: 1, ...pick, x, y, dim: true });
  };
  stand("big");
  stand("mid");
  for (let y = 2; y < grid.h - 1; y++) for (let x = 2; x < grid.w - 2; x++) if (hash(x * 11 + seed, y * 13) < SIGN_CHANCE && open(x, y) && solid(x, y - 1)) hangSign(x, y);
  stand("small");
  return out;
}
