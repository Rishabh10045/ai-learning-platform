import java.util.*;

// Backtracking: choose, explore, un-choose. A recursive helper takes the partial answer and the next decision
// point; record when the partial answer is complete; prune branches that cannot succeed. Sort first to skip
// duplicates at the same depth. The answer count is often exponential, so the output size bounds the time.
public class DsaBacktracking {
    // LeetCode 78 Subsets: each call records the current path, then tries every later element.
    static List<List<Integer>> subsets(int[] nums) {
        List<List<Integer>> out = new ArrayList<>();
        subsets(nums, 0, new ArrayDeque<>(), out);
        return out;
    }
    static void subsets(int[] nums, int start, Deque<Integer> path, List<List<Integer>> out) {
        out.add(new ArrayList<>(path));
        for (int i = start; i < nums.length; i++) { path.addLast(nums[i]); subsets(nums, i + 1, path, out); path.removeLast(); }
    }

    // LeetCode 46 Permutations: a used[] array marks which elements are already in the path.
    static List<List<Integer>> permute(int[] nums) {
        List<List<Integer>> out = new ArrayList<>();
        permute(nums, new boolean[nums.length], new ArrayDeque<>(), out);
        return out;
    }
    static void permute(int[] nums, boolean[] used, Deque<Integer> path, List<List<Integer>> out) {
        if (path.size() == nums.length) { out.add(new ArrayList<>(path)); return; }
        for (int i = 0; i < nums.length; i++) {
            if (used[i]) continue;
            used[i] = true; path.addLast(nums[i]);
            permute(nums, used, path, out);
            path.removeLast(); used[i] = false;
        }
    }

    // LeetCode 40 Combination Sum II: sorted input, each number used once, skip equal values at the same depth,
    // and stop early because the rest of the sorted array is too large.
    static List<List<Integer>> combinationSum2(int[] candidates, int target) {
        int[] a = candidates.clone();
        Arrays.sort(a);
        List<List<Integer>> out = new ArrayList<>();
        comb(a, 0, target, new ArrayDeque<>(), out);
        return out;
    }
    static int calls = 0;
    static void comb(int[] a, int start, int remaining, Deque<Integer> path, List<List<Integer>> out) {
        calls++;
        if (remaining == 0) { out.add(new ArrayList<>(path)); return; }
        for (int i = start; i < a.length; i++) {
            if (i > start && a[i] == a[i - 1]) continue;   // duplicate at this depth
            if (a[i] > remaining) break;                    // prune: sorted, so nothing later fits
            path.addLast(a[i]);
            comb(a, i + 1, remaining - a[i], path, out);
            path.removeLast();
        }
    }

    public static void main(String[] args) {
        System.out.println("78 subsets([1,2,3]) = " + subsets(new int[]{1, 2, 3}));
        System.out.println("46 permute([1,2,3]) = " + permute(new int[]{1, 2, 3}));
        System.out.println("40 combinationSum2([10,1,2,7,6,1,5], 8) = " + combinationSum2(new int[]{10, 1, 2, 7, 6, 1, 5}, 8) + " in " + calls + " calls");
    }
}
