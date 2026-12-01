import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

// ConcurrentHashMap is thread-safe per operation, not per sequence of operations. get-then-put loses updates under
// contention; merge/compute/computeIfAbsent do the whole read-modify-write atomically for one key. Lost updates vary
// per run, so only invariants are printed. Run: java notes/java-examples/ConChmAtomicOps.java
public class ConChmAtomicOps {
    public static void main(String[] args) throws Exception {
        String[] shows = { "show-1", "show-2", "show-3", "show-4" };
        ConcurrentHashMap<String, Integer> racy = new ConcurrentHashMap<>(), merged = new ConcurrentHashMap<>();
        ConcurrentHashMap<String, LongAdder> adders = new ConcurrentHashMap<>();
        AtomicInteger loaderCalls = new AtomicInteger();
        ConcurrentHashMap<String, String> cache = new ConcurrentHashMap<>();

        try (ExecutorService pool = Executors.newFixedThreadPool(8)) {
            for (int t = 0; t < 8; t++) pool.submit(() -> {
                for (int i = 0; i < 50_000; i++) {
                    String show = shows[i % shows.length];
                    Integer old = racy.get(show);                          // check ...
                    racy.put(show, old == null ? 1 : old + 1);             // ... then act: another thread may have written between
                    merged.merge(show, 1, Integer::sum);                   // atomic per key
                    adders.computeIfAbsent(show, k -> new LongAdder()).increment();
                    cache.computeIfAbsent(show, k -> { loaderCalls.incrementAndGet(); return "seat map of " + k; });
                }
            });
        }                                                                  // close() waits for all tasks (Java 19+)

        int racyTotal = racy.values().stream().mapToInt(Integer::intValue).sum();
        int mergedTotal = merged.values().stream().mapToInt(Integer::intValue).sum();
        long adderTotal = adders.values().stream().mapToLong(LongAdder::sum).sum();
        System.out.println("expected bookings: 400000");
        System.out.println("get + put (racy):     <= 400000 is " + (racyTotal <= 400_000) + " (lost updates possible)");
        System.out.println("merge(k, 1, sum):     " + mergedTotal);
        System.out.println("LongAdder per key:    " + adderTotal);
        System.out.println("computeIfAbsent loader ran once per key: " + loaderCalls.get() + " calls for " + cache.size() + " keys");

        try { merged.put("show-x", null); } catch (NullPointerException e) { System.out.println("null values rejected: NullPointerException"); }
        try { merged.get(null); } catch (NullPointerException e) { System.out.println("null keys rejected: NullPointerException"); }

        // compute returning null removes the mapping; atomic "decrement and delete at zero".
        merged.put("show-9", 1);
        merged.compute("show-9", (k, v) -> v == null || v == 1 ? null : v - 1);
        System.out.println("compute returning null removes the key: " + !merged.containsKey("show-9"));
        System.out.println("mappingCount (long, preferred over size()): " + merged.mappingCount());
        Map<String, Integer> sorted = new TreeMap<>(merged);
        System.out.println("per show: " + sorted);
    }
}
