import java.util.*;

// Externalized configuration precedence, modelled: later sources override earlier ones, profile-specific files override
// the base file, environment variables override files, command-line arguments override everything shown here.
public class JavaProfilesConfig {
    public static void main(String[] args) {
        Map<String, String> applicationYml = Map.of("app.payment.url", "http://localhost:9000", "app.pool.size", "10", "app.feature.recall", "false");
        Map<String, String> applicationProdYml = Map.of("app.payment.url", "https://pay.internal", "app.pool.size", "40");
        Map<String, String> envVars = Map.of("APP_POOL_SIZE", "60");          // relaxed binding: APP_POOL_SIZE -> app.pool.size
        Map<String, String> cli = Map.of("app.feature.recall", "true");

        for (String profile : List.of("default", "prod")) {
            List<Map.Entry<String, Map<String, String>>> sources = new ArrayList<>();
            sources.add(Map.entry("application.yml", applicationYml));
            if (profile.equals("prod")) sources.add(Map.entry("application-prod.yml", applicationProdYml));
            sources.add(Map.entry("environment", relaxed(envVars)));
            sources.add(Map.entry("command line", cli));
            Map<String, String> resolved = new TreeMap<>(), from = new TreeMap<>();
            for (var s : sources) s.getValue().forEach((k, v) -> { resolved.put(k, v); from.put(k, s.getKey()); });
            System.out.println("profile=" + profile);
            resolved.forEach((k, v) -> System.out.println("  " + k + " = " + v + "   <- " + from.get(k)));
        }
    }
    static Map<String, String> relaxed(Map<String, String> env) {
        Map<String, String> out = new HashMap<>();
        env.forEach((k, v) -> out.put(k.toLowerCase().replace('_', '.'), v));
        return out;
    }
}
