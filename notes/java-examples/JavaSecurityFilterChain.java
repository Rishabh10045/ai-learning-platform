import java.util.*;

// Spring Security's model in miniature: a request passes an ordered filter chain; authentication finds WHO you are
// (401 if unknown), authorization decides WHAT you may do (403 if not allowed). Rules are matched in order, first match wins.
public class JavaSecurityFilterChain {
    record Request(String method, String path, String authHeader) {}
    record User(String name, Set<String> roles) {}
    record Rule(String method, String pathPrefix, String requiredRole) {}

    static final Map<String, User> tokens = Map.of("token-deepak", new User("deepak", Set.of("USER")), "token-admin", new User("admin", Set.of("USER", "ADMIN")));
    static final List<Rule> rules = List.of(                              // specific rules first, then broad ones
        new Rule("GET", "/actuator/health", null),
        new Rule("GET", "/shows", null),
        new Rule("*", "/admin", "ADMIN"),
        new Rule("*", "/", "USER"));

    static String handle(Request r) {
        User user = null;
        if (r.authHeader() != null && r.authHeader().startsWith("Bearer ")) {     // authentication filter
            user = tokens.get(r.authHeader().substring(7));
            if (user == null) return "401 invalid token";
        }
        for (Rule rule : rules) {                                                   // authorization filter
            if (!(rule.method().equals("*") || rule.method().equals(r.method())) || !r.path().startsWith(rule.pathPrefix())) continue;
            if (rule.requiredRole() == null) return "200 public";
            if (user == null) return "401 login required";
            return user.roles().contains(rule.requiredRole()) ? "200 ok as " + user.name() : "403 forbidden for " + user.name();
        }
        return "403 denied by default";
    }

    public static void main(String[] args) {
        List<Request> requests = List.of(new Request("GET", "/shows", null), new Request("POST", "/bookings", null),
            new Request("POST", "/bookings", "Bearer token-deepak"), new Request("DELETE", "/admin/shows/7", "Bearer token-deepak"),
            new Request("DELETE", "/admin/shows/7", "Bearer token-admin"), new Request("GET", "/bookings", "Bearer forged"));
        for (Request r : requests) System.out.printf("%-6s %-16s %-20s -> %s%n", r.method(), r.path(), r.authHeader() == null ? "(no token)" : r.authHeader(), handle(r));
    }
}
