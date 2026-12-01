import java.util.*;

// A count-based circuit breaker like Resilience4j's: CLOSED counts results in a sliding window; when the failure
// rate reaches the threshold it OPENs and fails fast; after a wait it goes HALF_OPEN and lets a few trial calls
// decide whether to close again. A bulkhead caps concurrent calls so one slow dependency cannot take every thread.
public class ResilCircuitBreaker {
    enum State { CLOSED, OPEN, HALF_OPEN }
    static State state = State.CLOSED;
    static final Deque<Boolean> window = new ArrayDeque<>();
    static final int WINDOW = 10, MIN_CALLS = 10, HALF_OPEN_CALLS = 3; static final double THRESHOLD = 50.0;
    static String note = ""; static long openedAt, now; static final long WAIT = 30_000; static int halfOpenOk, halfOpenDone;

    static String call(boolean downstreamOk) {
        if (state == State.OPEN) {
            if (now - openedAt < WAIT) return "rejected fast (CallNotPermitted) -> fallback";
            state = State.HALF_OPEN; halfOpenOk = 0; halfOpenDone = 0;
            note = "HALF_OPEN after " + WAIT / 1000 + " s wait, ";
        }
        if (state == State.HALF_OPEN) {
            halfOpenDone++; if (downstreamOk) halfOpenOk++;
            String after = "";
            if (halfOpenDone == HALF_OPEN_CALLS) {
                if (halfOpenOk * 100.0 / HALF_OPEN_CALLS >= THRESHOLD) { state = State.CLOSED; window.clear(); after = " -> CLOSED"; }
                else { state = State.OPEN; openedAt = now; after = " -> OPEN again"; }
            }
            String out = note + (downstreamOk ? "trial " + halfOpenDone + " ok" : "trial " + halfOpenDone + " failed") + after;
            note = "";
            return out;
        }
        window.addLast(downstreamOk); if (window.size() > WINDOW) window.removeFirst();
        long failures = window.stream().filter(ok -> !ok).count();
        double rate = failures * 100.0 / window.size();
        if (window.size() >= MIN_CALLS && rate >= THRESHOLD) { state = State.OPEN; openedAt = now; return (downstreamOk ? "ok" : "failed") + ", failure rate " + rate + "% -> OPEN"; }
        return downstreamOk ? "ok" : "failed";
    }

    public static void main(String[] args) {
        boolean[] calls = {true, true, false, true, false, false, true, false, false, false, false};
        for (int i = 0; i < calls.length; i++) { now = i * 100; System.out.println("t=" + now + "ms call " + (i + 1) + ": " + call(calls[i])); }
        now = 5_000; System.out.println("t=5s: " + call(true));
        now = 31_100; System.out.println("t=31.1s: " + call(true));
        now = 31_200; System.out.println("t=31.2s: " + call(true));
        now = 31_300; System.out.println("t=31.3s: " + call(true));
        System.out.println("state " + state);

        int maxConcurrent = 20, inFlight = 0, rejected = 0;
        for (int i = 0; i < 50; i++) { if (inFlight < maxConcurrent) inFlight++; else rejected++; }   // 50 calls arrive while the dependency is slow
        System.out.println("bulkhead max 20 concurrent: 20 in flight, " + rejected + " rejected immediately; other dependencies keep their threads");
    }
}
