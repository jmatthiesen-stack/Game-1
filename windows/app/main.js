// Windows-Hülle für "Story Teil 1: Aufwachen"
// Beim Start wird die aktuelle Spielversion von GitHub geholt und lokal gespeichert.
// Ist GitHub nicht erreichbar, startet die zuletzt gespeicherte oder die mitgelieferte Version.
const { app, BrowserWindow, Menu, net } = require('electron');
const fs = require('fs');
const path = require('path');

const REMOTE = 'https://raw.githubusercontent.com/jmatthiesen-stack/Game-1/main/index.html';
const cachePath = () => path.join(app.getPath('userData'), 'game', 'index.html');

// WebXR/OpenXR für PC-VR (SteamVR) aktivieren
app.commandLine.appendSwitch('enable-features', 'WebXR,OpenXR');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

async function updateGame() {
  try {
    const res = await net.fetch(REMOTE, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) return;
    const buf = Buffer.from(await res.arrayBuffer());
    // Plausibilitätsprüfung: nur ganze Spieldatei übernehmen
    if (buf.length < 1000000 || !buf.includes('STORY TEIL 1')) return;
    fs.mkdirSync(path.dirname(cachePath()), { recursive: true });
    const tmp = cachePath() + '.tmp';
    fs.writeFileSync(tmp, buf);
    fs.renameSync(tmp, cachePath());
  } catch (e) {
    // offline: vorhandene Version verwenden
  }
}

function gameFile() {
  return fs.existsSync(cachePath()) ? cachePath() : path.join(__dirname, 'index.html');
}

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
  win.loadFile(gameFile());
}

app.whenReady().then(async () => {
  // Update höchstens 6 Sekunden abwarten, dann mit dem Vorhandenen starten
  await Promise.race([updateGame(), new Promise(r => setTimeout(r, 6000))]);
  createWindow();
});
app.on('window-all-closed', () => app.quit());
