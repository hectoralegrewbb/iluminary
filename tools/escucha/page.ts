import { ChipPlayer } from "@/audio/chipPlayer";
import { compileSong, type Song } from "@/audio/chipSong";
import { unlockEngine } from "@/audio/engine";
import { THEMES, type ThemeId } from "@/audio/themes";
import { PROPOSALS } from "@/audio/songs/proposals";
import { CANDIDATES } from "./candidates";

/** Página para escuchar y elegir los temas que faltan, y repasar los elegidos, con el mismo motor de sonido que el juego. */

type Row = { id: string; group: string; name: string; text: string; song: Song };
const now = (id: ThemeId, group: string): Row => ({ id: `hoy-${id}`, group, name: "El de hoy", text: "Lo que suena ahora en el juego, para comparar.", song: THEMES[id] });
/** Con qué se compara cada pieza que falta. */
const TODAY: [group: string, theme: ThemeId][] = [["Cierre de Escombros", "avenida"], ["Tráiler y tienda", "titulo"], ["Segunda parte de Naves", "ciudad"]];
const rows: Row[] = [
  ...TODAY.flatMap(([group, theme]) => [now(theme, group), ...CANDIDATES.filter((c) => c.group === group)]),
  ...PROPOSALS.map((p) => ({ ...p, group: `Ya en el juego: ${p.chapter}` })),
  { id: "apagon", group: "Ya en el juego: Memorias", name: "Apagón", text: "La última ventana. Un corazón, un reloj y una sirena lejos.", song: THEMES.apagon },
  { id: "vecinos", group: "Ya en el juego: Memorias", name: "Vecinos", text: "Las luces que vuelven, puerta por puerta. La melodía de Apagón, del otro lado.", song: THEMES.vecinos },
  { id: "bombeo", group: "Ya en el juego: Memorias", name: "Bombeo", text: "Ahora yo. Una bomba de mano, un caño largo y tres notas que gotean.", song: THEMES.bombeo },
  { id: "rutina", group: "Ya en el juego: Memorias", name: "Rutina", text: "Buen día. Tan prolija que da un poco de miedo.", song: THEMES.rutina },
  { id: "piedraLibre", group: "Ya en el juego: Memorias", name: "Piedra libre", text: "La vuelta de la nena, dicha despacio y desde lejos.", song: THEMES.piedraLibre },
  { id: "soloIda", group: "Ya en el juego: Memorias", name: "Solo ida", text: "El boleto. Un vals sobre rieles.", song: THEMES.soloIda },
  { id: "valija", group: "Ya en el juego: Memorias", name: "La valija", text: "Una canción de cuna para no apurarse.", song: THEMES.valija },
];

const LOOK_AHEAD = 0.35;
let player: ChipPlayer | null = null;
let timer = 0;
let on = "";
let meter: AnalyserNode | null = null;

function stop() {
  window.clearInterval(timer);
  player?.stop(0.4);
  player = null;
  on = "";
}
function play(r: Row) {
  const same = on === r.id;
  stop();
  if (!same) {
    const e = unlockEngine();
    if (!e) return;
    if (!meter) {
      meter = e.ctx.createAnalyser();
      meter.fftSize = 2048;
      e.music.connect(meter);
    }
    on = r.id;
    player = new ChipPlayer(e, r.song, compileSong(r.song, r.id), e.music, 2);
    player.start(e.ctx.currentTime + 0.15);
    const tick = () => player?.schedule(e.ctx.currentTime + LOOK_AHEAD);
    tick();
    timer = window.setInterval(tick, 80);
  }
  paint();
}

const list = document.getElementById("temas")!;
const groups = [...new Set(rows.map((r) => r.group))];
list.innerHTML = groups.map((g) => `<section><h2>${g}</h2>${rows.filter((r) => r.group === g).map((r) => `<button type="button" data-id="${r.id}" aria-pressed="false"><span class="dial" aria-hidden="true"></span><span class="txt"><strong>${r.name}</strong><span>${r.text}</span></span></button>`).join("")}</section>`).join("");
const buttons = [...list.querySelectorAll<HTMLButtonElement>("button")];
const paint = () => buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.id === on)));
buttons.forEach((b) => b.addEventListener("click", () => play(rows.find((r) => r.id === b.dataset.id)!)));
document.addEventListener("visibilitychange", () => {
  if (!document.hidden || !on) return;
  stop();
  paint();
});
// para medir volúmenes desde afuera
(window as unknown as Record<string, unknown>).escucha = { rows, play, rms: () => {
  if (!meter) return 0;
  const d = new Float32Array(meter.fftSize);
  meter.getFloatTimeDomainData(d);
  return Math.sqrt(d.reduce((s, v) => s + v * v, 0) / d.length);
} };
