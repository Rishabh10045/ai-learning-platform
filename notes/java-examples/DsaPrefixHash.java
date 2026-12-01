import java.util.*;

// Prefix sums plus a hash map: sum(i..j) = prefix[j+1] - prefix[i]. To count subarrays with a property, store how
// often each prefix value (or prefix mod k) has been seen, and look up the complement as you scan. O(n) time.
public class DsaPrefixHash {
    // LeetCode 560 Subarray Sum Equals K: count earlier prefixes equal to prefix - k. Works with negatives.
    static int subarraySum(int[] nums, int k) {
        Map<Integer, Integer> seen = new HashMap<>(Map.of(0, 1));
        int prefix = 0, count = 0;
        for (int x : nums) {
            prefix += x;
            count += seen.getOrDefault(prefix - k, 0);
            seen.merge(prefix, 1, Integer::sum);
        }
        return count;
    }

    // LeetCode 525 Contiguous Array: treat 0 as -1; equal prefixes mean a balanced subarray. Store the first index.
    static int findMaxLength(int[] nums) {
        Map<Integer, Integer> first = new HashMap<>(Map.of(0, -1));
        int prefix = 0, best = 0;
        for (int i = 0; i < nums.length; i++) {
            prefix += nums[i] == 0 ? -1 : 1;
            Integer j = first.putIfAbsent(prefix, i);
            if (j != null) best = Math.max(best, i - j);
        }
        return best;
    }

    // LeetCode 238 Product of Array Except Self: prefix products from the left, suffix products from the right.
    static int[] productExceptSelf(int[] nums) {
        int n = nums.length;
        int[] out = new int[n];
        out[0] = 1;
        for (int i = 1; i < n; i++) out[i] = out[i - 1] * nums[i - 1];
        int suffix = 1;
        for (int i = n - 1; i >= 0; i--) { out[i] *= suffix; suffix *= nums[i]; }
        return out;
    }

    // LeetCode 128 Longest Consecutive Sequence: a hash set, start counting only at sequence starts. O(n).
    static int longestConsecutive(int[] nums) {
        Set<Integer> set = new HashSet<>();
        for (int x : nums) set.add(x);
        int best = 0;
        for (int x : set) {
            if (set.contains(x - 1)) continue;
            int len = 1;
            while (set.contains(x + len)) len++;
            best = Math.max(best, len);
        }
        return best;
    }

    public static void main(String[] args) {
        System.out.println("560 subarraySum([1,2,3,-2,2], 3) = " + subarraySum(new int[]{1, 2, 3, -2, 2}, 3));
        System.out.println("525 findMaxLength([0,1,1,0,1,1,1,0]) = " + findMaxLength(new int[]{0, 1, 1, 0, 1, 1, 1, 0}));
        System.out.println("238 productExceptSelf([1,2,3,4]) = " + Arrays.toString(productExceptSelf(new int[]{1, 2, 3, 4})));
        System.out.println("128 longestConsecutive([100,4,200,1,3,2]) = " + longestConsecutive(new int[]{100, 4, 200, 1, 3, 2}));
    }
}
