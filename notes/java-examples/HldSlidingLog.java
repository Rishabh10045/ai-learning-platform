/**
 * Rate-limiter case: an exact sliding log per key versus a fixed-window counter, with an injected clock.
 * The log trims old admissions, checks the count and adds the new one in one synchronized step,
 * the same atomic trim/check/add a central owner would run (for example one Redis script per key).
 * Each admission carries its own ID, so two requests with the same timestamp stay distinct.
 * Run: java notes/java-examples/HldSlidingLog.java
 */
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.Map;

public class HldSlidingLog {
    record Admission(long id, long atMillis) {}

    static final class SlidingLog {
        private final int limit;
        private final long windowMillis;
        private final Map<String, Deque<Admission>> logs = new HashMap<>();
        private long nextId = 1;
        SlidingLog(int limit, long windowMillis) { this.limit = limit; this.windowMillis = windowMillis; }

        synchronized boolean tryAcquire(String key, long nowMillis) {
            Deque<Admission> log = logs.computeIfAbsent(key, k -> new ArrayDeque<>());
            while (!log.isEmpty() && log.peekFirst().atMillis() <= nowMillis - windowMillis) log.pollFirst();
            if (log.size() >= limit) return false;
            log.addLast(new Admission(nextId++, nowMillis));
            return true;
        }
    }

    /** The tempting shortcut: one counter per calendar window, reset at each boundary. */
    static final class FixedWindow {
        private final int limit;
        private final long windowMillis;
        private final Map<String, long[]> counters = new HashMap<>();
        FixedWindow(int limit, long windowMillis) { this.limit = limit; this.windowMillis = windowMillis; }

        synchronized boolean tryAcquire(String key, long nowMillis) {
            long window = nowMillis / windowMillis;
            long[] c = counters.computeIfAbsent(key, k -> new long[] { window, 0 });
            if (c[0] != window) { c[0] = window; c[1] = 0; }
            if (c[1] >= limit) return false;
            c[1]++;
            return true;
        }
    }

    public static void main(String[] args) {
        int limit = 5;
        long window = 60_000;
        SlidingLog log = new SlidingLog(limit, window);
        FixedWindow fixed = new FixedWindow(limit, window);

        // Five requests at 0:59 and five more at 1:01: ten requests inside one rolling minute.
        int logAllowed = 0, fixedAllowed = 0;
        for (long t : new long[] { 59_000, 59_000, 59_000, 59_000, 59_000, 61_000, 61_000, 61_000, 61_000, 61_000 }) {
            if (log.tryAcquire("key-A", t)) logAllowed++;
            if (fixed.tryAcquire("key-A", t)) fixedAllowed++;
        }
        System.out.println("10 requests between 0:59 and 1:01 (limit " + limit + " per rolling minute)");
        System.out.println("fixed window allowed " + fixedAllowed + "  <- boundary burst doubles the limit");
        System.out.println("sliding log  allowed " + logAllowed);

        System.out.println("sliding log at 1:58.999 -> " + log.tryAcquire("key-A", 118_999) + " (0:59 entries still inside)");
        System.out.println("sliding log at 1:59.000 -> " + log.tryAcquire("key-A", 119_000) + " (0:59 entries trimmed)");
        System.out.println("other key at 1:01 -> " + log.tryAcquire("key-B", 61_000));
    }
}
