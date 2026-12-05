'use strict';
// Кнопка «Обновить приложение» в Windows: проверка → скачивание → установка из GitHub Releases (через electron-updater).
// Сеть используется только после нажатия кнопки.
const { EventEmitter } = require('events');

class Updater extends EventEmitter {
  /** au — autoUpdater из electron-updater (или null); packaged — собрано ли приложение; portable — версия без установщика. */
  constructor({ au, packaged, portable, version }) {
    super();
    this.au = au;
    this.state = { s: !packaged || !au ? 'dev' : portable ? 'portable' : 'idle', version: version || '', newVersion: '', pct: 0, err: '' };
    if (au && packaged && !portable) {
      au.autoDownload = false; au.autoInstallOnAppQuit = false;
      au.on('update-available', (i) => { this.set({ s: 'downloading', newVersion: String(i.version), pct: 0 }); au.downloadUpdate().catch((e) => this.fail(e)); });
      au.on('update-not-available', () => this.set({ s: 'none' }));
      au.on('download-progress', (p) => this.set({ pct: Math.round(p.percent || 0) }));
      au.on('update-downloaded', () => this.set({ s: 'ready', pct: 100 }));
      au.on('error', (e) => this.fail(e));
    }
  }
  set(p) { Object.assign(this.state, p); this.emit('change'); }
  fail(e) { this.set({ s: 'error', err: String((e && e.message) || e).slice(0, 160) }); }
  /** Одна кнопка: проверить и скачать; когда всё скачано — перезапустить и установить. */
  start() {
    const s = this.state.s;
    if (s === 'ready') { try { this.au.quitAndInstall(false, true); } catch (e) { this.fail(e); } return; }
    if (s === 'checking' || s === 'downloading' || s === 'dev' || s === 'portable') return;
    this.set({ s: 'checking', err: '' });
    Promise.resolve().then(() => this.au.checkForUpdates()).catch((e) => this.fail(e));
  }
}
module.exports = { Updater };
