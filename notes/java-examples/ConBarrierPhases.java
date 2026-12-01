import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicLong;

// CyclicBarrier: N threads meet at the end of each phase; the barrier action runs once per phase (on the last thread
// to arrive) and the barrier resets for the next phase. A timeout breaks the barrier for everyone. Phaser lets parties
// join and leave between phases. Run: java notes/java-examples/ConBarrierPhases.java
public class ConBarrierPhases {
    public static void main(String[] args) throws Exception {
        int parties = 3;
        long[][] partial = new long[3][parties];               // phase x worker
        List<String> log = Collections.synchronizedList(new ArrayList<>());
        int[] phase = { 0 };
        CyclicBarrier barrier = new CyclicBarrier(parties, () -> {
            long sum = Arrays.stream(partial[phase[0]]).sum();  // runs once, after all parties arrived
            log.add("phase " + phase[0] + " done, total seats priced " + sum);
            phase[0]++;
        });
        Thread[] workers = new Thread[parties];
        for (int w = 0; w < parties; w++) {
            final int id = w;
            workers[w] = new Thread(() -> {
                try {
                    for (int p = 0; p < 3; p++) {
                        partial[p][id] = (id + 1) * 100L * (p + 1);   // this worker's slice of the phase
                        barrier.await();                               // wait for the other two
                    }
                } catch (InterruptedException | BrokenBarrierException e) { log.add("worker " + id + " " + e); }
            });
            workers[w].start();
        }
        for (Thread t : workers) t.join();
        log.forEach(System.out::println);
        System.out.println("barrier reusable across phases, broken=" + barrier.isBroken());

        CyclicBarrier pair = new CyclicBarrier(2);
        try { pair.await(100, TimeUnit.MILLISECONDS); }
        catch (TimeoutException e) { System.out.println("await(100 ms) with the second party missing: TimeoutException"); }
        System.out.println("barrier is now broken: " + pair.isBroken());
        try { pair.await(); } catch (BrokenBarrierException e) { System.out.println("next await fails fast: BrokenBarrierException"); }
        pair.reset();
        System.out.println("after reset(): broken=" + pair.isBroken());

        Phaser phaser = new Phaser(1);                          // main is a party
        AtomicLong arrivals = new AtomicLong();
        for (int i = 0; i < 2; i++) {
            phaser.register();
            Thread.ofPlatform().start(() -> {
                arrivals.incrementAndGet();
                phaser.arriveAndAwaitAdvance();                 // phase 0
                arrivals.incrementAndGet();
                phaser.arriveAndDeregister();                   // leave after phase 1
            });
        }
        System.out.println("phaser phase 0 with " + phaser.getRegisteredParties() + " registered parties (main + 2 workers)");
        int p0 = phaser.arriveAndAwaitAdvance();
        System.out.println("phaser advanced to phase " + p0);
        int p1 = phaser.arriveAndAwaitAdvance();
        System.out.println("phaser advanced to phase " + p1 + "; workers deregistered, parties left " + phaser.getRegisteredParties() + ", arrivals " + arrivals.get());
    }
}
