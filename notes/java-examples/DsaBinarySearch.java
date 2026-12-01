import java.util.*;
import java.util.function.IntPredicate;

// Binary search template: find the first index (or value) where a monotonic predicate becomes true.
// lo = first candidate, hi = last candidate + 1; while (lo < hi) { mid = lo + (hi - lo) / 2; if (ok(mid)) hi = mid; else lo = mid + 1; }
// The same loop searches sorted arrays and "answer spaces" such as eating speed or ship capacity.
public class DsaBinarySearch {
    static int firstTrue(int lo, int hi, IntPredicate ok) {
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;          // no overflow, unlike (lo + hi) / 2
            if (ok.test(mid)) hi = mid; else lo = mid + 1;
        }
        return lo;
    }

    // LeetCode 34 Find First and Last Position: two lower-bound searches.
    static int[] searchRange(int[] a, int target) {
        int first = firstTrue(0, a.length, i -> a[i] >= target);
        if (first == a.length || a[first] != target) return new int[]{-1, -1};
        int afterLast = firstTrue(0, a.length, i -> a[i] > target);
        return new int[]{first, afterLast - 1};
    }

    // LeetCode 33 Search in Rotated Sorted Array: one half is always sorted; check whether target lies in it.
    static int searchRotated(int[] a, int target) {
        int lo = 0, hi = a.length - 1;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            if (a[mid] == target) return mid;
            if (a[lo] <= a[mid]) { if (a[lo] <= target && target < a[mid]) hi = mid - 1; else lo = mid + 1; }
            else { if (a[mid] < target && target <= a[hi]) lo = mid + 1; else hi = mid - 1; }
        }
        return -1;
    }

    // LeetCode 875 Koko Eating Bananas: binary search on the answer (speed), predicate "can finish in h hours".
    static int minEatingSpeed(int[] piles, int h) {
        int max = Arrays.stream(piles).max().orElse(1);
        return firstTrue(1, max, k -> {
            long hours = 0;
            for (int p : piles) hours += (p + k - 1) / k;
            return hours <= h;
        });
    }

    // LeetCode 1011 Capacity To Ship Packages Within D Days: same shape, predicate "fits in d days".
    static int shipWithinDays(int[] w, int days) {
        int lo = Arrays.stream(w).max().orElse(0), hi = Arrays.stream(w).sum();
        return firstTrue(lo, hi, cap -> {
            int used = 1, load = 0;
            for (int x : w) { if (load + x > cap) { used++; load = 0; } load += x; }
            return used <= days;
        });
    }

    public static void main(String[] args) {
        System.out.println("34 searchRange([5,7,7,8,8,10], 8) = " + Arrays.toString(searchRange(new int[]{5, 7, 7, 8, 8, 10}, 8)));
        System.out.println("33 searchRotated([4,5,6,7,0,1,2], 0) = " + searchRotated(new int[]{4, 5, 6, 7, 0, 1, 2}, 0));
        System.out.println("875 minEatingSpeed([3,6,7,11], 8) = " + minEatingSpeed(new int[]{3, 6, 7, 11}, 8));
        System.out.println("1011 shipWithinDays([1..10], 5) = " + shipWithinDays(new int[]{1, 2, 3, 4, 5, 6, 7, 8, 9, 10}, 5));
    }
}
