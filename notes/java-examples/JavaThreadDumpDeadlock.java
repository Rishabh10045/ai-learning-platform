import java.lang.management.*;
import java.util.*;
import java.util.concurrent.*;

// Reading a thread dump programmatically: create a lock-ordering deadlock, then find it like jstack does.
public class JavaThreadDumpDeadlock {
    static final Object seatLock = new Object(), paymentLock = new Object();

    public static void main(String[] args) throws Exception {
        CountDownLatch bothHoldOne = new CountDownLatch(2);
        Thread booking = new Thread(() -> lockBoth(seatLock, paymentLock, bothHoldOne), "booking-worker");
        Thread refund = new Thread(() -> lockBoth(paymentLock, seatLock, bothHoldOne), "refund-worker");
        booking.setDaemon(true); refund.setDaemon(true);                 // daemon so the demo JVM can exit
        booking.start(); refund.start();

        ThreadMXBean mx = ManagementFactory.getThreadMXBean();
        long[] ids = null;
        for (int i = 0; i < 200 && ids == null; i++) { Thread.sleep(10); ids = mx.findDeadlockedThreads(); }
        List<String> lines = new ArrayList<>();
        for (ThreadInfo info : mx.getThreadInfo(ids, true, true))
            lines.add("\"" + info.getThreadName() + "\" " + info.getThreadState() + " waiting for lock owned by \"" + info.getLockOwnerName() + "\"");
        Collections.sort(lines);
        System.out.println("Found one Java-level deadlock (" + lines.size() + " threads):");
        lines.forEach(System.out::println);
        System.out.println("fix: always take seatLock before paymentLock, or use tryLock with a timeout");
    }
    static void lockBoth(Object first, Object second, CountDownLatch latch) {
        synchronized (first) {
            latch.countDown();
            try { latch.await(); } catch (InterruptedException e) { return; }
            synchronized (second) { System.out.println("never printed"); }
        }
    }
}
