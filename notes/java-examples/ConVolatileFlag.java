import java.util.concurrent.atomic.AtomicInteger;

// volatile gives visibility and ordering, not atomicity. A volatile stop flag reliably stops a worker; a volatile
// "ready" flag safely publishes data written before it; but count++ on a volatile int is still read-modify-write,
// so concurrent increments can be lost. Lost updates vary per run, so only the invariant is printed.
// Run: java notes/java-examples/ConVolatileFlag.java
public class ConVolatileFlag {
    static volatile boolean running = true;   // visibility: the worker sees the write from main
    static int payload;                        // plain field, published by the volatile write below
    static volatile boolean ready;
    static volatile int volatileCount;         // visible, but ++ is three steps: read, add, write
    static final AtomicInteger atomicCount = new AtomicInteger();

    public static void main(String[] args) throws Exception {
        long[] spins = new long[1];
        Thread worker = new Thread(() -> { while (running) spins[0]++; }, "poller");
        worker.start();
        Thread.sleep(20);
        running = false;                       // without volatile the JIT may hoist the read and loop forever
        worker.join(5_000);
        System.out.println("worker stopped after flag write: " + !worker.isAlive());

        Thread reader = new Thread(() -> {
            while (!ready) Thread.onSpinWait();
            // happens-before: everything main wrote before ready=true is visible after reading ready==true
            System.out.println("reader saw ready=true and payload=" + payload);
        });
        reader.start();
        payload = 42;                          // 1. write data
        ready = true;                          // 2. volatile write publishes it
        reader.join();

        Thread[] incs = new Thread[4];
        for (int t = 0; t < incs.length; t++) {
            incs[t] = new Thread(() -> {
                for (int i = 0; i < 100_000; i++) { volatileCount++; atomicCount.incrementAndGet(); }
            });
            incs[t].start();
        }
        for (Thread t : incs) t.join();
        System.out.println("volatile int after 4 x 100000 ++: <= 400000 is " + (volatileCount <= 400_000) + " (exact total not guaranteed)");
        System.out.println("AtomicInteger after 4 x 100000:   " + atomicCount.get());

        // Single-writer counter: volatile is enough when only one thread writes and others only read.
        System.out.println("rule: volatile for flags and single-writer state; Atomic*/locks for read-modify-write");
    }
}
