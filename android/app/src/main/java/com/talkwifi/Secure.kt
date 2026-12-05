package com.talkwifi

import android.util.Base64
import java.security.KeyFactory
import java.security.KeyPairGenerator
import java.security.SecureRandom
import java.security.spec.ECGenParameterSpec
import java.security.spec.X509EncodedKeySpec
import javax.crypto.Cipher
import javax.crypto.KeyAgreement
import javax.crypto.Mac
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

/**
 * Сквозное шифрование поверх канала Nearby: временные ключи ECDH (P-256) на каждое соединение
 * (прямая секретность), ключ AES-256 через HKDF-SHA256, шифрование AES-GCM, защита от повторов.
 */
class Secure {
    private val kp = KeyPairGenerator.getInstance("EC").apply { initialize(ECGenParameterSpec("secp256r1")) }.generateKeyPair()
    private var key: SecretKeySpec? = null
    private var sendDir = 0
    private var sendSeq = 0L
    private var maxSeq = 0L
    private val seen = HashSet<Long>()
    private val rnd = SecureRandom()
    val ready get() = key != null
    var kSent = false
    val peerEph: String get() = peerKey
    private var peerKey = ""

    fun publicKey(): String = Base64.encodeToString(kp.public.encoded, Base64.NO_WRAP)

    fun accept(peerB64: String) {
        require(peerB64.length < 400)
        peerKey = peerB64
        val peer = KeyFactory.getInstance("EC").generatePublic(X509EncodedKeySpec(Base64.decode(peerB64, Base64.NO_WRAP)))
        val ka = KeyAgreement.getInstance("ECDH").apply { init(kp.private); doPhase(peer, true) }
        val mine = publicKey()
        val (a, b) = if (mine < peerB64) mine to peerB64 else peerB64 to mine
        sendDir = if (mine < peerB64) 0 else 1
        key = SecretKeySpec(hkdf(ka.generateSecret(), ("talkwifi-v1|$a|$b").toByteArray()), "AES")
    }

    /** Данные для подписи «паспортом»: привязаны к ключам этого сеанса, поэтому подпись нельзя переиспользовать или отразить назад. */
    /** Короткий код для сверки на двух экранах: считается из обоих временных ключей (защита от «человека посередине» в сети Wi-Fi). */
    fun sas(): String {
        val mine = publicKey(); val (a, b) = if (mine < peerKey) mine to peerKey else peerKey to mine
        val d = java.security.MessageDigest.getInstance("SHA-256").digest("$a|$b".toByteArray())
        val v = ((d[0].toLong() and 0xff) shl 24) or ((d[1].toLong() and 0xff) shl 16) or ((d[2].toLong() and 0xff) shl 8) or (d[3].toLong() and 0xff)
        return "%04d".format(v % 10000)
    }
    fun signData() = "tw-auth|${publicKey()}|$peerKey".toByteArray()
    fun verifyData() = "tw-auth|$peerKey|${publicKey()}".toByteArray()

    private fun hmac(k: ByteArray, d: ByteArray) = Mac.getInstance("HmacSHA256").apply { init(SecretKeySpec(k, "HmacSHA256")) }.doFinal(d)
    private fun hkdf(secret: ByteArray, info: ByteArray): ByteArray {
        val prk = hmac(ByteArray(32), secret)
        return hmac(prk, info + byteArrayOf(1))
    }
    private fun aad(dir: Int, seq: Long) = ByteArray(9).also { it[0] = dir.toByte(); for (i in 0..7) it[1 + i] = (seq shr (56 - 8 * i)).toByte() }

    @Synchronized fun encrypt(plain: ByteArray): ByteArray {
        val seq = ++sendSeq
        val iv = ByteArray(12).also { rnd.nextBytes(it) }
        val c = Cipher.getInstance("AES/GCM/NoPadding").apply { init(Cipher.ENCRYPT_MODE, key, GCMParameterSpec(128, iv)); updateAAD(aad(sendDir, seq)) }
        return iv + aad(0, seq).copyOfRange(1, 9) + c.doFinal(plain)
    }

    @Synchronized fun decrypt(data: ByteArray): ByteArray {
        require(data.size in 37..70000)
        val iv = data.copyOfRange(0, 12)
        var seq = 0L; for (i in 12..19) seq = (seq shl 8) or (data[i].toLong() and 0xff)
        if (seq <= maxSeq - 1000 || seq in seen) throw SecurityException("replay")
        val c = Cipher.getInstance("AES/GCM/NoPadding").apply { init(Cipher.DECRYPT_MODE, key, GCMParameterSpec(128, iv)); updateAAD(aad(1 - sendDir, seq)) }
        val out = c.doFinal(data, 20, data.size - 20)          // при подмене данных бросит исключение
        seen += seq; if (seq > maxSeq) maxSeq = seq
        if (seen.size > 2000) seen.removeAll { it <= maxSeq - 1000 }
        return out
    }
}
