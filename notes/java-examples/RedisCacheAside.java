import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

// Cache-aside with TTL jitter, and what happens when a hot key expires under load (a stampede):
// every request misses and hits the database. A per-key single flight lets one request load while others wait.
public class RedisCacheAside {
    static final Map<String, String> cache = new ConcurrentHashMap<>();
    static final AtomicInteger dbCalls = new AtomicInteger();

    static String loadFromDb(String key) {
        dbCalls.incrementAndGet();
        try { Thread.sleep(50); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
        return "Dune · 19:30 · ₹300";
    }

    static String naiveGet(String key) {
        String v = cache.get(key);
        if (v != null) return v;
        v = loadFromDb(key);               // every concurrent miss loads
        cache.put(key, v);
        return v;
    }

    static final ConcurrentHashMap<String, CompletableFuture<String>> inFlight = new ConcurrentHashMap<>();
    static String singleFlightGet(String key) {
        String v = cache.get(key);
        if (v != null) return v;
        CompletableFuture<String> mine = new CompletableFuture<>();
        CompletableFuture<String> running = inFlight.putIfAbsent(key, mine);
        if (running != null) return running.join();   // someone else is loading: wait for it
        String again = cache.get(key);                  // a loader may have finished between our miss and putIfAbsent
        if (again != null) { inFlight.remove(key); mine.complete(again); return again; }
        try { v = loadFromDb(key); cache.put(key, v); mine.complete(v); return v; }
        finally { inFlight.remove(key); }
    }

    static int run(boolean singleFlight) throws Exception {
        cache.clear(); dbCalls.set(0);
        int requests = 200;
        CountDownLatch start = new CountDownLatch(1);
        try (ExecutorService pool = Executors.newVirtualThreadPerTaskExecutor()) {
            List<Future<String>> fs = new ArrayList<>();
            for (int i = 0; i < requests; i++) fs.add(pool.submit(() -> { start.await(); return singleFlight ? singleFlightGet("show:7") : naiveGet("show:7"); }));
            start.countDown();
            for (Future<String> f : fs) f.get();
        }
        return dbCalls.get();
    }

    public static void main(String[] args) throws Exception {
        int naive = run(false);
        System.out.println("hot key expired, 200 concurrent requests, naive cache-aside: db calls " + (naive > 1 ? "> 1 (stampede)" : "= 1"));
        System.out.println("same load with single flight per key: db calls " + run(true));

        Random r = new Random(7);
        int base = 300;
        StringBuilder ttls = new StringBuilder();
        for (int i = 0; i < 5; i++) ttls.append(base + r.nextInt(61)).append(i < 4 ? ", " : "");
        System.out.println("TTL 300s + jitter 0-60s for 5 keys cached together: [" + ttls + "] -> they do not all expire at once");

        cache.put("show:7", "Dune · 19:30 · ₹300");
        System.out.println("update price in DB, then DELETE show:7 (not SET) -> next read loads fresh: " + (cache.remove("show:7") != null));
    }
}
