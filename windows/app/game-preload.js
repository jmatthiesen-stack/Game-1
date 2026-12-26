// Bruecke fuer das Spielfenster: nur "Beenden" ist erlaubt (das Spiel kann das Fenster sonst nicht schliessen)
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('stzElectron', {
  quit: () => ipcRenderer.send('quit-game'),
});
