import java.util.*;

// Greedy: make the locally best choice and never undo it. It is only correct when you can argue an exchange
// ("any optimal answer can be changed to include my choice") or an invariant. Test against brute force when unsure.
public class DsaGreedy {
    // LeetCode 55 Jump Game: track the furthest reachable index.
    static boolean canJump(int[] nums) {
        int far = 0;
        for (int i = 0; i < nums.length; i++) { if (i > far) return false; far = Math.max(far, i + nums[i]); }
        return true;
    }

    // LeetCode 45 Jump Game II: BFS by levels; each level is the range reachable with one more jump.
    static int jump(int[] nums) {
        int jumps = 0, end = 0, far = 0;
        for (int i = 0; i < nums.length - 1; i++) {
            far = Math.max(far, i + nums[i]);
            if (i == end) { jumps++; end = far; }
        }
        return jumps;
    }

    // LeetCode 134 Gas Station: if the total is non-negative a start exists; restart after any negative prefix.
    static int canCompleteCircuit(int[] gas, int[] cost) {
        int total = 0, tank = 0, start = 0;
        for (int i = 0; i < gas.length; i++) {
            total += gas[i] - cost[i];
            tank += gas[i] - cost[i];
            if (tank < 0) { start = i + 1; tank = 0; }
        }
        return total < 0 ? -1 : start;
    }

    // LeetCode 53 Maximum Subarray: Kadane, drop a negative running prefix.
    static int maxSubArray(int[] nums) {
        int best = nums[0], cur = nums[0];
        for (int i = 1; i < nums.length; i++) { cur = Math.max(nums[i], cur + nums[i]); best = Math.max(best, cur); }
        return best;
    }

    // LeetCode 1029 Two City Scheduling: sort by (costA - costB); first half goes to A.
    static int twoCitySchedCost(int[][] costs) {
        int[][] c = costs.clone();
        Arrays.sort(c, Comparator.comparingInt(x -> x[0] - x[1]));
        int total = 0, n = c.length / 2;
        for (int i = 0; i < c.length; i++) total += i < n ? c[i][0] : c[i][1];
        return total;
    }

    public static void main(String[] args) {
        System.out.println("55 canJump([2,3,1,1,4]) = " + canJump(new int[]{2, 3, 1, 1, 4}) + ", canJump([3,2,1,0,4]) = " + canJump(new int[]{3, 2, 1, 0, 4}));
        System.out.println("45 jump([2,3,1,1,4]) = " + jump(new int[]{2, 3, 1, 1, 4}));
        System.out.println("134 canCompleteCircuit([1,2,3,4,5], [3,4,5,1,2]) = " + canCompleteCircuit(new int[]{1, 2, 3, 4, 5}, new int[]{3, 4, 5, 1, 2}));
        System.out.println("53 maxSubArray([-2,1,-3,4,-1,2,1,-5,4]) = " + maxSubArray(new int[]{-2, 1, -3, 4, -1, 2, 1, -5, 4}));
        System.out.println("1029 twoCitySchedCost([[10,20],[30,200],[400,50],[30,20]]) = " + twoCitySchedCost(new int[][]{{10, 20}, {30, 200}, {400, 50}, {30, 20}}));
    }
}
