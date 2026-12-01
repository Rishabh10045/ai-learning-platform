import java.lang.reflect.*;
import java.util.*;

// Inversion of Control in 60 lines: a container builds objects through their constructors (constructor injection),
// picks one implementation per interface, detects cycles, and keeps singletons. Spring's BeanFactory does the same at scale.
public class JavaDiContainer {
    interface PaymentGateway { String pay(long paise); }
    static class RazorpayGateway implements PaymentGateway { public String pay(long p) { return "razorpay:" + p; } }
    static class SeatRepository { final Map<String, String> seats = new HashMap<>(); }
    static class BookingService {
        final SeatRepository repo; final PaymentGateway gateway;
        BookingService(SeatRepository repo, PaymentGateway gateway) { this.repo = repo; this.gateway = gateway; } // dependencies are explicit and final
        String book(String seat, long paise) { repo.seats.put(seat, "booked"); return gateway.pay(paise); }
    }
    static class A { A(B b) {} } static class B { B(A a) {} }

    static class Container {
        final Map<Class<?>, Class<?>> bindings = new HashMap<>();
        final Map<Class<?>, Object> singletons = new HashMap<>();
        final Deque<Class<?>> creating = new ArrayDeque<>();
        final List<String> log = new ArrayList<>();
        <T> void bind(Class<T> type, Class<? extends T> impl) { bindings.put(type, impl); }
        <T> T get(Class<T> type) {
            Object existing = singletons.get(type);
            if (existing != null) return type.cast(existing);
            Class<?> impl = bindings.getOrDefault(type, type);
            if (creating.contains(impl)) throw new IllegalStateException("cycle: " + creating.stream().map(Class::getSimpleName).toList() + " -> " + impl.getSimpleName());
            creating.push(impl);
            try {
                Constructor<?> c = impl.getDeclaredConstructors()[0];
                Object[] deps = Arrays.stream(c.getParameterTypes()).map(this::get).toArray();
                Object bean = c.newInstance(deps);
                log.add("created " + impl.getSimpleName());
                singletons.put(type, bean);
                return type.cast(bean);
            } catch (ReflectiveOperationException e) { throw new IllegalStateException(e); }
            finally { creating.pop(); }
        }
    }

    public static void main(String[] args) {
        Container c = new Container();
        c.bind(PaymentGateway.class, RazorpayGateway.class);
        BookingService s = c.get(BookingService.class);
        System.out.println(s.book("A1", 50000));
        c.log.forEach(System.out::println);                              // dependencies are created first
        System.out.println("singleton: " + (s == c.get(BookingService.class)));
        try { c.get(A.class); } catch (IllegalStateException e) { System.out.println(e.getMessage()); }
        // In a unit test there is no container at all: pass a fake through the constructor.
        BookingService test = new BookingService(new SeatRepository(), p -> "fake:" + p);
        System.out.println("test double: " + test.book("B2", 100));
    }
}
