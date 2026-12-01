import java.util.*;

// A DynamoDB/Cassandra-style table modelled as partition key -> rows sorted by sort key.
// The designed query (latest orders of one customer) is one partition, one ordered range read.
// A query the key was not designed for (all PENDING orders) must scan every partition,
// until a second "index" table keyed by status is maintained on every write.
public class SqlNoSqlKeys {
    record Order(String customer, int day, String id, String status, int amount) {}

    static final Map<String, NavigableMap<String, Order>> table = new TreeMap<>();          // PK customer, SK day#id
    static final Map<String, NavigableMap<String, Order>> byStatus = new TreeMap<>();       // "GSI": PK status, SK day#id
    static int partitionsRead = 0, itemsRead = 0;

    static String sortKey(Order o) { return String.format("%02d#%s", o.day(), o.id()); }

    static void put(Order o) {
        table.computeIfAbsent(o.customer(), k -> new TreeMap<>()).put(sortKey(o), o);
        byStatus.computeIfAbsent(o.status(), k -> new TreeMap<>()).put(sortKey(o), o); // denormalised copy, written too
    }

    static List<Order> latest(String customer, int n) {
        partitionsRead = 1; itemsRead = 0;
        List<Order> out = new ArrayList<>();
        for (Order o : table.getOrDefault(customer, new TreeMap<>()).descendingMap().values()) {
            if (out.size() == n) break;
            itemsRead++; out.add(o);
        }
        return out;
    }

    static List<Order> pendingByScan() {
        partitionsRead = 0; itemsRead = 0;
        List<Order> out = new ArrayList<>();
        for (NavigableMap<String, Order> partition : table.values()) {
            partitionsRead++;
            for (Order o : partition.values()) { itemsRead++; if (o.status().equals("PENDING")) out.add(o); }
        }
        return out;
    }

    static List<Order> pendingByIndex() {
        partitionsRead = 1; itemsRead = 0;
        List<Order> out = new ArrayList<>(byStatus.getOrDefault("PENDING", new TreeMap<>()).values());
        itemsRead = out.size();
        return out;
    }

    public static void main(String[] args) {
        String[] customers = {"anu", "bob", "cy", "dev"};
        int id = 1;
        for (int day = 1; day <= 25; day++)
            for (String c : customers)
                put(new Order(c, day, "o" + id, (id++ % 17 == 0) ? "PENDING" : "PAID", day * 10));

        List<Order> recent = latest("bob", 3);
        System.out.println("latest 3 for bob: " + recent.stream().map(o -> o.id() + "@" + o.day()).toList()
                + " partitions=" + partitionsRead + " items=" + itemsRead);

        List<Order> scan = pendingByScan();
        System.out.println("PENDING by scan: " + scan.size() + " found, partitions=" + partitionsRead + " items=" + itemsRead);

        List<Order> idx = pendingByIndex();
        System.out.println("PENDING by status index: " + idx.size() + " found, partitions=" + partitionsRead + " items=" + itemsRead);
        System.out.println("writes per order: 2 (base table + status index), copies to keep in sync: 2");
    }
}
