import java.util.*;

// 1-D dynamic programming: define dp[i] in one sentence, write the recurrence from smaller states, set base cases,
// and pick the iteration order. When dp[i] only needs the last one or two values, keep variables instead of an array.
public class DsaDp1d {
    // LeetCode 198 House Robber: dp[i] = max(dp[i-1], dp[i-2] + nums[i]); O(1) space with two variables.
    static int rob(int[] nums) {
        int prev2 = 0, prev1 = 0;
        for (int x : nums) { int cur = Math.max(prev1, prev2 + x); prev2 = prev1; prev1 = cur; }
        return prev1;
    }

    // LeetCode 322 Coin Change: dp[a] = fewest coins for amount a; unbounded choice of each coin.
    static int coinChange(int[] coins, int amount) {
        int[] dp = new int[amount + 1];
        Arrays.fill(dp, amount + 1);                 // "infinity" that cannot overflow
        dp[0] = 0;
        for (int a = 1; a <= amount; a++) for (int c : coins) if (c <= a) dp[a] = Math.min(dp[a], dp[a - c] + 1);
        return dp[amount] > amount ? -1 : dp[amount];
    }

    // LeetCode 139 Word Break: dp[i] = prefix of length i can be segmented.
    static boolean wordBreak(String s, List<String> words) {
        Set<String> dict = new HashSet<>(words);
        boolean[] dp = new boolean[s.length() + 1];
        dp[0] = true;
        for (int i = 1; i <= s.length(); i++)
            for (int j = 0; j < i && !dp[i]; j++) dp[i] = dp[j] && dict.contains(s.substring(j, i));
        return dp[s.length()];
    }

    // LeetCode 300 Longest Increasing Subsequence: patience sorting, tails[k] = smallest tail of a length k+1 run.
    static int lengthOfLIS(int[] nums) {
        int[] tails = new int[nums.length];
        int size = 0;
        for (int x : nums) {
            int lo = 0, hi = size;
            while (lo < hi) { int mid = (lo + hi) >>> 1; if (tails[mid] < x) lo = mid + 1; else hi = mid; }
            tails[lo] = x;
            if (lo == size) size++;
        }
        return size;
    }

    // LeetCode 91 Decode Ways: dp over the string, one- and two-digit steps.
    static int numDecodings(String s) {
        int prev2 = 1, prev1 = s.charAt(0) == '0' ? 0 : 1;
        for (int i = 2; i <= s.length(); i++) {
            int cur = 0;
            if (s.charAt(i - 1) != '0') cur += prev1;
            int two = Integer.parseInt(s.substring(i - 2, i));
            if (two >= 10 && two <= 26) cur += prev2;
            prev2 = prev1; prev1 = cur;
        }
        return prev1;
    }

    public static void main(String[] args) {
        System.out.println("198 rob([2,7,9,3,1]) = " + rob(new int[]{2, 7, 9, 3, 1}));
        System.out.println("322 coinChange([1,2,5], 11) = " + coinChange(new int[]{1, 2, 5}, 11) + ", coinChange([2], 3) = " + coinChange(new int[]{2}, 3));
        System.out.println("139 wordBreak(\"applepenapple\", [apple, pen]) = " + wordBreak("applepenapple", List.of("apple", "pen")));
        System.out.println("300 lengthOfLIS([10,9,2,5,3,7,101,18]) = " + lengthOfLIS(new int[]{10, 9, 2, 5, 3, 7, 101, 18}));
        System.out.println("91 numDecodings(\"226\") = " + numDecodings("226") + ", numDecodings(\"06\") = " + numDecodings("06"));
    }
}
