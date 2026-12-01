import java.lang.reflect.*;
import java.util.*;

// Why @Transactional on a method called from the same class does nothing:
// Spring wraps the bean in a proxy, and only calls that go through the proxy get the transaction advice.
public class JavaTransactionalProxy {
    interface BookingService { void bookAll(List<String> seats); void bookOne(String seat); }

    static final List<String> log = new ArrayList<>();

    static final class BookingServiceImpl implements BookingService {
        public void bookAll(List<String> seats) { for (String s : seats) this.bookOne(s); }   // self-invocation
        public void bookOne(String seat) { log.add("  insert booking " + seat); }            // imagine @Transactional here
    }

    // A tiny stand-in for Spring's transaction proxy: it only advises bookOne.
    static BookingService proxy(BookingService target) {
        return (BookingService) Proxy.newProxyInstance(BookingService.class.getClassLoader(), new Class<?>[] { BookingService.class },
            (p, m, args) -> {
                boolean tx = m.getName().equals("bookOne");
                if (tx) log.add("BEGIN");
                Object result = m.invoke(target, args);
                if (tx) log.add("COMMIT");
                return result;
            });
    }

    public static void main(String[] args) {
        BookingService service = proxy(new BookingServiceImpl());

        service.bookOne("A1");
        System.out.println("external call to bookOne:");
        log.forEach(System.out::println); log.clear();

        service.bookAll(List.of("A2", "A3"));
        System.out.println("bookAll calling this.bookOne (no BEGIN/COMMIT):");
        log.forEach(System.out::println); log.clear();

        System.out.println("fixes: put @Transactional on the public entry method, move bookOne to another bean, or use TransactionTemplate");
    }
}
