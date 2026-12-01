import java.util.*;
import java.util.stream.*;

// Streams: lazy pipelines, short-circuiting, collectors (groupingBy, partitioningBy, toMap merge) and a common pitfall.
public class JavaStreamsPipeline {
    record Booking(String city, String movie, int seats, long amount) {}

    public static void main(String[] args) {
        List<Booking> bookings = List.of(
            new Booking("Pune", "Dune", 2, 500), new Booking("Delhi", "Dune", 4, 1200),
            new Booking("Pune", "Jawan", 1, 200), new Booking("Delhi", "Jawan", 3, 750), new Booking("Pune", "Dune", 5, 1250));

        List<String> trace = new ArrayList<>();
        Optional<Booking> firstBig = bookings.stream()
            .peek(b -> trace.add("saw " + b.seats()))
            .filter(b -> b.seats() >= 3)
            .findFirst();                                               // short-circuits: stops after the first match
        System.out.println("first big booking: " + firstBig.map(Booking::amount).orElse(0L) + ", elements pulled: " + trace);

        Map<String, Long> revenueByCity = bookings.stream()
            .collect(Collectors.groupingBy(Booking::city, TreeMap::new, Collectors.summingLong(Booking::amount)));
        System.out.println("revenue by city: " + revenueByCity);

        Map<Boolean, List<String>> split = bookings.stream()
            .collect(Collectors.partitioningBy(b -> b.amount() >= 750, Collectors.mapping(Booking::movie, Collectors.toList())));
        System.out.println("amount >= 750: " + split.get(true) + ", smaller: " + split.get(false));

        try { bookings.stream().collect(Collectors.toMap(Booking::movie, Booking::seats)); }
        catch (IllegalStateException e) { System.out.println("toMap without merge: " + e.getMessage().split(" \\(")[0]); }
        Map<String, Integer> seats = bookings.stream().collect(Collectors.toMap(Booking::movie, Booking::seats, Integer::sum, TreeMap::new));
        System.out.println("seats per movie with merge: " + seats);

        IntSummaryStatistics stats = bookings.stream().mapToInt(Booking::seats).summaryStatistics();
        System.out.println("seats min=" + stats.getMin() + " max=" + stats.getMax() + " avg=" + stats.getAverage());
        System.out.println("top 2 by amount: " + bookings.stream().sorted(Comparator.comparingLong(Booking::amount).reversed()).limit(2).map(Booking::amount).toList());
    }
}
