import java.util.*;

// Sliding window over a contiguous range: grow the right edge, shrink the left edge while the window is invalid,
// and record the answer when it is valid. Each index enters and leaves once, so O(n).
public class DsaSlidingWindow {
    // LeetCode 3 Longest Substring Without Repeating Characters: variable window, last-seen index jumps the left edge.
    static int longestUnique(String s) {
        Map<Character, Integer> last = new HashMap<>();
        int left = 0, best = 0;
        for (int right = 0; right < s.length(); right++) {
            char c = s.charAt(right);
            if (last.containsKey(c) && last.get(c) >= left) left = last.get(c) + 1;
            last.put(c, right);
            best = Math.max(best, right - left + 1);
        }
        return best;
    }

    // LeetCode 209 Minimum Size Subarray Sum: shrink while the sum is still >= target (positive numbers only).
    static int minSubArrayLen(int target, int[] nums) {
        int left = 0, sum = 0, best = Integer.MAX_VALUE;
        for (int right = 0; right < nums.length; right++) {
            sum += nums[right];
            while (sum >= target) { best = Math.min(best, right - left + 1); sum -= nums[left++]; }
        }
        return best == Integer.MAX_VALUE ? 0 : best;
    }

    // LeetCode 438 Find All Anagrams in a String: fixed-size window with character counts.
    static List<Integer> findAnagrams(String s, String p) {
        int[] need = new int[26], have = new int[26];
        for (char c : p.toCharArray()) need[c - 'a']++;
        List<Integer> out = new ArrayList<>();
        for (int right = 0; right < s.length(); right++) {
            have[s.charAt(right) - 'a']++;
            if (right >= p.length()) have[s.charAt(right - p.length()) - 'a']--;
            if (Arrays.equals(need, have)) out.add(right - p.length() + 1);
        }
        return out;
    }

    // LeetCode 1004 Max Consecutive Ones III: window may contain at most k zeros.
    static int longestOnes(int[] nums, int k) {
        int left = 0, zeros = 0, best = 0;
        for (int right = 0; right < nums.length; right++) {
            if (nums[right] == 0) zeros++;
            while (zeros > k) if (nums[left++] == 0) zeros--;
            best = Math.max(best, right - left + 1);
        }
        return best;
    }

    public static void main(String[] args) {
        System.out.println("3 longestUnique(\"abcabcbb\") = " + longestUnique("abcabcbb"));
        System.out.println("209 minSubArrayLen(7, [2,3,1,2,4,3]) = " + minSubArrayLen(7, new int[]{2, 3, 1, 2, 4, 3}));
        System.out.println("438 findAnagrams(\"cbaebabacd\", \"abc\") = " + findAnagrams("cbaebabacd", "abc"));
        System.out.println("1004 longestOnes([1,1,1,0,0,0,1,1,1,1,0], 2) = " + longestOnes(new int[]{1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0}, 2));
    }
}
