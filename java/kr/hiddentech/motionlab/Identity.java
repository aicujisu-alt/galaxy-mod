package kr.hiddentech.motionlab;

import android.content.Context;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.math.BigInteger;
import java.nio.file.Files;
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.PrivateKey;
import java.security.PublicKey;
import java.security.SecureRandom;
import java.security.Signature;
import java.security.cert.CertificateFactory;
import java.security.cert.X509Certificate;
import java.security.interfaces.RSAPrivateCrtKey;
import java.security.spec.PKCS8EncodedKeySpec;
import java.security.spec.RSAPublicKeySpec;
import java.util.Date;
import org.bouncycastle.asn1.ASN1Encodable;
import org.bouncycastle.asn1.ASN1Integer;
import org.bouncycastle.asn1.ASN1ObjectIdentifier;
import org.bouncycastle.asn1.DERBitString;
import org.bouncycastle.asn1.DERNull;
import org.bouncycastle.asn1.DERSequence;
import org.bouncycastle.asn1.x500.X500Name;
import org.bouncycastle.asn1.x509.AlgorithmIdentifier;
import org.bouncycastle.asn1.x509.SubjectPublicKeyInfo;
import org.bouncycastle.asn1.x509.TBSCertificate;
import org.bouncycastle.asn1.x509.Time;
import org.bouncycastle.asn1.x509.V3TBSCertificateGenerator;

/** ADB identity. The key is kept in app-private storage so pairing is needed only once. */
final class Identity {
    final X509Certificate certificate;
    final PrivateKey key;

    static File file(Context context) {
        return new File(context.getNoBackupFilesDir(), "adb.key");
    }

    Identity(Context context) throws Exception {
        File file = file(context);
        PublicKey open;
        if (file.exists()) {
            KeyFactory rsa = KeyFactory.getInstance("RSA");
            key = rsa.generatePrivate(new PKCS8EncodedKeySpec(Files.readAllBytes(file.toPath())));
            RSAPrivateCrtKey crt = (RSAPrivateCrtKey) key;
            open = rsa.generatePublic(new RSAPublicKeySpec(crt.getModulus(), crt.getPublicExponent()));
        } else {
            KeyPairGenerator maker = KeyPairGenerator.getInstance("RSA");
            maker.initialize(2048);
            KeyPair pair = maker.generateKeyPair();
            key = pair.getPrivate();
            open = pair.getPublic();
            File part = new File(file.getPath() + ".part");
            try (FileOutputStream out = new FileOutputStream(part)) {
                out.write(key.getEncoded());
                out.getFD().sync();
            }
            if (!part.renameTo(file)) throw new IllegalStateException();
        }
        certificate = certify(open);
    }

    private X509Certificate certify(PublicKey open) throws Exception {
        X500Name name = new X500Name("CN=Motion Lab");
        AlgorithmIdentifier algorithm = new AlgorithmIdentifier(
            new ASN1ObjectIdentifier("1.2.840.113549.1.1.11"), DERNull.INSTANCE);
        long now = System.currentTimeMillis();
        V3TBSCertificateGenerator maker = new V3TBSCertificateGenerator();
        maker.setSignature(algorithm);
        maker.setSerialNumber(new ASN1Integer(new BigInteger(120, new SecureRandom()).add(BigInteger.ONE)));
        maker.setIssuer(name);
        maker.setSubject(name);
        maker.setStartDate(new Time(new Date(now - 3600000L)));
        maker.setEndDate(new Time(new Date(now + 86400000L)));
        maker.setSubjectPublicKeyInfo(SubjectPublicKeyInfo.getInstance(open.getEncoded()));
        TBSCertificate body = maker.generateTBSCertificate();
        Signature signer = Signature.getInstance("SHA256withRSA");
        signer.initSign(key);
        signer.update(body.getEncoded("DER"));
        byte[] der = new DERSequence(new ASN1Encodable[] {
            body, algorithm, new DERBitString(signer.sign())}).getEncoded("DER");
        X509Certificate made = (X509Certificate) CertificateFactory.getInstance("X.509")
            .generateCertificate(new ByteArrayInputStream(der));
        made.verify(open);
        return made;
    }
}
