import java.lang.reflect.*;
import java.util.*;
import java.util.concurrent.atomic.*;

// What RestClient/WebClient/OpenFeign setups add around an HTTP call, modelled in plain Java:
// 1) a declarative interface turned into a client by a dynamic proxy (like @HttpExchange interfaces or @FeignClient),
// 2) client-side load balancing over service instances (like Spring Cloud LoadBalancer round robin),
// 3) a per-call timeout and bounded retries with backoff, only for idempotent requests.
// Run: java notes/java-examples/JavaHttpClientResilience.java
public class JavaHttpClientResilience {
    @interface Get { String value(); }
    @interface Post { String value(); }

    interface InventoryClient {
        @Get("/seats/{show}") String seats(String show);
        @Post("/holds") String hold(String show);
    }

    record Response(int status, long latencyMs, String body) {}

    // Simulated instances of "inventory-service": instance-2 is slow on its first call.
    static final Map<String, AtomicInteger> calls = new LinkedHashMap<>();
    static Response send(String instance, String method, String path) {
        int n = calls.computeIfAbsent(instance, k -> new AtomicInteger()).incrementAndGet();
        if (instance.equals("inventory-2") && n == 1) return new Response(200, 3_000, "late");
        if (instance.equals("inventory-3")) return new Response(503, 20, "unavailable");
        return new Response(200, 40, method + " " + path + " ok from " + instance);
    }

    static final List<String> instances = List.of("inventory-1", "inventory-2", "inventory-3");
    static final AtomicInteger rr = new AtomicInteger();
    static String choose() { return instances.get(Math.floorMod(rr.getAndIncrement(), instances.size())); }

    static String call(String method, String path, long timeoutMs, int maxAttempts) {
        boolean idempotent = method.equals("GET");
        long backoff = 100;
        for (int attempt = 1; ; attempt++) {
            String instance = choose();
            Response r = send(instance, method, path);
            String failure = r.latencyMs() > timeoutMs ? "timeout after " + timeoutMs + "ms" : r.status() >= 500 ? "HTTP " + r.status() : null;
            if (failure == null) { System.out.println("    attempt " + attempt + " -> " + instance + ": 200"); return r.body(); }
            System.out.println("    attempt " + attempt + " -> " + instance + ": " + failure);
            if (!idempotent) return "failed (" + method + " is not retried automatically; use an idempotency key)";
            if (attempt == maxAttempts) return "failed after " + attempt + " attempts";
            System.out.println("    backoff " + backoff + "ms");
            backoff *= 2;
        }
    }

    @SuppressWarnings("unchecked")
    static <T> T client(Class<T> api, long timeoutMs, int maxAttempts) {
        return (T) Proxy.newProxyInstance(api.getClassLoader(), new Class<?>[]{api}, (proxy, m, args) -> {
            String method = m.getName().equals("seats") ? "GET" : "POST";
            String template = m.getName().equals("seats") ? "/seats/{show}" : "/holds";
            String path = template.replace("{show}", String.valueOf(args[0]));
            System.out.println("  " + api.getSimpleName() + "." + m.getName() + "(" + args[0] + ") -> " + method + " " + path);
            return call(method, path, timeoutMs, maxAttempts);
        });
    }

    public static void main(String[] args) {
        InventoryClient inventory = client(InventoryClient.class, 1_000, 3);
        System.out.println("result: " + inventory.seats("show-42"));
        System.out.println("result: " + inventory.seats("show-43"));
        System.out.println("result: " + inventory.hold("show-42"));
        System.out.println("result: " + inventory.hold("show-44"));
        System.out.println("calls per instance: " + calls);
    }
}
