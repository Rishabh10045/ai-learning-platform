import java.util.*;

// How HashMap picks a bucket, when it resizes, and what a bad hashCode does to one bucket.
public class JavaHashMapInternals {
    // Same spreading step as java.util.HashMap.hash(): mix the high bits into the low bits.
    static int spread(Object key) { int h = key.hashCode(); return h ^ (h >>> 16); }
    static int bucket(Object key, int capacity) { return spread(key) & (capacity - 1); }

    record BadKey(String id) {
        @Override public int hashCode() { return 42; }          // every key collides
    }

    public static void main(String[] args) {
        int capacity = 16;
        for (String seat : List.of("A1", "A2", "B7", "C10")) {
            System.out.println(seat + " hash=" + seat.hashCode() + " bucket(16)=" + bucket(seat, capacity));
        }

        // Resize: default capacity 16, load factor 0.75 -> threshold 12. The 13th entry doubles the table.
        int threshold = (int) (capacity * 0.75f), size = 0, resizes = 0;
        for (int i = 1; i <= 100; i++) {
            if (++size > threshold) { capacity *= 2; threshold = (int) (capacity * 0.75f); resizes++; }
        }
        System.out.println("100 entries: capacity=" + capacity + " threshold=" + threshold + " resizes=" + resizes);

        // A presized map avoids those resizes: capacity for n entries = n / 0.75 rounded up to a power of two.
        Map<String, Integer> presized = HashMap.newHashMap(100);   // Java 19+
        presized.put("A1", 1);
        System.out.println("HashMap.newHashMap(100) holds 100 entries without resizing");

        // Bad hashCode: all keys land in one bucket. Lookups still work (equals decides), but they get slow.
        Map<BadKey, Integer> bad = new HashMap<>();
        for (int i = 0; i < 1000; i++) bad.put(new BadKey("K" + i), i);
        Set<Integer> buckets = new HashSet<>();
        for (BadKey k : bad.keySet()) buckets.add(bucket(k, 2048));
        System.out.println("1000 BadKey entries use " + buckets.size() + " bucket(s); get(K999)=" + bad.get(new BadKey("K999")));
        System.out.println("a crowded bucket becomes a red-black tree after 8 entries (when capacity >= 64), so lookups are O(log n), not O(1)");
    }
}
