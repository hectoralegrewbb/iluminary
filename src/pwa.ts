/** App instalable: registra el modo sin internet y guarda el pedido de instalación del navegador. */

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
