import java.util.*;

// A tiny MVCC model: every write creates a new row version stamped with the writer's transaction id.
// READ COMMITTED takes a new snapshot per statement; REPEATABLE READ keeps the first snapshot for the whole transaction.
public class SqlMvccSnapshot {
    record Version(long createdBy, int price) {}
    static final List<Version> priceVersions = new ArrayList<>();
    static final Set<Long> committed = new HashSet<>();
    static long nextTx = 100;

    static long begin() { return nextTx++; }
    static void commit(long tx) { committed.add(tx); }

    // A snapshot is the set of transactions committed at the moment it was taken.
    static Set<Long> snapshot() { return new HashSet<>(committed); }

    static int read(Set<Long> snap) {
        for (int i = priceVersions.size() - 1; i >= 0; i--)
            if (snap.contains(priceVersions.get(i).createdBy())) return priceVersions.get(i).price();
        throw new IllegalStateException("no visible version");
    }

    public static void main(String[] args) {
        long setup = begin(); priceVersions.add(new Version(setup, 250)); commit(setup);

        for (String level : List.of("READ COMMITTED", "REPEATABLE READ")) {
            priceVersions.subList(1, priceVersions.size()).clear();
            long reader = begin();
            Set<Long> first = snapshot();
            int r1 = read(first);

            long writer = begin();
            priceVersions.add(new Version(writer, 300));
            int duringWrite = read(level.equals("READ COMMITTED") ? snapshot() : first);
            commit(writer);

            int r2 = read(level.equals("READ COMMITTED") ? snapshot() : first);
            commit(reader);
            System.out.println(level + ": first read=" + r1 + " while writer uncommitted=" + duringWrite + " after writer commit=" + r2
                + (r1 == r2 ? " (repeatable)" : " (non-repeatable read)"));
        }
        System.out.println("versions kept=" + priceVersions.size() + " (old versions wait for VACUUM)");
    }
}
