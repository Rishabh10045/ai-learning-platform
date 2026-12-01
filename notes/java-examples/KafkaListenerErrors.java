import java.util.*;

// What Spring Kafka's DefaultErrorHandler does for a record listener: retry the failed record with a backoff,
// then hand it to a recoverer (for example DeadLetterPublishingRecoverer) and commit past it. Offsets are committed
// only after the listener returns, so a crash replays records: at-least-once.
public class KafkaListenerErrors {
    record Rec(long offset, String value) {}

    static int paymentCalls = 0;
    static void listener(Rec r) {
        if (r.value().equals("timeout-once") && paymentCalls++ == 0) throw new IllegalStateException("payment gateway timeout");
        if (r.value().equals("invalid")) throw new IllegalArgumentException("validation failed");
    }

    public static void main(String[] args) {
        List<Rec> batch = List.of(new Rec(40, "ok"), new Rec(41, "timeout-once"), new Rec(42, "invalid"), new Rec(43, "ok"));
        long[] backoff = {1000, 2000};                      // FixedBackOff/ExponentialBackOff: 2 retries
        Set<Class<?>> notRetryable = Set.of(IllegalArgumentException.class);
        long committed = 40;
        List<String> dlt = new ArrayList<>();
        for (Rec r : batch) {
            int attempt = 0;
            while (true) {
                try {
                    listener(r);
                    System.out.println("offset " + r.offset() + " ok" + (attempt > 0 ? " after " + attempt + " retry" : ""));
                    break;
                } catch (RuntimeException e) {
                    boolean retryable = !notRetryable.contains(e.getClass());
                    if (retryable && attempt < backoff.length) {
                        System.out.println("offset " + r.offset() + " failed (" + e.getMessage() + "), retry in " + backoff[attempt] + " ms");
                        attempt++;
                        continue;
                    }
                    dlt.add(r.offset() + ":" + e.getMessage());
                    System.out.println("offset " + r.offset() + " " + (retryable ? "retries exhausted" : "not retryable") + " -> orders.DLT");
                    break;
                }
            }
            committed = r.offset() + 1;
        }
        System.out.println("committed offset " + committed + ", dead letters " + dlt);
        System.out.println("crash before commit -> the same records are delivered again, so the listener must be idempotent");
    }
}
