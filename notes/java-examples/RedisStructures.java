import java.util.*;

// A tiny single-threaded command loop, like Redis: each command runs to completion before the next one,
// so INCR is atomic while a client-side GET-then-SET loses updates. Also: TTLs, sorted sets and pipelining.
public class RedisStructures {
    static final Map<String, String> strings = new HashMap<>();
    static final Map<String, Long> expiresAt = new HashMap<>();
    static final Map<String, TreeMap<String, Double>> zsets = new HashMap<>();
    static long now = 0;   // ms

    static String get(String k) {
        Long exp = expiresAt.get(k);
        if (exp != null && exp <= now) { strings.remove(k); expiresAt.remove(k); }   // lazy expiry on access
        return strings.get(k);
    }
    static void set(String k, String v, Long pxMs) { strings.put(k, v); if (pxMs != null) expiresAt.put(k, now + pxMs); else expiresAt.remove(k); }
    static long incr(String k) { long v = Long.parseLong(Objects.requireNonNullElse(get(k), "0")) + 1; strings.put(k, Long.toString(v)); return v; }

    static void zadd(String k, double score, String member) { zsets.computeIfAbsent(k, x -> new TreeMap<>()).put(member, score); }
    static List<String> zrevrange(String k, int n) {
        List<Map.Entry<String, Double>> e = new ArrayList<>(zsets.getOrDefault(k, new TreeMap<>()).entrySet());
        e.sort(Map.Entry.<String, Double>comparingByValue().reversed().thenComparing(Map.Entry.comparingByKey()));
        List<String> out = new ArrayList<>();
        for (int i = 0; i < Math.min(n, e.size()); i++) out.add(e.get(i).getKey() + "=" + e.get(i).getValue().intValue());
        return out;
    }

    public static void main(String[] args) {
        // Two clients each add 1000 views. Interleaved GET ... SET (read-modify-write in the client) loses updates.
        set("views:show:7", "0", null);
        for (int i = 0; i < 1000; i++) {
            String a = get("views:show:7"), b = get("views:show:7");          // both read the same value
            set("views:show:7", Long.toString(Long.parseLong(a) + 1), null);
            set("views:show:7", Long.toString(Long.parseLong(b) + 1), null);
        }
        System.out.println("client GET+SET, 2 x 1000 increments -> " + get("views:show:7"));
        set("views:show:7", "0", null);
        for (int i = 0; i < 1000; i++) { incr("views:show:7"); incr("views:show:7"); }
        System.out.println("server INCR,    2 x 1000 increments -> " + get("views:show:7"));

        set("session:abc", "user-42", 30_000L);
        now = 29_999; System.out.println("t=29.999s session:abc -> " + get("session:abc"));
        now = 30_000; System.out.println("t=30.000s session:abc -> " + get("session:abc") + " (expired)");

        zadd("leaderboard", 1200, "asha"); zadd("leaderboard", 900, "deepak"); zadd("leaderboard", 1500, "ravi"); zadd("leaderboard", 1200, "meera");
        zadd("leaderboard", 1600, "deepak");   // score update is O(log n)
        System.out.println("ZREVRANGE leaderboard 0 2 -> " + zrevrange("leaderboard", 3));

        int commands = 100; double rttMs = 0.5;
        System.out.println("100 GETs one by one: " + (commands * rttMs) + " ms of round trips; pipelined: " + rttMs + " ms");
    }
}
