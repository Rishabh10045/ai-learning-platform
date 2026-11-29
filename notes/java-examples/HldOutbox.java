import java.util.HashSet;
import java.util.Set;

class HldOutbox {
    record Event(String eventId, String bookingId) {}
    record CommittedBooking(String owner, Event outboxRow) {}

    public static void main(String[] args) {
        // One immutable value groups the business write and its event intent.
        var commit = new CommittedBooking("U1", new Event("evt-1", "A1"));
        Set<String> processed = new HashSet<>();
        int effects = 0;
        // A crash after publish and before checkpoint causes the second delivery.
        for (int delivery = 0; delivery < 2; delivery++) {
            if (processed.add(commit.outboxRow().eventId())) effects++;
        }
        if (effects != 1) throw new AssertionError("Duplicate effect");
        System.out.println("committed owner: " + commit.owner());
        System.out.println("deliveries: 2, effects: " + effects);
    }
}
