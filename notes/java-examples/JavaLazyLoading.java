import java.util.*;
import java.util.function.*;

// Lazy loading, modelled: a lazy collection is a proxy that runs its query on first access, but only while the
// session (persistence context) is open. Touching it after the transaction ends throws LazyInitializationException.
public class JavaLazyLoading {
    static class LazyInitializationException extends RuntimeException { LazyInitializationException(String m) { super(m); } }
    static class Session { boolean open = true; int queries = 0; }
    static class LazyList<T> {
        private final Session session; private final Supplier<List<T>> loader; private List<T> loaded; private final String role;
        LazyList(Session s, String role, Supplier<List<T>> loader) { this.session = s; this.role = role; this.loader = loader; }
        List<T> get() {
            if (loaded != null) return loaded;
            if (!session.open) throw new LazyInitializationException("failed to lazily initialize a collection of role: " + role + ": could not initialize proxy - no Session");
            session.queries++; loaded = loader.get(); return loaded;
        }
        boolean initialized() { return loaded != null; }
    }
    record Seat(String no) {}
    static class Show { final String title; final LazyList<Seat> seats; Show(String t, LazyList<Seat> s) { title = t; seats = s; } }

    static Show loadShow(Session s) { s.queries++; return new Show("Dune", new LazyList<>(s, "Show.seats", () -> List.of(new Seat("A1"), new Seat("A2")))); }

    public static void main(String[] args) {
        Session s1 = new Session();
        Show show = loadShow(s1);
        System.out.println("after find: queries=" + s1.queries + ", seats initialized=" + show.seats.initialized());
        System.out.println("seat count inside tx: " + show.seats.get().size() + ", queries=" + s1.queries);
        show.seats.get();
        System.out.println("second access is cached, queries=" + s1.queries);

        Session s2 = new Session();
        Show detached = loadShow(s2);
        s2.open = false;                                                // service method returned, transaction closed
        try { detached.seats.get(); } catch (LazyInitializationException e) { System.out.println("controller: " + e.getMessage()); }

        Session s3 = new Session();
        Show fetched = loadShow(s3);
        record ShowDto(String title, List<String> seats) {}
        ShowDto dto = new ShowDto(fetched.title, fetched.seats.get().stream().map(Seat::no).toList());   // map to DTO inside the tx
        s3.open = false;
        System.out.println("fix: DTO built inside the transaction -> " + dto);
    }
}
