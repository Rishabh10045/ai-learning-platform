import java.util.*;

// The equals/hashCode contract: equal objects must have equal hash codes, and keys must not change while in a hash map.
public class JavaEqualsHashCode {
    // Broken: equals is overridden, hashCode is not, so two equal seats usually land in different buckets.
    static final class BrokenSeat {
        final String show, seat;
        BrokenSeat(String show, String seat) { this.show = show; this.seat = seat; }
        @Override public boolean equals(Object o) {
            return o instanceof BrokenSeat s && show.equals(s.show) && seat.equals(s.seat);
        }
    }

    // Correct and concise: a record generates equals, hashCode and toString from its components.
    record Seat(String show, String seat) {}

    // Mutable key: changing a field after insertion changes its hash, so the map cannot find it any more.
    static final class MutableSeat {
        String seat;
        MutableSeat(String seat) { this.seat = seat; }
        @Override public boolean equals(Object o) { return o instanceof MutableSeat m && seat.equals(m.seat); }
        @Override public int hashCode() { return seat.hashCode(); }
    }

    public static void main(String[] args) {
        Set<BrokenSeat> broken = new HashSet<>();
        broken.add(new BrokenSeat("S1", "A1"));
        broken.add(new BrokenSeat("S1", "A1"));
        System.out.println("BrokenSeat equal=" + new BrokenSeat("S1", "A1").equals(new BrokenSeat("S1", "A1"))
            + " set size=" + broken.size() + " (duplicate allowed)");

        Set<Seat> ok = new HashSet<>(List.of(new Seat("S1", "A1")));
        ok.add(new Seat("S1", "A1"));
        System.out.println("record Seat set size=" + ok.size() + " contains=" + ok.contains(new Seat("S1", "A1")));

        Map<MutableSeat, String> owners = new HashMap<>();
        MutableSeat key = new MutableSeat("A1");
        owners.put(key, "U1");
        key.seat = "A2";                                   // mutate while inside the map
        System.out.println("after mutation: get(A2)=" + owners.get(new MutableSeat("A2")) + " get(A1)=" + owners.get(new MutableSeat("A1"))
            + " size=" + owners.size() + " (entry is stranded)");
    }
}
