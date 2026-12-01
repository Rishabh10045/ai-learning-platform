import java.util.ArrayDeque;
import java.util.Queue;

// synchronized = mutual exclusion + visibility on one monitor. Shows a correct shared counter, reentrancy,
// which object each form locks, and a wait/notifyAll handoff in a loop. Run: java notes/java-examples/ConSynchronizedCounter.java
public class ConSynchronizedCounter {
    private int seatsSold;
    private final Queue<String> orders = new ArrayDeque<>();

    synchronized void sell() { seatsSold++; }                 // locks `this`
    synchronized int sold() { return seatsSold; }
    synchronized void sellTwo() { sell(); sell(); }           // reentrant: the same thread re-acquires `this`
    static synchronized boolean holdsClassLock() { return Thread.holdsLock(ConSynchronizedCounter.class); }

    void put(String order) {
        synchronized (this) {
            orders.add(order);
            notifyAll();                                       // wake waiters; they re-check the condition
        }
    }

    String take() throws InterruptedException {
        synchronized (this) {
            while (orders.isEmpty()) wait();                   // always wait in a loop: spurious wakeups and races
            return orders.remove();
        }
    }

    public static void main(String[] args) throws Exception {
        ConSynchronizedCounter box = new ConSynchronizedCounter();
        Thread[] sellers = new Thread[4];
        for (int t = 0; t < sellers.length; t++) {
            sellers[t] = new Thread(() -> { for (int i = 0; i < 100_000; i++) box.sell(); });
            sellers[t].start();
        }
        for (Thread t : sellers) t.join();
        System.out.println("4 threads x 100000 synchronized sell(): " + box.sold());

        box.sellTwo();
        System.out.println("reentrant sellTwo() from a synchronized method: " + box.sold());
        System.out.println("static synchronized locks the Class object: " + holdsClassLock());
        synchronized (box) {
            System.out.println("synchronized(box) holds box: " + Thread.holdsLock(box) + ", holds class: " + Thread.holdsLock(ConSynchronizedCounter.class));
        }

        String[] got = new String[2];
        Thread consumer = new Thread(() -> {
            try { got[0] = box.take(); got[1] = box.take(); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
        });
        consumer.start();
        while (consumer.getState() != Thread.State.WAITING) Thread.sleep(1);
        System.out.println("consumer waits on an empty queue: " + consumer.getState());
        box.put("BK-1");
        box.put("BK-2");
        consumer.join();
        System.out.println("consumer took " + got[0] + ", " + got[1] + " in order");

        try { box.notifyAll(); } catch (IllegalMonitorStateException e) {
            System.out.println("notifyAll() without holding the monitor: IllegalMonitorStateException");
        }
    }
}
