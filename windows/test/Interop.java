import java.io.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.security.spec.*;
import java.util.*;
import javax.crypto.*;
import javax.crypto.spec.*;

/** Повторяет алгоритмы Secure.kt / Ident.kt из Android-версии (те же классы Java), чтобы проверить совместимость с Windows-версией. */
public class Interop {
    static String b64(byte[] b) { return Base64.getEncoder().encodeToString(b); }
    static byte[] hmac(byte[] k, byte[] d) throws Exception { Mac m = Mac.getInstance("HmacSHA256"); m.init(new SecretKeySpec(k, "HmacSHA256")); return m.doFinal(d); }
    static byte[] aad(int dir, long seq) { byte[] a = new byte[9]; a[0] = (byte) dir; for (int i = 0; i < 8; i++) a[1 + i] = (byte) (seq >> (56 - 8 * i)); return a; }
    static String hex(byte[] b) { StringBuilder s = new StringBuilder(); for (byte x : b) s.append(String.format("%02x", x)); return s.toString(); }

    public static void main(String[] args) throws Exception {
        System.setOut(new PrintStream(new FileOutputStream(FileDescriptor.out), true, "UTF-8"));   // вывод в UTF-8 независимо от настроек системы
        BufferedReader in = new BufferedReader(new InputStreamReader(System.in));
        KeyPairGenerator g = KeyPairGenerator.getInstance("EC"); g.initialize(new ECGenParameterSpec("secp256r1"));
        KeyPair eph = g.generateKeyPair(), id = g.generateKeyPair();
        String mine = b64(eph.getPublic().getEncoded());
        String peer = in.readLine();
        System.out.println("PUB:" + mine);
        PublicKey peerPub = KeyFactory.getInstance("EC").generatePublic(new X509EncodedKeySpec(Base64.getDecoder().decode(peer)));
        KeyAgreement ka = KeyAgreement.getInstance("ECDH"); ka.init(eph.getPrivate()); ka.doPhase(peerPub, true);
        boolean low = mine.compareTo(peer) < 0;
        String x = low ? mine : peer, y = low ? peer : mine; int sendDir = low ? 0 : 1;
        byte[] prk = hmac(new byte[32], ka.generateSecret());
        byte[] info = ("talkwifi-v1|" + x + "|" + y).getBytes(StandardCharsets.UTF_8);
        byte[] ib = Arrays.copyOf(info, info.length + 1); ib[info.length] = 1;
        SecretKeySpec key = new SecretKeySpec(hmac(prk, ib), "AES");

        byte[] d = Base64.getDecoder().decode(in.readLine());                       // сообщение от Windows
        long seq = 0; for (int i = 12; i < 20; i++) seq = (seq << 8) | (d[i] & 0xff);
        Cipher dc = Cipher.getInstance("AES/GCM/NoPadding"); dc.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, Arrays.copyOfRange(d, 0, 12)));
        dc.updateAAD(aad(1 - sendDir, seq));
        System.out.println("DEC:" + new String(dc.doFinal(d, 20, d.length - 20), StandardCharsets.UTF_8));

        byte[] iv = new byte[12]; new SecureRandom().nextBytes(iv);                  // ответ Windows
        Cipher ec = Cipher.getInstance("AES/GCM/NoPadding"); ec.init(Cipher.ENCRYPT_MODE, key, new GCMParameterSpec(128, iv)); ec.updateAAD(aad(sendDir, 1));
        byte[] ct = ec.doFinal("ответ от Android".getBytes(StandardCharsets.UTF_8));
        byte[] out = new byte[12 + 8 + ct.length]; System.arraycopy(iv, 0, out, 0, 12); System.arraycopy(aad(0, 1), 1, out, 12, 8); System.arraycopy(ct, 0, out, 20, ct.length);
        System.out.println("ENC:" + b64(out));

        byte[] h = MessageDigest.getInstance("SHA-256").digest((x + "|" + y).getBytes(StandardCharsets.UTF_8));
        long v = ((h[0] & 0xffL) << 24) | ((h[1] & 0xffL) << 16) | ((h[2] & 0xffL) << 8) | (h[3] & 0xffL);
        System.out.println("SAS:" + String.format("%04d", v % 10000));

        byte[] nodeIdPub = Base64.getDecoder().decode(in.readLine()), nodeSig = Base64.getDecoder().decode(in.readLine());
        Signature vf = Signature.getInstance("SHA256withECDSA");
        vf.initVerify(KeyFactory.getInstance("EC").generatePublic(new X509EncodedKeySpec(nodeIdPub)));
        vf.update(("tw-auth|" + peer + "|" + mine).getBytes(StandardCharsets.UTF_8));
        System.out.println("SIGOK:" + vf.verify(nodeSig));
        System.out.println("ADDRN:" + hex(MessageDigest.getInstance("SHA-256").digest(nodeIdPub)).substring(0, 32));

        Signature sg = Signature.getInstance("SHA256withECDSA"); sg.initSign(id.getPrivate());
        sg.update(("tw-auth|" + mine + "|" + peer).getBytes(StandardCharsets.UTF_8));
        System.out.println("IDPUB:" + b64(id.getPublic().getEncoded()));
        System.out.println("SIG:" + b64(sg.sign()));
        System.out.println("ADDRJ:" + hex(MessageDigest.getInstance("SHA-256").digest(id.getPublic().getEncoded())).substring(0, 32));
    }
}
