import java.util.*;

// What a heap dump analyzer (Eclipse MAT, VisualVM) computes: shallow size, reachability from GC roots
// and retained size (what would be freed if one object became unreachable). Modelled on a small object graph.
public class JavaHeapDumpAnalysis {
    record Node(String name, int shallow, List<String> refs) {}

    static final Map<String, Node> heap = new LinkedHashMap<>();
    static void obj(String name, int shallow, String... refs) { heap.put(name, new Node(name, shallow, List.of(refs))); }

    static Set<String> reachable(List<String> roots, String skip) {
        Set<String> seen = new LinkedHashSet<>(); Deque<String> stack = new ArrayDeque<>();
        roots.forEach(stack::push);
        while (!stack.isEmpty()) {
            String n = stack.pop();
            if (n.equals(skip) || !seen.add(n)) continue;
            heap.get(n).refs().forEach(stack::push);
        }
        return seen;
    }

    public static void main(String[] args) {
        obj("Thread:main", 0, "SessionCache");                          // GC root
        obj("SessionCache", 48, "HashMap");                              // a static cache that is never evicted
        obj("HashMap", 80, "Session1", "Session2", "Session3");
        obj("Session1", 32, "bytes1"); obj("Session2", 32, "bytes2"); obj("Session3", 32, "bytes3", "SharedConfig");
        obj("bytes1", 4096); obj("bytes2", 4096); obj("bytes3", 4096);
        obj("Class:Config", 0, "SharedConfig");                         // another GC root (static field)
        obj("SharedConfig", 512);
        obj("Garbage", 9999);                                            // unreachable: collected, not in the leak suspects
        List<String> roots = List.of("Thread:main", "Class:Config");

        Set<String> live = reachable(roots, null);
        int liveBytes = live.stream().mapToInt(n -> heap.get(n).shallow()).sum();
        System.out.println("live objects=" + live.size() + " live bytes=" + liveBytes + " (Garbage excluded: " + !live.contains("Garbage") + ")");
        for (String candidate : List.of("SessionCache", "HashMap", "Session3", "SharedConfig")) {
            Set<String> without = reachable(roots, candidate);
            int retained = liveBytes - without.stream().mapToInt(n -> heap.get(n).shallow()).sum();
            System.out.printf("%-12s shallow=%4d retained=%5d%n", candidate, heap.get(candidate).shallow(), retained);
        }
        System.out.println("leak suspect: SessionCache retains most of the heap through HashMap");
    }
}
