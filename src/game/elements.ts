/**
 * Registro de todo lo que puede tener un nivel. Es la única lista: de acá salen la paleta y el panel
 * del editor, las miniaturas, la lectura de archivos y el formato que recibe el juego.
 *
 * Para sumar un elemento alcanza con agregarlo acá. Si le falta el dibujo o la lógica, `npm run build`
 * no compila (las tablas por tipo están obligadas a tenerlos a todos) y `npm run validar -- editor`
 * comprueba que se pueda poner, guardar, abrir y jugar.
 */

import { TAPES } from "@/audio/tapes";

export type Role = "core" | "device" | "giant" | "water" | "street" | "rig" | "foe" | "plant" | "bot" | "decor" | "effect";
export type Tint = "ember" | "spark" | "gold" | "rose" | "life";
export type Dir = "up" | "down" | "left" | "right";
export type TubeMode = "lit" | "wake" | "dark" | "breaks" | "broken";
/** De qué depende lo que dice un personaje. */
export type Need = "none" | "flies" | "notes" | "all" | "freed";
export type TubeInside = "none" | "shadow" | "curled" | "hand" | "standing";

/** Datos que puede llevar una cosa, además de su posición. */
export type ThingProps = {
  text?: string;
  /** Lo que dice si todavía no se cumple `need`. */
  other?: string;
  need?: Need;
  count?: number;
  w?: number;
  h?: number;
  axis?: "x" | "y";
  amp?: number;
  period?: number;
  phase?: number;
  variant?: number;
  len?: number;
  tint?: Tint;
  r?: number;
  blink?: boolean;
  flip?: boolean;
  dir?: Dir;
  /** Segundos encendido y apagado. */
  on?: number;
  off?: number;
  channel?: number;
  mode?: TubeMode;
  inside?: TubeInside;
  /** Agua: alto que toma con los interruptores, casillas por segundo, y si sube al entrar el robot. */
  to?: number;
  speed?: number;
  flood?: boolean;
  /** Interruptores: segundos que queda tocado. */
  hold?: number;
};

type KeysOf<T> = { [K in keyof ThingProps]-?: NonNullable<ThingProps[K]> extends T ? K : never }[keyof ThingProps];
export type Unit = "casillas" | "segundos" | "vuelta" | "";

export type Field =
  | { type: "range"; key: KeysOf<number>; label: string; min: number; max: number; step: number; base: number; unit: Unit }
  | { type: "select"; key: Exclude<KeysOf<string>, "text" | "other"> | "variant" | "channel"; label: string; options: [string, string][]; base: string }
  | { type: "text"; key: "text" | "other"; label: string; max: number; long?: boolean; base: string }
  | { type: "check"; key: KeysOf<boolean>; label: string; base: boolean };

/** Dónde se apoya: en el piso de su casilla, del techo, en el aire o como esquina de una zona. */
export type Anchor = "floor" | "hang" | "float" | "area";

export type ElementSpec = {
  role: Role;
  group: GroupId;
  label: string;
  tip: string;
  anchor: Anchor;
  /** Tamaño del dibujo en casillas, para elegirlo con el mouse. */
  size: [number, number];
  /** Cuántos puede haber en un nivel. */
  limit?: number;
  fields: Field[];
};

export const GROUPS = {
  bloques: "Bloques",
  recorrido: "Recorrido",
  mecanicas: "Mecánicas",
  agua: "Agua",
  calle: "Avenida",
  aparejos: "Transporte",
  enemigos: "Enemigos",
  gigante: "Robot gigante",
  personajes: "Personajes",
  capsulas: "Cápsulas",
  vida: "Vida",
  artificial: "Vida artificial",
  escombros: "Decoración: escombros",
  subte: "Decoración: subterráneo",
  avenida: "Decoración: avenida",
  edificios: "Decoración: edificios",
  techos: "Decoración: techos",
  ciudad: "Decoración: ciudad aérea",
  bosque: "Decoración: bosque",
  efectos: "Efectos",
} as const;
export type GroupId = keyof typeof GROUPS;

// ---------- Campos que se repiten ----------

const range = (key: KeysOf<number>, label: string, [min, max, step]: [number, number, number], base: number, unit: Unit = "casillas"): Field => ({ type: "range", key, label, min, max, step, base, unit });
const flip: Field = { type: "check", key: "flip", label: "Dar vuelta", base: false };
const blink = (label: string, base: boolean): Field => ({ type: "check", key: "blink", label, base });
const phase = range("phase", "Arranca en", [0, 1, 0.05], 0, "vuelta");
const reach = (base: number, max = 16) => range("amp", "Alcance hacia cada lado", [0, max, 0.5], base);
const cycle = (base: number) => range("period", "Ida y vuelta", [1, 16, 0.1], base, "segundos");
const axis: Field = { type: "select", key: "axis", label: "Se mueve", options: [["x", "De lado a lado"], ["y", "De arriba abajo"]], base: "x" };
const tint = (base: Tint): Field => ({ type: "select", key: "tint", label: "Color", options: [["life", "Verde"], ["spark", "Azul"], ["gold", "Amarillo"], ["rose", "Rosa"], ["ember", "Naranja"]], base });
const channel: Field = { type: "select", key: "channel", label: "Circuito", options: [["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"], ["5", "5"], ["6", "6"]], base: "1" };

const valve = (label: string): Field => ({ type: "select", key: "channel", label, options: [["0", "Ninguno"], ["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"], ["5", "5"], ["6", "6"]], base: "0" });
/** El color dice que está contaminada: con solo tocarla se va la luz. */
const brew: Field = { type: "select", key: "variant", label: "Color", options: [["0", "Limpia"], ["1", "Contaminada, verde"], ["2", "Contaminada, amarilla"], ["3", "Contaminada, naranja"], ["4", "Contaminada, mezclada"]], base: "0" };
const pulse = (on: number, off: number): Field[] => [range("on", "Encendido", [0.3, 6, 0.1], on, "segundos"), range("off", "Apagado (0 = nunca)", [0, 8, 0.1], off, "segundos"), phase];

/** Lo que habla: frases separadas con |, y otra cosa para decir si todavía no se cumple la condición. */
const speech = (base: string): Field[] => [
  { type: "text", key: "text", label: "Lo que dice (separá las frases con |)", max: 280, long: true, base },
  { type: "select", key: "need", label: "Lo dice si", options: [["none", "Siempre"], ["flies", "Hay tantas luciérnagas"], ["notes", "Leyó tantos carteles"], ["all", "Están todas las luciérnagas"], ["freed", "D33 está libre"]], base: "none" },
  range("count", "Cuántas", [0, 200, 1], 0, ""),
  { type: "text", key: "other", label: "Si no, dice (vacío = no dice nada)", max: 280, long: true, base: "" },
];

type Options = { size?: [number, number]; limit?: number; fields?: Field[]; anchor?: Anchor };
const el = <R extends Role>(role: R, group: GroupId, label: string, tip: string, o: Options = {}) => ({ role, group, label, tip, anchor: "floor" as Anchor, size: [1, 1] as [number, number], fields: [] as Field[], ...o });

const plant = (label: string, tip: string, o: Options = {}) => el("plant", "vida", label, tip, o);
const looks = "Solo se ve: no frena ni lastima.";

export const ELEMENTS = {
  // Recorrido
  start: el("core", "recorrido", "Inicio", "Donde aparece el robot. Hay uno solo.", { size: [1, 1.75], limit: 1 }),
  goal: el("core", "recorrido", "Salida", "El portal del final. Hay una sola.", { size: [2, 2.5], limit: 1 }),
  lamp: el("core", "recorrido", "Farol", "Punto de control. En la ciudad es una batería; en el bosque, una flor. Puede decir algo al encenderse.", {
    size: [1, 2.25],
    fields: [{ type: "text", key: "text", label: "Lo que dice al encenderse", max: 160, long: true, base: "" }],
  }),
  firefly: el("core", "recorrido", "Luciérnaga", "Tres por nivel, mejor un poco fuera del camino.", { anchor: "float", limit: 3 }),

  // Mecánicas
  spring: el("core", "mecanicas", "Resorte", "Rebota unas 10 casillas. Apoyalo sobre un bloque."),
  orb: el("core", "mecanicas", "Esfera", "Devuelve el estallido y el salto en el aire.", { anchor: "float" }),
  mover: el("core", "mecanicas", "Chapa móvil", "Plataforma que va y viene.", { anchor: "area", fields: [range("w", "Ancho", [1, 12, 1], 4), axis, reach(3), cycle(3), phase] }),
  laser: el("device", "mecanicas", "Láser", "Un rayo que se prende y se apaga. Llega hasta el primer bloque. Titila antes de encenderse.", {
    anchor: "float",
    fields: [
      { type: "select", key: "dir", label: "Apunta", options: [["down", "Hacia abajo"], ["up", "Hacia arriba"], ["right", "A la derecha"], ["left", "A la izquierda"]], base: "down" },
      range("on", "Encendido", [0.3, 5, 0.1], 1, "segundos"),
      range("off", "Apagado (0 = nunca)", [0, 6, 0.1], 1.6, "segundos"),
      range("amp", "Barre (0 = quieto)", [0, 20, 1], 0),
      range("period", "Ida y vuelta", [1.5, 12, 0.1], 4, "segundos"),
      phase,
    ],
  }),
  switch: el("device", "mecanicas", "Interruptor", "Al tocarlo abre las compuertas de su circuito. Si hay varios, hacen falta todos.", { size: [1, 1.5], fields: [channel, range("hold", "Se suelta solo (0 = nunca)", [0, 30, 0.5], 0, "segundos")] }),
  crystal: el("device", "mecanicas", "Cristal dormido", "Se enciende con la luz de un salto o un estallido cerca, y queda encendido. Abre las compuertas de su circuito y, si hay una máquina del cielo, la repara.", { size: [1.2, 2], fields: [channel] }),
  part: el("device", "mecanicas", "Pieza de la máquina", "Se junta al tocarla y viaja con b10s. Al acercarse a la máquina del cielo, va a su lugar.", { size: [2, 2], fields: [{ type: "select", key: "variant", label: "Cuál", options: [["0", "Engranaje"], ["1", "Bobina"], ["2", "Corona"]], base: "0" }, channel] }),
  gate: el("device", "mecanicas", "Compuerta", "Cierra el paso hasta que se tocan los interruptores de su circuito. La casilla es la de abajo.", {
    fields: [range("w", "Ancho", [1, 8, 1], 1), range("h", "Alto", [1, 14, 1], 4), channel],
  }),

  // Agua
  water: el("water", "agua", "Agua", "Hasta la rodilla se camina; hasta el pecho frena; si lo tapa, b10s aguanta dos segundos. La casilla es la esquina de abajo a la izquierda. Los puntitos rosas de la superficie avisan dónde tapa.", {
    size: [10, 2],
    fields: [
      range("w", "Ancho", [1, 200, 1], 10),
      range("h", "Profundidad", [0, 120, 0.25], 2),
      brew,
      valve("Interruptores que la mueven"),
      range("to", "Con los interruptores, o al inundarse, queda en", [0, 120, 0.25], 0),
      range("speed", "Cuánto cambia por segundo", [0.5, 12, 0.5], 4),
      { type: "check", key: "flood", label: "Se inunda cuando entra el robot", base: false },
      range("amp", "Sube y baja sola", [0, 6, 0.25], 0),
      range("period", "Una subida y bajada", [2, 16, 0.1], 6, "segundos"),
      phase,
    ],
  }),
  fall: el("water", "agua", "Cascada", "Cae hasta el primer piso o hasta el agua. Empuja hacia abajo y no deja agarrarse de la pared. El estallido la cruza.", {
    anchor: "hang",
    size: [2, 3],
    fields: [range("w", "Ancho", [1, 10, 1], 2), range("on", "Cae durante", [0.3, 6, 0.1], 2, "segundos"), range("off", "Se corta durante (0 = nunca)", [0, 8, 0.1], 0, "segundos"), phase, valve("Interruptores que la cortan"), brew],
  }),
  raft: el("water", "agua", "Tabla que flota", "Se pisa, pero se hunde de a poco con b10s arriba. Al soltarla vuelve a flotar. Sube y baja con el agua que tiene abajo.", { anchor: "area", size: [4, 0.7], fields: [range("w", "Ancho", [2, 10, 1], 4)] }),
  wire: el("water", "agua", "Cable en el agua", "Da corriente al agua que toca. Avisa con chispas rosas antes de encenderse. Colgalo encima del agua.", { anchor: "hang", size: [1, 3], fields: [range("len", "Largo", [1, 40, 1], 3), ...pulse(1.2, 2.2)] }),

  // Avenida
  crossing: el("street", "calle", "Senda", "Franjas de luz que proyecta un semáforo. Se pisan mientras se ve al caminante; titilan antes de apagarse. Con varias, corré un poco el arranque de cada una y queda una onda verde. En la ciudad es una planta de holograma.", {
    anchor: "area",
    size: [6, 2],
    fields: [range("w", "Ancho", [2, 16, 1], 6), range("on", "Encendida", [0.6, 8, 0.1], 2, "segundos"), range("off", "Apagada (0 = nunca)", [0, 8, 0.1], 1.4, "segundos"), phase, { type: "select", key: "channel", label: "Le da corriente", options: [["0", "Nadie: anda sola"], ["1", "Circuito 1"], ["2", "Circuito 2"], ["3", "Circuito 3"], ["4", "Circuito 4"], ["5", "Circuito 5"], ["6", "Circuito 6"]], base: "0" }],
  }),
  awning: el("street", "calle", "Toldo", "Devuelve lo que le cae encima y lo tira para el lado en que baja la tela. Devuelve también el salto y el estallido.", { anchor: "area", size: [5, 2], fields: [range("w", "Ancho", [3, 10, 1], 5), flip] }),

  // Transporte
  train: el("rig", "aparejos", "Tren", "Pasa de largo y vuelve a empezar. Se viaja en el techo. En la avenida es un colectivo; en la ciudad, un carguero.", {
    anchor: "area",
    size: [8, 4],
    fields: [range("w", "Largo", [3, 40, 1], 14), range("amp", "Cuánto recorre", [8, 160, 1], 40), range("period", "Un viaje", [1.5, 16, 0.1], 6, "segundos"), phase, flip],
  }),
  hoist: el("rig", "aparejos", "Contrapeso", "Baja con b10s arriba y sube a su pareja. Sin pareja es una soga que cede y vuelve.", {
    anchor: "area",
    size: [5, 2],
    fields: [range("w", "Ancho", [2, 10, 1], 4), range("amp", "Cuánto baja", [1, 24, 1], 5), range("period", "Baja en", [0.4, 6, 0.1], 1.6, "segundos"), range("to", "La pareja, a tantas casillas (0 = sola)", [0, 60, 1], 8), { type: "select", key: "variant", label: "Aspecto", options: [["0", "Cabina"], ["1", "Soga de ropa"], ["2", "Tanque"], ["3", "Góndola"]], base: "0" }, flip],
  }),
  vane: el("rig", "aparejos", "Veleta", "Con una veleta en el nivel, el viento de costado cambia de lado a cada rato. Gira antes de que cambie.", { size: [2, 4], limit: 1, fields: [range("period", "Sopla para cada lado", [1.5, 12, 0.1], 3, "segundos")] }),
  chute: el("rig", "aparejos", "Tubo de correo", "Por una boca se entra y por la otra se sale disparado, con el salto y el estallido de vuelta. Se unen por el número.", {
    anchor: "float",
    size: [2, 2],
    fields: [
      { type: "select", key: "variant", label: "Es", options: [["0", "Entrada"], ["1", "Salida"]], base: "0" },
      { type: "select", key: "channel", label: "Número", options: Array.from({ length: 12 }, (_, i): [string, string] => [String(i + 1), String(i + 1)]), base: "1" },
      { type: "select", key: "dir", label: "La salida dispara", options: [["up", "Hacia arriba"], ["right", "A la derecha"], ["left", "A la izquierda"], ["down", "Hacia abajo"]], base: "up" },
    ],
  }),

  // Enemigos
  drone: el("foe", "enemigos", "Dron", "Vuela de un lado al otro, o de arriba abajo. Tocarlo te apaga.", { anchor: "float", size: [1.6, 1], fields: [axis, reach(4), cycle(4), phase] }),
  guard: el("foe", "enemigos", "Guardia", "Recorre su piso y da la vuelta en los bordes.", { size: [1.4, 1.5], fields: [reach(6, 30), cycle(6), phase] }),
  crawler: el("foe", "enemigos", "Trepador", "Da la vuelta entera al bloque que toca: piso, paredes y techo.", { size: [1.2, 1.1], fields: [range("period", "Una vuelta", [2, 30, 0.1], 8, "segundos"), phase, flip] }),
  press: el("foe", "enemigos", "Prensa", "Tiembla, cae de golpe y sube despacio. La casilla es donde descansa, arriba.", {
    anchor: "area",
    size: [3, 1.5],
    fields: [range("w", "Ancho", [2, 8, 1], 3), range("amp", "Hasta dónde baja", [2, 20, 1], 8), range("period", "Un ciclo", [1.2, 8, 0.1], 2.6, "segundos"), phase],
  }),
  debris: el("foe", "enemigos", "Carga que cae", "En la ciudad la suelta un cargador; en el bosque, una vaina que cuelga; en los escombros, un bloque flojo. Cae hasta el primer piso.", { anchor: "float", size: [1.8, 1.8], fields: [range("period", "Un ciclo", [1.4, 8, 0.1], 2.4, "segundos"), phase] }),
  tire: el("foe", "enemigos", "Rueda suelta", "Se suelta, rueda por la calle y baja los cordones a los saltos. Se rompe contra una pared o en un pozo. Avisa temblando.", {
    size: [1.4, 1.4],
    fields: [range("amp", "Hasta dónde llega", [4, 120, 1], 60), range("period", "Un ciclo", [2, 16, 0.1], 5, "segundos"), phase, flip],
  }),
  sentinel: el("foe", "enemigos", "Dormido", "Duerme en la oscuridad y no lastima. La luz de un salto o un estallido lo despierta y te corre unos segundos.", { size: [1.6, 1.6], fields: [reach(8, 30)] }),

  // Robot gigante: solo con "Quién persigue" en gigante
  fist: el("giant", "gigante", "Puñetazo", "El brazo del gigante se estira y pega acá cuando b10s se acerca. Avisa con polvo y una sombra.", { size: [4, 3], fields: [range("w", "Ancho", [2, 8, 1], 4), range("amp", "Arranca cuando b10s está a", [4, 20, 0.5], 9)] }),
  rise: el("giant", "gigante", "Acá trepa", "Zona donde el gigante sube detrás de b10s en vez de correr. La casilla es la esquina de abajo a la izquierda.", { size: [6, 6], fields: [range("w", "Ancho", [4, 60, 1], 14), range("h", "Alto", [6, 120, 1], 30)] }),
  abyss: el("giant", "gigante", "Acá se cae", "Al llegar a esta columna el gigante no puede seguir y se cae. Ponelo en el borde de un pozo.", { size: [2, 3], limit: 1 }),

  // Personajes
  d33: el("decor", "personajes", "D33", "Lo encontrás haciendo algo. Al verte se arrima, dice lo suyo y sigue viaje. Sin texto, solo saluda. En el bosque aparece si lo rescataste.", { anchor: "float", size: [1.7, 1.6], fields: [{ type: "select", key: "variant", label: "Está", options: [["0", "Volando"], ["1", "Sentado"], ["2", "Dormido"], ["3", "Contando"]], base: "0" }, ...speech("¡Una luz que camina!")] }),
  folk: el("decor", "personajes", "Robot que cuenta algo", "Sigue con lo suyo y habla cuando te acercás. No frena el juego. Al lado, la luz no se gasta.", {
    size: [1.8, 2.2],
    fields: [{ type: "select", key: "variant", label: "Quién", options: [["0", "Barrendero"], ["1", "Cartero"], ["2", "Jardinera"], ["3", "Guarda"], ["4", "Vigía"], ["5", "Músico"], ["6", "De la ciudad"], ["7", "Musgoso"], ["8", "Cuidador"]], base: "0" }, ...speech("Barro todos los días. El polvo vuelve todos los días."), flip],
  }),
  note: el("decor", "personajes", "Cartel para leer", "Se lee al pasar y queda anotado. Con la luz, quieto al lado, se vuelve a leer. Hay frases y finales que dependen de lo que encontraste.", { size: [1.5, 1.6], fields: [{ type: "text", key: "text", label: "Lo que dice", max: 200, long: true, base: "AVISO" }] }),
  cage: el("decor", "personajes", "D33 atrapado", "Se abre quedándose al lado casi un segundo. Si el derrumbe pasa antes, se pierde.", { size: [3.2, 5], limit: 1 }),

  laptop: el("decor", "personajes", "Laptop", "b10s la enciende con su luz y mira la bitácora: lo que falta en el nivel y todo lo que fue anotando.", { size: [1.7, 2] }),
  disc: el("decor", "personajes", "Memoria escondida", "Son diez en todo el juego. No alumbra: se escucha al acercarse. Va fuera del camino.", { anchor: "float", size: [1.2, 1.2], limit: 1, fields: [{ type: "select", key: "variant", label: "Cuál", options: Array.from({ length: 10 }, (_, i): [string, string] => [String(i), `Memoria ${i + 1}`]), base: "0" }] }),
  keepsake: el("decor", "personajes", "Rastro", "Algo de la gente de las memorias. Se enciende cuando b10s se acerca, y queda anotado en la bitácora.", { size: [2.6, 2.8], fields: [{ type: "select", key: "variant", label: "Cuál", options: [["0", "Radio"], ["1", "Piano"], ["2", "Robot roto"], ["3", "Osito tapado"], ["4", "Lata de estrellas"], ["5", "Balde"], ["6", "Guardapolvo"], ["7", "Mesa puesta"], ["8", "Cartel del 10"], ["9", "Abrigo amarillo"], ["10", "Valija"]], base: "0" }, flip] }),
  tape: el("decor", "personajes", "Cinta de música", "Brilla apenas. Al agarrarla se puede escuchar en la laptop y dejarla sonando mientras se juega. Va fuera del camino.", { anchor: "float", size: [1.9, 1.4], limit: 1, fields: [{ type: "select", key: "variant", label: "Cuál", options: TAPES.map((t, n): [string, string] => [String(n), t.name]), base: "0" }] }),

  // Cápsulas
  tube: el("decor", "capsulas", "Cápsula", "Tubo con líquido. Puede encenderse o romperse cuando te acercás. Con algo adentro, cuenta como vida.", {
    size: [3, 6],
    fields: [
      tint("spark"),
      range("w", "Ancho", [2, 6, 1], 3),
      range("h", "Alto", [3, 16, 1], 6),
      { type: "select", key: "mode", label: "Estado", options: [["lit", "Encendida"], ["wake", "Se enciende al acercarte"], ["breaks", "Se rompe al acercarte"], ["dark", "Apagada"], ["broken", "Ya estaba rota"]], base: "wake" },
      { type: "select", key: "inside", label: "Adentro", options: [["none", "Nada"], ["shadow", "Una sombra"], ["curled", "Una silueta encogida"], ["hand", "Una mano en el vidrio"], ["standing", "Una silueta de pie"]], base: "shadow" },
    ],
  }),

  // Vida
  grass: plant("Pasto", "Despierta con la luz. Cuenta como vida descubierta."),
  sprout: plant("Brote", "Despierta con la luz. Cuenta como vida descubierta."),
  flower: plant("Flor", "Tiene tres colores.", { fields: [{ type: "select", key: "variant", label: "Color", options: [["0", "Rojo"], ["1", "Ámbar"], ["2", "Celeste"]], base: "0" }] }),
  mushroom: plant("Hongo", "Al despertar da una luz celeste."),
  fern: plant("Helecho", "Despierta con la luz. Cuenta como vida descubierta."),
  vine: plant("Enredadera", "Cuelga de un techo.", { anchor: "hang", fields: [range("len", "Largo", [1, 4, 1], 1)] }),
  mouse: plant("Ratón", "Se escapa si te acercás."),
  snail: plant("Caracol", "Pasea despacio."),
  moth: plant("Polilla", "Revolotea en su lugar.", { anchor: "float" }),
  bell: plant("Campana", "Flor del bosque: cuelga su luz violeta.", { size: [1, 1.5] }),
  coral: plant("Coral", "Planta del bosque que brilla en las puntas.", { size: [1.2, 1.2] }),
  lure: plant("Señuelo", "Tallo del bosque con una gota de luz.", { size: [1, 2] }),
  tallgrass: el("decor", "vida", "Pasto alto", "Un matorral para caminar adentro. Se abre al pasar y nunca tapa la cabeza de b10s.", { size: [2, 1], fields: [range("w", "Ancho", [1, 24, 1], 5), range("h", "Alto", [0.5, 1, 0.25], 1)] }),
  branch: el("decor", "vida", "Rama", "Sale de una pared. Se puede pisar, pero aguanta menos de un segundo: cede y te deja caer. Después vuelve.", { anchor: "float", size: [2.5, 1.2], fields: [range("len", "Largo", [2, 5, 1], 3), { type: "select", key: "variant", label: "De dónde es", options: [["0", "Escombros"], ["1", "Bosque"], ["2", "Hierro de obra"]], base: "1" }, flip] }),
  sapling: el("decor", "vida", "Arbolito", "Se dobla al rozarlo y suelta hojas.", { size: [1.5, 3], fields: [range("len", "Alto", [2, 5, 1], 3), { type: "select", key: "variant", label: "De dónde es", options: [["0", "Escombros"], ["1", "Bosque"]], base: "1" }] }),
  birds: el("decor", "vida", "Pajaritos", "Se espantan cuando te acercás y vuelven cuando te vas.", { size: [2, 0.8], fields: [{ type: "select", key: "variant", label: "Cuántos", options: [["1", "Uno"], ["2", "Dos"], ["3", "Tres"], ["5", "Cinco"]], base: "3" }] }),
  cat: el("decor", "vida", "Gato", "Duerme hecho un ovillo. Si b10s se queda quieto, se acerca y se acuesta al lado; si lo apuran, se corre.", { size: [1.6, 1.2], fields: [{ type: "select", key: "variant", label: "Pelaje", options: [["0", "Gris"], ["1", "Naranja"], ["2", "Negro"]], base: "0" }] }),
  bat: el("decor", "vida", "Murciélago", "Duerme colgado. Un destello fuerte lo despierta: da unas vueltas y vuelve.", { anchor: "hang", size: [1, 1.2] }),
  frog: el("decor", "vida", "Rana", "Se queda quieta y late. Si la apuran, salta.", { size: [1.2, 0.8] }),
  butterfly: el("decor", "vida", "Mariposa", "Pasea por acá. Si b10s se queda quieto cerca, se le posa en la mano o en la cabeza.", { anchor: "float" }),
  litter: el("decor", "vida", "Hojas sueltas", "Vuelan cuando pasás corriendo. En la ciudad son virutas.", { size: [1.5, 0.6], fields: [range("w", "Ancho", [1, 16, 1], 4)] }),
  jelly: plant("Medusa", "Flota en el aire del bosque.", { anchor: "float", size: [1.2, 1.5] }),

  fish: plant("Pececito", "Nada en el agua donde lo pongas y se enciende con la luz.", { anchor: "float", size: [1.2, 0.8] }),

  // Vida artificial
  fiber: el("bot", "artificial", "Fibra óptica", "Pasto de la ciudad: se abre y se enciende al paso del robot."),
  port: el("bot", "artificial", "Conector", "Suelta chispas cuando le llega un pulso del piso."),
  gauge: el("bot", "artificial", "Reloj", "La aguja corre cuando hay alguien cerca.", { size: [1.2, 1.7] }),
  sweeper: el("bot", "artificial", "Barredor", "Limpia su piso. Si te acercás, frena y te mira; si lo apurás, se corre.", { size: [1.2, 1.2] }),
  mender: el("bot", "artificial", "Reparador", "Baja del techo a soldar y se esconde si te ve.", { anchor: "hang", size: [1, 2], fields: [range("len", "Cable", [1, 10, 1], 4)] }),
  lens: el("bot", "artificial", "Cámara", "Cuelga del techo y te sigue con la mirada.", { anchor: "hang", size: [1.2, 1.4] }),
  courier: el("bot", "artificial", "Mensajero", "Lleva una cápsula chiquita de un lado a otro.", { anchor: "float", size: [1.2, 2] }),
  collector: el("bot", "artificial", "Juntador", "Junta escombros y los guarda en su canasto. No le presta atención a nadie: si b10s se le cruza, lo limpia y sigue. Habla solo.", { size: [2.2, 2.6], fields: speech("Extraño a mi amada.|No sé qué significa eso.") }),
  operator: el("bot", "artificial", "Operadora", "Trabaja en su consola. Si b10s se acerca, lo ve por la pantalla y no avisa. Habla sola.", { size: [4, 3.4], fields: [...speech("El informe pide un motivo. Puse: extraño.|No sé qué significa eso."), flip] }),
  phantom: el("bot", "artificial", "Recuerdo", "Holograma de algo que ya no está.", { size: [3, 3.5], fields: [{ type: "select", key: "variant", label: "Qué muestra", options: [["0", "Un árbol"], ["1", "Peces"], ["2", "Un pájaro"], ["3", "Una flor"], ["4", "Mariposas"]], base: "0" }] }),

  // Decoración: escombros
  car: el("decor", "escombros", "Auto", looks, { size: [3.75, 1.75], fields: [flip] }),
  traffic: el("decor", "escombros", "Semáforo", "Todavía cambia de color y alumbra un poco.", { size: [1.2, 3.5], fields: [flip] }),
  sign: el("decor", "escombros", "Cartel", "Cartel de calle.", { size: [1.7, 2.25], fields: [flip] }),
  neon: el("decor", "escombros", "Neón", "Dice lo que quieras y alumbra.", { size: [4, 1.6], fields: [{ type: "text", key: "text", label: "Texto", max: 14, base: "KIOSCO" }, tint("rose"), blink("Titila", true)] }),
  hanging: el("decor", "escombros", "Lámpara", "Cuelga, se hamaca y alumbra.", { anchor: "hang", fields: [range("len", "Largo", [1, 16, 1], 3), blink("Titila", true)] }),
  tv: el("decor", "escombros", "Televisor", "Quedó prendido sin señal.", { size: [1.75, 1.9], fields: [flip] }),
  mailbox: el("decor", "escombros", "Buzón", looks, { size: [1.25, 1.6], fields: [flip] }),
  bench: el("decor", "escombros", "Banco", looks, { size: [2.6, 1.4], fields: [flip] }),
  barrel: el("decor", "escombros", "Tacho", looks, { size: [1.25, 1.5], fields: [flip] }),
  teddy: el("decor", "escombros", "Osito", "Alguien lo dejó acá.", { size: [1.1, 1.4], fields: [flip] }),
  rubble: el("decor", "escombros", "Escombros", looks, { size: [2.75, 1], fields: [flip] }),
  antenna: el("decor", "escombros", "Antena", "Titila una luz roja.", { size: [1.9, 2.6], fields: [flip] }),
  chain: el("decor", "escombros", "Cadena", "Cuelga de un techo.", { anchor: "hang", fields: [range("len", "Largo", [1, 16, 1], 4)] }),

  fallen: el("decor", "escombros", "Robot caído", "Del mismo molde que b10s. Si se acerca, el visor intenta prenderse.", { size: [3, 2.4], fields: [{ type: "select", key: "variant", label: "Cuál", options: [["0", "Sentado"], ["1", "Cabeza enterrada"], ["2", "Una mano"]], base: "0" }, flip] }),
  walker: el("decor", "escombros", "Máquina de guerra", "Enorme, vencida sobre sus patas.", { size: [8.2, 5.5], fields: [flip] }),
  digger: el("decor", "escombros", "Excavadora", looks, { size: [7.8, 4], fields: [flip] }),
  generator: el("decor", "escombros", "Generador", "La aguja todavía tiembla.", { size: [4.5, 2.7], fields: [flip] }),
  gears: el("decor", "escombros", "Engranajes", looks, { size: [4, 2.5], fields: [flip] }),
  vending: el("decor", "escombros", "Expendedora", "Con el vidrio rajado. A veces parpadea.", { size: [2.5, 3.7], fields: [flip] }),
  screens: el("decor", "escombros", "Monitores", "Una pila. Uno todavía recibe estática.", { size: [3.7, 3.5], fields: [flip] }),
  helmet: el("decor", "escombros", "Casco", "De un soldado. Le creció una flor.", { size: [1.4, 1.1], fields: [flip] }),
  billboard: el("decor", "escombros", "Cartelera", "Propaganda vieja, hecha jirones.", { size: [7, 5.4], fields: [{ type: "text", key: "text", label: "Texto", max: 28, base: "EL FUTURO ES HOY" }] }),
  brokenNeon: el("decor", "escombros", "Neón roto", "Cuelga torcido, con letras quemadas y chispas.", { anchor: "hang", size: [4.5, 3], fields: [{ type: "text", key: "text", label: "Texto", max: 12, base: "HOTEL" }, range("len", "Cadena", [1, 6, 1], 1), tint("rose")] }),

  pipe: el("decor", "escombros", "Caño roto", "Sale de una pared. Adentro todavía gotea.", { anchor: "float", size: [3, 2.2], fields: [flip] }),
  grating: el("decor", "escombros", "Reja vencida", "Una reja de desagüe que algo dobló.", { size: [3, 3.5], fields: [flip] }),
  rungs: el("decor", "escombros", "Escalera de pozo", "Le faltan escalones. Solo se ve.", { anchor: "hang", size: [1.4, 5], fields: [range("len", "Largo", [2, 16, 1], 5)] }),

  // Decoración: subterráneo
  wagon: el("decor", "subte", "Vagón", "Se salió de la vía y ahí quedó. Adentro todavía hay una luz.", { size: [14.5, 5.5], fields: [flip] }),
  turnstile: el("decor", "subte", "Molinetes", "Pasan de a uno. Hace mucho que no pasa ninguno.", { size: [5.7, 2.5], fields: [flip] }),
  booth: el("decor", "subte", "Boletería", "Cerrada. El vidrio no aguantó.", { size: [4.7, 4.5], fields: [flip] }),
  netmap: el("decor", "subte", "Plano de la red", "Usted está aquí. O estaba.", { size: [4.2, 4], fields: [flip] }),
  signal: el("decor", "subte", "Señal de vía", "Cambia de roja a verde para trenes que ya no frenan.", { size: [1.6, 5.2], fields: [flip] }),

  // Decoración: edificios
  desk: el("decor", "edificios", "Escritorio", "El monitor se prende si alguien se acerca.", { size: [5, 3.4], fields: [flip] }),
  files: el("decor", "edificios", "Ficheros", "Los vaciaron con apuro.", { size: [4, 4.2], fields: [flip] }),
  copier: el("decor", "edificios", "Fotocopiadora", "Si la despiertan, hace una pasada más.", { size: [3.7, 3.1], fields: [flip] }),
  cooler: el("decor", "edificios", "Dispensador de agua", "Una burbuja cada tanto.", { size: [1.6, 3.6], fields: [flip] }),
  lift: el("decor", "edificios", "Ascensor", "Las puertas abren al vacío. Los números siguen cambiando.", { size: [4.7, 5.2], fields: [flip] }),
  potplant: el("decor", "edificios", "Planta de oficina", "Se estiró buscando una ventana y se quedó sin color.", { size: [4, 5.2], fields: [flip] }),
  fluo: el("decor", "edificios", "Tubo de luz", "Cuelga torcido y alumbra de a ratos.", { anchor: "hang", size: [3.4, 1], fields: [range("len", "Largo", [1, 8, 1], 2)] }),

  // Decoración: techos
  watertank: el("decor", "techos", "Tanque de agua", "Se vació por un tablón. Todavía gotea.", { size: [5.7, 7.5], fields: [flip] }),
  dish: el("decor", "techos", "Antena parabólica", "Apunta a donde había cielo.", { size: [4, 4.1], fields: [flip] }),
  vent: el("decor", "techos", "Extractor", "Gira con cualquier viento.", { size: [2.1, 2.6] }),
  dovecote: el("decor", "techos", "Palomar", "Con las puertas abiertas.", { size: [4.2, 4.7], fields: [flip] }),
  chimney: el("decor", "techos", "Chimenea", looks, { size: [2.5, 4], fields: [flip] }),
  clothes: el("decor", "techos", "Ropa tendida", "Alguien la colgó antes de irse.", { size: [8, 3.4], fields: [range("w", "Ancho", [5, 14, 1], 8)] }),

  // Decoración: avenida
  tree: el("decor", "avenida", "Árbol de la calle", "Hace siglos que no hay sol. El seco murió de pie. El mutado llena sus vainas con la luz de b10s.", { size: [6, 7], fields: [{ type: "select", key: "variant", label: "Estado", options: [["0", "Seco"], ["1", "Mutado"]], base: "0" }, range("h", "Alto", [5, 10, 1], 7), flip] }),
  bus: el("decor", "avenida", "Colectivo", "El último recorrido quedó a mitad de camino: chapa podrida, tiros y un boquete.", { size: [9.5, 4], fields: [{ type: "select", key: "variant", label: "Estado", options: [["0", "Acribillado"], ["1", "Quemado"]], base: "0" }, flip] }),
  busstop: el("decor", "avenida", "Parada", "Lo que queda del refugio. El cartel promete uno cada diez minutos.", { size: [5, 3.7], fields: [flip] }),
  newsstand: el("decor", "avenida", "Puesto de diarios", "Lo reventaron para nada: adentro solo había noticias.", { size: [4.5, 4], fields: [flip] }),
  lamppost: el("decor", "avenida", "Farola", "Dos globos. Se prende cuando b10s pasa y queda prendida.", { size: [2.8, 5.6] }),
  phone: el("decor", "avenida", "Teléfono público", "Todavía tiene tono. Titila si alguien se acerca.", { size: [1.6, 3], fields: [flip] }),
  streetclock: el("decor", "avenida", "Reloj de calle", "Quedó clavado a la misma hora que todos los demás.", { size: [1.8, 5] }),

  // Decoración: ciudad aérea
  console: el("decor", "ciudad", "Consola", "Una terminal encendida.", { size: [2, 1.6], fields: [tint("spark"), flip] }),
  arm: el("decor", "ciudad", "Brazo", "Brazo de montaje que sigue trabajando.", { size: [2.5, 3.5], fields: [flip] }),
  reactor: el("decor", "ciudad", "Reactor", "Un núcleo que gira. Ocupa mucho lugar.", { size: [6, 6], fields: [tint("gold")] }),
  holo: el("decor", "ciudad", "Holograma", "Un ojo que mira. Solo mira.", { size: [3, 3], fields: [tint("rose")] }),
  cable: el("decor", "ciudad", "Cable suelto", "Cuelga de un techo y se hamaca si lo tocás.", { anchor: "hang", fields: [range("len", "Largo", [1, 10, 1], 3)] }),
  rack: el("decor", "ciudad", "Servidor", "Lleno de lucecitas.", { size: [1.5, 3] }),

  // Decoración: bosque
  glowtree: el("decor", "bosque", "Árbol de luz", "Enorme, con frutos que brillan.", { size: [6, 9], fields: [tint("spark"), range("h", "Alto", [5, 18, 1], 10), flip] }),
  tent: el("decor", "bosque", "Carpa", "Alguien durmió acá.", { size: [3.5, 2], fields: [flip] }),
  campfire: el("decor", "bosque", "Fogón", "Encendido o apagado hace mucho.", { size: [1.5, 1], fields: [blink("Encendido", false)] }),
  radio: el("decor", "bosque", "Radio", "Todavía busca una señal.", { size: [1.2, 1.4], fields: [flip] }),
  backpack: el("decor", "bosque", "Mochila", looks, { size: [1.2, 1.3], fields: [flip] }),
  mural: el("decor", "bosque", "Mural", "Dibujos sobre la piedra.", { size: [5, 3], fields: [{ type: "select", key: "variant", label: "Dibujo", options: [["0", "La fuga"], ["1", "El cielo tapado"], ["2", "La máquina"], ["3", "El sol"]], base: "0" }] }),
  machine: el("decor", "bosque", "Máquina del cielo", "La que nunca se terminó. Si el nivel tiene interruptores, cristales o piezas, hay que activarlos todos para repararla. Hasta entonces la salida no anda: conviene ponerla debajo.", { size: [15, 18] }),

  // Efectos
  glow: el("effect", "efectos", "Luz", "Una luz suelta. No abre hollín ni enciende cristales.", { anchor: "float", fields: [tint("gold"), range("r", "Radio", [1, 12, 0.5], 4), blink("Late", false)] }),
  sparks: el("effect", "efectos", "Chispazos", "Un cortocircuito cada tanto. No lastima."),
  drip: el("effect", "efectos", "Gotera", "Cae desde el techo hasta el primer piso.", { anchor: "hang" }),
  trickle: el("effect", "efectos", "Filtración", "Un hilo de agua que baja del techo hasta el primer piso. No empuja ni suena.", { anchor: "hang" }),
  steam: el("effect", "efectos", "Vapor", "Sube desde el piso."),
  embers: el("effect", "efectos", "Brasas", "Zona donde suben chispas de fuego.", { fields: [range("w", "Ancho", [2, 60, 1], 10), range("h", "Alto", [2, 40, 1], 8)] }),
  ash: el("effect", "efectos", "Ceniza", "Zona donde cae polvo.", { fields: [range("w", "Ancho", [2, 60, 1], 16), range("h", "Alto", [2, 40, 1], 10)] }),
  spores: el("effect", "efectos", "Esporas", "Zona con puntos de luz que flotan.", { fields: [tint("life"), range("w", "Ancho", [2, 60, 1], 16), range("h", "Alto", [2, 40, 1], 10)] }),
  blast: el("effect", "efectos", "Explosiones", "Estallan cada tanto a lo lejos. No lastiman.", { fields: [range("w", "Ancho", [2, 60, 1], 14), range("h", "Alto", [2, 40, 1], 10)] }),
} satisfies Record<string, ElementSpec>;

export type ThingKind = keyof typeof ELEMENTS;
export type KindOf<R extends Role> = { [K in ThingKind]: (typeof ELEMENTS)[K]["role"] extends R ? K : never }[ThingKind];

export const KINDS = Object.keys(ELEMENTS) as ThingKind[];
export const isKind = (k: unknown): k is ThingKind => typeof k === "string" && Object.hasOwn(ELEMENTS, k);
export const specOf = (k: ThingKind): ElementSpec => ELEMENTS[k];
export const isRole = <R extends Role>(k: ThingKind, role: R): k is KindOf<R> => ELEMENTS[k].role === role;

/** Los valores de fábrica de un elemento, según sus campos. */
export function defaultsOf(kind: ThingKind): ThingProps {
  const out: Record<string, unknown> = {};
  for (const f of specOf(kind).fields) out[f.key] = f.type === "select" && (f.key === "variant" || f.key === "channel") ? Number(f.base) : f.base;
  return out as ThingProps;
}

/** Lee los datos de un archivo: se queda con los campos que el elemento tiene y los acomoda a sus límites. */
export function readProps(kind: ThingKind, raw: Record<string, unknown>): ThingProps {
  const out: Record<string, unknown> = {};
  for (const f of specOf(kind).fields) {
    const v = raw[f.key];
    if (f.type === "range" && typeof v === "number" && Number.isFinite(v)) out[f.key] = Math.max(f.min, Math.min(f.max, v));
    else if (f.type === "check" && typeof v === "boolean") out[f.key] = v;
    else if (f.type === "text" && typeof v === "string") out[f.key] = v.slice(0, f.max);
    else if (f.type === "select" && f.options.some(([o]) => o === String(v))) out[f.key] = v;
  }
  return out as ThingProps;
}
