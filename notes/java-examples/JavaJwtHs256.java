import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

// A JWT (RFC 7519) signed with HS256, built and verified with the JDK only. Shows the three parts,
// that the payload is only Base64url-encoded (NOT encrypted), and the checks a resource server must make.
public class JavaJwtHs256 {
    static final Base64.Encoder B64 = Base64.getUrlEncoder().withoutPadding();
    static final Base64.Decoder D64 = Base64.getUrlDecoder();
    static final byte[] KEY = "study-desk-demo-key-32-bytes-long!!".getBytes(StandardCharsets.UTF_8);

    static String sign(String data) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256"); mac.init(new SecretKeySpec(KEY, "HmacSHA256"));
        return B64.encodeToString(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
    }
    static String create(String payloadJson) throws Exception {
        String head = B64.encodeToString("{\"alg\":\"HS256\",\"typ\":\"JWT\"}".getBytes(StandardCharsets.UTF_8));
        String body = B64.encodeToString(payloadJson.getBytes(StandardCharsets.UTF_8));
        return head + "." + body + "." + sign(head + "." + body);
    }
    static String verify(String jwt, long now) throws Exception {
        String[] p = jwt.split("\\.");
        if (p.length != 3) return "reject: malformed";
        String header = new String(D64.decode(p[0]), StandardCharsets.UTF_8);
        if (!header.contains("\"alg\":\"HS256\"")) return "reject: unexpected alg " + header;       // never trust alg from the token
        if (!MessageDigest.isEqual(sign(p[0] + "." + p[1]).getBytes(), p[2].getBytes())) return "reject: bad signature";
        String claims = new String(D64.decode(p[1]), StandardCharsets.UTF_8);
        long exp = Long.parseLong(claims.replaceAll(".*\"exp\":(\\d+).*", "$1"));
        if (now >= exp) return "reject: expired";
        if (!claims.contains("\"aud\":\"booking-api\"")) return "reject: wrong audience";
        return "accept: " + claims;
    }

    public static void main(String[] args) throws Exception {
        String token = create("{\"sub\":\"deepak\",\"aud\":\"booking-api\",\"roles\":[\"USER\"],\"exp\":1764583200}");
        String[] parts = token.split("\\.");
        System.out.println("parts: " + parts.length + " (header.payload.signature)");
        System.out.println("payload is readable by anyone: " + new String(D64.decode(parts[1]), StandardCharsets.UTF_8));
        System.out.println(verify(token, 1764580000L));
        String tampered = parts[0] + "." + B64.encodeToString("{\"sub\":\"deepak\",\"aud\":\"booking-api\",\"roles\":[\"ADMIN\"],\"exp\":1764583200}".getBytes()) + "." + parts[2];
        System.out.println(verify(tampered, 1764580000L));
        System.out.println(verify(token, 1764583200L));
        String none = B64.encodeToString("{\"alg\":\"none\"}".getBytes()) + "." + parts[1] + ".";
        System.out.println(verify(none + "x", 1764580000L));
    }
}
