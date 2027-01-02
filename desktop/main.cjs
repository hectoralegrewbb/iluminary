const { app, BrowserWindow, ipcMain, net, protocol, session } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { createSaves } = require("./saves.cjs");
const { connectSteam } = require("./steam.cjs");
const { appId } = require("./steam.json");

/** Iluminary en una ventana, sin internet. El juego es el mismo de la web, compilado en `app/`. */

const HOME = "app://iluminary/index.html";
const GAME = path.join(__dirname, "app");
const POLICY = "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; worker-src 'self' blob:; object-src 'none'; base-uri 'none'";

app.setName("Iluminary");
// la carpeta se puede cambiar para probar sin tocar la partida de verdad
app.setPath("userData", process.env.ILUMINARY_DATA || path.join(app.getPath("appData"), "Iluminary"));
// el botón de un joystick no cuenta como gesto: sin esto, quien juega con uno no escucha nada
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");
protocol.registerSchemesAsPrivileged([{ scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

if (!app.requestSingleInstanceLock()) app.quit();
else start();

function start() {
  const root = app.isPackaged ? path.join(process.resourcesPath, "app.asar.unpacked") : __dirname;
  const steam = connectSteam({ appId, root, packaged: app.isPackaged });
  if (steam.restart) return app.quit();

  const saves = createSaves(path.join(app.getPath("userData"), "partida"));
  const screen = createScreenMemory(path.join(app.getPath("userData"), "ventana.json"));
  let win = null;

  ipcMain.on("save:all", (e) => (e.returnValue = saves.all()));
  ipcMain.on("save:write", (_, key, value) => saves.write(key, value));
  ipcMain.on("steam:unlock", (_, id) => steam.unlock(id));
  ipcMain.on("steam:language", (e) => (e.returnValue = steam.language()));
  ipcMain.on("window:full", (e) => (e.returnValue = win?.isFullScreen() ?? false));
  ipcMain.on("window:toggleFull", toggleFull);
  ipcMain.on("window:quit", () => app.quit());

  function toggleFull() {
    if (!win) return;
    const full = !win.isFullScreen();
    win.setFullScreen(full);
    screen.store(full);
  }

  app.on("second-instance", () => {
    if (win?.isMinimized()) win.restore();
    win?.focus();
  });
  app.on("window-all-closed", () => app.quit());
  app.on("will-quit", () => steam.close());

  app.whenReady().then(() => {
    protocol.handle("app", serve);
    session.defaultSession.setPermissionRequestHandler((_, what, reply) => reply(what === "clipboard-sanitized-write"));
    win = new BrowserWindow({
      width: 1280, height: 720, minWidth: 640, minHeight: 360, fullscreen: screen.full, show: false,
      title: "Iluminary", backgroundColor: "#05040a", autoHideMenuBar: true,
      // la prueba de un nivel del editor corre en un marco adentro de la página
      webPreferences: { preload: path.join(__dirname, "preload.cjs"), nodeIntegrationInSubFrames: true },
    });
    win.removeMenu();
    win.once("ready-to-show", () => win.show());
    win.on("closed", () => (win = null));
    win.webContents.on("before-input-event", (e, k) => {
      if (k.type !== "keyDown" || !(k.key === "F11" || (k.key === "Enter" && k.alt))) return;
      e.preventDefault();
      if (!k.isAutoRepeat) toggleFull();
    });
    // nada sale del juego
    win.webContents.on("will-navigate", (e) => {
      if (!e.url.startsWith("app://iluminary/")) e.preventDefault();
    });
    win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    win.loadURL(HOME);
  });
}

async function serve(request) {
  const { pathname } = new URL(request.url);
  const file = path.join(GAME, decodeURIComponent(pathname));
  if (!file.startsWith(GAME + path.sep)) return new Response("", { status: 404 });
  try {
    const found = await net.fetch(pathToFileURL(file).toString());
    const headers = new Headers(found.headers);
    headers.set("Content-Security-Policy", POLICY);
    return new Response(found.body, { status: found.status, headers });
  } catch {
    return new Response("", { status: 404 });
  }
}

/** Pantalla completa o ventana es de cada computadora: no viaja con la partida. */
function createScreenMemory(file) {
  let full = true;
  try {
    full = JSON.parse(fs.readFileSync(file, "utf8")).full !== false;
  } catch {
    /* la primera vez */
  }
  return {
    full,
    store(now) {
      try {
        fs.writeFileSync(file, JSON.stringify({ full: now }));
      } catch {
        /* se pierde la preferencia, nada más */
      }
    },
  };
}
