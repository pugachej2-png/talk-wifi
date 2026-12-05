'use strict';
// Состояние и команды приложения (контакты, переписка, подтверждение кодов). Отделено от окна Electron, чтобы это можно было проверять тестами.
const { EventEmitter } = require('events');
const { Store } = require('./store');
const { Ident, Trust } = require('./ident');
const { Net } = require('./net');

const SIGNAL = new Set(['ring', 'yes', 'no', 'bye', 'offer', 'answer', 'ice']);
const cleanNick = (s) => String(s || '').replace(/[\u0000-\u001f\u007f|]/g, '').trim().slice(0, 20);

class Controller extends EventEmitter {
  /** host: { push(state), signal(msg), notify(title, body), copy(text) }; netOpts — для тестов. */
  constructor({ dir, safeStorage, host, netOpts, updater, version }) {
    super();
    this.host = host; this.netOpts = netOpts || {};
    this.updater = updater || null; this.version = version || '';
    if (this.updater) this.updater.on('change', () => this.push());
    this.store = new Store(dir, safeStorage);
    const d = this.store.data;
    d.lang = d.lang || 'ru'; d.nick = d.nick || ''; d.contacts = d.contacts || {}; d.chats = d.chats || {};
    this.ident = new Ident(this.store); this.trust = new Trust(this.store);
    this.net = null; this.verifyQ = []; this.alertNick = null; this.timer = null;
  }
  get d() { return this.store.data; }
  directId(addr) { if (!this.net) return null; for (const [id, a] of this.net.linkAddr) if (a === addr && this.net.connected.has(id)) return id; return null; }

  myId() { return 'tw1:' + Buffer.from(JSON.stringify({ k: this.ident.pub().toString('base64'), e: '', n: this.d.nick })).toString('base64url'); }
  snapshot() {
    const n = this.net;
    const peers = n ? [...n.names.entries()].map(([id, name]) => {
      const addr = n.linkAddr.get(id) || null;
      return { id, name, connected: n.connected.has(id), addr, isContact: !!(addr && this.d.contacts[addr]) };
    }) : [];
    const contacts = Object.values(this.d.contacts).map((c) => ({ addr: c.addr, name: c.name, id: this.directId(c.addr), online: !!this.directId(c.addr) }));
    const chats = {}; for (const [k, v] of Object.entries(this.d.chats)) chats[k] = v.slice(-300);
    return {
      lang: this.d.lang, nick: this.d.nick, started: !!n, encrypted: this.store.encrypted,
      fp: Ident.short(Ident.fpFull(this.ident.pub())), myId: this.d.nick ? this.myId() : '',
      peers, contacts, chats, verify: this.verifyQ[0] || null, alert: this.alertNick,
      version: this.version, update: this.updater ? { ...this.updater.state } : null,
      trusted: Object.entries(this.trust.all()).map(([nick, fp]) => ({ nick, fp: Ident.short(fp) })),
    };
  }
  push() { clearTimeout(this.timer); this.timer = setTimeout(() => this.host.push(this.snapshot()), 40); }

  start(nick) {
    nick = cleanNick(nick); if (!nick || this.net) return;
    this.d.nick = nick; this.store.save();
    const n = this.net = new Net(this.ident, this.trust, nick, this.netOpts);
    n.on('change', () => this.push());
    n.on('verify', (v) => { this.verifyQ.push(v); this.host.notify('Talk Wi-Fi', '🔒 ' + v.name); this.push(); });
    n.on('alert', (nk) => { this.alertNick = nk; this.push(); });
    n.on('down', (id) => { this.host.signal({ id, obj: { t: 'down' } }); this.push(); });
    n.on('msg', (id, o) => this._onMsg(id, o));
    n.start(); this.push();
  }
  shutdown() { if (this.net) { this.net.stop(); this.net = null; } this.store.flush(); }

  _chat(addr) { return (this.d.chats[addr] = this.d.chats[addr] || []); }
  _add(addr, mine, x) { const c = this._chat(addr); c.push({ m: mine, x, t: Date.now() }); if (c.length > 300) c.splice(0, c.length - 300); this.store.save(); }
  _onMsg(id, o) {
    const n = this.net; const addr = n.linkAddr.get(id); const name = n.names.get(id) || '?';
    if (!o || typeof o.t !== 'string' || !addr) return;
    if (o.t === 'chat') {
      const c = this.d.contacts[addr];
      this._add(addr, false, String(o.x || '').slice(0, 2000));
      this.host.notify(c ? c.name : name, String(o.x || '').slice(0, 100)); this.push();
    } else if (o.t === 'wipe') {                                   // собеседник просит удалить переписку у обоих
      if (this.d.contacts[addr] || this.trust.get(name)) { delete this.d.chats[addr]; this.store.save(); n.send(id, { t: 'wok' }); this.host.notify('Talk Wi-Fi', this.d.lang === 'ru' ? 'Собеседник удалил переписку с вами' : 'Your contact deleted the conversation'); this.push(); }
    } else if (SIGNAL.has(o.t)) {
      if (o.t === 'ring' && o.g) return;                           // групповые звонки Windows-версия пока не поддерживает
      if (o.t === 'ring') this.host.notify(this._title(addr, name), this.d.lang === 'ru' ? 'Входящий звонок' : 'Incoming call');
      this.host.signal({ id, addr, name: this._title(addr, name), obj: o });
    } else if (o.t === 'fo' && o.f) n.send(id, { t: 'fn', f: String(o.f).slice(0, 16) });   // файлы пока не поддерживаются — вежливо отклоняем
  }
  _title(addr, name) { const c = this.d.contacts[addr]; return c ? c.name : name; }

  addContact(pubB64, name) {
    const pub = Buffer.from(String(pubB64), 'base64');
    if (pub.length === 0 || pub.length > 200) return false;
    const addr = Ident.addr(pub); if (addr === Ident.addr(this.ident.pub())) return false;
    const old = this.d.contacts[addr];
    this.d.contacts[addr] = { addr, pub: pub.toString('base64'), name: cleanNick(name) || (old && old.name) || '?' };
    this.store.save(); return true;
  }
  /** Команды от окна. */
  cmd(name, a) {
    const n = this.net;
    switch (name) {
      case 'state': return this.snapshot();
      case 'start': this.start(a.nick); return true;
      case 'lang': this.d.lang = a.lang === 'en' ? 'en' : 'ru'; this.store.save(); this.push(); return true;
      case 'refresh': if (n) n.refresh(); return true;
      case 'verify': { const v = this.verifyQ.shift(); if (v && n) { if (a.accept) n.accept(v.id, !!a.remember); else n.reject(v.id); } this.push(); return true; }
      case 'dismissAlert': this.alertNick = null; this.push(); return true;
      case 'send': if (n && a.obj && SIGNAL.has(a.obj.t)) n.send(a.id, a.obj); return true;       // только служебные сообщения звонка
      case 'chat': {
        const id = this.directId(a.addr); const x = String(a.text || '').trim().slice(0, 2000);
        if (!n || !id || !x) return false;
        n.send(id, { t: 'chat', x }); this._add(a.addr, true, x); this.push(); return true;
      }
      case 'addContactById': {
        try { const j = JSON.parse(Buffer.from(String(a.text).trim().replace(/^tw1:/, ''), 'base64url').toString('utf8')); const ok = this.addContact(j.k, j.n); this.push(); return ok; }
        catch (e) { return false; }
      }
      case 'addContactNearby': { const p = n && n.pubs.get(a.id); if (!p) return false; const ok = this.addContact(p.toString('base64'), n.names.get(a.id)); this.push(); return ok; }
      case 'renameContact': { const c = this.d.contacts[a.addr]; if (c) { c.name = cleanNick(a.name) || c.name; this.store.save(); this.push(); } return true; }
      case 'deleteContact': delete this.d.contacts[a.addr]; this.store.save(); this.push(); return true;
      case 'wipe': {
        if (a.both) { const id = this.directId(a.addr); if (n && id) n.send(id, { t: 'wipe' }); }
        delete this.d.chats[a.addr]; this.store.save(); this.push(); return true;
      }
      case 'clearAll': this.d.chats = {}; this.store.save(); this.push(); return true;
      case 'forgetTrust': this.trust.forget(String(a.nick)); this.push(); return true;
      case 'updateApp': if (this.updater) this.updater.start(); return true;
      case 'copyId': this.host.copy(this.myId()); return true;
      default: return false;
    }
  }
}
module.exports = { Controller, cleanNick };
