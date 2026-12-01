import java.util.*;

// Monotonic stack: keep indices whose values are increasing (or decreasing). When a new value breaks the order,
// pop: the new value is the "next greater/smaller" for everything popped. Each index is pushed and popped once, O(n).
public class DsaMonotonicStack {
    // LeetCode 739 Daily Temperatures: decreasing stack of indices waiting for a warmer day.
    static int[] dailyTemperatures(int[] t) {
        int[] out = new int[t.length];
        Deque<Integer> stack = new ArrayDeque<>();
        for (int i = 0; i < t.length; i++) {
            while (!stack.isEmpty() && t[stack.peek()] < t[i]) { int j = stack.pop(); out[j] = i - j; }
            stack.push(i);
        }
        return out;
    }

    // LeetCode 503 Next Greater Element II: circular array, scan twice, push only in the first pass.
    static int[] nextGreaterCircular(int[] a) {
        int n = a.length;
        int[] out = new int[n];
        Arrays.fill(out, -1);
        Deque<Integer> stack = new ArrayDeque<>();
        for (int k = 0; k < 2 * n; k++) {
            int i = k % n;
            while (!stack.isEmpty() && a[stack.peek()] < a[i]) out[stack.pop()] = a[i];
            if (k < n) stack.push(i);
        }
        return out;
    }

    // LeetCode 907 Sum of Subarray Minimums: each a[i] is the minimum of left[i] * right[i] subarrays.
    static int sumSubarrayMins(int[] a) {
        int n = a.length;
        long mod = 1_000_000_007L, total = 0;
        int[] left = new int[n], right = new int[n];
        Deque<Integer> stack = new ArrayDeque<>();
        for (int i = 0; i < n; i++) {                         // previous strictly smaller
            while (!stack.isEmpty() && a[stack.peek()] >= a[i]) stack.pop();
            left[i] = stack.isEmpty() ? i + 1 : i - stack.peek();
            stack.push(i);
        }
        stack.clear();
        for (int i = n - 1; i >= 0; i--) {                    // next smaller or equal, so equal values count once
            while (!stack.isEmpty() && a[stack.peek()] > a[i]) stack.pop();
            right[i] = stack.isEmpty() ? n - i : stack.peek() - i;
            stack.push(i);
        }
        for (int i = 0; i < n; i++) total = (total + (long) a[i] * left[i] * right[i]) % mod;
        return (int) total;
    }

    // LeetCode 735 Asteroid Collision: a stack of survivors; a left-moving asteroid fights right-moving tops.
    static int[] asteroidCollision(int[] asteroids) {
        Deque<Integer> stack = new ArrayDeque<>();
        for (int a : asteroids) {
            boolean alive = true;
            while (alive && a < 0 && !stack.isEmpty() && stack.peek() > 0) {
                if (stack.peek() < -a) { stack.pop(); continue; }
                if (stack.peek() == -a) stack.pop();
                alive = false;
            }
            if (alive) stack.push(a);
        }
        int[] out = new int[stack.size()];
        for (int i = out.length - 1; i >= 0; i--) out[i] = stack.pop();
        return out;
    }

    public static void main(String[] args) {
        System.out.println("739 dailyTemperatures([73,74,75,71,69,72,76,73]) = " + Arrays.toString(dailyTemperatures(new int[]{73, 74, 75, 71, 69, 72, 76, 73})));
        System.out.println("503 nextGreaterCircular([1,2,1]) = " + Arrays.toString(nextGreaterCircular(new int[]{1, 2, 1})));
        System.out.println("907 sumSubarrayMins([3,1,2,4]) = " + sumSubarrayMins(new int[]{3, 1, 2, 4}));
        System.out.println("735 asteroidCollision([10,2,-5]) = " + Arrays.toString(asteroidCollision(new int[]{10, 2, -5})));
    }
}
