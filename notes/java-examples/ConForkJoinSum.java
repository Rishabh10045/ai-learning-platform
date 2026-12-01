import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.LongStream;

// Fork/join: split a big task until pieces are small, run pieces in parallel on a work-stealing pool, then join the
// results. The classic pattern is fork() one half, compute() the other half yourself, then join(). Thread counts and
// stealing differ per machine, so only results and the (fixed) number of pieces are printed.
// Run: java notes/java-examples/ConForkJoinSum.java
public class ConForkJoinSum {
    static final int THRESHOLD = 100_000;
    static final AtomicInteger leaves = new AtomicInteger();

    static class SumTask extends RecursiveTask<Long> {
        final long[] values; final int from, to;
        SumTask(long[] values, int from, int to) { this.values = values; this.from = from; this.to = to; }

        @Override protected Long compute() {
            if (to - from <= THRESHOLD) {                     // small enough: do it sequentially
                leaves.incrementAndGet();
                long s = 0;
                for (int i = from; i < to; i++) s += values[i];
                return s;
            }
            int mid = (from + to) >>> 1;
            SumTask left = new SumTask(values, from, mid), right = new SumTask(values, mid, to);
            left.fork();                                      // queue the left half; an idle worker may steal it
            long r = right.compute();                         // keep working on the right half in this thread
            return left.join() + r;                           // then wait for (or run) the left half
        }
    }

    public static void main(String[] args) {
        int n = 10_000_000;
        long[] fares = new long[n];
        for (int i = 0; i < n; i++) fares[i] = i + 1;
        long expected = (long) n * (n + 1) / 2;

        try (ForkJoinPool pool = new ForkJoinPool(4)) {
            long sum = pool.invoke(new SumTask(fares, 0, n));
            System.out.println("fork/join sum = " + sum + ", matches n(n+1)/2: " + (sum == expected));
            System.out.println("leaf tasks with threshold " + THRESHOLD + ": " + leaves.get());
        }

        // Parallel streams run on the common pool (parallelism defaults to available processors - 1); same result, no task class.
        long viaStream = LongStream.rangeClosed(1, n).parallel().sum();
        System.out.println("parallel stream sum matches: " + (viaStream == expected));

        // invokeAll forks a list of subtasks and waits for all of them.
        List<SumTask> parts = List.of(new SumTask(fares, 0, n / 2), new SumTask(fares, n / 2, n));
        long total = ForkJoinTask.invokeAll(parts).stream().mapToLong(ForkJoinTask::join).sum();
        System.out.println("invokeAll on two halves (run from the common pool): " + (total == expected));

        // A task that throws: join() rethrows it wrapped, unchecked.
        try {
            ForkJoinPool.commonPool().invoke(new RecursiveAction() { @Override protected void compute() { throw new IllegalStateException("bad fare row"); } });
        } catch (IllegalStateException e) {
            System.out.println("exception from a task is rethrown by invoke/join: " + e.getClass().getSimpleName() + ", mentions 'bad fare row': " + String.valueOf(e.getMessage()).contains("bad fare row"));
        }
    }
}
