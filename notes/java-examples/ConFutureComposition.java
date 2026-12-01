import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionException;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

class ConFutureComposition {
    public static void main(String[] args) throws Exception {
        CompletableFuture<String> seat = CompletableFuture.completedFuture("A1")
                .thenCompose(id -> CompletableFuture.completedFuture("booked " + id));
        CountDownLatch release = new CountDownLatch(1);
        try (var workers = Executors.newSingleThreadExecutor()) {
            CompletableFuture<String> result = new CompletableFuture<>();
            var work = workers.submit(() -> {
                release.await();
                result.complete("late");
                return "worker finished";
            });
            boolean timedOut = false;
            try {
                result.orTimeout(50, TimeUnit.MILLISECONDS).join();
            } catch (CompletionException e) {
                if (!(e.getCause() instanceof TimeoutException)) throw e;
                timedOut = true;
            } finally {
                release.countDown();
            }
            if (!timedOut || !result.isCompletedExceptionally()) {
                throw new AssertionError("Future did not retain its timeout");
            }
            System.out.println("composed: " + seat.join());
            System.out.println("future timed out: " + timedOut);
            System.out.println("underlying work: " + work.get(5, TimeUnit.SECONDS));
        }
    }
}
