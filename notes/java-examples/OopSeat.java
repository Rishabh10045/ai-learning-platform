/**
 * OOP for a seat: the owner changes only inside book().
 * Bookable's contract, which every implementation must keep:
 * a null or blank user throws IllegalArgumentException;
 * booking the same user twice returns false and changes nothing;
 * a full seat returns false.
 * A seat chooses its own capacity. VipSeat does not accept a blank user.
 * Run: java notes/java-examples/OopSeat.java
 * Source: Java Language Specification 21, section 8 (classes). https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html
 */
import java.util.ArrayList;
import java.util.List;

public class OopSeat {
    public static void main(String[] args) {
        Seat a1 = new Seat("A1");
        System.out.println("book U1 " + a1.book("U1"));
        System.out.println("owner " + a1.owner());
        System.out.println("book U2 " + a1.book("U2"));
        System.out.println("owner " + a1.owner());
        try {
            a1.book(" ");
            System.out.println("blank was accepted");
        } catch (IllegalArgumentException ex) {
            System.out.println("blank rejected");
        }

        Bookable vip = new VipSeat("A2", 2);
        System.out.println("vip U3 " + vip.book("U3"));
        System.out.println("vip U4 " + vip.book("U4"));
        System.out.println("vip U3 again " + vip.book("U3"));
        System.out.println("vip U5 " + vip.book("U5"));
    }
}

interface Bookable {
    boolean book(String user);
}

/** One occupant. The field is private, so a caller cannot assign the owner. */
final class Seat implements Bookable {
    private final String id;
    private String owner;

    Seat(String id) {
        if (id == null || id.isBlank()) throw new IllegalArgumentException("id");
        this.id = id;
    }

    @Override
    public boolean book(String user) {
        if (user == null || user.isBlank()) throw new IllegalArgumentException("user");
        if (owner != null) return false;
        owner = user;
        return true;
    }

    String owner() { return owner; }
    String id() { return id; }
}

/**
 * Up to {@code capacity} distinct users. Still rejects a blank user, so it can
 * stand in for a Bookable without breaking that rule (Liskov).
 */
final class VipSeat implements Bookable {
    private final int capacity;
    private final List<String> owners = new ArrayList<>();

    VipSeat(String id, int capacity) {
        if (id == null || id.isBlank()) throw new IllegalArgumentException("id");
        if (capacity < 1) throw new IllegalArgumentException("capacity");
        this.capacity = capacity;
    }

    @Override
    public boolean book(String user) {
        if (user == null || user.isBlank()) throw new IllegalArgumentException("user");
        if (owners.size() >= capacity || owners.contains(user)) return false;
        owners.add(user);
        return true;
    }
}
