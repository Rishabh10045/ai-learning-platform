/**
 * Creational patterns on a seat booking: singleton, factory, builder, prototype.
 * A lazy singleton without volatile is not thread-safe; this file does not demo that race.
 * Run: java notes/java-examples/LldCreational.java
 * Java Language Specification 21, classes: https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html
 */
import java.util.ArrayList;
import java.util.List;

public class LldCreational {
    public static void main(String[] args) {
        System.out.println("eager " + (EagerIds.instance() == EagerIds.instance()));
        System.out.println("holder " + (HolderIds.instance() == HolderIds.instance()));
        System.out.println("enum " + (Registry.INSTANCE == Registry.INSTANCE));
        System.out.println("dcl " + (DclIds.instance() == DclIds.instance()));

        System.out.println("simple " + SeatFactory.simple("standard").kind());
        System.out.println("simple " + SeatFactory.simple("vip").kind());
        Creator standard = new StandardCreator();
        Creator vip = new VipCreator();
        System.out.println("method " + standard.make().kind());
        System.out.println("method " + vip.make().kind());
        System.out.println("abstract-factory families differ; not a separate index row");

        BookingRequest request = new BookingRequest.Builder().user("U1").seat("A1").holdMinutes(15).build();
        System.out.println("builder " + request.user() + " " + request.seat() + " " + request.holdMinutes());

        SeatLayout original = new SeatLayout(new ArrayList<>(List.of("A1", "A2")));
        SeatLayout shallow = original.shallowCopy();
        shallow.seats().set(0, "Z9");
        System.out.println("shallow " + original.seats().get(0));
        SeatLayout source = new SeatLayout(new ArrayList<>(List.of("A1", "A2")));
        SeatLayout deep = source.deepCopy();
        deep.seats().set(0, "Z9");
        System.out.println("deep " + source.seats().get(0));
    }
}

final class EagerIds {
    private static final EagerIds ONE = new EagerIds();
    private EagerIds() {}
    static EagerIds instance() { return ONE; }
}

final class HolderIds {
    private HolderIds() {}
    private static final class Holder { static final HolderIds ONE = new HolderIds(); }
    static HolderIds instance() { return Holder.ONE; }
}

enum Registry { INSTANCE }

/** Double-checked locking. volatile stops a half-built object being published. */
final class DclIds {
    private static volatile DclIds one;
    private DclIds() {}
    static DclIds instance() {
        DclIds local = one;
        if (local == null) {
            synchronized (DclIds.class) {
                local = one;
                if (local == null) one = local = new DclIds();
            }
        }
        return local;
    }
}

interface SeatKind { String kind(); }

final class StandardSeat implements SeatKind { public String kind() { return "standard"; } }
final class VipSeatKind implements SeatKind { public String kind() { return "vip"; } }

final class SeatFactory {
    private SeatFactory() {}
    static SeatKind simple(String code) {
        if ("vip".equals(code)) return new VipSeatKind();
        if ("standard".equals(code)) return new StandardSeat();
        throw new IllegalArgumentException(code);
    }
}

abstract class Creator {
    abstract SeatKind make();
}

final class StandardCreator extends Creator { SeatKind make() { return new StandardSeat(); } }
final class VipCreator extends Creator { SeatKind make() { return new VipSeatKind(); } }

final class BookingRequest {
    private final String user;
    private final String seat;
    private final int holdMinutes;
    private BookingRequest(String user, String seat, int holdMinutes) {
        this.user = user; this.seat = seat; this.holdMinutes = holdMinutes;
    }
    String user() { return user; }
    String seat() { return seat; }
    int holdMinutes() { return holdMinutes; }
    static final class Builder {
        private String user;
        private String seat;
        private int holdMinutes = 10;
        Builder user(String user) { this.user = user; return this; }
        Builder seat(String seat) { this.seat = seat; return this; }
        Builder holdMinutes(int minutes) { this.holdMinutes = minutes; return this; }
        BookingRequest build() {
            if (user == null || user.isBlank() || seat == null || seat.isBlank()) throw new IllegalArgumentException("user and seat");
            if (holdMinutes < 1) throw new IllegalArgumentException("hold");
            return new BookingRequest(user, seat, holdMinutes);
        }
    }
}

final class SeatLayout {
    private final List<String> seats;
    SeatLayout(List<String> seats) { this.seats = seats; }
    List<String> seats() { return seats; }
    SeatLayout shallowCopy() { return new SeatLayout(seats); }
    SeatLayout deepCopy() { return new SeatLayout(new ArrayList<>(seats)); }
}
