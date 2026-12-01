import java.util.*;

// The Spring bean lifecycle order, modelled step by step: instantiate, inject, Aware callbacks,
// BeanPostProcessor before-init, @PostConstruct / afterPropertiesSet, after-init (where proxies are created), use, destroy.
public class JavaBeanLifecycle {
    static final List<String> log = new ArrayList<>();
    interface Service { String call(); }
    static class CacheWarmer implements Service {
        String name; Map<String, String> cache;
        CacheWarmer() { log.add("1 constructor (dependencies not ready for field injection yet)"); }
        void inject(Map<String, String> cache) { this.cache = cache; log.add("2 dependencies injected"); }
        void setBeanName(String n) { name = n; log.add("3 BeanNameAware: " + n); }
        void postConstruct() { cache.put("hot", "warm"); log.add("5 @PostConstruct: cache warmed, size=" + cache.size()); }
        public String call() { return "value=" + cache.get("hot"); }
        void preDestroy() { log.add("8 @PreDestroy: flush and close"); }
    }
    interface BeanPostProcessor { default Object before(Object b) { return b; } default Object after(Object b) { return b; } }

    public static void main(String[] args) {
        BeanPostProcessor timing = new BeanPostProcessor() {
            public Object before(Object b) { log.add("4 postProcessBeforeInitialization"); return b; }
            public Object after(Object b) {
                log.add("6 postProcessAfterInitialization: wrap in proxy");
                Service target = (Service) b;
                return (Service) () -> "[proxy] " + target.call();      // AOP proxies are created here
            }
        };
        CacheWarmer raw = new CacheWarmer();
        raw.inject(new HashMap<>());
        raw.setBeanName("cacheWarmer");
        Object bean = timing.before(raw);
        ((CacheWarmer) bean).postConstruct();
        Service exposed = (Service) timing.after(bean);
        log.add("7 in use: " + exposed.call());
        raw.preDestroy();                                                // context close; prototype beans do NOT get this
        log.forEach(System.out::println);
    }
}
