import java.util.HashMap;
import java.util.Map;

class HldCacheAside {
    record Entry(String value, long expiresAt) {}

    static final class SeatReads {
        private final Map<String, String> database = new HashMap<>(Map.of("A1", "free"));
        private final Map<String, Entry> cache = new HashMap<>();

        String display(String seat, long now) {
            Entry hit = cache.get(seat);
            if (hit != null && now < hit.expiresAt()) return hit.value();
            String value = database.get(seat);
            cache.put(seat, new Entry(value, now + 10));
            return value;
        }

        boolean claim(String seat, String user, boolean deliverInvalidation) {
            if (!database.replace(seat, "free", user)) return false;
            if (deliverInvalidation) cache.remove(seat);
            return true;
        }
    }

    public static void main(String[] args) {
        var reads = new SeatReads();
        String initial = reads.display("A1", 0);
        boolean firstWon = reads.claim("A1", "U1", false);
        String stale = reads.display("A1", 1);
        boolean secondWon = reads.claim("A1", "U2", true);
        String refreshed = reads.display("A1", 10);
        if (!initial.equals("free") || !firstWon || !stale.equals("free") || secondWon || !refreshed.equals("U1")) {
            throw new AssertionError("Ownership or freshness rule failed");
        }
        System.out.println("initial display: " + initial);
        System.out.println("stale display: " + stale + ", second claim: " + secondWon);
        System.out.println("display at expiry: " + refreshed);
    }
}
