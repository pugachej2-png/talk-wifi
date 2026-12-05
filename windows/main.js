'use strict';
const { app, BrowserWindow, ipcMain, safeStorage, clipboard, Notification, session } = require('electron');
const path = require('path');
const { Controller } = require('./src/controller');
const { Updater } = require('./src/updater');

// Chromium по умолчанию прячет локальные адреса компьютера в WebRTC — для звонков по Wi-Fi они нужны.
app.commandLine.appendSwitch('disable-features', 'WebRtcHideLocalIpsWithMdns');
if (!app.requestSingleInstanceLock()) app.quit();

let win = null, ctl = null;
const alive = () => win && !win.isDestroyed();

function createWindow() {
  win = new BrowserWindow({
    width: 1000, height: 780, minWidth: 420, minHeight: 560, title: 'Talk Wi-Fi', autoHideMenuBar: true,
    icon: path.join(__dirname, 'build', 'icon.ico'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
}

app.whenReady().then(() => {
  // Окну разрешён только доступ к микрофону и камере (для звонков).
  session.defaultSession.setPermissionRequestHandler((wc, permission, cb) => cb(permission === 'media'));
  session.defaultSession.setPermissionCheckHandler((wc, permission) => permission === 'media');
  let au = null;
  try { if (app.isPackaged) au = require('electron-updater').autoUpdater; } catch (e) { au = null; }
  const updater = new Updater({ au, packaged: app.isPackaged, portable: !!process.env.PORTABLE_EXECUTABLE_DIR, version: app.getVersion() });
  ctl = new Controller({
    dir: app.getPath('userData'), safeStorage, updater, version: app.getVersion(),
    host: {
      push: (s) => { if (alive()) win.webContents.send('state', s); },
      signal: (m) => { if (alive()) win.webContents.send('signal', m); },
      notify: (title, body) => {
        if (alive() && win.isFocused()) return;
        if (Notification.isSupported()) new Notification({ title, body }).show();
        if (alive()) win.flashFrame(true);
      },
      copy: (text) => clipboard.writeText(text),
    },
  });
  ipcMain.handle('cmd', (e, name, args) => ctl.cmd(String(name), args && typeof args === 'object' ? args : {}));
  createWindow();
  app.on('activate', () => { if (!alive()) createWindow(); });
});
app.on('second-instance', () => { if (alive()) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('before-quit', () => { if (ctl) ctl.shutdown(); });
app.on('window-all-closed', () => app.quit());
