import type { Song } from "@/audio/chipSong";
import { emptyAvenue, lastTrain, nightGlass, question, sleepingCity, slowSun, upward } from "@/audio/tapes/classics";
import { coldSky, coldSkyAsleep } from "@/audio/tapes/coldSky";
import { brokenBox, requiem } from "@/audio/tapes/falls";
import { fireflies, firefliesUp } from "@/audio/tapes/fireflies";
import { FIRST } from "@/audio/tapes/firstTrip";
import { orbit, orbitAsleep } from "@/audio/tapes/orbit";
import { alarm, noFloor } from "@/audio/tapes/runs";
import { below, belowMelted, current, rising, rusty, rustyMelted } from "@/audio/tapes/sewer";
import { sleepless, sleeplessUp } from "@/audio/tapes/sleepless";

/**
 * Las cintas que b10s encuentra: la música que no quedó en ningún nivel. Para sumar una alcanza con
 * agregarla al final de esta lista y ponerle lugar en logbook/places.ts. El orden no se cambia: la
 * partida guarda el número de cada una.
 */

export type Side = { name: string; song: Song };
export type Tape = { name: string; /** Lo que b10s anota. */ text: string; sides: Side[] };

const side = (name: string, song: Song): Side => ({ name, song });

export const TAPES: Tape[] = [
  { name: "Antes de despertar", text: "Alguien grabó la ciudad cuando todavía dormía.", sides: [side("Ciudad dormida", sleepingCity), side("La pregunta", question)] },
  { name: "Calle y túnel", text: "De un lado hay viento. Del otro, un tren que no llega.", sides: [side("Avenida vacía", emptyAvenue), side("Último tren", lastTrain)] },
  { name: "Vidrio y aire", text: "Suena como cuando algo crece y no hace ruido.", sides: [side("Vidrio de noche", nightGlass), side("Hacia arriba", upward)] },
  { name: "Primer viaje", text: "Cayó de arriba. Todavía no sé qué hay arriba.", sides: [side("Ciudad fría", FIRST.ciudad), side("Canción de cuna", FIRST.capsulas)] },
  { name: "Órbita", text: "Da vueltas. Yo también, un poco.", sides: [side("Órbita", orbit), side("Órbita dormida", orbitAsleep)] },
  { name: "Cielo frío", text: "Es linda y no hay nadie. Las dos cosas a la vez.", sides: [side("Cielo frío", coldSky), side("Cielo dormido", coldSkyAsleep)] },
  { name: "Dos huidas", text: "La escuché quieto y se me movieron los pies igual.", sides: [side("Alarma", alarm), side("Sin piso", noFloor)] },
  { name: "Fuga y refugio", text: "Un lado corre. El otro ya llegó.", sides: [side("La primera fuga", FIRST.escape), side("Madera y agua", FIRST.bosque)] },
  { name: "Otras caídas", text: "Se cae distinto cada vez. Se aterriza parecido.", sides: [side("Réquiem", requiem), side("Cajita rota", brokenBox)] },
  { name: "Luciérnagas", text: "Vinieron todas a escuchar. No aplaudieron, pero brillaron.", sides: [side("Luciérnagas", fireflies), side("Luciérnagas en marcha", firefliesUp)] },
  { name: "El que no duerme", text: "Alguien canta entre los árboles. No es para mí.", sides: [side("El que no duerme", sleepless), side("El que camina", sleeplessUp)] },
  { name: "Sol lento", text: "El lado B está en blanco. Me quedé escuchándolo igual.", sides: [side("Sol lento", slowSun)] },
  { name: "Algo vive abajo", text: "Caños que se contestan. Me quedé esperando mi turno.", sides: [side("Algo vive abajo", below), side("Derretida", belowMelted)] },
  { name: "Óxido", text: "Pesa. La caja, digo. Bueno, la canción también.", sides: [side("Óxido", rusty), side("Óxido líquido", rustyMelted)] },
  { name: "Dos crecidas", text: "De un lado corre el agua. Del otro, yo.", sides: [side("Corriente", current), side("Sube y sube", rising)] },
];

/** Una canción de una cinta: `cinta3b` es el lado B de la cuarta. */
export type TapeSong = `cinta${number}${"a" | "b"}`;
export const tapeSong = (tape: number, face: number): TapeSong => `cinta${tape}${face ? "b" : "a"}`;

/** De qué cinta es una canción. */
export const tapeOf = (id: TapeSong) => Number(/\d+/.exec(id)![0]);

export function sideOf(id: string): Side | null {
  const match = /^cinta(\d+)([ab])$/.exec(id);
  return match ? (TAPES[Number(match[1])]?.sides[match[2] === "b" ? 1 : 0] ?? null) : null;
}
