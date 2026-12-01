import java.util.*;

// Two pointers on a sorted array (or from both ends): move the pointer that can only improve the answer.
// Template: lo = 0, hi = n - 1; while (lo < hi) { compare; move lo or hi }. O(n) after an O(n log n) sort.
public class DsaTwoPointers {
    // LeetCode 167 Two Sum II: sorted input, 1-indexed answer.
    static int[] twoSumSorted(int[] a, int target) {
        int lo = 0, hi = a.length - 1;
        while (lo < hi) {
            int sum = a[lo] + a[hi];
            if (sum == target) return new int[]{lo + 1, hi + 1};
            if (sum < target) lo++; else hi--;
        }
        return new int[0];
    }

    // LeetCode 15 3Sum: sort, fix i, two-pointer the rest, skip duplicates at every level.
    static List<List<Integer>> threeSum(int[] nums) {
        int[] a = nums.clone();
        Arrays.sort(a);
        List<List<Integer>> out = new ArrayList<>();
        for (int i = 0; i < a.length - 2; i++) {
            if (i > 0 && a[i] == a[i - 1]) continue;
            int lo = i + 1, hi = a.length - 1;
            while (lo < hi) {
                int sum = a[i] + a[lo] + a[hi];
                if (sum == 0) {
                    out.add(List.of(a[i], a[lo], a[hi]));
                    while (lo < hi && a[lo] == a[lo + 1]) lo++;
                    while (lo < hi && a[hi] == a[hi - 1]) hi--;
                    lo++; hi--;
                } else if (sum < 0) lo++; else hi--;
            }
        }
        return out;
    }

    // LeetCode 11 Container With Most Water: always move the shorter wall; the taller one cannot help.
    static int maxArea(int[] h) {
        int lo = 0, hi = h.length - 1, best = 0;
        while (lo < hi) {
            best = Math.max(best, Math.min(h[lo], h[hi]) * (hi - lo));
            if (h[lo] < h[hi]) lo++; else hi--;
        }
        return best;
    }

    // LeetCode 75 Sort Colors: Dutch national flag, three regions in one pass.
    static int[] sortColors(int[] nums) {
        int[] a = nums.clone();
        int lo = 0, mid = 0, hi = a.length - 1;
        while (mid <= hi) {
            if (a[mid] == 0) { int t = a[lo]; a[lo++] = a[mid]; a[mid++] = t; }
            else if (a[mid] == 2) { int t = a[hi]; a[hi--] = a[mid]; a[mid] = t; }
            else mid++;
        }
        return a;
    }

    public static void main(String[] args) {
        System.out.println("167 twoSumSorted([2,7,11,15], 9) = " + Arrays.toString(twoSumSorted(new int[]{2, 7, 11, 15}, 9)));
        System.out.println("15 threeSum([-1,0,1,2,-1,-4]) = " + threeSum(new int[]{-1, 0, 1, 2, -1, -4}));
        System.out.println("11 maxArea([1,8,6,2,5,4,8,3,7]) = " + maxArea(new int[]{1, 8, 6, 2, 5, 4, 8, 3, 7}));
        System.out.println("75 sortColors([2,0,2,1,1,0]) = " + Arrays.toString(sortColors(new int[]{2, 0, 2, 1, 1, 0})));
    }
}
