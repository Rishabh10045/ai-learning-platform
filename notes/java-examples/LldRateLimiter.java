/**
 * Fixed window, sliding window and token bucket behind one Limiter interface.
 * Each allow is synchronized on that limiter. main is one thread and calls proveLock.
 * Day 42 is the DSA queue, not these classes. This is not a distributed limiter.
 * Run: java notes/java-examples/LldRateLimiter.java
 * ArrayDeque: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/ArrayDeque.html
 */
import java.util.ArrayDeque;
import java.util.Deque;

public class LldRateLimiter {
    public static void main(String[] args) {
        Limiter fixed = new FixedWindow(2, 10);
        System.out.println("fixed " + fixed.allow(0) + " " + fixed.allow(1) + " " + fixed.allow(2) + " " + fixed.allow(10));
        Limiter sliding = new SlidingWindow(2, 10);
        System.out.println("slide " + sliding.allow(0) + " " + sliding.allow(5) + " " + sliding.allow(9) + " " + sliding.allow(10));
        Limiter bucket = new TokenBucket(2, 1);
        System.out.println("bucket " + bucket.allow(0) + " " + bucket.allow(0) + " " + bucket.allow(0) + " " + bucket.allow(2));
        System.out.println(fixed.proveLock());
    }
}

interface Limiter {
    boolean allow(int now);
    String proveLock();
}

/** Count resets when the window id changes. A burst at the boundary can be twice the limit. */
final class FixedWindow implements Limiter {
    private final int limit;
    private final int width;
    private final Object lock = new Object();
    private int window = Integer.MIN_VALUE;
    private int used;
    FixedWindow(int limit, int width) { this.limit = limit; this.width = width; }
    public boolean allow(int now) {
        synchronized (lock) {
            int id = Math.floorDiv(now, width);
            if (id != window) { window = id; used = 0; }
            if (used >= limit) return false;
            used++;
            return true;
        }
    }
    public String proveLock() {
        synchronized (lock) { return "limiter-lock held " + Thread.holdsLock(lock); }
    }
}

/** Keeps timestamps inside (now - width, now]. */
final class SlidingWindow implements Limiter {
    private final int limit;
    private final int width;
    private final Deque<Integer> hits = new ArrayDeque<>();
    private final Object lock = new Object();
    SlidingWindow(int limit, int width) { this.limit = limit; this.width = width; }
    public boolean allow(int now) {
        synchronized (lock) {
            while (!hits.isEmpty() && hits.peekFirst() <= now - width) hits.removeFirst();
            if (hits.size() >= limit) return false;
            hits.addLast(now);
            return true;
        }
    }
    public String proveLock() {
        synchronized (lock) { return "limiter-lock held " + Thread.holdsLock(lock); }
    }
}

/** Capacity is the burst. One token arrives per time unit, up to capacity. */
final class TokenBucket implements Limiter {
    private final int capacity;
    private final int perUnit;
    private final Object lock = new Object();
    private int tokens;
    private int last;
    private boolean started;
    TokenBucket(int capacity, int perUnit) { this.capacity = capacity; this.perUnit = perUnit; }
    public boolean allow(int now) {
        synchronized (lock) {
            if (!started) { tokens = capacity; last = now; started = true; }
            else if (now > last) {
                tokens = Math.min(capacity, tokens + (now - last) * perUnit);
                last = now;
            }
            if (tokens <= 0) return false;
            tokens--;
            return true;
        }
    }
    public String proveLock() {
        synchronized (lock) { return "limiter-lock held " + Thread.holdsLock(lock); }
    }
}
