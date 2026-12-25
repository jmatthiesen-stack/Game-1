// Windows-Hülle für "Story Teil 1: Aufwachen"
const { app, BrowserWindow, Menu } = require('electron');
const path = require('path');

// WebXR/OpenXR für PC-VR (SteamVR) aktivieren
app.commandLine.appendSwitch('enable-features', 'WebXR,OpenXR');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

function createWindow() {
  Menu.setApplicationMenu(null);
  const win = new BrowserWindow({
    width: 1280, height: 720, title: 'Story Teil 1: Aufwachen',
    backgroundColor: '#000000', show: false,
    webPreferences: { contextIsolation: true, sandbox: true, backgroundThrottling: false }
  });
  win.once('ready-to-show', () => win.show());
  // Keine Navigation nach außen erlauben
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.loadFile(path.join(__dirname, 'index.html'));
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
