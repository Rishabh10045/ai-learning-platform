import java.util.*;
import java.util.concurrent.*;

// Two kinds of starvation. 1) Thread-pool starvation: a task in a 1-thread pool submits a sub-task to the SAME pool and
// waits for it; the only thread is busy waiting, so the sub-task never runs (a real run with a timeout). 2) Lock
// starvation under reader preference: a writer never gets in while readers keep arriving; a fair (FIFO) policy lets it
// in. Part 2 replays arrivals tick by tick so the result is the same on every run.
// Run: java notes/java-examples/ConStarvationPool.java
public class ConStarvationPool {
    public static void main(String[] args) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(1);
        Future<String> outer = pool.submit(() -> {
            Future<String> inner = pool.submit(() -> "price computed");
            try { return inner.get(300, TimeUnit.MILLISECONDS); }
            catch (TimeoutException e) { inner.cancel(false); return "inner task never started: TimeoutException after 300 ms"; }
        });
        System.out.println("same 1-thread pool: " + outer.get());
        pool.shutdown();

        ExecutorService requests = Executors.newFixedThreadPool(1), pricing = Executors.newFixedThreadPool(1);
        Future<String> ok = requests.submit(() -> pricing.submit(() -> "price computed").get(300, TimeUnit.MILLISECONDS));
        System.out.println("separate pool for the sub-task: " + ok.get());
        requests.shutdown(); pricing.shutdown();

        System.out.println("reader preference: " + simulate(false));
        System.out.println("fair FIFO queue:   " + simulate(true));
    }

    // A reader arrives every tick and reads for 3 ticks; one writer arrives at tick 1.
    static String simulate(boolean fair) {
        Deque<String> queue = new ArrayDeque<>();
        List<Integer> readerEnds = new ArrayList<>();
        boolean writerWaiting = false;
        for (int tick = 0; tick < 200; tick++) {
            final int now = tick;
            readerEnds.removeIf(end -> end <= now);
            queue.add("R");
            if (tick == 1) { queue.add("W"); writerWaiting = true; }
            // Admit from the queue. Reader preference lets any reader in while others read; fair stops at a waiting writer.
            for (Iterator<String> it = queue.iterator(); it.hasNext(); ) {
                String next = it.next();
                if (next.equals("W")) {
                    if (readerEnds.isEmpty()) return "writer waited " + (tick - 1) + " ticks, then wrote";
                    if (fair) break;
                    continue;
                }
                if (fair && writerWaiting && queue.peekFirst().equals("W")) break;
                readerEnds.add(tick + 3);
                it.remove();
            }
        }
        return "writer still waiting after 200 ticks (starved), " + readerEnds.size() + " readers active";
    }
}
