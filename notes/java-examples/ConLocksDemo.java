import java.util.concurrent.*;
import java.util.concurrent.locks.*;

// What java.util.concurrent.locks adds over synchronized: tryLock with a timeout, interruptible waiting, many readers
// with ReentrantReadWriteLock, and StampedLock's optimistic reads. Latches order the threads so the output is fixed.
// Run: java notes/java-examples/ConLocksDemo.java
public class ConLocksDemo {
    public static void main(String[] args) throws Exception {
        ReentrantLock seat = new ReentrantLock();
        CountDownLatch held = new CountDownLatch(1), release = new CountDownLatch(1);
        Thread holder = new Thread(() -> {
            seat.lock();
            try { held.countDown(); release.await(); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            finally { seat.unlock(); }                      // always unlock in finally
        }, "holder");
        holder.start();
        held.await();
        long t0 = System.nanoTime();
        boolean got = seat.tryLock(100, TimeUnit.MILLISECONDS);
        long waited = (System.nanoTime() - t0) / 1_000_000;
        System.out.println("tryLock(100 ms) while another thread holds it: " + got + ", gave up after >= 100 ms: " + (waited >= 100));

        boolean[] interrupted = new boolean[1];
        Thread impatient = new Thread(() -> {
            try { seat.lockInterruptibly(); seat.unlock(); }
            catch (InterruptedException e) { interrupted[0] = true; }
        }, "impatient");
        impatient.start();
        while (!seat.hasQueuedThread(impatient)) Thread.sleep(1);
        impatient.interrupt();                              // synchronized could not be interrupted while blocked
        impatient.join();
        System.out.println("lockInterruptibly() cancelled by interrupt: " + interrupted[0]);
        release.countDown();
        holder.join();

        seat.lock(); seat.lock();                           // reentrant: hold count goes up
        System.out.println("hold count after locking twice: " + seat.getHoldCount());
        seat.unlock(); seat.unlock();

        ReentrantReadWriteLock rw = new ReentrantReadWriteLock();
        CountDownLatch bothReading = new CountDownLatch(2), finish = new CountDownLatch(1);
        Runnable reader = () -> {
            rw.readLock().lock();
            try { bothReading.countDown(); finish.await(); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            finally { rw.readLock().unlock(); }
        };
        Thread r1 = new Thread(reader), r2 = new Thread(reader);
        r1.start(); r2.start();
        bothReading.await();
        System.out.println("readers holding the read lock at the same time: " + rw.getReadLockCount());
        System.out.println("writer tryLock while readers hold it: " + rw.writeLock().tryLock());
        finish.countDown();
        r1.join(); r2.join();
        System.out.println("writer tryLock after readers leave: " + rw.writeLock().tryLock());
        rw.writeLock().unlock();

        StampedLock sl = new StampedLock();
        int[] price = { 250 };
        long stamp = sl.tryOptimisticRead();                // no lock taken, just a version stamp
        int seen = price[0];
        long w = sl.writeLock();
        price[0] = 300;                                     // a writer changes the data meanwhile
        sl.unlockWrite(w);
        boolean valid = sl.validate(stamp);
        System.out.println("optimistic read saw " + seen + ", still valid: " + valid);
        if (!valid) {
            long r = sl.readLock();                         // fall back to a real read lock
            try { seen = price[0]; } finally { sl.unlockRead(r); }
        }
        System.out.println("after fallback to readLock: " + seen);
    }
}
