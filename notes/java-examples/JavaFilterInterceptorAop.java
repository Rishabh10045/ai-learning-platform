import java.util.*;
import java.util.function.*;

// Where a Servlet Filter, a Spring MVC HandlerInterceptor and an AOP advice run in one request, modelled in plain Java.
// Filter: around the whole servlet (sees raw request/response, even for 404s and static files).
// Interceptor: inside DispatcherServlet, knows the chosen handler; postHandle is skipped when the handler throws,
// afterCompletion always runs once preHandle returned true, and its ex is null when an exception resolver
// (@ExceptionHandler) handled the failure. AOP: around the bean method, also for non-web callers.
// Run: java notes/java-examples/JavaFilterInterceptorAop.java
public class JavaFilterInterceptorAop {
    static final List<String> trace = new ArrayList<>();

    interface Filter { void doFilter(String path, Runnable chain); }
    interface Interceptor {
        boolean preHandle(String handler);
        void postHandle(String handler);
        void afterCompletion(String handler, Exception ex);
    }

    // AOP proxy around a service method (what @Around on a @Service bean does).
    static Function<Integer, String> proxied(Function<Integer, String> target) {
        return seats -> {
            trace.add("aop    @Around before BookingService.book");
            try { String r = target.apply(seats); trace.add("aop    @AfterReturning"); return r; }
            catch (RuntimeException e) { trace.add("aop    @AfterThrowing " + e.getMessage()); throw e; }
            finally { trace.add("aop    @After (finally)"); }
        };
    }

    static void request(String path, int seats, boolean authenticated) { request(path, seats, authenticated, true); }

    static void request(String path, int seats, boolean authenticated, boolean apiKey) {
        trace.clear();
        Function<Integer, String> service = proxied(n -> { if (n <= 0) throw new IllegalArgumentException("seats must be > 0"); return "booked " + n; });
        Map<String, String> handlers = Map.of("/bookings", "BookingController#create");
        Interceptor timing = new Interceptor() {
            public boolean preHandle(String h) { trace.add("interc preHandle " + h); if (!authenticated) { trace.add("interc preHandle wrote 403 and returned false; controller never runs"); return false; } return true; }
            public void postHandle(String h) { trace.add("interc postHandle (model/view available)"); }
            public void afterCompletion(String h, Exception ex) { trace.add("interc afterCompletion ex=" + (ex == null ? "null" : ex.getClass().getSimpleName())); }
        };
        Runnable dispatcher = () -> {
            String handler = handlers.get(path);
            trace.add("mvc    DispatcherServlet handler=" + handler);
            if (!timing.preHandle(handler)) return;
            Exception failure = null;            // stays null when a resolver handled the exception
            try { trace.add("ctrl   " + service.apply(seats)); timing.postHandle(handler); }
            catch (RuntimeException e) { trace.add("mvc    @ExceptionHandler resolved " + e.getClass().getSimpleName() + " -> 400 problem+json"); }
            finally { timing.afterCompletion(handler, failure); }
        };
        Filter apiKeyFilter = (p, chain) -> { if (!apiKey) { trace.add("filter ApiKeyFilter wrote 401; chain not called, DispatcherServlet never runs"); return; } chain.run(); };
        Filter requestId = (p, chain) -> { trace.add("filter RequestIdFilter in " + p); try { apiKeyFilter.doFilter(p, chain); } finally { trace.add("filter RequestIdFilter out (status written)"); } };
        requestId.doFilter(path, dispatcher);
        System.out.println(path + " seats=" + seats + (authenticated ? "" : " (no token)") + (apiKey ? "" : " (no API key)") + ":");
        trace.forEach(t -> System.out.println("  " + t));
    }

    public static void main(String[] args) {
        request("/bookings", 2, true);
        request("/bookings", 0, true);
        request("/bookings", 2, false);
        request("/bookings", 2, true, false);
    }
}
