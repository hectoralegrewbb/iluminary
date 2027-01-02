/**
 * Dónde corre el juego. El resto del código habla con esto y no sabe si está en la web, en Steam o en un
 * teléfono: guardar, avisar un logro, la pantalla completa y salir. Para sumar una plataforma alcanza con otro `Platform`.
 */

export type Storage = { get: (key: string) => string | null; set: (key: string, value: string) => void; remove: (key: string) => void };
export type Platform = {
  storage: Storage;
  /** Avisa que se ganó un logro. Repetirlo no hace nada. */
  unlock: (id: string) => void;
  /** El idioma que eligió el jugador en la tienda (Steam: "english", "brazilian"...). */
  language?: () => string | null;
  /** Solo donde hay una ventana propia: en la web y en el teléfono eso lo maneja el sistema. */
  window?: { isFull: () => boolean; toggleFull: () => void; quit: () => void };
};

/** Lo que deja a la vista la versión de escritorio (desktop/preload.cjs). */
type Bridge = { data: Record<string, string>; write: (key: string, value: string | null) => void; unlock: (id: string) => void; language?: string | null; isFull: () => boolean; toggleFull: () => void; quit: () => void };
declare global {
  interface Window {
    iluminaryDesktop?: Bridge;
  }
}

const web: Platform = {
  storage: {
    get: (key) => localStorage.getItem(key),
    set: (key, value) => localStorage.setItem(key, value),
    remove: (key) => localStorage.removeItem(key),
  },
  unlock: () => {},
};

/** En escritorio la partida va a un archivo: es lo que Steam Cloud sabe copiar. */
function desktop(bridge: Bridge): Platform {
  const data = new Map(Object.entries(bridge.data));
  return {
    storage: {
      get: (key) => data.get(key) ?? null,
      set(key, value) {
        data.set(key, value);
        bridge.write(key, value);
      },
      remove(key) {
        data.delete(key);
        bridge.write(key, null);
      },
    },
    unlock: bridge.unlock,
    language: () => bridge.language ?? null,
    window: { isFull: bridge.isFull, toggleFull: bridge.toggleFull, quit: bridge.quit },
  };
}

const bridge = typeof window === "undefined" ? undefined : window.iluminaryDesktop;
export const platform: Platform = bridge ? desktop(bridge) : web;
export const { storage } = platform;
