import { startGame } from "@/game/game";

const canvas = document.getElementById("screen") as HTMLCanvasElement | null;
if (canvas) startGame(canvas);
