/**
 * Dónde corre el juego. El resto del código habla con esto y no sabe si está en la web, en Steam o en un
 * teléfono: guardar, avisar un logro y abrir la tienda. Para sumar una plataforma alcanza con otro `Platform`.
 */

export type Storage = { get: (key: string) => string | null; set: (key: string, value: string) => void; remove: (key: string) => void };
export type Platform = {
  storage: Storage;
  /** Avisa que se ganó un logro. Repetirlo no hace nada. */
  unlock: (id: string) => void;
  /** La plataforma muestra su propio cartel, así que el juego no pone el suyo. */
  showsUnlocks: boolean;
};

/** Lo que deja a la vista la versión de escritorio (desktop/preload.cjs). */
type Bridge = { data: Record<string, string>; write: (key: string, value: string | null) => void; unlock: (id: string) => void; steam: boolean };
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
  showsUnlocks: false,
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
    showsUnlocks: bridge.steam,
  };
}

const bridge = typeof window === "undefined" ? undefined : window.iluminaryDesktop;
export const platform: Platform = bridge ? desktop(bridge) : web;
export const { storage } = platform;
