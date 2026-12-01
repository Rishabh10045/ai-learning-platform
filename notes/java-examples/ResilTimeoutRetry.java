import java.util.*;

// Timeouts and retries on a simulated clock. Without a timeout, a hung dependency holds every request thread.
// Retries need a budget: exponential backoff with full jitter, a cap, and only for idempotent, retryable failures.
// Retrying at every layer multiplies load (3 layers x 3 attempts = 27 calls).
public class ResilTimeoutRetry {
    public static void main(String[] args) {
        int threads = 200, rps = 100;
        System.out.println("dependency hangs for 30 s, pool of " + threads + " threads, " + rps + " req/s:");
        System.out.println("  no timeout   -> pool exhausted after " + (threads / rps) + " s, every endpoint stalls");
        System.out.println("  500 ms timeout -> about " + (rps / 2) + " threads busy on it, the other " + (threads - rps / 2) + " keep serving other endpoints");

        Random random = new Random(42);
        long base = 100, cap = 2000;
        StringBuilder sb = new StringBuilder();
        long total = 0;
        for (int attempt = 0; attempt < 4; attempt++) {
            long ceiling = Math.min(cap, base * (1L << attempt));
            long sleep = (long) (random.nextDouble() * ceiling);       // full jitter: uniform in [0, ceiling)
            total += sleep;
            sb.append("  retry ").append(attempt + 1).append(": ceiling ").append(ceiling).append(" ms, sleep ").append(sleep).append(" ms\n");
        }
        System.out.print("exponential backoff with full jitter (base 100 ms, cap 2 s):\n" + sb);
        System.out.println("  total wait " + total + " ms, inside a 5 s deadline budget: " + (total < 5000));

        int layers = 3, attempts = 3, calls = 1;
        for (int i = 0; i < layers; i++) calls *= attempts;
        System.out.println("retries at gateway, service and client (3 attempts each): " + calls + " calls to the database per user request");

        for (String failure : List.of("connect timeout on GET", "503 on GET", "400 validation on POST", "read timeout on POST /payments without idempotency key", "read timeout on POST /payments with Idempotency-Key"))
            System.out.println(String.format("%-55s -> %s", failure, retryable(failure) ? "retry" : "do not retry"));
    }

    static boolean retryable(String f) {
        if (f.contains("400")) return false;
        if (f.contains("POST") && !f.contains("Idempotency-Key")) return false;   // the first attempt may have succeeded
        return true;
    }
}
