import java.util.*;

// 2-D dynamic programming: dp[i][j] over two indices (grid cell, or prefixes of two strings). Fill row by row so
// every dependency is ready, then compress to one row when only the previous row is needed.
public class DsaDp2d {
    // LeetCode 62 Unique Paths: dp[j] += dp[j-1], one rolling row.
    static int uniquePaths(int m, int n) {
        int[] dp = new int[n];
        Arrays.fill(dp, 1);
        for (int i = 1; i < m; i++) for (int j = 1; j < n; j++) dp[j] += dp[j - 1];
        return dp[n - 1];
    }

    // LeetCode 1143 Longest Common Subsequence: match → diagonal + 1, else max of top and left.
    static int lcs(String a, String b) {
        int[][] dp = new int[a.length() + 1][b.length() + 1];
        for (int i = 1; i <= a.length(); i++)
            for (int j = 1; j <= b.length(); j++)
                dp[i][j] = a.charAt(i - 1) == b.charAt(j - 1) ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
        return dp[a.length()][b.length()];
    }

    // LeetCode 72 Edit Distance: insert, delete or replace; base cases are the empty-prefix distances.
    static int minDistance(String a, String b) {
        int[][] dp = new int[a.length() + 1][b.length() + 1];
        for (int i = 0; i <= a.length(); i++) dp[i][0] = i;
        for (int j = 0; j <= b.length(); j++) dp[0][j] = j;
        for (int i = 1; i <= a.length(); i++)
            for (int j = 1; j <= b.length(); j++)
                dp[i][j] = a.charAt(i - 1) == b.charAt(j - 1) ? dp[i - 1][j - 1]
                        : 1 + Math.min(dp[i - 1][j - 1], Math.min(dp[i - 1][j], dp[i][j - 1]));
        return dp[a.length()][b.length()];
    }

    // LeetCode 518 Coin Change II: count combinations; coins in the outer loop so order does not create duplicates.
    static int change(int amount, int[] coins) {
        int[] dp = new int[amount + 1];
        dp[0] = 1;
        for (int c : coins) for (int a = c; a <= amount; a++) dp[a] += dp[a - c];
        return dp[amount];
    }

    // LeetCode 221 Maximal Square: side at (i,j) = 1 + min(top, left, diagonal).
    static int maximalSquare(String[] rows) {
        int m = rows.length, n = rows[0].length(), best = 0;
        int[][] dp = new int[m + 1][n + 1];
        for (int i = 1; i <= m; i++) for (int j = 1; j <= n; j++)
            if (rows[i - 1].charAt(j - 1) == '1') { dp[i][j] = 1 + Math.min(dp[i - 1][j - 1], Math.min(dp[i - 1][j], dp[i][j - 1])); best = Math.max(best, dp[i][j]); }
        return best * best;
    }

    public static void main(String[] args) {
        System.out.println("62 uniquePaths(3, 7) = " + uniquePaths(3, 7));
        System.out.println("1143 lcs(\"abcde\", \"ace\") = " + lcs("abcde", "ace"));
        System.out.println("72 minDistance(\"horse\", \"ros\") = " + minDistance("horse", "ros"));
        System.out.println("518 change(5, [1,2,5]) = " + change(5, new int[]{1, 2, 5}));
        System.out.println("221 maximalSquare = " + maximalSquare(new String[]{"10100", "10111", "11111", "10010"}));
    }
}
