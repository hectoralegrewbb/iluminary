import type { LevelDoc } from "@/game/levelDoc";
import type { Feet } from "@/game/levelTypes";

/** Pide a un proceso aparte que juegue el nivel, así el editor no se traba mientras busca. */

export type LegResult = {
  label: string;
  /** Dificultad del 1 al 6, o null si no encontró cómo llegar. */
  mark: string | null;
  seconds: number;
  /** Segundos más largos sin pisar suelo firme. */
  reach: number;
  /** Recorrido en píxeles; si no llega, la recta entre los dos puntos. */
  path: Feet[];
};

export type CheckMessage = { type: "leg"; leg: LegResult } | { type: "done" };

export function createChecker() {
  let worker: Worker | null = null;

  function stop() {
    worker?.terminate();
    worker = null;
  }

  return {
    stop,
    running: () => worker !== null,
    run(doc: LevelDoc, onLeg: (leg: LegResult) => void, onDone: (error?: string) => void) {
      stop();
      const w = new Worker(new URL("./checkWorker.ts", import.meta.url), { type: "module" });
      worker = w;
      w.onmessage = (e: MessageEvent<CheckMessage>) => {
        if (e.data.type === "leg") onLeg(e.data.leg);
        else {
          stop();
          onDone();
        }
      };
      w.onerror = () => {
        stop();
        onDone("No se pudo comprobar el nivel en este navegador.");
      };
      w.postMessage(doc);
    },
  };
}
