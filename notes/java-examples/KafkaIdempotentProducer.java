import java.util.*;

// Why enable.idempotence=true (the default since Kafka 3.0) matters: a retry after a lost acknowledgement
// must not write the record twice. The broker remembers the last sequence number per producer id and partition.
public class KafkaIdempotentProducer {
    static class Partition {
        final List<String> log = new ArrayList<>();
        final Map<Long, Integer> lastSeq = new HashMap<>();
        final boolean idempotent;
        Partition(boolean idempotent) { this.idempotent = idempotent; }

        String append(long producerId, int seq, String value) {
            if (idempotent) {
                int last = lastSeq.getOrDefault(producerId, -1);
                if (seq <= last) return "duplicate seq " + seq + " ignored";
                if (seq != last + 1) return "OutOfOrderSequence";
                lastSeq.put(producerId, seq);
            }
            log.add(value);
            return "appended at offset " + (log.size() - 1);
        }
    }

    // Replicas in sync with the leader. acks=all waits for all of them; min.insync.replicas sets the floor.
    static String ackAll(int inSync, int minInSync) {
        return inSync >= minInSync ? "ack (" + inSync + " in-sync >= min.insync.replicas " + minInSync + ")"
                                   : "NotEnoughReplicas (" + inSync + " in-sync < " + minInSync + "): producer retries, nothing acknowledged";
    }

    static void run(boolean idempotent) {
        Partition p = new Partition(idempotent);
        long pid = 4001;
        System.out.println("enable.idempotence=" + idempotent);
        System.out.println("  send seq 0 payment-11 -> " + p.append(pid, 0, "payment-11"));
        System.out.println("  send seq 1 payment-12 -> " + p.append(pid, 1, "payment-12") + "  (ack lost on the network)");
        System.out.println("  retry seq 1 payment-12 -> " + p.append(pid, 1, "payment-12"));
        System.out.println("  log " + p.log);
    }

    public static void main(String[] args) {
        run(false);
        run(true);
        System.out.println("acks=all, replication.factor=3:");
        System.out.println("  " + ackAll(3, 2));
        System.out.println("  " + ackAll(2, 2));
        System.out.println("  " + ackAll(1, 2));
    }
}
