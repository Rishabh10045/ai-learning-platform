import java.util.*;
import java.util.concurrent.*;

// Reactive Streams in the JDK (java.util.concurrent.Flow is the same contract Reactor's Mono/Flux implement):
// the subscriber pulls with request(n), so a slow consumer is never flooded (backpressure).
// Then: why blocking an event-loop thread hurts every request on it.
// Run: java notes/java-examples/JavaReactiveBackpressure.java
public class JavaReactiveBackpressure {
    // A synchronous publisher of seat-price updates that emits only what was requested.
    static final class PricePublisher implements Flow.Publisher<Integer> {
        private final int total;
        PricePublisher(int total) { this.total = total; }
        public void subscribe(Flow.Subscriber<? super Integer> s) {
            s.onSubscribe(new Flow.Subscription() {
                int next = 1; boolean done;
                public void request(long n) {
                    System.out.println("  publisher: request(" + n + ")");
                    for (long i = 0; i < n && !done; i++) {
                        if (next > total) { done = true; s.onComplete(); return; }
                        s.onNext(next++ * 100);
                    }
                    if (next > total && !done) { done = true; s.onComplete(); }
                }
                public void cancel() { done = true; System.out.println("  publisher: cancelled"); }
            });
        }
    }

    static final class BatchingSubscriber implements Flow.Subscriber<Integer> {
        private Flow.Subscription sub; private int inBatch; private final int batch; final List<Integer> got = new ArrayList<>();
        BatchingSubscriber(int batch) { this.batch = batch; }
        public void onSubscribe(Flow.Subscription s) { sub = s; s.request(batch); }
        public void onNext(Integer price) {
            got.add(price);
            if (++inBatch == batch) { inBatch = 0; System.out.println("  subscriber: processed " + got.size() + ", asking for more"); sub.request(batch); }
        }
        public void onError(Throwable t) { System.out.println("  error " + t); }
        public void onComplete() { System.out.println("  subscriber: complete with " + got); }
    }

    public static void main(String[] args) {
        System.out.println("backpressure with request(2):");
        new PricePublisher(5).subscribe(new BatchingSubscriber(2));

        // Event loop model: 1 thread serves 4 requests that each need a 200 ms downstream call.
        System.out.println("event loop, 4 requests, 200 ms downstream call each:");
        System.out.println("  non-blocking: last response at " + simulate(false) + " ms");
        System.out.println("  blocking call on the loop thread: last response at " + simulate(true) + " ms");
    }

    // A discrete-time model of one event-loop thread (virtual clock, so the output is the same on every machine).
    // Non-blocking: the handler starts the I/O and returns; a completion event comes back 200 ms later.
    // Blocking: the handler holds the only loop thread for the whole 200 ms, so requests queue behind each other.
    static long simulate(boolean blocking) {
        long loopFreeAt = 0, lastDone = 0;
        PriorityQueue<Long> completions = new PriorityQueue<>();
        for (int i = 0; i < 4; i++) {
            long start = loopFreeAt;                        // all 4 requests arrive at t=0 and wait for the loop thread
            if (blocking) { loopFreeAt = start + 200; lastDone = loopFreeAt; }
            else { loopFreeAt = start + 1; completions.add(start + 200); }   // ~1 ms of CPU to start the call
        }
        while (!completions.isEmpty()) lastDone = Math.max(lastDone, completions.poll());
        return lastDone;
    }

    static void sleep(long ms) { try { Thread.sleep(ms); } catch (InterruptedException e) { Thread.currentThread().interrupt(); } }
}
