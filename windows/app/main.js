// Windows-Launcher fuer "Story Teil 1: Aufwachen"
// Startfenster: prueft beim Start auf ein Update (GitHub), zeigt den Status und startet das Spiel.
// Ist GitHub nicht erreichbar, bleibt die zuletzt gespeicherte oder die mitgelieferte Version.
const { app, BrowserWindow, Menu, net, ipcMain } = require('electron');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const REMOTE = 'https://raw.githubusercontent.com/jmatthiesen-stack/Game-1/main/index.html';
const cachePath = () => path.join(app.getPath('userData'), 'game', 'index.html');
const bundledPath = () => path.join(__dirname, 'index.html');

// WebXR/OpenXR fuer PC-VR (SteamVR) aktivieren
app.commandLine.appendSwitch('enable-features', 'WebXR,OpenXR');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

let launcher = null;
let game = null;
let busy = false;

const sha = buf => crypto.createHash('sha256').update(buf).digest('hex');
// Vorrang: gespeicherte (aktualisierte) Version, sonst die mitgelieferte
const localFile = () => (fs.existsSync(cachePath()) ? cachePath() : fs.existsSync(bundledPath()) ? bundledPath() : null);
const localHash = () => { const f = localFile(); return f ? sha(fs.readFileSync(f)) : null; };

function setStatus(msg, kind, isBusy, canPlay) {
  if (process.env.LAUNCHER_LOG) console.log('[launcher]', msg, kind);
  if (launcher && !launcher.isDestroyed()) launcher.webContents.send('status', { msg, kind, busy: isBusy, canPlay });
}

// Prueft GitHub und laedt ein neues Update. Gibt zurueck, ob gespielt werden kann.
async function checkUpdate(report) {
  let buf;
  try {
    const res = await net.fetch(REMOTE, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    buf = Buffer.from(await res.arrayBuffer());
    // Plausibilitaet: nur die ganze Spieldatei uebernehmen
    if (buf.length < 1000000 || !buf.includes('STORY TEIL 1')) throw new Error('Datei unvollstaendig');
  } catch (e) {
    if (localFile()) return { ok: true, msg: 'Kein Update erreichbar. Gespeicherte Version wird genutzt.', kind: 'warn' };
    return { ok: false, msg: 'Keine Verbindung und keine Spieldatei vorhanden. Bitte Internet verbinden.', kind: 'err' };
  }
  if (sha(buf) === localHash()) return { ok: true, msg: 'Spiel ist aktuell.', kind: 'ok' };
  report('Update wird geladen …', 'busy');
  try {
    fs.mkdirSync(path.dirname(cachePath()), { recursive: true });
    const tmp = cachePath() + '.tmp';
    fs.writeFileSync(tmp, buf);
    fs.renameSync(tmp, cachePath());
  } catch (e) {
    return { ok: !!localFile(), msg: 'Update konnte nicht gespeichert werden.', kind: 'err' };
  }
  return { ok: true, msg: 'Update installiert. Bereit zum Spielen.', kind: 'ok' };
}

async function runCheck() {
  if (busy) return;
  busy = true;
  setStatus('Suche nach Update …', 'busy', true, false);
  const r = await checkUpdate((msg, kind) => setStatus(msg, kind, true, false));
  busy = false;
  setStatus(r.msg, r.kind, false, r.ok);
}

function startGame() {
  const file = localFile();
  if (!file || game) return;
  game = new BrowserWindow({
    width: 1280, height: 720, title: 'Story Teil 1: Aufwachen',
    backgroundColor: '#000000', show: false,
    webPreferences: { preload: path.join(__dirname, 'game-preload.js'), contextIsolation: true, sandbox: true, backgroundThrottling: false }
  });
  game.once('ready-to-show', () => game.show());
  game.webContents.on('will-navigate', e => e.preventDefault());
  game.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  game.on('closed', () => { game = null; });
  game.loadFile(file);
  // Erst das Spielfenster oeffnen, dann den Launcher schliessen (sonst beendet sich die App)
  if (launcher && !launcher.isDestroyed()) launcher.close();
}

function createLauncher() {
  Menu.setApplicationMenu(null);
  launcher = new BrowserWindow({
    width: 520, height: 300, resizable: false, title: 'Story Teil 1 – Launcher',
    backgroundColor: '#0b1116', show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true }
  });
  launcher.once('ready-to-show', () => launcher.show());
  launcher.webContents.on('will-navigate', e => e.preventDefault());
  launcher.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  launcher.webContents.once('did-finish-load', () => runCheck());
  launcher.on('closed', () => { launcher = null; });
  launcher.loadFile(path.join(__dirname, 'launcher.html'));
}

ipcMain.on('check-update', () => runCheck());
ipcMain.on('start-game', () => startGame());
ipcMain.on('quit-game', () => app.quit());

app.whenReady().then(() => createLauncher());
app.on('window-all-closed', () => app.quit());
