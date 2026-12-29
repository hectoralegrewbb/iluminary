/** App instalable: registra el modo sin internet, guarda el pedido de instalación y avisa si salió otra versión. */

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

let pending: InstallPrompt | null = null;

export function setupPwa() {
  const inFrame = window.self !== window.top;
  // la versión de prueba vive adentro de la otra: no instala su propio modo sin internet
  if (!import.meta.env.VITE_SAVE_KEY && "serviceWorker" in navigator && location.protocol === "https:" && !inFrame) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => undefined);
    });
  }
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    pending = e as InstallPrompt;
  });
  window.addEventListener("appinstalled", () => {
    pending = null;
  });
}

/** Cuándo se armó esta versión, para saber cuál se está jugando. */
declare const __BUILT__: string;
export const builtAt = typeof __BUILT__ === "undefined" ? "" : __BUILT__;

const TRIED = "iluminary-update";
/** Segundos entre una consulta y otra. */
const ASKS_EVERY = 60;
let asked = -Infinity;
const scriptIn = (html: string) => html.match(/assets\/index-[\w-]+\.js/)?.[0];

/**
 * El celular puede tener el juego abierto días enteros sin volver a pedir la página. Si salió otra versión,
 * recarga, pero solo si `idle` dice que no hay nada para perder.
 */
export async function takeUpdate(idle: () => boolean) {
  const mine = scriptIn(document.head.innerHTML);
  const now = performance.now() / 1000;
  if (!mine || window.self !== window.top || now - asked < ASKS_EVERY) return;
  asked = now;
  try {
    const next = scriptIn(await (await fetch("./index.html", { cache: "no-store" })).text());
    // una sola vez por versión: si el navegador insiste con la vieja, no queda recargando
    if (!next || next === mine || sessionStorage.getItem(TRIED) === next || !idle()) return;
    sessionStorage.setItem(TRIED, next);
    location.reload();
  } catch {
    // sin internet se juega con la que hay
  }
}

/** Hay un pedido de instalación disponible (Chrome en Android o PC). */
export function canInstall() {
  return pending !== null;
}

export async function installApp() {
  if (!pending) return;
  const p = pending;
  pending = null;
  await p.prompt();
  await p.userChoice.catch(() => undefined);
}
