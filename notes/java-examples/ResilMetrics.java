import java.util.*;

// What a Micrometer Timer and Counter give you, and why averages and high-cardinality tags mislead.
// Latencies below are a fixed sample: most requests are fast, a few are very slow.
public class ResilMetrics {
    static long percentile(List<Long> sorted, double p) {
        int idx = (int) Math.ceil(p / 100.0 * sorted.size()) - 1;
        return sorted.get(Math.max(0, idx));
    }

    public static void main(String[] args) {
        List<Long> latencies = new ArrayList<>();
        for (int i = 0; i < 950; i++) latencies.add(40L + (i % 20));    // 40-59 ms
        for (int i = 0; i < 40; i++) latencies.add(300L + i * 5);        // slow tail
        for (int i = 0; i < 10; i++) latencies.add(2500L + i * 100);     // timeouts waiting on a lock
        Collections.sort(latencies);
        double avg = latencies.stream().mapToLong(Long::longValue).average().orElse(0);
        System.out.println("http.server.requests uri=/bookings count=" + latencies.size());
        System.out.println(String.format("  mean %.1f ms, p50 %d ms, p95 %d ms, p99 %d ms, max %d ms", avg, percentile(latencies, 50), percentile(latencies, 95), percentile(latencies, 99), latencies.get(latencies.size() - 1)));
        System.out.println("  the mean hides that 1 in 100 users waits over 2.5 s");

        int errors = 23;
        System.out.println("RED: rate " + latencies.size() + "/min, errors " + errors + " (" + (errors * 100.0 / latencies.size()) + "%), duration p99 " + percentile(latencies, 99) + " ms");

        int uris = 12, methods = 4, statuses = 6, instances = 10;
        System.out.println("tags uri x method x status x instance = " + (uris * methods * statuses * instances) + " time series (fine)");
        long users = 2_000_000;
        System.out.println("adding a userId tag = " + (uris * methods * statuses * instances * users) + " time series (cardinality explosion)");
        System.out.println("templated uri /bookings/{id} instead of /bookings/8812 keeps the uri tag bounded");
    }
}
