import java.util.*;

// Records: compact constructors for validation, derived equals/hashCode, defensive copies and record patterns.
public class JavaRecordsValue {
    record Money(long paise, String currency) {
        Money {                                                         // compact constructor: validate, then fields are assigned
            if (paise < 0) throw new IllegalArgumentException("negative amount");
            Objects.requireNonNull(currency);
        }
        Money plus(Money o) {
            if (!currency.equals(o.currency)) throw new IllegalArgumentException("currency mismatch");
            return new Money(paise + o.paise, currency);
        }
    }
    record Order(String id, List<String> items) {
        Order { items = List.copyOf(items); }                          // defensive copy: records are only shallowly immutable
    }
    record Point(int x, int y) {}
    record Line(Point from, Point to) {}

    static String describe(Object o) {
        return switch (o) {
            case Line(Point(var x1, var y1), Point(var x2, var y2)) when x1 == x2 -> "vertical line at x=" + x1;
            case Line(Point a, Point b) -> "line from " + a + " to " + b;
            case Money(long p, String c) -> c + " " + p / 100 + "." + String.format("%02d", p % 100);
            default -> "unknown";
        };
    }

    public static void main(String[] args) {
        Money a = new Money(15050, "INR"), b = new Money(15050, "INR");
        System.out.println("equal values: " + a.equals(b) + ", same hash: " + (a.hashCode() == b.hashCode()) + ", toString: " + a);
        Set<Money> set = new HashSet<>(List.of(a, b));
        System.out.println("set size: " + set.size());
        System.out.println("sum: " + describe(a.plus(new Money(950, "INR"))));
        try { new Money(-1, "INR"); } catch (IllegalArgumentException e) { System.out.println("rejected: " + e.getMessage()); }
        List<String> items = new ArrayList<>(List.of("popcorn"));
        Order order = new Order("O1", items);
        items.add("cola");
        System.out.println("order items after caller mutation: " + order.items());
        System.out.println(describe(new Line(new Point(2, 0), new Point(2, 9))));
        System.out.println(describe(new Line(new Point(0, 0), new Point(3, 4))));
    }
}
