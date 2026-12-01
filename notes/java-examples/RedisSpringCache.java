import java.lang.reflect.*;
import java.util.*;

// What Spring's @Cacheable does, modelled with a JDK dynamic proxy: the proxy checks the cache before calling
// the real method. Calls through the proxy are cached; a call from inside the bean (self-invocation) is not.
public class RedisSpringCache {
    interface ShowService { String show(long id); String showWithPrice(long id); void updatePrice(long id, int price); }

    static int dbReads = 0;
    static final Map<Long, Integer> prices = new HashMap<>(Map.of(7L, 300));

    static class RealShowService implements ShowService {
        public String show(long id) { dbReads++; return "show " + id + " ₹" + prices.get(id); }               // @Cacheable("shows")
        public String showWithPrice(long id) { return this.show(id) + " (inner call)"; }                       // calls show() directly
        public void updatePrice(long id, int price) { prices.put(id, price); }                                 // @CacheEvict("shows")
    }

    static final Map<String, Object> shows = new HashMap<>();   // stands in for RedisCache "shows" (TTL 10 min)

    static ShowService proxy(ShowService target) {
        return (ShowService) Proxy.newProxyInstance(ShowService.class.getClassLoader(), new Class<?>[] {ShowService.class}, (p, m, a) -> {
            String key = "shows::" + a[0];                       // default key: the single argument
            switch (m.getName()) {
                case "show": {
                    if (shows.containsKey(key)) return shows.get(key);
                    Object v = m.invoke(target, a);
                    shows.put(key, v);
                    return v;
                }
                case "updatePrice": { Object v = m.invoke(target, a); shows.remove(key); return v; }   // evict after the method succeeds
                default: return m.invoke(target, a);
            }
        });
    }

    public static void main(String[] args) {
        ShowService svc = proxy(new RealShowService());
        System.out.println(svc.show(7) + "  dbReads=" + dbReads);
        System.out.println(svc.show(7) + "  dbReads=" + dbReads + " (cache hit, key shows::7)");
        System.out.println(svc.showWithPrice(7) + "  dbReads=" + dbReads + " (self-invocation skips the proxy)");
        svc.updatePrice(7, 350);
        System.out.println("after updatePrice + @CacheEvict: " + svc.show(7) + "  dbReads=" + dbReads);
        System.out.println("cached keys " + shows.keySet());
    }
}
