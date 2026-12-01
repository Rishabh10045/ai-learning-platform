import java.util.*;
import java.util.function.*;

// A plain-Java model of what SpringApplication.run does, in the event order documented by Spring Boot:
// starting -> environment prepared -> context initialized -> prepared (bean definitions loaded) -> refresh
// (beans created, web server started, ContextRefreshedEvent) -> started -> runners -> ready.
// Run: java notes/java-examples/JavaBootStartup.java
public class JavaBootStartup {
    interface Listener { void on(String event); }
    interface Runner { void run(List<String> args); }

    static final List<String> log = new ArrayList<>();
    static void publish(List<Listener> ls, String event) { log.add("event  " + event); ls.forEach(l -> l.on(event)); }

    static class MiniContext {
        final Map<String, Supplier<Object>> definitions = new LinkedHashMap<>();
        final Map<String, Object> singletons = new LinkedHashMap<>();
        void refresh(Map<String, String> env) {
            // invokeBeanFactoryPostProcessors: auto-configuration conditions are evaluated against the environment.
            if (!env.containsKey("spring.datasource.url")) { definitions.remove("dataSource"); log.add("autoconfig  DataSourceAutoConfiguration skipped: no spring.datasource.url"); }
            else log.add("autoconfig  DataSourceAutoConfiguration matched");
            // finishBeanFactoryInitialization: eager singletons are created in dependency order.
            for (var e : definitions.entrySet()) { singletons.put(e.getKey(), e.getValue().get()); log.add("bean   " + e.getKey() + " created"); }
            // The web server is created in onRefresh and started by a SmartLifecycle in finishRefresh, just before ContextRefreshedEvent.
            log.add("server Tomcat started on port " + env.getOrDefault("server.port", "8080"));
        }
    }

    static void run(Map<String, String> env, List<String> args, boolean failInRunner) {
        log.clear();
        List<Listener> listeners = List.of(e -> {});
        try {
            publish(listeners, "ApplicationStartingEvent");
            Map<String, String> environment = new LinkedHashMap<>(env);          // properties, env vars, args, profiles
            args.stream().filter(a -> a.startsWith("--")).forEach(a -> { var kv = a.substring(2).split("=", 2); environment.put(kv[0], kv[1]); });
            publish(listeners, "ApplicationEnvironmentPreparedEvent");
            MiniContext ctx = new MiniContext();                                  // AnnotationConfigServletWebServerApplicationContext
            publish(listeners, "ApplicationContextInitializedEvent");
            ctx.definitions.put("bookingRepository", () -> "repo");               // component scan + @Configuration classes
            ctx.definitions.put("bookingService", () -> "service");
            ctx.definitions.put("dataSource", () -> "pool");
            publish(listeners, "ApplicationPreparedEvent");
            ctx.refresh(environment);
            publish(listeners, "ContextRefreshedEvent");
            publish(listeners, "ApplicationStartedEvent");
            publish(listeners, "AvailabilityChangeEvent LivenessState.CORRECT");
            List<Runner> runners = List.of(
                a -> log.add("runner ApplicationRunner warms the seat cache"),
                a -> { if (failInRunner) throw new IllegalStateException("CommandLineRunner: migration check failed"); log.add("runner CommandLineRunner args=" + a); });
            for (Runner r : runners) r.run(args);
            publish(listeners, "ApplicationReadyEvent");
            publish(listeners, "AvailabilityChangeEvent ReadinessState.ACCEPTING_TRAFFIC");
        } catch (RuntimeException ex) {
            publish(listeners, "ApplicationFailedEvent (" + ex.getMessage() + ")");
            log.add("context closed, process exits with failure");
        }
        log.forEach(l -> System.out.println("  " + l));
    }

    public static void main(String[] args) {
        System.out.println("normal start:");
        run(Map.of("spring.datasource.url", "jdbc:postgresql://db/booking"), List.of("--server.port=9090"), false);
        System.out.println("no datasource url, runner fails:");
        run(Map.of(), List.of(), true);
    }
}
