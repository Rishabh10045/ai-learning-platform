import java.util.*;

// Actuator health aggregation, modelled: each HealthIndicator reports a status; the endpoint shows the worst one.
// Liveness should NOT include external dependencies; readiness may, so Kubernetes stops traffic without restarting.
public class JavaActuatorHealth {
    enum Status { UP, OUT_OF_SERVICE, DOWN }                             // order = severity
    record Indicator(String name, Status status, boolean inReadiness) {}

    static Status aggregate(List<Indicator> xs) { return xs.stream().map(Indicator::status).max(Comparator.naturalOrder()).orElse(Status.UP); }

    public static void main(String[] args) {
        List<Indicator> indicators = List.of(
            new Indicator("diskSpace", Status.UP, false), new Indicator("db", Status.UP, true),
            new Indicator("redis", Status.DOWN, true), new Indicator("ping", Status.UP, false));
        System.out.println("/actuator/health -> " + aggregate(indicators) + " (HTTP " + (aggregate(indicators) == Status.UP ? 200 : 503) + ")");
        List<Indicator> liveness = indicators.stream().filter(i -> i.name().equals("ping")).toList();
        List<Indicator> readiness = indicators.stream().filter(Indicator::inReadiness).toList();
        System.out.println("/actuator/health/liveness -> " + aggregate(liveness) + "  (container is not restarted)");
        System.out.println("/actuator/health/readiness -> " + aggregate(readiness) + "  (pod removed from the load balancer)");
        Map<String, Double> metrics = new TreeMap<>(Map.of("http.server.requests.count", 1200.0, "http.server.requests.p99.ms", 840.0, "jvm.memory.used.mb", 512.0, "hikaricp.connections.pending", 7.0));
        metrics.forEach((k, v) -> System.out.println("metric " + k + " = " + v));
        System.out.println("expose only health,info,prometheus publicly; keep env,heapdump,threaddump private");
    }
}
