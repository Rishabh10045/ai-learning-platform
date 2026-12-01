import java.util.*;

// Immutability: final fields, defensive copies, unmodifiable views versus copies, and safe sharing.
public class JavaImmutableSnapshot {
    static final class ShowSchedule {                                   // final class: no subclass can add mutable state
        private final String movie;
        private final List<String> times;
        ShowSchedule(String movie, List<String> times) { this.movie = movie; this.times = List.copyOf(times); }
        List<String> times() { return times; }                           // already unmodifiable, safe to return
        ShowSchedule withTime(String t) { List<String> n = new ArrayList<>(times); n.add(t); return new ShowSchedule(movie, n); }
        @Override public String toString() { return movie + times; }
    }

    public static void main(String[] args) {
        List<String> source = new ArrayList<>(List.of("10:00", "13:00"));
        List<String> view = Collections.unmodifiableList(source);       // a read-only VIEW of a mutable list
        List<String> copy = List.copyOf(source);                         // an independent immutable COPY
        source.add("16:00");
        System.out.println("view sees caller change: " + view);
        System.out.println("copy does not: " + copy);

        ShowSchedule s1 = new ShowSchedule("Dune", source);
        ShowSchedule s2 = s1.withTime("19:00");
        source.clear();
        System.out.println("s1 = " + s1 + ", s2 = " + s2);
        try { s1.times().add("22:00"); } catch (UnsupportedOperationException e) { System.out.println("cannot mutate s1.times()"); }

        final StringBuilder sb = new StringBuilder("final ref");          // final reference, mutable object
        sb.append(" but mutable object");
        System.out.println(sb);
        String a = "seat"; String b = a.concat("-A1");
        System.out.println("String is immutable: a=" + a + ", b=" + b);
    }
}
