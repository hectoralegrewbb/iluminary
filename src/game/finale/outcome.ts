/** Los cuatro finales. Dependen de dos cosas: si rescató a D33 y si juntó todas las luciérnagas. */

export type Ending = "gift" | "shared" | "alone" | "fallen";

type Rule = { freed: boolean; all: boolean; ending: Ending };

/** Para cambiar qué final toca en cada caso alcanza con tocar esta tabla. */
const RULES: Rule[] = [
  { freed: true, all: true, ending: "gift" },
  { freed: true, all: false, ending: "shared" },
  { freed: false, all: true, ending: "alone" },
  { freed: false, all: false, ending: "fallen" },
];

export const ENDINGS: Record<Ending, { name: string; line: string }> = {
  gift: { name: "La última luz", line: "D33 contó un amanecer. Uno solo. El que faltaba." },
  shared: { name: "Mitad y mitad", line: "Ninguno de los dos tuvo que darlo todo." },
  alone: { name: "Luz propia", line: "b10s dio la última que le quedaba. Alcanzó para todos." },
  fallen: { name: "Nadie se apaga solo", line: "Se apagaron los dos. El cielo, no." },
};

export const ENDING_COUNT = RULES.length;
export const isEnding = (v: unknown): v is Ending => typeof v === "string" && Object.hasOwn(ENDINGS, v);
export const endingFor = (freed: boolean, all: boolean): Ending => RULES.find((r) => r.freed === freed && r.all === all)!.ending;
