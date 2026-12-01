import java.util.*;

// fixedRate versus fixedDelay on a simulated clock, and a ShedLock-style lock row so only one instance runs a job.
// ShedLock's JDBC table has name, lock_until, locked_at, locked_by; a node takes the lock with one conditional UPDATE/INSERT.
// Run: java notes/java-examples/JavaSchedulingLock.java
public class JavaSchedulingLock {
    // ---- 1. Single scheduler thread: a 3 s job with a 2 s period.
    static List<String> schedule(String mode, int periodSec, int jobSec, int untilSec) {
        List<String> starts = new ArrayList<>();
        int clock = 0, nextPlanned = 0;
        while (true) {
            int start = Math.max(clock, nextPlanned);
            if (start > untilSec) break;
            starts.add(start + "s");
            clock = start + jobSec;                                    // one thread: the next run cannot overlap this one
            nextPlanned = mode.equals("fixedRate") ? nextPlanned + periodSec : clock + periodSec;
        }
        return starts;
    }

    // ---- 2. A lock row per job name, shared by all instances through the database.
    record LockRow(long lockUntil, long lockedAt, String lockedBy) {}
    static final Map<String, LockRow> lockTable = new HashMap<>();

    // Equivalent of: UPDATE shedlock SET lock_until = now + atMost, locked_at = now, locked_by = ? WHERE name = ? AND lock_until <= now
    static synchronized boolean tryLock(String name, String node, long now, long atMostFor) {
        LockRow row = lockTable.get(name);
        if (row != null && row.lockUntil() > now) return false;
        lockTable.put(name, new LockRow(now + atMostFor, now, node));
        return true;
    }

    // On finish: lock_until = max(now, locked_at + lockAtLeastFor), so very fast jobs are not re-run by a node with a skewed clock.
    static synchronized void unlock(String name, long now, long atLeastFor) {
        LockRow row = lockTable.get(name);
        lockTable.put(name, new LockRow(Math.max(now, row.lockedAt() + atLeastFor), row.lockedAt(), row.lockedBy()));
    }

    public static void main(String[] args) {
        System.out.println("fixedRate=2s, job=3s: starts " + schedule("fixedRate", 2, 3, 12));
        System.out.println("fixedDelay=2s, job=3s: starts " + schedule("fixedDelay", 2, 3, 12));

        // Three pods fire the same cron at 02:00:00 (t=0 ms); clocks differ by a few ms.
        long atMost = 10 * 60_000, atLeast = 30_000;
        String[] pods = {"pod-a", "pod-b", "pod-c"};
        long[] fireAt = {3, 0, 7};
        String winner = null;
        for (int i : new int[]{1, 0, 2}) {
            boolean got = tryLock("nightlySettlement", pods[i], fireAt[i], atMost);
            System.out.println(pods[i] + " at t=" + fireAt[i] + "ms: " + (got ? "runs the job" : "skips (locked by " + lockTable.get("nightlySettlement").lockedBy() + ")"));
            if (got) winner = pods[i];
        }
        unlock("nightlySettlement", 1_200, atLeast);                    // job took 1.2 s
        System.out.println(winner + " finished at 1200ms; lock_until=" + lockTable.get("nightlySettlement").lockUntil() + "ms (lockAtLeastFor)");
        System.out.println("pod-c retry at 5000ms: " + (tryLock("nightlySettlement", "pod-c", 5_000, atMost) ? "runs" : "skips"));

        // A node dies mid-job without unlocking: the lock expires after lockAtMostFor.
        tryLock("reconcile", "pod-a", 0, atMost);
        System.out.println("pod-a crashed holding 'reconcile'; pod-b at 9 min: " + (tryLock("reconcile", "pod-b", 9 * 60_000, atMost) ? "runs" : "skips")
            + ", at 10 min: " + (tryLock("reconcile", "pod-b", 10 * 60_000, atMost) ? "runs" : "skips"));
    }
}
