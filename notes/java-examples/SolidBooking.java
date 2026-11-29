/**
 * SOLID on one booking use case.
 * Seat only guards occupancy (SRP). BookingService depends on the Notifier
 * interface (DIP, ISP) and does not change when SlackNotifier is added (OCP).
 * Both notifiers can replace each other: confirm either records a line or throws,
 * and neither accepts a different method set.
 * A throwing notifier does not undo the seat. That is the production failure
 * this demo prints. Run: java notes/java-examples/SolidBooking.java
 */
public class SolidBooking {
    public static void main(String[] args) {
        Seat a1 = new Seat("A1");
        BookingService ok = new BookingService(a1, new LogNotifier());
        System.out.println("first " + ok.book("U1"));
        System.out.println("second " + ok.book("U2"));
        System.out.println("owner " + a1.owner());

        Seat a2 = new Seat("A2");
        BookingService slack = new BookingService(a2, new SlackNotifier());
        System.out.println("slack " + slack.book("U3"));

        Seat a3 = new Seat("A3");
        BookingService broken = new BookingService(a3, new FailingNotifier());
        try {
            broken.book("U4");
            System.out.println("notifier failure was hidden");
        } catch (IllegalStateException ex) {
            System.out.println("notifier failed: " + ex.getMessage());
        }
        System.out.println("A3 owner after failed notify " + a3.owner());
    }
}

interface Notifier {
    void confirm(String seatId, String user);
}

final class LogNotifier implements Notifier {
    @Override public void confirm(String seatId, String user) {
        System.out.println("log " + seatId + " " + user);
    }
}

final class SlackNotifier implements Notifier {
    @Override public void confirm(String seatId, String user) {
        System.out.println("slack " + seatId + " " + user);
    }
}

/** A stand-in for a mail server that is down. */
final class FailingNotifier implements Notifier {
    @Override public void confirm(String seatId, String user) {
        throw new IllegalStateException("mail down");
    }
}

final class Seat {
    private final String id;
    private String owner;

    Seat(String id) { this.id = id; }

    boolean book(String user) {
        if (user == null || user.isBlank()) throw new IllegalArgumentException("user");
        if (owner != null) return false;
        owner = user;
        return true;
    }

    String owner() { return owner; }
    String id() { return id; }
}

final class BookingService {
    private final Seat seat;
    private final Notifier notifier;

    BookingService(Seat seat, Notifier notifier) {
        this.seat = seat;
        this.notifier = notifier;
    }

    boolean book(String user) {
        boolean accepted = seat.book(user);
        if (accepted) notifier.confirm(seat.id(), user);
        return accepted;
    }
}
