import java.util.HashMap;
import java.util.Map;

class HldIdempotency {
    record Key(String tenant, String operation, String token) {}
    record Receipt(String intent, int bookingId) {}

    private final Map<Key, Receipt> receipts = new HashMap<>();
    private int bookings;

    // One monitor models an atomic local transaction, with no process durability.
    synchronized String book(Key key, String intent) {
        Receipt existing = receipts.get(key);
        if (existing == null) {
            Receipt receipt = new Receipt(intent, ++bookings);
            receipts.put(key, receipt);
            return "created #" + receipt.bookingId();
        }
        if (!existing.intent().equals(intent)) return "conflict";
        return "replay #" + existing.bookingId();
    }

    public static void main(String[] args) {
        var store = new HldIdempotency();
        var key = new Key("tenant-A", "create-booking", "request-1");
        String created = store.book(key, "A1");
        String replay = store.book(key, "A1");
        String mismatch = store.book(key, "A2");
        if (!created.equals("created #1") || !replay.equals("replay #1") ||
            !mismatch.equals("conflict") || store.bookings != 1) throw new AssertionError("Unexpected effect");
        System.out.println(created);
        System.out.println(replay);
        System.out.println(mismatch);
        System.out.println("booking effects: " + store.bookings);
    }
}
