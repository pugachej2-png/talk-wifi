package com.talkwifi

import android.util.Base64
import org.json.JSONObject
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
 * Сообщение, зашифрованное для получателя заранее (пока он не в сети): временный ключ ECDH + постоянный ключ шифрования получателя,
 * AES-256-GCM, подпись отправителя. Прочитать его может только получатель; телефоны-ретрансляторы носят его как «запечатанный конверт».
 */
object Sealed {
    private val rnd = SecureRandom()
    private fun b64(b: ByteArray) = Base64.encodeToString(b, Base64.NO_WRAP)
    private fun hmac(k: ByteArray, d: ByteArray) = Mac.getInstance("HmacSHA256").apply { init(SecretKeySpec(k, "HmacSHA256")) }.doFinal(d)
    private fun key(secret: ByteArray, info: String): SecretKeySpec = SecretKeySpec(hmac(hmac(ByteArray(32), secret), info.toByteArray() + byteArrayOf(1)), "AES")
    private fun pub(b: ByteArray) = KeyFactory.getInstance("EC").generatePublic(X509EncodedKeySpec(b))

    fun seal(plain: ByteArray, ekB64: String): ByteArray {
        val eph = KeyPairGenerator.getInstance("EC").apply { initialize(ECGenParameterSpec("secp256r1")) }.generateKeyPair()
        val ka = KeyAgreement.getInstance("ECDH").apply { init(eph.private); doPhase(pub(Base64.decode(ekB64, Base64.NO_WRAP)), true) }
        val ephPub = eph.public.encoded
        val k = key(ka.generateSecret(), "tw-seal|" + b64(ephPub) + "|" + ekB64)
        val iv = ByteArray(12).also { rnd.nextBytes(it) }
        val ct = Cipher.getInstance("AES/GCM/NoPadding").apply { init(Cipher.ENCRYPT_MODE, k, GCMParameterSpec(128, iv)) }.doFinal(plain)
        val sig = Ident.sign(ephPub + iv + ct)
        return byteArrayOf(ephPub.size.toByte()) + ephPub + byteArrayOf(sig.size.toByte()) + sig + iv + ct
    }

    /** Проверяет подпись отправителя (его ключ известен из контактов) и расшифровывает. null — подделка или повреждение. */
    fun open(p: ByteArray, senderPubB64: String): JSONObject? = try {
        var o = 0
        val el = p[o++].toInt() and 0xff; val ephPub = p.copyOfRange(o, o + el); o += el
        val sl = p[o++].toInt() and 0xff; val sig = p.copyOfRange(o, o + sl); o += sl
        val iv = p.copyOfRange(o, o + 12); o += 12
        val ct = p.copyOfRange(o, p.size)
        if (!Ident.verify(Base64.decode(senderPubB64, Base64.NO_WRAP), ephPub + iv + ct, sig)) null
        else {
            val ka = KeyAgreement.getInstance("ECDH").apply { init(Ident.enc().private); doPhase(pub(ephPub), true) }
            val k = key(ka.generateSecret(), "tw-seal|" + b64(ephPub) + "|" + Ident.encPubB64())
            JSONObject(String(Cipher.getInstance("AES/GCM/NoPadding").apply { init(Cipher.DECRYPT_MODE, k, GCMParameterSpec(128, iv)) }.doFinal(ct)))
        }
    } catch (e: Exception) { null }
}
