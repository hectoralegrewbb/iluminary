import { startGame } from "@/game/game";
import { setupPwa } from "@/pwa";

setupPwa();
const canvas = document.getElementById("screen") as HTMLCanvasElement | null;
if (canvas) startGame(canvas);
