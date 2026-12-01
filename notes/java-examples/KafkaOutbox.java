import java.util.*;

// Dual write: commit to the database, then publish to Kafka. A crash between the two loses the event.
// Outbox: write the business row and the event row in ONE database transaction; a relay publishes outbox rows later.
// Consumers still see duplicates (relay retries), so they record processed event ids.
public class KafkaOutbox {
    static final List<String> bookings = new ArrayList<>(), outbox = new ArrayList<>(), topic = new ArrayList<>();

    static void dualWrite(String id, boolean crashBeforePublish) {
        bookings.add(id);                                      // tx committed
        if (crashBeforePublish) { System.out.println("  " + id + ": db committed, process crashed before publish"); return; }
        topic.add("BookingConfirmed:" + id);
    }

    static void outboxWrite(String id) {
        // BEGIN; insert booking; insert outbox(event); COMMIT  -- both or neither
        bookings.add(id);
        outbox.add("BookingConfirmed:" + id);
    }

    static int relay(boolean ackLost) {
        int sent = 0;
        for (String e : outbox) { topic.add(e); sent++; }
        if (!ackLost) outbox.clear();   // mark published only after the broker acknowledged
        return sent;
    }

    static final Set<String> processed = new HashSet<>();
    static int emails = 0;
    static void consume(String event) {
        if (!processed.add(event)) { System.out.println("  consumer skipped duplicate " + event); return; }   // same tx as the side effect
        emails++;
    }

    public static void main(String[] args) {
        System.out.println("dual write:");
        dualWrite("b1", false);
        dualWrite("b2", true);
        System.out.println("  bookings " + bookings + ", topic " + topic + "  -> b2 event lost");
        bookings.clear(); topic.clear();

        System.out.println("outbox:");
        outboxWrite("b1");
        outboxWrite("b2");
        System.out.println("  relay sent " + relay(true) + " (ack lost, rows stay unpublished)");
        System.out.println("  relay sent " + relay(false) + " (acked, rows marked published)");
        System.out.println("  bookings " + bookings + ", topic " + topic);
        for (String e : topic) consume(e);
        System.out.println("  emails sent " + emails + " for " + bookings.size() + " bookings");
    }
}
