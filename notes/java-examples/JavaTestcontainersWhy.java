import java.util.*;

// Why Testcontainers: an in-memory stand-in can pass a test that the real database would fail.
// Modelled with two "databases" that differ in one real-world way: case-insensitive unique email (Postgres citext / a
// functional unique index on lower(email)) versus a plain HashSet. Testcontainers runs the real engine in Docker for the test.
public class JavaTestcontainersWhy {
    interface UserTable { boolean insert(String email); String name(); }
    static class InMemoryFake implements UserTable {
        final Set<String> emails = new HashSet<>();
        public boolean insert(String e) { return emails.add(e); }
        public String name() { return "in-memory fake"; }
    }
    static class RealPostgresBehaviour implements UserTable {            // unique index on lower(email), like production
        final Set<String> emails = new HashSet<>();
        public boolean insert(String e) { return emails.add(e.toLowerCase(Locale.ROOT)); }
        public String name() { return "postgres (container)"; }
    }
    // The code under test assumes the DB enforces uniqueness and does not pre-check.
    static String register(UserTable t, String email) { return t.insert(email) ? "created" : "409 email already registered"; }

    public static void main(String[] args) {
        for (UserTable t : List.of(new InMemoryFake(), new RealPostgresBehaviour())) {
            String first = register(t, "deepak@example.in"), second = register(t, "Deepak@Example.in");
            boolean likeProduction = second.startsWith("409");
            System.out.printf("%-22s first=%s second=%s -> %s%n", t.name(), first, second, likeProduction ? "behaves like production" : "accepts a duplicate production rejects");
        }
        System.out.println("Testcontainers lifecycle: start container once per class (static @Container), wire URL via @ServiceConnection, run Flyway, test, stop");
    }
}
