const { contextBridge, ipcRenderer } = require("electron");

/** Lo único que la página ve de la computadora. Del otro lado: src/platform/index.ts. */
contextBridge.exposeInMainWorld("iluminaryDesktop", {
  data: ipcRenderer.sendSync("save:all"),
  write: (key, value) => ipcRenderer.send("save:write", key, value),
  unlock: (id) => ipcRenderer.send("steam:unlock", id),
  language: ipcRenderer.sendSync("steam:language"),
  isFull: () => ipcRenderer.sendSync("window:full"),
  toggleFull: () => ipcRenderer.send("window:toggleFull"),
  quit: () => ipcRenderer.send("window:quit"),
});
