import java.util.*;
import java.util.stream.*;

// OFFSET pagination reads and throws away every skipped row; keyset pagination seeks past the last key seen.
// Also shows that OFFSET can skip a row when a new row is inserted between page requests.
public class SqlKeysetPagination {
    record Booking(long id, String user) {}

    static List<Booking> offsetPage(List<Booking> sortedDesc, int offset, int limit, int[] rowsRead) {
        rowsRead[0] = offset + limit;  // the database still walks the skipped rows
        return sortedDesc.stream().skip(offset).limit(limit).toList();
    }

    static List<Booking> keysetPage(NavigableMap<Long, Booking> byId, long lastId, int limit, int[] rowsRead) {
        List<Booking> page = byId.headMap(lastId, false).descendingMap().values().stream().limit(limit).toList();
        rowsRead[0] = page.size();     // index seek, then read only the page
        return page;
    }

    public static void main(String[] args) {
        NavigableMap<Long, Booking> byId = new TreeMap<>();
        for (long id = 1; id <= 100_000; id++) byId.put(id, new Booking(id, "U" + (id % 977)));
        List<Booking> desc = new ArrayList<>(byId.descendingMap().values());

        int[] read = new int[1];
        offsetPage(desc, 99_980, 20, read);
        System.out.println("OFFSET 99980 LIMIT 20: rows read=" + read[0]);
        keysetPage(byId, 21, 20, read);
        System.out.println("WHERE id < 21 ORDER BY id DESC LIMIT 20: rows read=" + read[0]);

        // Page 1, then a new booking arrives, then page 2.
        List<Booking> p1 = offsetPage(desc, 0, 3, read);
        byId.put(100_001L, new Booking(100_001, "NEW"));
        desc = new ArrayList<>(byId.descendingMap().values());
        List<Booking> p2Offset = offsetPage(desc, 3, 3, read);
        List<Booking> p2Keyset = keysetPage(byId, p1.get(p1.size() - 1).id(), 3, read);
        System.out.println("page 1 ids=" + ids(p1));
        System.out.println("page 2 with OFFSET ids=" + ids(p2Offset) + " (row " + p1.get(2).id() + " shown twice)");
        System.out.println("page 2 with keyset ids=" + ids(p2Keyset));
    }

    static String ids(List<Booking> page) { return page.stream().map(b -> String.valueOf(b.id())).collect(Collectors.joining(",")); }
}
