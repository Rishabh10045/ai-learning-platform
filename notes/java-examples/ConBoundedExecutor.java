import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Future;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

class ConBoundedExecutor {
    public static void main(String[] args) throws Exception {
        CountDownLatch release = new CountDownLatch(1);
        ThreadPoolExecutor pool = new ThreadPoolExecutor(1, 1, 0, TimeUnit.SECONDS,
                new ArrayBlockingQueue<>(1), new ThreadPoolExecutor.AbortPolicy());
        Future<String> running;
        Future<String> queued;
        boolean rejected = false;
        try {
            running = pool.submit(() -> {
                release.await();
                return "first";
            });
            queued = pool.submit(() -> "second");
            try {
                pool.submit(() -> "third");
            } catch (RejectedExecutionException expected) {
                rejected = true;
            }
        } finally {
            release.countDown();
            pool.shutdown();
        }
        if (!rejected || !pool.awaitTermination(5, TimeUnit.SECONDS)) {
            pool.shutdownNow();
            throw new AssertionError("Expected one rejection and termination");
        }
        System.out.println("accepted: " + running.get() + ", " + queued.get());
        System.out.println("overflow rejected: " + rejected);
    }
}
