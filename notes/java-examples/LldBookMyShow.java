/**
 * One show. Hold, then charge, then book. A declined charge releases the hold before anyone else can take it.
 * The clock is an injected int. hold, confirm and expire share one lock. main is one thread and calls proveLock.
 * Not the HLD.
 * Run: java notes/java-examples/LldBookMyShow.java
 * java.util.HashMap: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html
 */
import java.util.HashMap;
import java.util.Map;

public class LldBookMyShow {
    public static void main(String[] args) {
        Show show = new Show("S1", 10);
        Payment ok = amount -> "paid " + amount;
        Payment declined = amount -> "declined " + amount;
        System.out.println(show.hold("A1", "U1", 0));
        System.out.println(show.hold("A1", "U2", 1));
        System.out.println(show.confirm("A1", "U1", 2, ok));
        System.out.println(show.hold("A2", "U3", 0));
        System.out.println(show.confirm("A2", "U3", 1, declined));
        System.out.println(show.hold("A2", "U4", 2));
        System.out.println(show.hold("A3", "U5", 0));
        System.out.println(show.expire(11));
        System.out.println(show.hold("A3", "U6", 12));
        System.out.println(show.proveLock());
    }
}

interface Payment { String charge(int amount); }

final class Show {
    private final String id;
    private final int holdFor;
    private final Map<String, Seat> seats = new HashMap<>();
    private final Object lock = new Object();

    Show(String id, int holdFor) { this.id = id; this.holdFor = holdFor; }

    String hold(String seatId, String user, int now) {
        synchronized (lock) {
            Seat seat = seats.computeIfAbsent(seatId, Seat::new);
            seat.expire(now);
            if (!"free".equals(seat.state)) return "reject hold " + seatId + " " + seat.state;
            seat.state = "held";
            seat.user = user;
            seat.until = now + holdFor;
            return "held " + id + " " + seatId + " " + user + " until " + seat.until;
        }
    }

    String confirm(String seatId, String user, int now, Payment payment) {
        synchronized (lock) {
            Seat seat = seats.get(seatId);
            if (seat == null) return "missing " + seatId;
            seat.expire(now);
            if (!"held".equals(seat.state) || !user.equals(seat.user)) return "reject confirm " + seatId;
            String receipt = payment.charge(200);
            if (receipt == null || !receipt.startsWith("paid")) {
                seat.state = "free";
                seat.user = null;
                seat.until = 0;
                return "released " + seatId + " " + receipt;
            }
            seat.state = "booked";
            seat.until = 0;
            return "booked " + seatId + " " + receipt;
        }
    }

    String expire(int now) {
        synchronized (lock) {
            int n = 0;
            for (Seat seat : seats.values()) if (seat.expire(now)) n++;
            return "expired " + n;
        }
    }

    String proveLock() {
        synchronized (lock) { return "show-lock held " + Thread.holdsLock(lock); }
    }

    static final class Seat {
        final String id;
        String state = "free";
        String user;
        int until;
        Seat(String id) { this.id = id; }
        boolean expire(int now) {
            if ("held".equals(state) && now >= until) {
                state = "free";
                user = null;
                until = 0;
                return true;
            }
            return false;
        }
    }
}
