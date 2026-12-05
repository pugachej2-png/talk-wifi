'use strict';
// Сквозное шифрование канала: ECDH P-256 (временные ключи) + HKDF-SHA256 + AES-256-GCM.
// Формат совместим с Android-версией (Secure.kt): ключи SPKI/DER в base64, iv(12)+seq(8)+шифртекст+тег(16), AAD = направление + номер.
const crypto = require('crypto');
const b64 = (b) => Buffer.from(b).toString('base64');

class Secure {
  constructor() {
    const kp = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
    this.priv = kp.privateKey;
    this.pubDer = kp.publicKey.export({ type: 'spki', format: 'der' });
    this.key = null; this.sendDir = 0; this.sendSeq = 0; this.maxSeq = 0;
    this.seen = new Set(); this.peerKey = ''; this.kSent = false;
  }
  get ready() { return this.key !== null; }
  publicKey() { return b64(this.pubDer); }

  accept(peerB64) {
    if (typeof peerB64 !== 'string' || peerB64.length >= 400) throw new Error('bad key');
    const peerPub = crypto.createPublicKey({ key: Buffer.from(peerB64, 'base64'), format: 'der', type: 'spki' });   // проверяет, что точка лежит на кривой
    const secret = crypto.diffieHellman({ privateKey: this.priv, publicKey: peerPub });
    const mine = this.publicKey();
    const [a, b] = mine < peerB64 ? [mine, peerB64] : [peerB64, mine];
    this.sendDir = mine < peerB64 ? 0 : 1;
    this.peerKey = peerB64;
    this.key = Buffer.from(crypto.hkdfSync('sha256', secret, Buffer.alloc(32), Buffer.from(`talkwifi-v1|${a}|${b}`), 32));
  }
  static aad(dir, seq) { const x = Buffer.alloc(9); x[0] = dir; x.writeBigUInt64BE(BigInt(seq), 1); return x; }

  encrypt(plain) {
    const seq = ++this.sendSeq;
    const iv = crypto.randomBytes(12);
    const c = crypto.createCipheriv('aes-256-gcm', this.key, iv);
    c.setAAD(Secure.aad(this.sendDir, seq));
    const ct = Buffer.concat([c.update(plain), c.final()]);
    const seqb = Buffer.alloc(8); seqb.writeBigUInt64BE(BigInt(seq));
    return Buffer.concat([iv, seqb, ct, c.getAuthTag()]);
  }
  decrypt(data) {
    if (data.length < 37 || data.length > 70000) throw new Error('size');
    const iv = data.subarray(0, 12);
    const seq = Number(data.readBigUInt64BE(12));
    if (seq <= this.maxSeq - 1000 || this.seen.has(seq)) throw new Error('replay');
    const d = crypto.createDecipheriv('aes-256-gcm', this.key, iv);
    d.setAAD(Secure.aad(1 - this.sendDir, seq));
    d.setAuthTag(data.subarray(data.length - 16));
    const out = Buffer.concat([d.update(data.subarray(20, data.length - 16)), d.final()]);   // при подмене данных бросит исключение
    this.seen.add(seq); if (seq > this.maxSeq) this.maxSeq = seq;
    if (this.seen.size > 2000) for (const s of this.seen) if (s <= this.maxSeq - 1000) this.seen.delete(s);
    return out;
  }
  /** Код из 4 цифр для сверки на двух экранах (защита от «человека посередине»). */
  sas() {
    const mine = this.publicKey();
    const [a, b] = mine < this.peerKey ? [mine, this.peerKey] : [this.peerKey, mine];
    const h = crypto.createHash('sha256').update(`${a}|${b}`).digest();
    return String(h.readUInt32BE(0) % 10000).padStart(4, '0');
  }
  signData() { return Buffer.from(`tw-auth|${this.publicKey()}|${this.peerKey}`); }
  verifyData() { return Buffer.from(`tw-auth|${this.peerKey}|${this.publicKey()}`); }
}
module.exports = { Secure };
