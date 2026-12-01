import java.util.*;
import java.util.concurrent.*;

// Fail-fast iterators (modCount) versus safe removal, snapshot iterators and weakly consistent iterators.
// Run: java notes/java-examples/JavaFailFastIterators.java
public class JavaFailFastIterators {
    public static void main(String[] args) {
        List<String> seats = new ArrayList<>(List.of("A1", "A2", "B1", "B2", "C1"));

        // 1. Removing inside a for-each loop changes modCount; the iterator notices on its next call.
        try {
            for (String s : seats) if (s.startsWith("B")) seats.remove(s);
        } catch (ConcurrentModificationException e) {
            System.out.println("for-each + list.remove -> ConcurrentModificationException");
        }
        System.out.println("list after the failed loop: " + seats);

        // 2. Iterator.remove keeps the iterator and the list in step.
        seats = new ArrayList<>(List.of("A1", "A2", "B1", "B2", "C1"));
        for (Iterator<String> it = seats.iterator(); it.hasNext(); ) if (it.next().startsWith("B")) it.remove();
        System.out.println("iterator.remove: " + seats);

        // 3. removeIf does the same in one call.
        seats = new ArrayList<>(List.of("A1", "A2", "B1", "B2", "C1"));
        seats.removeIf(s -> s.startsWith("A"));
        System.out.println("removeIf: " + seats);

        // 4. The trap: removing the second-to-last element does NOT throw; hasNext() is false and the loop just stops.
        List<String> tricky = new ArrayList<>(List.of("X", "Y", "Z"));
        for (String s : tricky) if (s.equals("Y")) tricky.remove(s);
        System.out.println("removing the second-to-last element skipped the check: " + tricky);

        // 5. CopyOnWriteArrayList: the iterator walks a snapshot; writes copy the array.
        List<String> cow = new CopyOnWriteArrayList<>(List.of("A1", "B1"));
        int seen = 0;
        for (String s : cow) { cow.add(s + "-copy"); seen++; }
        System.out.println("CopyOnWriteArrayList iterated " + seen + " (snapshot), size now " + cow.size());

        // 6. ConcurrentHashMap: weakly consistent iterator, never throws CME.
        Map<String, Integer> holds = new ConcurrentHashMap<>(Map.of("A1", 1, "A2", 2));
        for (String k : holds.keySet()) holds.remove(k);
        System.out.println("ConcurrentHashMap removed during iteration, size=" + holds.size());

        // 7. HashMap is fail-fast too.
        Map<String, Integer> plain = new HashMap<>(Map.of("A1", 1, "A2", 2, "A3", 3));
        try {
            for (String k : plain.keySet()) plain.put(k + "x", 0);
        } catch (ConcurrentModificationException e) {
            System.out.println("HashMap structural change while iterating -> ConcurrentModificationException");
        }
    }
}
