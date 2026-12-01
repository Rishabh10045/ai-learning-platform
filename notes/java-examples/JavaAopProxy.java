import java.lang.reflect.*;
import java.util.*;

// AOP with a JDK dynamic proxy: an "around advice" for timing and auditing. Shows why self-invocation
// skips the advice: the inner call goes to `this`, not through the proxy.
public class JavaAopProxy {
    @interface Audited {}
    interface BookingService { String book(String seat); String bookTwo(String a, String b); }
    static class BookingServiceImpl implements BookingService {
        public String book(String seat) { return "booked " + seat; }
        public String bookTwo(String a, String b) { return book(a) + " & " + book(b); }   // self-invocation
    }
    static final List<String> audit = new ArrayList<>();

    @SuppressWarnings("unchecked")
    static <T> T proxy(T target, Class<T> type) {
        InvocationHandler around = (p, m, args) -> {
            audit.add("before " + m.getName() + Arrays.toString(args));
            try { Object r = m.invoke(target, args); audit.add("after  " + m.getName() + " -> " + r); return r; }
            catch (InvocationTargetException e) { audit.add("threw  " + m.getName()); throw e.getCause(); }
        };
        return (T) Proxy.newProxyInstance(type.getClassLoader(), new Class<?>[]{type}, around);
    }

    public static void main(String[] args) {
        BookingService service = proxy(new BookingServiceImpl(), BookingService.class);
        System.out.println(service.book("A1"));
        System.out.println(service.bookTwo("B1", "B2"));
        audit.forEach(System.out::println);
        System.out.println("advice ran " + audit.stream().filter(s -> s.startsWith("before")).count() + " times for 3 book() executions");
        System.out.println("proxy class is a JDK proxy: " + Proxy.isProxyClass(service.getClass()));
    }
}
