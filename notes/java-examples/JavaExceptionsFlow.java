import java.util.*;

// Exceptions: checked versus unchecked, try-with-resources with suppressed exceptions, cause chains and translation.
public class JavaExceptionsFlow {
    static final List<String> log = new ArrayList<>();
    static class Resource implements AutoCloseable {
        final String name; final boolean failOnClose;
        Resource(String name, boolean failOnClose) { this.name = name; this.failOnClose = failOnClose; log.add("open " + name); }
        @Override public void close() { log.add("close " + name); if (failOnClose) throw new IllegalStateException("close failed: " + name); }
    }
    static class SeatUnavailableException extends RuntimeException {      // domain exception, unchecked
        SeatUnavailableException(String msg, Throwable cause) { super(msg, cause); }
    }
    static void lowLevel() throws java.io.IOException { throw new java.io.IOException("socket reset"); }
    static void bookSeat() {
        try { lowLevel(); }
        catch (java.io.IOException e) { throw new SeatUnavailableException("could not reach inventory", e); } // translate, keep the cause
    }

    public static void main(String[] args) {
        try (Resource a = new Resource("db", false); Resource b = new Resource("file", true)) {
            log.add("work");
            throw new IllegalArgumentException("work failed");
        } catch (IllegalArgumentException e) {
            log.add("caught " + e.getMessage() + ", suppressed=" + Arrays.stream(e.getSuppressed()).map(Throwable::getMessage).toList());
        }
        log.forEach(System.out::println);                              // resources close in reverse order
        try { bookSeat(); }
        catch (SeatUnavailableException e) { System.out.println(e.getMessage() + " <- caused by " + e.getCause().getClass().getSimpleName() + ": " + e.getCause().getMessage()); }
        System.out.println("finally result: " + finallyWins());
    }
    @SuppressWarnings("finally")
    static int finallyWins() { try { return 1; } finally { log.clear(); } }   // finally runs; never return from finally
}
