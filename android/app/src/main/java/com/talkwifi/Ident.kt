package com.talkwifi

import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import org.json.JSONObject
import java.security.*
import java.security.spec.PKCS8EncodedKeySpec
import java.security.spec.ECGenParameterSpec
import java.security.spec.X509EncodedKeySpec

/** Постоянный «паспорт» этого телефона: ключ подписи в Android Keystore (из телефона не извлекается). */
object Ident {
    private const val ALIAS = "tw_id"
    private fun pair(): Pair<PrivateKey, PublicKey> {
        val ks = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        if (!ks.containsAlias(ALIAS)) {
            KeyPairGenerator.getInstance(KeyProperties.KEY_ALGORITHM_EC, "AndroidKeyStore").apply {
                initialize(KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_SIGN or KeyProperties.PURPOSE_VERIFY)
                    .setAlgorithmParameterSpec(ECGenParameterSpec("secp256r1")).setDigests(KeyProperties.DIGEST_SHA256).build())
            }.generateKeyPair()
        }
        return (ks.getKey(ALIAS, null) as PrivateKey) to ks.getCertificate(ALIAS).publicKey
    }
    fun pub(): ByteArray = pair().second.encoded
    private var encKp: KeyPair? = null
    /** Ключ шифрования для сообщений, отправленных, пока вы были не в сети. Лежит в зашифрованном хранилище приложения. */
    fun enc(): KeyPair {
        encKp?.let { return it }
        val kf = KeyFactory.getInstance("EC")
        val blob = Core.store.readBlob("enc.key")
        val kp = if (blob != null) {
            val j = JSONObject(String(blob))
            KeyPair(kf.generatePublic(java.security.spec.X509EncodedKeySpec(Base64.decode(j.getString("u"), Base64.NO_WRAP))),
                kf.generatePrivate(PKCS8EncodedKeySpec(Base64.decode(j.getString("p"), Base64.NO_WRAP))))
        } else {
            val g = KeyPairGenerator.getInstance("EC").apply { initialize(java.security.spec.ECGenParameterSpec("secp256r1")) }.generateKeyPair()
            Core.store.writeBlob("enc.key", JSONObject().put("p", Base64.encodeToString(g.private.encoded, Base64.NO_WRAP)).put("u", Base64.encodeToString(g.public.encoded, Base64.NO_WRAP)).toString().toByteArray())
            g
        }
        encKp = kp; return kp
    }
    fun encPubB64(): String = Base64.encodeToString(enc().public.encoded, Base64.NO_WRAP)
    fun sign(d: ByteArray): ByteArray = Signature.getInstance("SHA256withECDSA").apply { initSign(pair().first); update(d) }.sign()
    fun verify(pub: ByteArray, d: ByteArray, sig: ByteArray): Boolean = try {
        Signature.getInstance("SHA256withECDSA").apply {
            initVerify(KeyFactory.getInstance("EC").generatePublic(X509EncodedKeySpec(pub))); update(d)
        }.verify(sig)
    } catch (e: Exception) { false }
    fun fpFull(pub: ByteArray): String = MessageDigest.getInstance("SHA-256").digest(pub).joinToString("") { "%02X".format(it) }
    /** Адрес в сети ретрансляции: первые 16 байт SHA-256 от открытого ключа (32 hex-символа). */
    fun addr(pub: ByteArray): String = fpFull(pub).take(32).lowercase()
    fun short(fp: String): String = fp.take(16).chunked(4).joinToString(" ")
}

/** Запомненные устройства: ник → полный отпечаток их ключа. */
object Trust {
    private fun p() = Core.app.getSharedPreferences("trust", 0)
    fun get(nick: String): String? = p().getString("t_$nick", null)
    fun set(nick: String, fp: String) { p().edit().putString("t_$nick", fp).apply() }
    fun forget(nick: String) { p().edit().remove("t_$nick").apply() }
    fun all(): Map<String, String> = p().all.filterKeys { it.startsWith("t_") }.mapKeys { it.key.removePrefix("t_") }.mapValues { it.value.toString() }
}
