/**
 * LRU for the topic page: HashMap plus a doubly linked list with sentinel nodes, so get and put are O(1).
 * Day 29's notes/java-examples/LruCache.java is the same idea and is not edited by this file.
 * LinkedHashMap(accessOrder) plus removeEldestEntry is the JDK equivalent; this file does not use it,
 * so the links stay visible.
 * get and put are synchronized. main is one thread and calls proveLock.
 * Run: java notes/java-examples/LldLruPage.java
 * LinkedHashMap: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedHashMap.html
 */
import java.util.HashMap;
import java.util.Map;

public class LldLruPage {
    public static void main(String[] args) {
        Lru cache = new Lru(2);
        cache.put(1, "a");
        cache.put(2, "b");
        System.out.println("get1 " + cache.get(1));
        cache.put(3, "c");
        System.out.println("get2 " + cache.get(2));
        System.out.println("get3 " + cache.get(3));
        cache.put(1, "A");
        System.out.println("get1 " + cache.get(1));
        System.out.println("order " + cache.order());
        try {
            new Lru(0);
            System.out.println("capacity 0 accepted");
        } catch (IllegalArgumentException ex) {
            System.out.println("capacity 0 rejected");
        }
        System.out.println(cache.proveLock());
    }
}

final class Lru {
    private final int capacity;
    private final Map<Integer, Node> index = new HashMap<>();
    private final Node head = new Node(0, "");
    private final Node tail = new Node(0, "");
    private final Object lock = new Object();

    Lru(int capacity) {
        if (capacity < 1) throw new IllegalArgumentException("capacity");
        this.capacity = capacity;
        head.next = tail;
        tail.prev = head;
    }

    String get(int key) {
        synchronized (lock) {
            Node node = index.get(key);
            if (node == null) return "miss";
            moveToFront(node);
            return node.value;
        }
    }

    void put(int key, String value) {
        synchronized (lock) {
            Node node = index.get(key);
            if (node != null) {
                node.value = value;
                moveToFront(node);
                return;
            }
            if (index.size() == capacity) {
                Node victim = tail.prev;
                unlink(victim);
                index.remove(victim.key);
            }
            Node created = new Node(key, value);
            index.put(key, created);
            insertAfterHead(created);
        }
    }

    String order() {
        synchronized (lock) {
            StringBuilder out = new StringBuilder();
            for (Node node = head.next; node != tail; node = node.next) {
                if (out.length() > 0) out.append(',');
                out.append(node.key);
            }
            return out.toString();
        }
    }

    String proveLock() {
        synchronized (lock) { return "cache-lock held " + Thread.holdsLock(lock); }
    }

    private void moveToFront(Node node) { unlink(node); insertAfterHead(node); }
    private void insertAfterHead(Node node) {
        node.next = head.next;
        node.prev = head;
        head.next.prev = node;
        head.next = node;
    }
    private void unlink(Node node) {
        node.prev.next = node.next;
        node.next.prev = node.prev;
    }

    static final class Node {
        final int key;
        String value;
        Node prev;
        Node next;
        Node(int key, String value) { this.key = key; this.value = value; }
    }
}
