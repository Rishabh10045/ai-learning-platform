import java.util.*;

// Heaps (PriorityQueue): keep the k best items seen so far in a heap of size k, or always take the current
// smallest or largest. Top-k with a size-k min-heap is O(n log k); Java's PriorityQueue is a min-heap by default.
public class DsaHeap {
    // LeetCode 215 Kth Largest Element: min-heap of size k; its head is the kth largest.
    static int findKthLargest(int[] nums, int k) {
        PriorityQueue<Integer> heap = new PriorityQueue<>();
        for (int x : nums) { heap.offer(x); if (heap.size() > k) heap.poll(); }
        return heap.peek();
    }

    // LeetCode 347 Top K Frequent Elements: count, then a size-k min-heap ordered by count.
    static List<Integer> topKFrequent(int[] nums, int k) {
        Map<Integer, Integer> count = new HashMap<>();
        for (int x : nums) count.merge(x, 1, Integer::sum);
        PriorityQueue<Map.Entry<Integer, Integer>> heap = new PriorityQueue<>(Map.Entry.comparingByValue());
        for (var e : count.entrySet()) { heap.offer(e); if (heap.size() > k) heap.poll(); }
        List<Integer> out = new ArrayList<>();
        while (!heap.isEmpty()) out.add(heap.poll().getKey());
        Collections.reverse(out);
        return out;
    }

    // LeetCode 973 K Closest Points to Origin: max-heap by distance, size k. Compare squared distances (no sqrt).
    static List<String> kClosest(int[][] points, int k) {
        PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> Integer.compare(b[0] * b[0] + b[1] * b[1], a[0] * a[0] + a[1] * a[1]));
        for (int[] p : points) { heap.offer(p); if (heap.size() > k) heap.poll(); }
        List<String> out = new ArrayList<>();
        for (int[] p : heap) out.add(Arrays.toString(p));
        Collections.sort(out);
        return out;
    }

    // LeetCode 621 Task Scheduler: greedy with a max-heap of counts and a cooldown queue, simulated per time unit.
    static int leastInterval(char[] tasks, int n) {
        int[] count = new int[26];
        for (char c : tasks) count[c - 'A']++;
        PriorityQueue<Integer> heap = new PriorityQueue<>(Comparator.reverseOrder());
        for (int c : count) if (c > 0) heap.offer(c);
        Deque<int[]> cooling = new ArrayDeque<>();   // {remaining, availableAt}
        int time = 0;
        while (!heap.isEmpty() || !cooling.isEmpty()) {
            time++;
            if (!heap.isEmpty()) { int left = heap.poll() - 1; if (left > 0) cooling.add(new int[]{left, time + n}); }
            if (!cooling.isEmpty() && cooling.peek()[1] == time) heap.offer(cooling.poll()[0]);
        }
        return time;
    }

    public static void main(String[] args) {
        System.out.println("215 findKthLargest([3,2,3,1,2,4,5,5,6], 4) = " + findKthLargest(new int[]{3, 2, 3, 1, 2, 4, 5, 5, 6}, 4));
        System.out.println("347 topKFrequent([1,1,1,2,2,3], 2) = " + topKFrequent(new int[]{1, 1, 1, 2, 2, 3}, 2));
        System.out.println("973 kClosest([[3,3],[5,-1],[-2,4]], 2) = " + kClosest(new int[][]{{3, 3}, {5, -1}, {-2, 4}}, 2));
        System.out.println("621 leastInterval(AAABBB, n=2) = " + leastInterval("AAABBB".toCharArray(), 2));
    }
}
