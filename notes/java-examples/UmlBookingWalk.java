/**
 * The same booking, with each call recorded. The lines are the sequence diagram.
 * Run: java notes/java-examples/UmlBookingWalk.java
 * UML is the picture of this object structure, not a Java feature.
 * Specification: UML 2.5.1, https://www.omg.org/spec/UML/2.5.1/About-UML/
 */
import java.util.ArrayList;
import java.util.List;

public class UmlBookingWalk {
    public static void main(String[] args) {
        List<String> trace = new ArrayList<>();
        Seat seat = new Seat("A1", trace);
        Notifier notifier = new Notifier(trace);
        BookingService service = new BookingService(seat, notifier, trace);
        service.book("U1");
        service.book("U2");
        trace.forEach(System.out::println);
    }
}

final class BookingService {
    private final Seat seat;
    private final Notifier notifier;
    private final List<String> trace;

    BookingService(Seat seat, Notifier notifier, List<String> trace) {
        this.seat = seat;
        this.notifier = notifier;
        this.trace = trace;
    }

    boolean book(String user) {
        trace.add("User -> BookingService: book(" + seat.id() + ", " + user + ")");
        boolean accepted = seat.book(user);
        trace.add("Seat --> BookingService: " + accepted);
        if (accepted) {
            notifier.confirm(seat.id(), user);
            trace.add("Notifier --> BookingService: done");
        }
        trace.add("BookingService --> User: " + accepted);
        return accepted;
    }
}

final class Seat {
    private final String id;
    private final List<String> trace;
    private String owner;

    Seat(String id, List<String> trace) {
        this.id = id;
        this.trace = trace;
    }

    boolean book(String user) {
        trace.add("BookingService -> Seat: book(" + user + ")");
        if (owner != null) return false;
        owner = user;
        return true;
    }

    String id() { return id; }
}

final class Notifier {
    private final List<String> trace;

    Notifier(List<String> trace) { this.trace = trace; }

    void confirm(String seatId, String user) {
        trace.add("BookingService -> Notifier: confirm(" + seatId + ", " + user + ")");
    }
}
