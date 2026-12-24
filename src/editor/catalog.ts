import type { Thing, ThingKind } from "@/game/levelDoc";

/** Todo lo que se puede poner en un nivel, con su nombre y la ayuda que se muestra al elegirlo. */

export type TileItem = { id: string; type: "tile"; ch: string; label: string; tip: string };
export type ThingItem = { id: string; type: "thing"; kind: ThingKind; label: string; tip: string; defaults?: Partial<Thing> };
export type Item = TileItem | ThingItem;
export type Group = { id: string; label: string; items: Item[] };

const tile = (ch: string, label: string, tip: string): TileItem => ({ id: `tile:${ch}`, type: "tile", ch, label, tip });
const thing = (kind: ThingKind, label: string, tip: string, defaults?: Partial<Thing>): ThingItem => ({ id: `thing:${kind}`, type: "thing", kind, label, tip, defaults });

export const GROUPS: Group[] = [
  {
    id: "bloques",
    label: "Bloques",
    items: [
      tile("#", "Hormigón", "Bloque sólido. Se puede trepar."),
      tile("=", "Viga", "Se atraviesa desde abajo. Abajo + salto para caer."),
      tile("^", "Cable pelado", "Pinches de piso. Apoyalos sobre un bloque."),
      tile("%", "Maraña", "Lastima por todos lados. Sirve para techos y paredes."),
    ],
  },
  {
    id: "recorrido",
    label: "Recorrido",
    items: [
      thing("start", "Inicio", "Donde aparece el robot. Hay uno solo."),
      thing("goal", "Salida", "El portal del final. Hay una sola."),
      thing("lamp", "Farol", "Punto de control. Puede decir algo al encenderse."),
      thing("firefly", "Luciérnaga", "Tres por nivel, mejor un poco fuera del camino."),
    ],
  },
  {
    id: "mecanicas",
    label: "Mecánicas",
    items: [
      thing("spring", "Resorte", "Rebota unas 10 casillas. Apoyalo sobre un bloque."),
      thing("orb", "Esfera", "Devuelve el estallido y el salto en el aire."),
      tile("L", "Cristal de luz", "Solo es sólido mientras lo toca la luz de un salto o un estallido."),
      tile("C", "Losa", "Se cae enseguida cuando la pisás y vuelve a los segundos."),
      tile("H", "Hollín", "Pared que se abre con luz fuerte: salto o estallido."),
      thing("mover", "Chapa móvil", "Plataforma que va y viene.", { w: 4, axis: "x", amp: 3, period: 3, phase: 0 }),
      tile("~", "Corriente", "Aire que te sube."),
      tile(">", "Viento derecha", "Empuja hacia la derecha."),
      tile("<", "Viento izquierda", "Empuja hacia la izquierda."),
    ],
  },
  {
    id: "enemigos",
    label: "Enemigos",
    items: [
      thing("drone", "Dron", "Vuela de un lado al otro, o de arriba abajo. Tocarlo te apaga.", { axis: "x", amp: 4, period: 4, phase: 0 }),
      thing("guard", "Guardia", "Recorre su piso y da la vuelta en los bordes.", { amp: 6, period: 6, phase: 0 }),
    ],
  },
  {
    id: "vida",
    label: "Vida",
    items: [
      thing("grass", "Pasto", "Despierta con la luz. Cuenta como vida descubierta."),
      thing("sprout", "Brote", "Despierta con la luz. Cuenta como vida descubierta."),
      thing("flower", "Flor", "Tiene tres colores.", { variant: 0 }),
      thing("mushroom", "Hongo", "Al despertar da una luz celeste."),
      thing("fern", "Helecho", "Despierta con la luz. Cuenta como vida descubierta."),
      thing("vine", "Enredadera", "Cuelga de un techo.", { len: 1 }),
      thing("mouse", "Ratón", "Se escapa si te acercás."),
      thing("snail", "Caracol", "Pasea despacio."),
      thing("moth", "Polilla", "Revolotea en su lugar."),
    ],
  },
  {
    id: "decoracion",
    label: "Decoración",
    items: [
      thing("car", "Auto", "Solo se ve: no frena ni lastima."),
      thing("traffic", "Semáforo", "Todavía cambia de color y alumbra un poco."),
      thing("sign", "Cartel", "Cartel de calle."),
      thing("neon", "Neón", "Dice lo que quieras y alumbra.", { text: "KIOSCO", tint: "rose", blink: true }),
      thing("hanging", "Lámpara", "Cuelga, se hamaca y alumbra.", { len: 3, blink: true }),
      thing("tv", "Televisor", "Quedó prendido sin señal."),
      thing("mailbox", "Buzón", "Solo se ve."),
      thing("bench", "Banco", "Solo se ve."),
      thing("barrel", "Tacho", "Solo se ve."),
      thing("teddy", "Osito", "Alguien lo dejó acá."),
      thing("rubble", "Escombros", "Solo se ve."),
      thing("antenna", "Antena", "Titila una luz roja."),
      thing("chain", "Cadena", "Cuelga de un techo.", { len: 4 }),
    ],
  },
  {
    id: "efectos",
    label: "Efectos",
    items: [
      thing("glow", "Luz", "Una luz suelta. No abre hollín ni enciende cristales.", { tint: "gold", r: 4, blink: false }),
      thing("sparks", "Chispazos", "Un cortocircuito cada tanto. No lastima."),
      thing("drip", "Gotera", "Cae desde el techo hasta el primer piso."),
      thing("steam", "Vapor", "Sube desde el piso."),
      thing("embers", "Brasas", "Zona donde suben chispas de fuego.", { w: 10, h: 8 }),
      thing("ash", "Ceniza", "Zona donde cae polvo.", { w: 16, h: 10 }),
    ],
  },
];

export const ITEMS = new Map(GROUPS.flatMap((g) => g.items).map((i) => [i.id, i]));

export const thingItem = (kind: ThingKind) => ITEMS.get(`thing:${kind}`) as ThingItem;

/** Colores del plano en miniatura. */
export const MINI: Record<string, string> = { "#": "#6a5c8c", "=": "#c0683a", "^": "#ff4d6d", "%": "#ff4d6d", L: "#9fe6ff", C: "#9a9286", H: "#3a3350", "~": "#2c4a5c", "<": "#2c4a5c", ">": "#2c4a5c" };
