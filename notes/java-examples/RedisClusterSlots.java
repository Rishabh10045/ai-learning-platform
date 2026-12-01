import java.nio.charset.StandardCharsets;
import java.util.*;

// Redis Cluster maps every key to one of 16384 hash slots: CRC16(key) mod 16384. Only the part inside {braces}
// is hashed when present (a hash tag), so related keys can share a slot for multi-key commands.
// Also: allkeys-lru eviction under maxmemory, and why async replication can lose the last writes on failover.
public class RedisClusterSlots {
    static int crc16(byte[] bytes) {                     // CRC16-CCITT (XModem), as used by Redis Cluster
        int crc = 0;
        for (byte b : bytes) {
            crc ^= (b & 0xff) << 8;
            for (int i = 0; i < 8; i++) crc = (crc & 0x8000) != 0 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
        }
        return crc;
    }
    static int slot(String key) {
        int open = key.indexOf('{');
        if (open >= 0) { int close = key.indexOf('}', open + 1); if (close > open + 1) key = key.substring(open + 1, close); }
        return crc16(key.getBytes(StandardCharsets.UTF_8)) % 16384;
    }
    static String node(int slot) { return slot <= 5460 ? "node-A" : slot <= 10922 ? "node-B" : "node-C"; }

    public static void main(String[] args) {
        for (String k : List.of("foo", "bar", "cart:42", "orders:42", "{user:42}:cart", "{user:42}:orders")) {
            int s = slot(k);
            System.out.println(String.format("%-18s slot %5d on %s", k, s, node(s)));
        }
        System.out.println("MGET cart:42 orders:42 -> " + (slot("cart:42") == slot("orders:42") ? "ok" : "CROSSSLOT error"));
        System.out.println("MGET {user:42}:cart {user:42}:orders -> ok, same slot");

        LinkedHashMap<String, String> lru = new LinkedHashMap<>(16, 0.75f, true) {
            protected boolean removeEldestEntry(Map.Entry<String, String> e) {
                boolean evict = size() > 3;
                if (evict) System.out.println("maxmemory reached, allkeys-lru evicts " + e.getKey());
                return evict;
            }
        };
        lru.put("show:1", "a"); lru.put("show:2", "b"); lru.put("show:3", "c");
        lru.get("show:1");                                   // show:1 is used again, show:2 is now least recently used
        lru.put("show:4", "d");
        System.out.println("cache keys " + lru.keySet());

        List<String> primary = new ArrayList<>(List.of("w1", "w2", "w3", "w4")), replica = new ArrayList<>(primary.subList(0, 2));
        System.out.println("primary acked " + primary + ", replica had " + replica + " when the primary died");
        System.out.println("after failover the new primary has " + replica + ": w3, w4 lost (replication is asynchronous)");
    }
}
