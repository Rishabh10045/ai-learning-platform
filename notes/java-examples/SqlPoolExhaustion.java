import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

// A connection pool modelled as a Semaphore with a borrow timeout (like HikariCP connectionTimeout).
// Holding a connection during a slow remote call exhausts the pool; releasing it first keeps requests flowing.
public class SqlPoolExhaustion {
    static int run(boolean callInsideTransaction) throws Exception {
        Semaphore pool = new Semaphore(5);           // maximumPoolSize = 5
        AtomicInteger timeouts = new AtomicInteger();
        try (ExecutorService ex = Executors.newVirtualThreadPerTaskExecutor()) {
            List<Future<?>> all = new ArrayList<>();
            for (int i = 0; i < 40; i++) {
                all.add(ex.submit(() -> {
                    if (!callInsideTransaction) Thread.sleep(200);               // slow payment call, no connection held
                    if (!pool.tryAcquire(150, TimeUnit.MILLISECONDS)) { timeouts.incrementAndGet(); return null; }
                    try {
                        Thread.sleep(5);                                           // the SQL itself is fast
                        if (callInsideTransaction) Thread.sleep(200);             // slow payment call while holding the connection
                    } finally { pool.release(); }
                    return null;
                }));
            }
            for (Future<?> f : all) f.get();
        }
        return timeouts.get();
    }

    public static void main(String[] args) throws Exception {
        int bad = run(true), good = run(false);
        System.out.println("remote call inside transaction: timeouts=" + (bad > 20 ? "many (" + (bad >= 30 ? "30+" : "20+") + " of 40)" : "few"));
        System.out.println("remote call outside transaction: timeouts=" + (good == 0 ? "0" : good < 10 ? "few" : "many"));
        System.out.println("rule: keep transactions short and never hold a connection across network calls");
    }
}
