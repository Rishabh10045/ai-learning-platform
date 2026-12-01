import java.util.*;

// A Kafka topic is a set of append-only partition logs. Keys pick the partition, so one key keeps its order.
// A consumer group splits partitions between members; each partition has one owner in the group at a time.
public class KafkaPartitionLog {
    record Rec(String key, String value, int partition, long offset) {}

    static final int PARTITIONS = 3;
    static final List<List<Rec>> log = new ArrayList<>();
    static final Map<Integer, Long> committed = new TreeMap<>();   // group offsets: next offset to read per partition

    static int partitionFor(String key) { return Math.floorMod(key.hashCode(), PARTITIONS); }   // stand-in for murmur2

    static Rec send(String key, String value) {
        int p = partitionFor(key);
        Rec r = new Rec(key, value, p, log.get(p).size());
        log.get(p).add(r);
        return r;
    }

    // Round-robin style assignment over sorted members; members beyond the partition count get nothing.
    static Map<String, List<Integer>> assign(List<String> members) {
        Map<String, List<Integer>> out = new LinkedHashMap<>();
        List<String> sorted = new ArrayList<>(members);
        Collections.sort(sorted);
        for (String m : sorted) out.put(m, new ArrayList<>());
        for (int p = 0; p < PARTITIONS; p++) out.get(sorted.get(p % sorted.size())).add(p);
        return out;
    }

    static void poll(String member, List<Integer> parts, int max) {
        for (int p : parts) {
            long from = committed.getOrDefault(p, 0L);
            List<Rec> part = log.get(p);
            int n = 0;
            for (long o = from; o < part.size() && n < max; o++, n++) {
                Rec r = part.get((int) o);
                System.out.println("  " + member + " p" + p + "@" + o + " " + r.key() + "=" + r.value());
                committed.put(p, o + 1);   // commit after processing: at-least-once
            }
        }
    }

    public static void main(String[] args) {
        for (int i = 0; i < PARTITIONS; i++) log.add(new ArrayList<>());
        String[][] events = { {"booking-7", "HELD"}, {"booking-9", "HELD"}, {"booking-7", "PAID"}, {"booking-8", "HELD"},
                              {"booking-9", "CANCELLED"}, {"booking-7", "CONFIRMED"}, {"booking-8", "PAID"} };
        for (String[] e : events) send(e[0], e[1]);
        for (int p = 0; p < PARTITIONS; p++) {
            StringBuilder sb = new StringBuilder("p" + p + ":");
            for (Rec r : log.get(p)) sb.append(' ').append(r.offset()).append(':').append(r.key()).append('=').append(r.value());
            System.out.println(sb);
        }
        System.out.println("group with 2 members " + assign(List.of("c1", "c2")));
        var two = assign(List.of("c1", "c2"));
        two.forEach((m, parts) -> poll(m, parts, 2));
        System.out.println("committed " + committed);
        var four = assign(List.of("c1", "c2", "c3", "c4"));
        System.out.println("rebalance to 4 members " + four + "  (more members than partitions: one sits idle)");
        four.forEach((m, parts) -> poll(m, parts, 10));
        System.out.println("committed " + committed + ", lag 0");
        List<String> b7 = new ArrayList<>();
        for (Rec r : log.get(partitionFor("booking-7"))) if (r.key().equals("booking-7")) b7.add(r.value());
        System.out.println("booking-7 order kept in one partition: " + b7);
    }
}
