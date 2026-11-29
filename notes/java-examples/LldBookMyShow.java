/**
 * Single-process show booking: hold, confirm, expire. Payment is an interface. Not the HLD design.
 * The clock is injected so the output does not depend on the wall clock. Not thread-safe.
 * Run: java notes/java-examples/LldBookMyShow.java
 * Java Language Specification 21: https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html
 */
public class LldBookMyShow {
    public static void main(String[] args) {
        Show show = new Show("S1", 10);
        Payment payment = amount -> "paid " + amount;
        System.out.println(show.hold("A1", "U1", 0));
        System.out.println(show.hold("A1", "U2", 1));
        System.out.println(show.confirm("A1", "U1", 2, payment));
        System.out.println(show.hold("A2", "U3", 0));
        System.out.println(show.expire(11));
        System.out.println(show.hold("A2", "U4", 12));
    }
}

interface Payment { String charge(int amount); }

final class Show {
    private final String id;
    private final int holdFor;
    private final java.util.Map<String, Seat> seats = new java.util.HashMap<>();

    Show(String id, int holdFor) { this.id = id; this.holdFor = holdFor; }

    String hold(String seatId, String user, int now) {
        Seat seat = seats.computeIfAbsent(seatId, Seat::new);
        seat.expire(now);
        if (!"free".equals(seat.state)) return "reject hold " + seatId + " " + seat.state;
        seat.state = "held";
        seat.user = user;
        seat.until = now + holdFor;
        return "held " + id + " " + seatId + " " + user;
    }

    String confirm(String seatId, String user, int now, Payment payment) {
        Seat seat = seats.get(seatId);
        if (seat == null) return "missing " + seatId;
        seat.expire(now);
        if (!"held".equals(seat.state) || !user.equals(seat.user)) return "reject confirm " + seatId;
        String receipt = payment.charge(200);
        seat.state = "booked";
        seat.until = 0;
        return "booked " + seatId + " " + receipt;
    }

    String expire(int now) {
        int n = 0;
        for (Seat seat : seats.values()) if (seat.expire(now)) n++;
        return "expired " + n;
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
