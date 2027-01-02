import { startGame } from "@/game/game";
import { exitTrial, readTrial } from "@/game/trial";
import { applyTexts } from "@/game/texts/store";
import { startLanguage, useLanguage } from "@/game/texts/language";
import { setupPwa } from "@/pwa";

setupPwa();
applyTexts();
const screen = document.getElementById("screen");
const trial = readTrial();
const editsTexts = !trial && new URLSearchParams(location.search).has("textos");
// las pruebas del editor de niveles y el de textos van en español, el idioma que corrigen
void (trial || editsTexts ? Promise.resolve() : useLanguage(startLanguage())).finally(() => screen && startGame(screen, trial));
if (trial) window.addEventListener("keydown", (e) => {
  if (e.code === "KeyE") exitTrial();
});
// ?textos abre directo el editor de textos, y lo deja ofrecido en Opciones
if (editsTexts) void import("@/texts/panel").then((m) => m.openTexts(null));
