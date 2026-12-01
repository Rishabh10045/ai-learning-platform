import java.util.*;

// A poison record must not block its partition forever. Blocking retries stall every record behind it;
// non-blocking retry topics move the failing record aside, and after the last attempt it lands in a dead-letter topic.
public class KafkaRetryDlt {
    record Msg(String key, String value) {}

    static boolean handle(Msg m) {
        if (m.value().contains("bad-json")) throw new IllegalArgumentException("cannot parse " + m.value());
        return true;
    }

    public static void main(String[] args) {
        List<Msg> partition = List.of(new Msg("b1", "HELD"), new Msg("b2", "bad-json{"), new Msg("b3", "HELD"), new Msg("b1", "PAID"));

        System.out.println("blocking retry (3 attempts, 1s backoff each), then skip:");
        long clock = 0;
        for (Msg m : partition) {
            int attempt = 0;
            while (true) {
                attempt++;
                try { handle(m); System.out.println("  t=" + clock + "s ok " + m.key() + "=" + m.value()); break; }
                catch (IllegalArgumentException e) {
                    if (attempt == 3) { System.out.println("  t=" + clock + "s gave up on " + m.key() + " after 3 attempts -> DLT"); break; }
                    clock += 1;
                }
            }
        }
        System.out.println("  every record behind b2 waited " + 2 + "s");

        System.out.println("non-blocking retry topics (orders-retry-0, orders-retry-1, orders-dlt):");
        Deque<String[]> retry = new ArrayDeque<>();
        List<String> dlt = new ArrayList<>();
        for (Msg m : partition) {
            try { handle(m); System.out.println("  main ok " + m.key() + "=" + m.value()); }
            catch (IllegalArgumentException e) { retry.add(new String[] {"orders-retry-0", m.key(), m.value()}); System.out.println("  main failed " + m.key() + " -> orders-retry-0"); }
        }
        while (!retry.isEmpty()) {
            String[] r = retry.poll();
            try { handle(new Msg(r[1], r[2])); }
            catch (IllegalArgumentException e) {
                String next = r[0].equals("orders-retry-0") ? "orders-retry-1" : "orders-dlt";
                System.out.println("  " + r[0] + " failed " + r[1] + " -> " + next);
                if (next.equals("orders-dlt")) dlt.add(r[1] + " (" + e.getMessage() + ")"); else retry.add(new String[] {next, r[1], r[2]});
            }
        }
        System.out.println("  dlt " + dlt);
        System.out.println("note: b1 HELD and b1 PAID kept their order; a retried b1 record would not, so retry topics trade per-key order for throughput");
    }
}
