import java.util.*;
import java.util.stream.*;

// N+1 queries: loading N parents, then one extra query per parent for a lazy association.
// A fake repository counts the SQL statements each strategy would send.
public class JavaNPlusOne {
    record Show(long id, String title) {}
    record Seat(long showId, String seatNo) {}

    static int queries = 0;
    static final List<Show> SHOWS = LongStream.rangeClosed(1, 50).mapToObj(i -> new Show(i, "Show " + i)).toList();
    static final List<Seat> SEATS = SHOWS.stream().flatMap(s -> IntStream.rangeClosed(1, 4).mapToObj(n -> new Seat(s.id(), "A" + n))).toList();

    static List<Show> findAllShows() { queries++; return SHOWS; }                                   // SELECT * FROM show
    static List<Seat> findSeatsByShow(long showId) { queries++; return SEATS.stream().filter(s -> s.showId() == showId).toList(); } // lazy load per show
    static Map<Long, List<Seat>> findShowsWithSeats() { queries++; return SEATS.stream().collect(Collectors.groupingBy(Seat::showId)); } // JOIN FETCH
    static Map<Long, List<Seat>> findSeatsByShowIds(List<Long> ids) { queries++; return SEATS.stream().filter(s -> ids.contains(s.showId())).collect(Collectors.groupingBy(Seat::showId)); } // IN (...)

    public static void main(String[] args) {
        queries = 0;
        int seats = 0;
        for (Show show : findAllShows()) seats += findSeatsByShow(show.id()).size();
        System.out.println("lazy loop: shows=50 seats=" + seats + " queries=" + queries + " (1 + N)");

        queries = 0;
        seats = findShowsWithSeats().values().stream().mapToInt(List::size).sum();
        System.out.println("join fetch: seats=" + seats + " queries=" + queries);

        queries = 0;
        List<Long> ids = findAllShows().stream().map(Show::id).toList();
        int batched = 0;
        for (int i = 0; i < ids.size(); i += 25) batched += findSeatsByShowIds(ids.subList(i, Math.min(i + 25, ids.size()))).values().stream().mapToInt(List::size).sum();
        System.out.println("batch size 25: seats=" + batched + " queries=" + queries + " (1 + N/25)");
    }
}
