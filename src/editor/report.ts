import { createChecker, type LegResult } from "@/editor/check";
import { button, byId, el } from "@/editor/dom";
import type { Viewport } from "@/editor/viewport";
import { docProblems, type LevelDoc } from "@/game/levelDoc";
import { TILE } from "@/game/levelTypes";

/** Resultado de Comprobar: qué tramos se alcanzan y por dónde. */

const LONG_FLIGHT = 3.5;
const HOW: Record<string, string> = { "1": "con margen de sobra", "2": "con margen", "3": "justo", "4": "bastante justo", "5": "muy justo", "6": "al límite" };

export function createReport(view: Viewport) {
  const root = byId("report");
  const checker = createChecker();
  let legs: LegResult[] = [];

  function row(leg: LegResult) {
    const mid = leg.path[Math.floor(leg.path.length / 2)];
    const text = leg.mark ? `${leg.label}: ${HOW[leg.mark]}, ${leg.seconds.toFixed(1)} s` : `${leg.label}: no encontré cómo llegar`;
    const b = button(text, () => view.centerOn({ x: mid.x / TILE, y: mid.y / TILE }), { class: leg.mark ? "ok" : "bad" });
    if (leg.mark && leg.reach > LONG_FLIGHT) b.append(el("small", { class: "warn", text: `${leg.reach.toFixed(1)} s seguidos sin pisar piso firme: probalo a mano` }));
    return el("li", {}, b);
  }

  function render(state: string) {
    root.hidden = false;
    view.overlay.legs = legs;
    root.replaceChildren(
      el("header", {}, el("span", { text: state }), button(checker.running() ? "Cancelar" : "Cerrar", close)),
      el("ul", {}, ...legs.map(row)),
      el("small", { text: "Dice si existe un camino, no si es cómodo. Eso se siente jugándolo." }),
    );
  }

  function close() {
    checker.stop();
    legs = [];
    view.overlay.legs = [];
    root.hidden = true;
  }

  return {
    close,
    run(doc: LevelDoc) {
      legs = [];
      const missing = docProblems(doc);
      if (missing.length) {
        render(missing.join(" "));
        return;
      }
      checker.run(
        doc,
        (leg) => {
          legs = [...legs, leg];
          render("Jugando el nivel…");
        },
        (error) => {
          const bad = legs.filter((l) => !l.mark).length;
          render(error ?? (bad ? `${bad} ${bad === 1 ? "punto" : "puntos"} sin alcanzar` : "Se puede terminar"));
        },
      );
      render("Jugando el nivel…");
    },
  };
}
