/**
 * Key-value store with per-key TTL. Expiry is lazy (get checks the deadline) plus active (sweep pops a min-heap of
 * deadlines). Overwrites bump a version, so stale heap entries are skipped instead of deleting the new value.
 * The clock is injected as a LongSupplier so the trace is deterministic. One lock guards map and heap together.
 * Run: java notes/java-examples/LldKvTtl.java
 */
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.PriorityQueue;
import java.util.concurrent.locks.ReentrantLock;
import java.util.function.LongSupplier;

public class LldKvTtl {
    record Entry(String value, long expiresAt, long version) {}
    record Deadline(long at, String key, long version) {}

    static final class TtlStore {
        private final Map<String, Entry> map = new HashMap<>();
        private final PriorityQueue<Deadline> heap = new PriorityQueue<>((a, b) -> Long.compare(a.at(), b.at()));
        private final ReentrantLock lock = new ReentrantLock();
        private final LongSupplier clock;
        private long versions;

        TtlStore(LongSupplier clock) { this.clock = clock; }

        /** ttlMillis <= 0 means no expiry. */
        void put(String key, String value, long ttlMillis) {
            lock.lock();
            try {
                long at = ttlMillis > 0 ? clock.getAsLong() + ttlMillis : Long.MAX_VALUE;
                Entry e = new Entry(value, at, ++versions);
                map.put(key, e);
                if (ttlMillis > 0) heap.add(new Deadline(at, key, e.version()));
            } finally { lock.unlock(); }
        }

        Optional<String> get(String key) {
            lock.lock();
            try {
                Entry e = map.get(key);
                if (e == null) return Optional.empty();
                if (clock.getAsLong() >= e.expiresAt()) { map.remove(key); return Optional.empty(); }  // lazy expiry
                return Optional.of(e.value());
            } finally { lock.unlock(); }
        }

        boolean delete(String key) {
            lock.lock();
            try { return map.remove(key) != null; } finally { lock.unlock(); }
        }

        /** Active expiry: removes at most limit due keys, skipping heap entries made stale by an overwrite or delete. */
        int sweep(int limit) {
            lock.lock();
            try {
                int removed = 0;
                long now = clock.getAsLong();
                while (removed < limit && !heap.isEmpty() && heap.peek().at() <= now) {
                    Deadline d = heap.poll();
                    Entry e = map.get(d.key());
                    if (e != null && e.version() == d.version()) { map.remove(d.key()); removed++; }
                }
                return removed;
            } finally { lock.unlock(); }
        }

        int size() { lock.lock(); try { return map.size(); } finally { lock.unlock(); } }
        int pendingDeadlines() { lock.lock(); try { return heap.size(); } finally { lock.unlock(); } }
    }

    public static void main(String[] args) {
        long[] now = {1_000};
        TtlStore store = new TtlStore(() -> now[0]);
        store.put("hold:A1", "U1", 500);
        store.put("hold:A2", "U2", 300);
        store.put("show:42", "Dune", 0);
        System.out.println("t=1000 get hold:A1 " + store.get("hold:A1").orElse("missing"));

        now[0] = 1_300;
        System.out.println("t=1300 get hold:A2 " + store.get("hold:A2").orElse("missing") + ", size " + store.size());

        store.put("hold:A1", "U1", 500);
        System.out.println("t=1300 renewed hold:A1 until 1800, deadlines queued " + store.pendingDeadlines());

        now[0] = 1_600;
        System.out.println("t=1600 sweep removed " + store.sweep(10) + ", get hold:A1 " + store.get("hold:A1").orElse("missing"));

        store.put("hold:B1", "U3", 100);
        store.put("hold:B2", "U4", 100);
        store.put("hold:B3", "U5", 100);
        store.delete("hold:B3");
        now[0] = 1_800;
        System.out.println("t=1800 sweep(limit 2) removed " + store.sweep(2) + ", size " + store.size());
        System.out.println("t=1800 sweep removed " + store.sweep(10) + ", size " + store.size() + ", deadlines queued " + store.pendingDeadlines());
        System.out.println("t=1800 get show:42 " + store.get("show:42").orElse("missing"));
    }
}
