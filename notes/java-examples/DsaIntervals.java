import java.util.*;

// Intervals: sort by start (to merge) or by end (to pick the most non-overlapping), then sweep once.
// For "how many overlap at once" questions, sweep sorted start and end events. Sorting dominates: O(n log n).
public class DsaIntervals {
    static String show(int[][] xs) { return Arrays.deepToString(xs).replace(" ", ""); }

    // LeetCode 56 Merge Intervals: sort by start; extend the last merged interval while they overlap.
    static int[][] merge(int[][] intervals) {
        int[][] a = intervals.clone();
        Arrays.sort(a, Comparator.comparingInt(x -> x[0]));
        List<int[]> out = new ArrayList<>();
        for (int[] cur : a) {
            if (!out.isEmpty() && out.get(out.size() - 1)[1] >= cur[0]) out.get(out.size() - 1)[1] = Math.max(out.get(out.size() - 1)[1], cur[1]);
            else out.add(cur.clone());
        }
        return out.toArray(new int[0][]);
    }

    // LeetCode 435 Non-overlapping Intervals: sort by end, keep every interval that starts after the last kept end.
    static int eraseOverlapIntervals(int[][] intervals) {
        int[][] a = intervals.clone();
        Arrays.sort(a, Comparator.comparingInt(x -> x[1]));
        int kept = 0, end = Integer.MIN_VALUE;
        for (int[] cur : a) if (cur[0] >= end) { kept++; end = cur[1]; }
        return a.length - kept;
    }

    // LeetCode 986 Interval List Intersections: two pointers over two sorted lists; advance the one ending first.
    static int[][] intervalIntersection(int[][] a, int[][] b) {
        List<int[]> out = new ArrayList<>();
        int i = 0, j = 0;
        while (i < a.length && j < b.length) {
            int lo = Math.max(a[i][0], b[j][0]), hi = Math.min(a[i][1], b[j][1]);
            if (lo <= hi) out.add(new int[]{lo, hi});
            if (a[i][1] < b[j][1]) i++; else j++;
        }
        return out.toArray(new int[0][]);
    }

    // LeetCode 1094 Car Pooling: sweep events; at equal positions, drop-offs happen before pick-ups.
    static boolean carPooling(int[][] trips, int capacity) {
        TreeMap<Integer, Integer> delta = new TreeMap<>();
        for (int[] t : trips) { delta.merge(t[1], t[0], Integer::sum); delta.merge(t[2], -t[0], Integer::sum); }
        int load = 0;
        for (int d : delta.values()) { load += d; if (load > capacity) return false; }
        return true;
    }

    public static void main(String[] args) {
        System.out.println("56 merge([[1,3],[2,6],[8,10],[15,18]]) = " + show(merge(new int[][]{{1, 3}, {2, 6}, {8, 10}, {15, 18}})));
        System.out.println("435 eraseOverlapIntervals([[1,2],[2,3],[3,4],[1,3]]) = " + eraseOverlapIntervals(new int[][]{{1, 2}, {2, 3}, {3, 4}, {1, 3}}));
        System.out.println("986 intervalIntersection = " + show(intervalIntersection(new int[][]{{0, 2}, {5, 10}, {13, 23}, {24, 25}}, new int[][]{{1, 5}, {8, 12}, {15, 24}, {25, 26}})));
        System.out.println("1094 carPooling([[2,1,5],[3,3,7]], 4) = " + carPooling(new int[][]{{2, 1, 5}, {3, 3, 7}}, 4));
        System.out.println("1094 carPooling([[2,1,5],[3,5,7]], 3) = " + carPooling(new int[][]{{2, 1, 5}, {3, 5, 7}}, 3));
    }
}
