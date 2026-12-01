import java.util.*;

// A Redis lock is SET lock:seat-A1 <token> NX PX 5000. If the holder pauses longer than the TTL (GC, network),
// another client gets the lock and both believe they own it. A fencing token (a number that grows with every
// acquisition) lets the storage reject the stale writer. Also: an atomic fixed-window rate limit with INCR + EXPIRE.
public class RedisLockFencing {
    static String lockOwner = null; static long lockExpires = 0; static long fence = 0; static long now = 0;

    static OptionalLong acquire(String client, long ttlMs) {           // SET NX PX, plus INCR fence:seat-A1
        if (lockOwner != null && lockExpires > now) return OptionalLong.empty();
        lockOwner = client; lockExpires = now + ttlMs;
        return OptionalLong.of(++fence);
    }
    static boolean release(String client) {                             // Lua: delete only if the value is still mine
        if (client.equals(lockOwner) && lockExpires > now) { lockOwner = null; return true; }
        return false;
    }

    static long highestSeen = 0; static String seatOwner = "free";
    static String write(String client, long token) {                    // the database checks the fencing token
        if (token < highestSeen) return client + " write rejected: token " + token + " < " + highestSeen;
        highestSeen = token; seatOwner = client; return client + " wrote seat A1 with token " + token;
    }

    static final Map<String, Long> counters = new HashMap<>(); static final Map<String, Long> ttl = new HashMap<>();
    static boolean allow(String user, int limit, long windowMs) {
        String key = "rate:" + user + ":" + (now / windowMs);           // INCR key; if result == 1 then PEXPIRE key window
        long n = counters.merge(key, 1L, Long::sum);
        if (n == 1) ttl.put(key, now + windowMs);
        return n <= limit;
    }

    public static void main(String[] args) {
        long t1 = acquire("api-1", 5000).getAsLong();
        System.out.println("t=0s    api-1 acquires lock, fencing token " + t1);
        now = 7000;   // api-1 stalls in a 7 s GC pause; the lock expires at 5 s
        long t2 = acquire("api-2", 5000).getAsLong();
        System.out.println("t=7s    api-2 acquires lock, fencing token " + t2);
        System.out.println("t=7.1s  " + write("api-2", t2));
        now = 7200;
        System.out.println("t=7.2s  api-1 wakes up: " + write("api-1", t1));
        System.out.println("t=7.2s  api-1 release -> " + release("api-1") + " (not its lock any more)");
        System.out.println("seat A1 owner " + seatOwner);

        now = 0; int allowed = 0, denied = 0;
        for (int i = 0; i < 7; i++) { if (allow("deepak", 5, 60_000)) allowed++; else denied++; now += 1000; }
        System.out.println("rate limit 5/min: allowed " + allowed + ", denied " + denied);
        now = 60_000;
        System.out.println("next window at t=60s allowed: " + allow("deepak", 5, 60_000));
    }
}
