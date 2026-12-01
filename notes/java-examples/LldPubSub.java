/**
 * In-memory pub-sub: each topic is an append-only log, each subscription keeps its own committed offset,
 * delivery is at-least-once (commit only after the handler returns), failures retry up to maxAttempts and then
 * go to a dead-letter list. A consumer that crashes before commit sees the message again, so the handler
 * de-duplicates by message id. Single-threaded and deterministic; the broker methods are synchronized.
 * Run: java notes/java-examples/LldPubSub.java
 */
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

public class LldPubSub {
    record Message(String id, String topic, String body) {}

    interface Handler { void handle(Message m) throws Exception; }

    static final class Subscription {
        final String name; final String topic; final Handler handler; final int maxAttempts;
        int committed;                        // next offset to read
        final Map<String, Integer> attempts = new LinkedHashMap<>();
        Subscription(String name, String topic, Handler handler, int maxAttempts) { this.name = name; this.topic = topic; this.handler = handler; this.maxAttempts = maxAttempts; }
    }

    static final class Broker {
        private final Map<String, List<Message>> logs = new LinkedHashMap<>();
        private final List<Subscription> subs = new ArrayList<>();
        final List<String> deadLetters = new ArrayList<>();
        private int seq;

        synchronized Message publish(String topic, String body) {
            Message m = new Message("M" + (++seq), topic, body);
            logs.computeIfAbsent(topic, t -> new ArrayList<>()).add(m);
            return m;
        }

        synchronized Subscription subscribe(String name, String topic, Handler h, int maxAttempts, boolean fromStart) {
            Subscription s = new Subscription(name, topic, h, maxAttempts);
            if (!fromStart) s.committed = logs.getOrDefault(topic, List.of()).size();
            subs.add(s);
            return s;
        }

        /** Delivers at most one message to the subscription. Returns a line describing what happened. */
        synchronized String poll(Subscription s, boolean crashBeforeCommit) {
            List<Message> log = logs.getOrDefault(s.topic, List.of());
            if (s.committed >= log.size()) return s.name + " idle at offset " + s.committed;
            Message m = log.get(s.committed);
            int attempt = s.attempts.merge(m.id(), 1, Integer::sum);
            try {
                s.handler.handle(m);
            } catch (Exception e) {
                if (attempt < s.maxAttempts) return s.name + " " + m.id() + " failed attempt " + attempt + ", will retry";
                deadLetters.add(s.name + ":" + m.id());
                s.attempts.remove(m.id());
                s.committed++;
                return s.name + " " + m.id() + " dead-lettered after " + attempt + " attempts";
            }
            if (crashBeforeCommit) return s.name + " " + m.id() + " handled, crashed before commit";
            s.attempts.remove(m.id());
            s.committed++;
            return s.name + " " + m.id() + " committed, offset " + s.committed;
        }
    }

    public static void main(String[] args) {
        Broker broker = new Broker();
        broker.publish("booking", "seat A1 held");

        Set<String> emailed = new HashSet<>();
        List<String> sent = new ArrayList<>();
        Handler email = m -> { if (emailed.add(m.id())) sent.add(m.id()); };
        int[] flaky = {0};
        Handler analytics = m -> {
            if (m.body().contains("poison")) throw new IllegalArgumentException("bad payload");
            if (m.id().equals("M2") && flaky[0]++ == 0) throw new IllegalStateException("timeout");
        };

        Subscription mail = broker.subscribe("email", "booking", email, 3, true);
        Subscription stats = broker.subscribe("analytics", "booking", analytics, 3, false);
        broker.publish("booking", "seat A1 booked");
        broker.publish("booking", "poison");

        System.out.println(broker.poll(mail, false));
        System.out.println(broker.poll(mail, true));
        System.out.println(broker.poll(mail, false));
        System.out.println(broker.poll(mail, false));
        System.out.println(broker.poll(mail, false));
        System.out.println("emails sent " + sent);

        System.out.println(broker.poll(stats, false));
        System.out.println(broker.poll(stats, false));
        System.out.println(broker.poll(stats, false));
        System.out.println(broker.poll(stats, false));
        System.out.println(broker.poll(stats, false));
        System.out.println(broker.poll(stats, false));
        System.out.println("dead letters " + broker.deadLetters);
    }
}
