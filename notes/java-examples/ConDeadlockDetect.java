import java.lang.management.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.locks.ReentrantLock;

// A real deadlock between two transfers that lock accounts in opposite order, found with ThreadMXBean the same way a
// thread dump (jstack / jcmd Thread.print) reports it; then two fixes: one global lock order, and tryLock with back-off.
// The deadlocked threads are daemons, so the JVM still exits. Run: java notes/java-examples/ConDeadlockDetect.java
public class ConDeadlockDetect {
    record Account(String id, Object monitor) {}

    public static void main(String[] args) throws Exception {
        Account a = new Account("ACC-A", new Object()), b = new Account("ACC-B", new Object());
        CountDownLatch bothHoldFirst = new CountDownLatch(2);
        startDaemon("transfer-A-to-B", () -> lockBoth(a, b, bothHoldFirst));
        startDaemon("transfer-B-to-A", () -> lockBoth(b, a, bothHoldFirst));

        ThreadMXBean mx = ManagementFactory.getThreadMXBean();
        long[] ids;
        while ((ids = mx.findDeadlockedThreads()) == null) Thread.sleep(5);
        List<String> report = new ArrayList<>();
        for (ThreadInfo info : mx.getThreadInfo(ids))
            report.add(info.getThreadName() + " " + info.getThreadState() + " waiting for a lock held by " + info.getLockOwnerName());
        Collections.sort(report);
        System.out.println("deadlocked threads: " + ids.length);
        report.forEach(line -> System.out.println("  " + line));

        // Fix 1: every transfer locks the account with the smaller id first, so no cycle can form.
        Account c = new Account("ACC-C", new Object()), d = new Account("ACC-D", new Object());
        int[] done = new int[1];
        Thread x = new Thread(() -> { for (int i = 0; i < 10_000; i++) ordered(c, d, done); });
        Thread y = new Thread(() -> { for (int i = 0; i < 10_000; i++) ordered(d, c, done); });
        x.start(); y.start(); x.join(); y.join();
        System.out.println("ordered locking, 20000 opposite transfers finished: " + done[0]);

        // Fix 2: tryLock with a timeout and back-off; a transfer that cannot get both locks releases and retries.
        ReentrantLock l1 = new ReentrantLock(), l2 = new ReentrantLock();
        int[] ok = new int[1];
        Thread p = new Thread(() -> { for (int i = 0; i < 2_000; i++) tryBoth(l1, l2, ok); });
        Thread q = new Thread(() -> { for (int i = 0; i < 2_000; i++) tryBoth(l2, l1, ok); });
        p.start(); q.start(); p.join(); q.join();
        System.out.println("tryLock with back-off, 4000 opposite transfers finished: " + ok[0]);
    }

    static void startDaemon(String name, Runnable r) { Thread t = new Thread(r, name); t.setDaemon(true); t.start(); }

    static void lockBoth(Account first, Account second, CountDownLatch bothHoldFirst) {
        synchronized (first.monitor()) {
            bothHoldFirst.countDown();
            try { bothHoldFirst.await(); } catch (InterruptedException e) { return; }
            synchronized (second.monitor()) { System.out.println("never reached"); }
        }
    }

    static void ordered(Account from, Account to, int[] done) {
        Account first = from.id().compareTo(to.id()) < 0 ? from : to, second = first == from ? to : from;
        synchronized (first.monitor()) { synchronized (second.monitor()) { done[0]++; } }
    }

    static void tryBoth(ReentrantLock first, ReentrantLock second, int[] ok) {
        while (true) {
            if (first.tryLock()) {
                try {
                    if (second.tryLock()) {
                        try { ok[0]++; return; } finally { second.unlock(); }
                    }
                } finally { first.unlock(); }
            }
            try { Thread.sleep(0, ThreadLocalRandom.current().nextInt(1, 1000)); } catch (InterruptedException e) { return; }
        }
    }
}
