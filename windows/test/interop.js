'use strict';
// Проверка совместимости с Android: Java-код (те же алгоритмы, что в Secure.kt) обменивается ключами, сообщениями и подписями с ядром Windows-версии.
const { spawn } = require('child_process');
const path = require('path');
const assert = require('assert');
const { Secure } = require('../src/secure');
const { Ident } = require('../src/ident');

const p = spawn('java', [path.join(__dirname, 'Interop.java')], { stdio: ['pipe', 'pipe', 'inherit'] });
let buf = ''; const lines = []; let waiter = null;
p.stdout.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { lines.push(buf.slice(0, i).trim()); buf = buf.slice(i + 1); } if (waiter) { const w = waiter; waiter = null; w(); } });
const line = async (prefix) => { for (;;) { const i = lines.findIndex((l) => l.startsWith(prefix)); if (i >= 0) return lines.splice(i, 1)[0].slice(prefix.length); await new Promise((r) => { waiter = r; setTimeout(r, 20000); }); } };

(async () => {
  const n = new Secure();
  p.stdin.write(n.publicKey() + '\n');
  n.accept(await line('PUB:'));
  p.stdin.write(n.encrypt(Buffer.from('привет от Windows')).toString('base64') + '\n');
  assert.strictEqual(await line('DEC:'), 'привет от Windows');                       // Java расшифровал наше сообщение
  assert.strictEqual(n.decrypt(Buffer.from(await line('ENC:'), 'base64')).toString(), 'ответ от Android');   // мы расшифровали сообщение Java
  assert.strictEqual(await line('SAS:'), n.sas(), 'код сверки должен совпасть');
  const st = { data: {}, save() {} }; const id = new Ident(st);
  p.stdin.write(id.pub().toString('base64') + '\n' + id.sign(n.signData()).toString('base64') + '\n');
  assert.strictEqual(await line('SIGOK:'), 'true', 'Java должна принять нашу подпись');
  assert.strictEqual(await line('ADDRN:'), Ident.addr(id.pub()), 'адрес должен совпасть');
  const jpub = Buffer.from(await line('IDPUB:'), 'base64'), jsig = Buffer.from(await line('SIG:'), 'base64');
  assert(Ident.verify(jpub, n.verifyData(), jsig), 'мы должны принять подпись Java');
  assert.strictEqual(await line('ADDRJ:'), Ident.addr(jpub));
  console.log('СОВМЕСТИМО С ANDROID: ключи SPKI, ECDH, HKDF, AES-GCM (AAD, порядок байт), код сверки, подписи DER, адреса');
  p.stdin.end(); process.exit(0);
})().catch((e) => { console.error('НЕСОВМЕСТИМО:', e.message); p.kill(); process.exit(1); });
