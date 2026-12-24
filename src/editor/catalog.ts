import { ELEMENTS, GROUPS, KINDS, type GroupId } from "@/game/elements";
import type { ThingKind } from "@/game/levelDoc";
import { TILES } from "@/game/tiles";

/** La paleta sale de los registros del juego (elements.ts y tiles.ts): acá no se anota nada a mano. */

type Base = { id: string; group: GroupId; label: string; tip: string };
export type TileItem = Base & { type: "tile"; ch: string };
export type ThingItem = Base & { type: "thing"; kind: ThingKind };
export type Item = TileItem | ThingItem;
export type Group = { id: GroupId; label: string; items: Item[] };

const ITEMS: Item[] = [
  ...Object.entries(TILES).map(([ch, { group, label, tip }]): TileItem => ({ id: `tile:${ch}`, type: "tile", ch, group, label, tip })),
  ...KINDS.map((kind): ThingItem => ({ id: `thing:${kind}`, type: "thing", kind, group: ELEMENTS[kind].group, label: ELEMENTS[kind].label, tip: ELEMENTS[kind].tip })),
];

export const PALETTE: Group[] = (Object.keys(GROUPS) as GroupId[]).map((id) => ({ id, label: GROUPS[id], items: ITEMS.filter((i) => i.group === id) }));

export const FIRST_ITEM = ITEMS.find((i) => i.id === "tile:#")!;

export const thingItem = (kind: ThingKind) => ITEMS.find((i) => i.id === `thing:${kind}`) as ThingItem;
export const tileItem = (ch: string) => ITEMS.find((i) => i.id === `tile:${ch}`);
