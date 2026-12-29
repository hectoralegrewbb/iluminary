import { WORDS } from "@/game/texts/words";

/** Los carteles de consejo: los de los faroles, los del comienzo del nivel y los avisos sueltos. */

/** Segundos de más, y por letra: uno corto se va enseguida y uno largo se llega a leer. */
const BASE = 1.9;
const PER_LETTER = 0.032;
/** Lo que titila al irse. */
const FADE = 0.35;

/** El texto con los nombres de los controles que se están usando. */
export const hintWords = (text: string, touch: boolean) =>
  text.replace("{luz}", touch ? WORDS.play.lightButton : "X").replace("{salto}", touch ? WORDS.play.jumpButton : "Z").replace("{abajo}", "abajo").replace("{arriba}", "arriba");

export const hintTime = (text: string) => (text ? BASE + text.length * PER_LETTER : 0);
export const hintAlpha = (left: number) => Math.min(1, left / FADE);
