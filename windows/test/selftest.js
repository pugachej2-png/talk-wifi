'use strict';
// Самопроверка ядра: шифрование, «паспорт», подключение с кодом и повторное подключение без кода (через локальную петлю).
const assert = require('assert');
const { Secure } = require('../src/secure');
const { Ident, Trust } = require('../src/ident');
const { Net } = require('../src/net');

const mkStore = () => ({ data: {}, save() {} });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms = 4000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('timeout: ' + f); await wait(20); } };

async function main() {
  // 1. Шифрование канала
  const a = new Secure(), b = new Secure();
  a.accept(b.publicKey()); b.accept(a.publicKey());
  assert.strictEqual(a.sas(), b.sas(), 'коды сверки должны совпасть');
  const m1 = a.encrypt(Buffer.from('привет')); assert.strictEqual(b.decrypt(m1).toString(), 'привет');
  const m2 = b.encrypt(Buffer.from('ответ')); assert.strictEqual(a.decrypt(m2).toString(), 'ответ');
  assert.throws(() => b.decrypt(m1), /replay/, 'повтор должен отбрасываться');
  const m3 = a.encrypt(Buffer.from('x')); m3[25] ^= 1; assert.throws(() => b.decrypt(m3), 'подмена должна ломать расшифровку');
  console.log('OK шифрование, повторы, подмена, код сверки', a.sas());

  // 2. «Паспорт»
  const idA = new Ident(mkStore()), sig = idA.sign(Buffer.from('data'));
  assert(Ident.verify(idA.pub(), Buffer.from('data'), sig)); assert(!Ident.verify(idA.pub(), Buffer.from('other'), sig));
  assert.strictEqual(Ident.addr(idA.pub()).length, 32);
  console.log('OK подпись/проверка, адрес', Ident.addr(idA.pub()));

  // 3. Два устройства по локальной сети (петля)
  const stA = mkStore(), stB = mkStore();
  const A = new Net(new Ident(stA), new Trust(stA), 'Alice', { udp: false, myId: 'aaaa0001' });
  const B = new Net(new Ident(stB), new Trust(stB), 'Bob', { udp: false, myId: 'bbbb0002' });
  const verifies = [], got = [];
  A.on('verify', (v) => { verifies.push('A:' + v.digits); A.accept(v.id, true); });
  B.on('verify', (v) => { verifies.push('B:' + v.digits); B.accept(v.id, true); });
  B.on('msg', (id, o) => got.push(o));
  A.start(); B.start();
  await until(() => A.lan.tcpPort && B.lan.tcpPort);
  const meet = () => {
    A.lan.peers.set('L:bbbb0002', { addr: '127.0.0.1', port: B.lan.tcpPort, uid: 'bbbb0002', seen: Date.now() });
    A.lan.emit('found', 'L:bbbb0002', 'Bob', 'bbbb0002');
  };
  meet();
  await until(() => A.connected.has('L:bbbb0002') && B.connected.has('L:aaaa0001'));
  assert.strictEqual(verifies.length, 2); assert.strictEqual(verifies[0].slice(2), verifies[1].slice(2), 'на обоих экранах один код');
  A.send('L:bbbb0002', { t: 'chat', x: 'Привет, Боб' });
  await until(() => got.length === 1); assert.strictEqual(got[0].x, 'Привет, Боб');
  assert(A.trust.get('Bob') && B.trust.get('Alice'), 'устройства запомнены');
  console.log('OK подключение с кодом', verifies.join(' '), '+ сообщение');

  // 4. Обрыв и повторное подключение — уже без кода
  B.lan.disconnect('L:aaaa0001');
  await until(() => !A.connected.has('L:bbbb0002') && !B.connected.has('L:aaaa0001'));
  verifies.length = 0; meet();
  await until(() => A.connected.has('L:bbbb0002') && B.connected.has('L:aaaa0001'));
  assert.strictEqual(verifies.length, 0, 'запомненное устройство подключается без кода');
  A.send('L:bbbb0002', { t: 'chat', x: 'снова' }); await until(() => got.length === 2);
  console.log('OK обрыв → повторное подключение без кода');

  // 5. Чужой ключ под знакомым ником отбрасывается
  let alerted = null; B.on('alert', (n) => { alerted = n; });
  const stE = mkStore(); const E = new Net(new Ident(stE), new Trust(stE), 'Alice', { udp: false, myId: 'cccc0003' });   // самозванец с ником Alice
  E.on('verify', (v) => E.accept(v.id, false)); E.forceUntil = Date.now() + 20000;   // самозванец сам подтверждает код и пытается подключиться
  E.start(); await until(() => E.lan.tcpPort);
  E.lan.peers.set('L:bbbb0002', { addr: '127.0.0.1', port: B.lan.tcpPort, uid: 'bbbb0002', seen: Date.now() });
  E.lan.emit('found', 'L:bbbb0002', 'Bob', 'bbbb0002');
  await until(() => alerted === 'Alice');
  assert(!B.connected.has('L:cccc0003'));
  console.log('OK самозванец отклонён');
  [A, B, E].forEach((n) => n.stop());
  console.log('ВСЕ ПРОВЕРКИ ПРОЙДЕНЫ');
  process.exit(0);
}
main().catch((e) => { console.error('ОШИБКА:', e.message); process.exit(1); });
