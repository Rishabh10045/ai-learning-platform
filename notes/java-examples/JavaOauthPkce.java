import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;

// OAuth 2.0 Authorization Code flow with PKCE (RFC 7636), modelled end to end with an in-memory authorization server.
// Uses the RFC 7636 Appendix B test vector so the S256 challenge can be checked against the spec.
public class JavaOauthPkce {
    static String s256(String verifier) throws Exception {
        byte[] hash = MessageDigest.getInstance("SHA-256").digest(verifier.getBytes(StandardCharsets.US_ASCII));
        return Base64.getUrlEncoder().withoutPadding().encodeToString(hash);
    }
    record AuthRequest(String clientId, String redirectUri, String scope, String state, String challenge) {}
    static final Map<String, AuthRequest> codes = new HashMap<>();

    static String authorize(AuthRequest r) { codes.put("code-123", r); return r.redirectUri() + "?code=code-123&state=" + r.state(); }
    static String token(String code, String verifier, String redirectUri) throws Exception {
        AuthRequest r = codes.remove(code);                               // codes are single-use
        if (r == null) return "400 invalid_grant (code unknown or already used)";
        if (!r.redirectUri().equals(redirectUri)) return "400 invalid_grant (redirect_uri mismatch)";
        if (!s256(verifier).equals(r.challenge())) return "400 invalid_grant (PKCE verifier does not match)";
        return "200 {access_token: short-lived JWT, id_token: OIDC identity (scope " + r.scope() + "), refresh_token: rotated}";
    }

    public static void main(String[] args) throws Exception {
        String verifier = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";        // RFC 7636 Appendix B
        String challenge = s256(verifier);
        System.out.println("code_challenge = " + challenge);
        System.out.println("matches RFC 7636 example: " + challenge.equals("E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM"));
        String redirect = authorize(new AuthRequest("study-desk-spa", "https://app.example.in/cb", "openid profile", "xyz42", challenge));
        System.out.println("browser redirected to: " + redirect);
        System.out.println("state echoed back matches: " + redirect.endsWith("state=xyz42"));
        AuthRequest stolen = new AuthRequest("study-desk-spa", "https://app.example.in/cb", "openid", "s", challenge);
        codes.put("code-999", stolen);
        System.out.println("attacker with stolen code, no verifier: " + token("code-999", "guessed-verifier", "https://app.example.in/cb"));
        System.out.println("real client exchange: " + token("code-123", verifier, "https://app.example.in/cb"));
        System.out.println("replay same code: " + token("code-123", verifier, "https://app.example.in/cb"));
    }
}
