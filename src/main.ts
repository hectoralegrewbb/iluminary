import { startGame } from "@/game/game";
import { exitTrial, readTrial } from "@/game/trial";
import { applyTexts } from "@/game/texts/store";
import { setupPwa } from "@/pwa";

setupPwa();
applyTexts();
const canvas = document.getElementById("screen") as HTMLCanvasElement | null;
const trial = readTrial();
if (canvas) startGame(canvas, trial);
if (trial) window.addEventListener("keydown", (e) => {
  if (e.code === "KeyE") exitTrial();
});
// ?textos abre directo el editor de textos, y lo deja ofrecido en Opciones
if (!trial && new URLSearchParams(location.search).has("textos")) void import("@/texts/panel").then((m) => m.openTexts(null));
