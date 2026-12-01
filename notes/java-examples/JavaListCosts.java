import java.util.*;

// ArrayList versus LinkedList, counted rather than timed: element copies for growth and inserts, node hops for get(i).
// The counts follow the OpenJDK 21 algorithms (ArrayList grows by 50%: newCapacity = old + (old >> 1); default capacity 10).
// Run: java notes/java-examples/JavaListCosts.java
public class JavaListCosts {
    public static void main(String[] args) {
        int n = 100_000;

        // ArrayList growth: total elements copied while appending n items.
        long copies = 0; int capacity = 10, size = 0, grows = 0;
        for (int i = 0; i < n; i++) {
            if (size == capacity) { copies += size; capacity = capacity + (capacity >> 1); grows++; }
            size++;
        }
        System.out.printf("ArrayList append %,d: %d grows, %,d element copies (%.2f per add, amortised O(1))%n", n, grows, copies, copies / (double) n);
        System.out.printf("pre-sized new ArrayList<>(%,d): 0 grows, 0 copies%n", n);

        // Insert at index 0: ArrayList shifts every element; LinkedList relinks two nodes.
        long shifts = 0; for (int s = 0; s < 10_000; s++) shifts += s;
        System.out.printf("10,000 inserts at index 0: ArrayList shifts %,d elements, LinkedList relinks %,d nodes%n", shifts, 2L * 10_000);

        // get(i): ArrayList is one array read; LinkedList walks from the nearer end (OpenJDK node(index)).
        int listSize = 10_000; long hops = 0;
        for (int i = 0; i < listSize; i++) hops += Math.min(i, listSize - 1 - i);
        System.out.printf("get(i) for every i of %,d: ArrayList %,d reads, LinkedList %,d node hops%n", listSize, listSize, hops);

        // Memory per element (typical 64-bit JVM with compressed oops): 4-byte array slot versus a 24-byte Node.
        System.out.println("per element: ArrayList slot 4 bytes, LinkedList Node 24 bytes (item, next, prev + header)");

        // Correct real-world choices.
        Deque<String> queue = new ArrayDeque<>();
        queue.offer("q1"); queue.offer("q2"); queue.push("urgent");
        System.out.println("ArrayDeque as queue/stack: " + queue + " poll=" + queue.poll());
        List<Integer> real = new ArrayList<>(List.of(5, 3, 9));
        real.remove(Integer.valueOf(9)); real.remove(0);
        System.out.println("remove(Object) vs remove(int index): " + real);
    }
}
