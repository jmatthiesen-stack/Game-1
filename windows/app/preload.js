// Bruecke zwischen Launcher-Seite und Hauptprozess: nur diese drei Funktionen sind erlaubt
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('launcher', {
  checkUpdate: () => ipcRenderer.send('check-update'),
  startGame: () => ipcRenderer.send('start-game'),
  onStatus: cb => ipcRenderer.on('status', (_e, data) => cb(data)),
});
