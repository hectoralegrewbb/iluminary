import { startGame } from "@/game/game";
import { exitTrial, readTrial } from "@/game/trial";
import { setupPwa } from "@/pwa";

setupPwa();
const canvas = document.getElementById("screen") as HTMLCanvasElement | null;
const trial = readTrial();
if (canvas) startGame(canvas, trial);
if (trial) window.addEventListener("keydown", (e) => {
  if (e.code === "KeyE") exitTrial();
});
