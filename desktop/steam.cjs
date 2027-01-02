const path = require("node:path");

/**
 * Steam. Hace falta el App ID en steam.json y la carpeta `redistributable_bin` del SDK de Steamworks en
 * desktop/steamworks_sdk/. Sin eso, o con Steam cerrado, el juego anda igual y los logros quedan en la partida:
 * se avisan todos juntos la próxima vez que se abra con Steam.
 */
function connectSteam({ appId, root, packaged }) {
  const nothing = { on: false, restart: false, unlock() {}, language: () => null, close() {} };
  if (!appId) return nothing;
  try {
    const { SteamworksSDK } = require("steamworks-ffi-node");
    const steam = SteamworksSDK.getInstance();
    steam.setSdkPath(path.join(root, "steamworks_sdk"));
    // abierto desde el .exe: Steam lo vuelve a abrir como corresponde
    if (packaged && steam.restartAppIfNecessary(appId)) return { ...nothing, restart: true };
    if (!steam.init({ appId })) return nothing;
    const timer = setInterval(() => steam.runCallbacks(), 200);
    const told = new Set();
    return {
      on: true,
      restart: false,
      async unlock(id) {
        if (typeof id !== "string" || told.has(id)) return;
        told.add(id);
        if (!(await steam.achievements.unlockAchievement(id))) told.delete(id);
      },
      /** El idioma elegido para el juego en Steam: "english", "brazilian", "schinese"... */
      language() {
        try {
          return steam.apps.getCurrentGameLanguage() || null;
        } catch {
          return null;
        }
      },
      close() {
        clearInterval(timer);
        steam.shutdown();
      },
    };
  } catch (e) {
    console.error("Sin Steam:", e.message);
    return nothing;
  }
}

module.exports = { connectSteam };
