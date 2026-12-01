import java.util.*;

// OOP internals: dynamic dispatch, overloading versus overriding, encapsulation and composition over inheritance.
public class JavaOopDispatch {
    interface Pricing { long price(long base); }                       // behaviour behind an interface
    static final class Regular implements Pricing { public long price(long b) { return b; } }
    static final class Weekend implements Pricing { public long price(long b) { return b * 120 / 100; } }

    static class Seat {
        private final String id; private String owner;                   // state is private
        Seat(String id) { this.id = id; }
        boolean book(String user) { if (owner != null) return false; owner = user; return true; }
        String describe() { return "Seat " + id; }
    }
    static class ReclinerSeat extends Seat {
        ReclinerSeat(String id) { super(id); }
        @Override String describe() { return super.describe() + " (recliner)"; }   // overriding: chosen at runtime
    }

    // Overloading is chosen at compile time from the static type of the argument.
    static String kind(Seat s) { return "Seat overload"; }
    static String kind(ReclinerSeat s) { return "ReclinerSeat overload"; }

    // Composition: the show HAS a pricing strategy; swapping it needs no subclass.
    record Show(String name, Pricing pricing) { long ticket(long base) { return pricing.price(base); } }

    public static void main(String[] args) {
        Seat s = new ReclinerSeat("A1");
        System.out.println("describe(): " + s.describe());
        System.out.println("kind(static type Seat): " + kind(s));
        System.out.println("kind(cast): " + kind((ReclinerSeat) s));
        System.out.println("first book: " + s.book("deepak") + ", second book: " + s.book("ravi"));
        List<Show> shows = List.of(new Show("Mon", new Regular()), new Show("Sat", new Weekend()));
        for (Show show : shows) System.out.println(show.name() + " ticket for 250 = " + show.ticket(250));
    }
}
