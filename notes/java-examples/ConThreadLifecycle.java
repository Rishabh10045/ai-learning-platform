import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

// A thread's life: NEW → RUNNABLE → (BLOCKED | WAITING | TIMED_WAITING) → TERMINATED, plus interrupts, join and
// the Java 21 thread builders. Every state below is observed by polling getState() until it is reached, so the
// output is the same on every run. Run: java notes/java-examples/ConThreadLifecycle.java
public class ConThreadLifecycle {
    static final Object seatLock = new Object();

    static void awaitState(Thread t, Thread.State s) throws InterruptedException {
        while (t.getState() != s) Thread.sleep(1);
    }

    public static void main(String[] args) throws Exception {
        Thread worker = new Thread(() -> { synchronized (seatLock) { /* wants the lock main holds */ } }, "seat-worker");
        System.out.println("created:   " + worker.getState());                    // NEW: start() not called yet
        synchronized (seatLock) {
            worker.start();
            awaitState(worker, Thread.State.BLOCKED);
            System.out.println("waiting for a monitor: " + worker.getState());   // BLOCKED on seatLock
        }
        worker.join();
        System.out.println("after join: " + worker.getState());                 // TERMINATED

        CountDownLatch go = new CountDownLatch(1);
        Thread waiter = Thread.ofPlatform().name("latch-waiter").start(() -> {
            try { go.await(); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
        });
        awaitState(waiter, Thread.State.WAITING);
        System.out.println("latch.await(): " + waiter.getState());              // WAITING (no timeout)
        go.countDown();
        waiter.join();

        Thread sleeper = Thread.ofPlatform().name("sleeper").start(() -> {
            try {
                Thread.sleep(60_000);
                System.out.println("never printed");
            } catch (InterruptedException e) {
                // sleep() clears the interrupt flag when it throws; restore it so callers can still see it
                System.out.println("sleeper interrupted, flag after catch=" + Thread.currentThread().isInterrupted());
                Thread.currentThread().interrupt();
                System.out.println("flag restored=" + Thread.currentThread().isInterrupted());
            }
        });
        awaitState(sleeper, Thread.State.TIMED_WAITING);
        System.out.println("sleep(60s): " + sleeper.getState());                 // TIMED_WAITING
        sleeper.interrupt();
        sleeper.join();

        // start() twice is illegal; run() would just execute on the caller thread.
        try { sleeper.start(); } catch (IllegalThreadStateException e) { System.out.println("start() twice: IllegalThreadStateException"); }
        String[] ranOn = new String[1];
        Thread direct = new Thread(() -> ranOn[0] = Thread.currentThread().getName(), "never-started");
        direct.run();
        System.out.println("run() executed on: " + ranOn[0]);

        // Java 21 builders: platform and virtual threads share the Thread API.
        AtomicInteger done = new AtomicInteger();
        Thread v = Thread.ofVirtual().name("v-booking-", 1).start(done::incrementAndGet);
        v.join();
        System.out.println("virtual thread " + v.getName() + " isVirtual=" + v.isVirtual() + " daemon=" + v.isDaemon() + " done=" + done.get());
        Thread p = Thread.ofPlatform().daemon(false).name("p-report").unstarted(() -> {});
        System.out.println("platform thread " + p.getName() + " isVirtual=" + p.isVirtual() + " daemon=" + p.isDaemon() + " state=" + p.getState());
    }
}
