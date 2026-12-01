import java.util.*;

// A composite B-tree index modelled as a sorted map on (show_id, seat_no).
// Counts rows touched for a full scan versus an index range scan, and shows the leftmost-prefix rule.
public class SqlCompositeIndex {
    record Seat(int showId, String seatNo, String status) {}
    record Key(int showId, String seatNo) implements Comparable<Key> {
        public int compareTo(Key o) {
            int c = Integer.compare(showId, o.showId);
            return c != 0 ? c : seatNo.compareTo(o.seatNo);
        }
    }

    public static void main(String[] args) {
        List<Seat> table = new ArrayList<>();
        for (int show = 1; show <= 200; show++)
            for (int row = 0; row < 10; row++)
                for (int n = 1; n <= 50; n++)
                    table.add(new Seat(show, (char) ('A' + row) + String.format("%02d", n), n % 7 == 0 ? "SOLD" : "FREE"));

        NavigableMap<Key, Seat> index = new TreeMap<>();
        for (Seat s : table) index.put(new Key(s.showId(), s.seatNo()), s);

        // WHERE show_id = 42 AND status = 'FREE' without an index: every row is read.
        int scanned = 0, free = 0;
        for (Seat s : table) { scanned++; if (s.showId() == 42 && s.status().equals("FREE")) free++; }
        System.out.println("full scan: rows read=" + scanned + " free=" + free);

        // Same query with the composite index: seek to (42, "") and read only show 42.
        SortedMap<Key, Seat> range = index.subMap(new Key(42, ""), new Key(43, ""));
        int touched = 0, free2 = 0;
        for (Seat s : range.values()) { touched++; if (s.status().equals("FREE")) free2++; }
        System.out.println("index range scan: rows read=" + touched + " free=" + free2);

        // Point lookup on the full key: one seek.
        System.out.println("point lookup (42, C07): " + index.get(new Key(42, "C07")).status());

        // WHERE seat_no = 'C07' only: the index is sorted by show_id first, so there is no seek; every entry is checked.
        int checked = 0, hits = 0;
        for (Key k : index.keySet()) { checked++; if (k.seatNo().equals("C07")) hits++; }
        System.out.println("seat_no only (not leftmost): entries checked=" + checked + " hits=" + hits);
    }
}
