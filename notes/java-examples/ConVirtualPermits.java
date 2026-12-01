import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

class ConVirtualPermits {
    public static void main(String[] args) throws Exception {
        Semaphore resource = new Semaphore(2);
        CountDownLatch bothInside = new CountDownLatch(2);
        CountDownLatch release = new CountDownLatch(1);
        AtomicInteger active = new AtomicInteger();
        AtomicInteger peak = new AtomicInteger();
        try (var tasks = Executors.newVirtualThreadPerTaskExecutor()) {
            var results = new java.util.ArrayList<java.util.concurrent.Future<Boolean>>();
            for (int i = 0; i < 4; i++) {
                results.add(tasks.submit(() -> {
                    resource.acquire();
                    try {
                        peak.accumulateAndGet(active.incrementAndGet(), Math::max);
                        bothInside.countDown();
                        release.await();
                        return Thread.currentThread().isVirtual();
                    } finally {
                        active.decrementAndGet();
                        resource.release();
                    }
                }));
            }
            try {
                if (!bothInside.await(5, TimeUnit.SECONDS)) {
                    throw new AssertionError("Timed out waiting for both permits");
                }
                if (resource.tryAcquire()) {
                    resource.release();
                    throw new AssertionError("A third operation entered");
                }
            } finally {
                release.countDown();
            }
            for (var result : results) {
                if (!result.get(5, TimeUnit.SECONDS)) throw new AssertionError("Expected virtual thread");
            }
        }
        if (peak.get() != 2 || resource.availablePermits() != 2) throw new AssertionError("Permit limit");
        System.out.println("virtual tasks finished: 4");
        System.out.println("peak resource use: " + peak.get());
        System.out.println("permits restored: " + resource.availablePermits());
    }
}
