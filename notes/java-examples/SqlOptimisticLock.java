import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

// Optimistic locking: UPDATE seat SET owner=?, version=version+1 WHERE id=? AND version=?
// Only one of many concurrent claims can match the old version; the rest see 0 rows updated.
public class SqlOptimisticLock {
    static final class SeatRow {
        String owner = null;
        int version = 0;
        // Models one atomic UPDATE ... WHERE version = expected. Returns rows updated.
        synchronized int updateIfVersion(String newOwner, int expected) {
            if (version != expected || owner != null) return 0;
            owner = newOwner; version++;
            return 1;
        }
    }

    public static void main(String[] args) throws Exception {
        SeatRow a1 = new SeatRow();
        AtomicInteger won = new AtomicInteger(), lost = new AtomicInteger();
        CountDownLatch start = new CountDownLatch(1);
        try (ExecutorService pool = Executors.newVirtualThreadPerTaskExecutor()) {
            List<Future<?>> tasks = new ArrayList<>();
            for (int i = 1; i <= 500; i++) {
                String user = "U" + i;
                tasks.add(pool.submit(() -> {
                    int seen = 0;                 // every caller read version 0 before the race
                    start.await();
                    if (a1.updateIfVersion(user, seen) == 1) won.incrementAndGet(); else lost.incrementAndGet();
                    return null;
                }));
            }
            start.countDown();
            for (Future<?> f : tasks) f.get();
        }
        System.out.println("claims=500 won=" + won.get() + " lost=" + lost.get() + " version=" + a1.version);
        System.out.println("owner set once: " + (a1.owner != null));
        System.out.println("losers get 0 rows updated -> map to 409 Conflict, do not retry blindly");
    }
}
