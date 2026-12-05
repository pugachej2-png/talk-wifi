'use strict';
// Проверка, что экраны строятся без ошибок (поддельный DOM, без браузера и Electron).
const fs = require('fs'); const vm = require('vm'); const path = require('path');
function el(tag) {
  const e = { tag, children: [], attrs: {}, style: {}, listeners: {}, className: '', textContent: '', value: '', nodeType: 1,
    append(...k) { this.children.push(...k); }, replaceChildren(...k) { this.children = k; }, setAttribute(k, v) { this.attrs[k] = v; },
    addEventListener(n, f) { this.listeners[n] = f; }, focus() {}, setSelectionRange() {} };
  return e;
}
const byId = {}; for (const id of ['app', 'callLayer', 'remoteAudio']) byId[id] = el('div');
const calls = [];
const doc = { createElement: el, createTextNode: (s) => ({ nodeType: 3, text: String(s) }), getElementById: (id) => byId[id] || null, activeElement: null };
let stateCb = null, signalCb = null;
const sandbox = { document: doc, console, setInterval: () => 0, setTimeout: (f) => 0, Date, JSON, Math, String, Number, Object, Array, Promise, MediaStream: function () {},
  navigator: {}, RTCPeerConnection: function () {}, window: { addEventListener() {}, api: { cmd: async (n, a) => { calls.push([n, a]); return n === 'state' ? S : true; }, onState: (f) => { stateCb = f; }, onSignal: (f) => { signalCb = f; } } } };
sandbox.window.document = doc; vm.createContext(sandbox);
const S = { lang: 'ru', nick: 'Алиса', started: true, encrypted: true, fp: 'AAAA BBBB CCCC DDDD', myId: 'tw1:xyz',
  peers: [{ id: 'L:1', name: 'Боб <script>', connected: true, addr: 'a1', isContact: false }, { id: 'L:2', name: 'Вера', connected: false, addr: null, isContact: false }],
  contacts: [{ addr: 'a1', name: 'Боб', id: 'L:1', online: true }, { addr: 'a9', name: 'Ян', id: null, online: false }],
  chats: { a1: [{ m: true, x: 'Привет', t: 1 }, { m: false, x: '<b>hi</b>', t: 2 }] }, verify: null, alert: null, version: '0.14.1', update: { s: 'idle', version: '0.14.1', newVersion: '', pct: 0, err: '' }, trusted: [{ nick: 'Боб', fp: 'AAAA BBBB CCCC DDDD' }] };
vm.runInContext(fs.readFileSync(path.join(__dirname, '../renderer/app.js'), 'utf8'), sandbox);
const count = (n) => { let c = 0; (function w(x) { if (!x) return; c++; (x.children || []).forEach(w); })(n); return c; };
(async () => {
  await new Promise((r) => setTimeout(r, 0)); stateCb(S);
  const texts = []; (function w(x) { if (x.text) texts.push(x.text); (x.children || []).forEach(w); })(byId.app);
  if (!texts.includes('Talk Wi-Fi') || !texts.some((s) => s.includes('Боб <script>'))) throw new Error('экран «Рядом» не построен');
  if (texts.some((s) => /<script>/.test(s)) === false) throw new Error('имя должно выводиться как текст');
  console.log('OK экран «Рядом», элементов:', count(byId.app));
  for (const variant of [{ verify: { id: 'L:1', name: 'Боб', digits: '1234' } }, { alert: 'Мошенник' }, { lang: 'en' }, { started: false }]) { stateCb({ ...S, ...variant, nick: 'x' + JSON.stringify(variant).length }); }
  vm.runInContext('ui.tab = 2; render();', sandbox);
  for (const st of ['checking', 'none', 'downloading', 'ready', 'portable', 'dev', 'error']) stateCb({ ...S, nick: 'u' + st, update: { s: st, version: '0.14.1', newVersion: '0.14.2', pct: 40, err: 'x' } });
  vm.runInContext('ui.tab = 0; render();', sandbox);
  signalCb({ id: 'L:1', addr: 'a1', name: 'Боб', obj: { t: 'ring', m: 'v' } });
  signalCb({ id: 'L:1', addr: 'a1', name: 'Боб', obj: { t: 'bye' } });
  console.log('OK диалоги (код, тревога, язык, вход, входящий звонок)'); process.exit(0);
})().catch((e) => { console.error('ОШИБКА:', e.stack || e.message); process.exit(1); });
