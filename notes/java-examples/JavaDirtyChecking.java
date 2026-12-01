import java.util.*;

// Hibernate dirty checking, modelled: the persistence context keeps a snapshot of each loaded entity;
// at flush it compares current state with the snapshot and issues UPDATEs only for changed entities, with no save() call.
public class JavaDirtyChecking {
    static class Show { final long id; String title; int price; Show(long id, String t, int p) { this.id = id; title = t; price = p; } }
    static class PersistenceContext {
        final Map<Long, Show> managed = new LinkedHashMap<>();
        final Map<Long, List<Object>> snapshots = new HashMap<>();
        final List<String> sql = new ArrayList<>();
        boolean readOnly;
        Show find(long id, Map<Long, Show> db) {
            return managed.computeIfAbsent(id, k -> {
                Show row = db.get(k); sql.add("select * from show where id=" + k);
                Show s = new Show(row.id, row.title, row.price);
                if (!readOnly) snapshots.put(k, List.of(s.title, s.price));  // read-only skips the snapshot (less memory, no dirty check)
                return s;
            });
        }
        void detach(Show s) { managed.remove(s.id); snapshots.remove(s.id); }
        void flush(Map<Long, Show> db) {
            for (Show s : managed.values()) {
                List<Object> snap = snapshots.get(s.id);
                if (snap == null || snap.equals(List.of(s.title, s.price))) continue;
                sql.add("update show set title='" + s.title + "', price=" + s.price + " where id=" + s.id);
                db.put(s.id, new Show(s.id, s.title, s.price));
                snapshots.put(s.id, List.of(s.title, s.price));
            }
        }
    }

    public static void main(String[] args) {
        Map<Long, Show> db = new HashMap<>(Map.of(1L, new Show(1, "Dune", 250), 2L, new Show(2, "Jawan", 200), 3L, new Show(3, "Leo", 180)));
        PersistenceContext tx = new PersistenceContext();
        Show dune = tx.find(1, db), jawan = tx.find(2, db), leo = tx.find(3, db);
        dune.price = 300;                                               // changed: will be updated
        jawan.price = 200;                                              // same value: no update
        tx.detach(leo); leo.price = 1;                                  // detached: change is NOT saved
        tx.flush(db);                                                   // happens automatically at commit
        tx.sql.forEach(System.out::println);
        System.out.println("db: Dune=" + db.get(1L).price + " Jawan=" + db.get(2L).price + " Leo=" + db.get(3L).price);

        PersistenceContext ro = new PersistenceContext(); ro.readOnly = true;   // @Transactional(readOnly = true)
        ro.find(1, db).price = 999; ro.flush(db);
        System.out.println("read-only tx statements: " + ro.sql.size() + ", Dune still " + db.get(1L).price);
    }
}
