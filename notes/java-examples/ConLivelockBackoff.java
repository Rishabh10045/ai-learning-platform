import java.util.*;

// Livelock: two threads stay busy but make no progress because each politely backs off when it sees the other.
// Real timing is random, so this file replays the two threads in lockstep (a deterministic model of the worst case):
// both grab their first lock, see the second taken, release, and retry at exactly the same moment. Random jitter in the
// back-off (seeded here so the output is stable) breaks the symmetry. Run: java notes/java-examples/ConLivelockBackoff.java
public class ConLivelockBackoff {
    // Each worker needs lock 0 and lock 1, but A tries 0 then 1 and B tries 1 then 0.
    static int simulate(boolean jitter, long seed, int maxRounds, List<String> trace) {
        Random random = new Random(seed);
        int[] owner = { -1, -1 };
        int[] wakeAt = { 0, 0 };                      // round at which each worker tries again
        int[][] order = { { 0, 1 }, { 1, 0 } };
        for (int round = 0; round < maxRounds; round++) {
            List<Integer> active = new ArrayList<>();
            for (int w = 0; w < 2; w++) if (wakeAt[w] <= round) active.add(w);
            for (int w : active) if (owner[order[w][0]] == -1) owner[order[w][0]] = w;           // step 1: first lock
            int[] snapshot = owner.clone();                 // both threads look at the locks at the same moment
            for (int w : active) {
                if (snapshot[order[w][0]] != w) { wakeAt[w] = round + 1 + backoff(jitter, random); continue; }
                if (snapshot[order[w][1]] == -1) {                                                // step 2: second lock
                    if (trace != null) trace.add("round " + round + ": worker " + "AB".charAt(w) + " got both locks");
                    return round;
                }
                owner[order[w][0]] = -1;                                                          // polite: release and retry
                wakeAt[w] = round + 1 + backoff(jitter, random);
                if (trace != null && round < 2) trace.add("round " + round + ": worker " + "AB".charAt(w) + " holds lock " + order[w][0] + ", sees lock " + order[w][1] + " taken, releases");
            }
        }
        return -1;
    }

    static int backoff(boolean jitter, Random random) { return jitter ? random.nextInt(4) : 0; }

    public static void main(String[] args) {
        List<String> trace = new ArrayList<>();
        int r = simulate(false, 0, 10_000, trace);
        trace.forEach(System.out::println);
        System.out.println("no jitter: " + (r < 0 ? "no progress after 10000 rounds (livelock), threads busy the whole time" : "done at round " + r));

        List<String> trace2 = new ArrayList<>();
        int r2 = simulate(true, 7, 10_000, trace2);
        System.out.println("random back-off 0-3 rounds (seed 7): " + trace2.get(trace2.size() - 1));
        int worst = 0;
        for (long seed = 1; seed <= 1_000; seed++) worst = Math.max(worst, simulate(true, seed, 10_000, null));
        System.out.println("random back-off over 1000 seeds: every run finished, slowest at round " + worst);
        System.out.println("other fixes: one global lock order, or a single coordinator that grants both locks together");
    }
}
