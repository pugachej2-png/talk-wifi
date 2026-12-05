'use strict';
// Данные (контакты, история, ключи) хранятся только на этом компьютере. Файл шифруется средствами Windows (DPAPI) через Electron safeStorage.
const fs = require('fs');
const path = require('path');

class Store {
  constructor(dir, safeStorage) {
    this.file = path.join(dir, 'data.bin');
    this.ss = safeStorage;
    this.timer = null;
    this.data = this._load();
  }
  get encrypted() { return !!this.ss && this.ss.isEncryptionAvailable(); }
  _load() {
    try {
      const raw = fs.readFileSync(this.file);
      return JSON.parse(this.encrypted ? this.ss.decryptString(raw) : raw.toString('utf8'));
    } catch (e) { return {}; }
  }
  save() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(), 300);
  }
  flush() {
    try {
      const txt = JSON.stringify(this.data);
      const buf = this.encrypted ? this.ss.encryptString(txt) : Buffer.from(txt, 'utf8');
      fs.mkdirSync(path.dirname(this.file), { recursive: true });
      const tmp = this.file + '.tmp'; fs.writeFileSync(tmp, buf); fs.renameSync(tmp, this.file);
    } catch (e) { /* не удалось записать — продолжаем работать в памяти */ }
  }
}
module.exports = { Store };
