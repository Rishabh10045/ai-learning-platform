// Concurrency, Dec 2026 gaps: Fork/Join and work stealing. Built with makePage, then reshaped to the authored concurrency
// page format (steps instead of diagram; code, docs and videos are attached in topic-pages-con.js).
import { makePage, section } from './topic-pages-format-v2.js';

const built = makePage('con-forkjoin', {
  title: 'Fork/Join framework and work stealing',
  why: 'Fork/Join is the engine behind parallel streams and the default executor of CompletableFuture, so it shows up whenever an interviewer asks "how does parallelStream work?" or "why did my parallel stream make things slower?". Knowing divide-and-conquer tasks, work stealing and the common pool also explains production incidents where one blocking call inside a parallel stream slowed down unrelated code across the JVM.',
  visual: 'Picture four cashiers, each with their own stack of trays. A cashier splits a big order into halves, puts one half on top of their own stack and keeps working on the other. When a cashier runs out of trays, they quietly take one from the bottom of a busy colleague\u2019s stack. Nobody waits at a central counter.',
  sections: [
    section('con-forkjoin-model', 'Divide and conquer with RecursiveTask',
      'A fork/join task splits a problem until the pieces are small enough to solve sequentially, solves those pieces in parallel, and combines the results. RecursiveTask<V> returns a value from compute() and RecursiveAction returns nothing; CountedCompleter suits trees of tasks that should trigger a completion action without blocking joins. The usual compute() checks a threshold: below it, loop directly; above it, create two subtasks.',
      'The efficient pattern is to fork() one half, compute() the other half in the current thread, and then join() the forked half. Forking both halves and joining both wastes the current worker, and calling join() before doing your own share serialises the work. The Java model on this page sums ten million fares with a threshold of 100,000, producing exactly 128 leaf tasks and the same total as n(n+1)/2 on every run, while the interleaving of workers differs per machine.'),
    section('con-forkjoin-stealing', 'Work stealing and the pool',
      'ForkJoinPool gives every worker thread its own double-ended queue. A worker pushes and pops its own tasks at one end, last in first out, which keeps recently split, cache-warm work local. An idle worker steals from the other end of another worker\u2019s deque, taking the oldest and usually largest task, so load balances itself without a shared queue becoming a bottleneck. When a worker calls join() on an unfinished task, it does not simply block; it tries to run that task or other pending tasks meanwhile.',
      'ForkJoinPool.commonPool() is a static pool used by parallel streams, by CompletableFuture async methods without an explicit executor, and by any code that calls ForkJoinTask.invoke from outside a pool. Its parallelism defaults to the number of available processors minus one and can be changed with the system property java.util.concurrent.ForkJoinPool.common.parallelism. A dedicated new ForkJoinPool(n) isolates heavy work; since Java 19 it can be closed with try-with-resources.'),
    section('con-forkjoin-pitfalls', 'When fork/join and parallel streams go wrong',
      'Fork/join is designed for CPU-bound, non-blocking work. A task that blocks on I/O holds a worker the pool counted on, and because the common pool is shared, one parallel stream calling a REST service can slow every other parallel stream and default CompletableFuture stage in the JVM. ForkJoinPool.ManagedBlocker lets a pool compensate with extra threads for unavoidable blocking, but the better fix is to keep blocking work on its own executor or on virtual threads.',
      'Parallelism also has overhead: splitting, scheduling and merging cost time, so small inputs, cheap per-element work, or sources that split badly, such as LinkedList or Stream.iterate, are often slower in parallel. Shared mutable state inside tasks causes races, and ordering operations like forEachOrdered, sorted or limit on ordered streams reduce the benefit. Measure with JMH on realistic data before adopting parallel streams, and prefer reductions and collectors over side effects.'),
    section('con-forkjoin-exceptions', 'Exceptions, cancellation and alternatives',
      'If compute() throws, the exception is recorded in the task and rethrown, unchecked, by join() or invoke(); a rethrow from another thread may be a copy of the same type whose cause is the original. get() instead wraps it in an ExecutionException. Cancelling a task with cancel(true) does not interrupt a running computation, so long tasks should check isCancelled() or a shared flag between chunks. Tasks should be small and pure, without synchronisation between sibling tasks other than fork and join.',
      'For I/O fan-out, CompletableFuture with an explicit executor or a virtual-thread-per-task executor is a better fit than fork/join. For simple bulk CPU work on collections, parallel streams give the same engine without writing task classes. Write a custom RecursiveTask when you need control over splitting, such as processing a large array, a tree, or a merge sort where the threshold and combination step matter.')
  ],
  steps: ['Task larger than threshold: split in two', 'fork() left half onto own deque', 'compute() right half in this worker', 'Idle workers steal the oldest tasks from other deques', 'join() left half (helping while waiting)', 'Combine results up the tree'],
  questions: [
    ['What is the Fork/Join framework?', 'An executor for divide-and-conquer tasks that split recursively and run on a work-stealing ForkJoinPool.', 'You extend RecursiveTask or RecursiveAction and implement compute(), splitting until pieces are small. The pool balances work through per-thread deques and stealing. Parallel streams and default CompletableFuture async stages use its common pool.', 'Do not describe it as a normal fixed thread pool.',
      ['What is the difference between RecursiveTask and RecursiveAction?', 'RecursiveTask returns a result from compute(), while RecursiveAction returns nothing.'],
      ['Where does the threshold come from?', 'From measurement: big enough that task overhead is small, small enough to keep all workers busy.']],
    ['What is work stealing?', 'Idle worker threads take tasks from the other end of busy workers\u2019 deques.', 'Each worker pushes and pops its own tasks LIFO, which keeps cache-warm work local. Thieves take the oldest, usually largest, task from the opposite end, so contention stays low. This balances uneven work without a central queue.', 'Do not say all threads share one queue.',
      ['Why do thieves take the oldest task?', 'It is usually the biggest unsplit piece, so one steal moves a lot of work.'],
      ['What does a worker do while joining an unfinished task?', 'It tries to run that task or other pending tasks instead of just blocking.']],
    ['Why fork one half and compute the other?', 'The current worker stays busy instead of waiting, and only one task is queued per split.', 'Forking both halves leaves the current thread idle until it joins. Computing one half directly halves the number of queued tasks and keeps locality. Then join() collects the forked half, often already finished by a thief.', 'Do not call join() right after fork() before doing your own share.',
      ['What does invokeAll do?', 'It forks the given tasks and waits for all of them, running one in the current thread.'],
      ['Can you fork from a non-pool thread?', 'Calling fork() outside a pool pushes the task to the common pool.']],
    ['What is the common pool and what uses it?', 'A JVM-wide ForkJoinPool used by parallel streams, default CompletableFuture async methods and external invoke calls.', 'Its parallelism is available processors minus one by default and can be set with java.util.concurrent.ForkJoinPool.common.parallelism. Because it is shared, blocking or long tasks there affect unrelated code. For isolation, use a dedicated pool or executor.', 'Do not block on I/O inside parallel streams.',
      ['How do you run a parallel stream in a custom pool?', 'Submit the stream pipeline as a task to your own ForkJoinPool; the stream then runs on that pool.'],
      ['Does closing the common pool shut it down?', 'No, the common pool cannot be shut down or closed by applications.']],
    ['When is a parallel stream slower than a sequential one?', 'With small inputs, cheap per-element work, badly splitting sources, or ordering and shared state.', 'Splitting and merging cost time that only pays off for enough CPU work. LinkedList and Stream.iterate split poorly, and sorted, limit or forEachOrdered limit parallelism. Synchronising on shared state serialises the work again.', 'Do not add .parallel() without measuring.',
      ['Which sources split well?', 'Arrays, ArrayList, IntStream.range and other sized sources split cheaply and evenly.'],
      ['How do you measure fairly?', 'With JMH benchmarks on realistic data sizes, including warm-up.']],
    ['How do exceptions behave in fork/join tasks?', 'They are stored in the task and rethrown unchecked by join() or invoke(); get() wraps them in ExecutionException.', 'A rethrow in another thread may create a new exception of the same type with the original as the cause, to keep a useful stack. The first failing subtask\u2019s exception surfaces at the root join. Tasks should not swallow exceptions silently.', 'Do not expect checked exceptions to pass through compute().',
      ['Does cancel(true) interrupt a running task?', 'No, fork/join cancellation does not interrupt; tasks must check isCancelled() themselves.'],
      ['How do you check a task failed without throwing?', 'Use isCompletedAbnormally() and getException().']],
    ['What is ManagedBlocker for?', 'To tell a ForkJoinPool that a task is about to block, so it can add a compensating thread.', 'Implement block() and isReleasable() and call ForkJoinPool.managedBlock. The pool may start extra workers to keep parallelism while the task blocks. It is a mitigation; moving blocking work to another executor is usually cleaner.', 'Do not use it as a reason to do heavy I/O in the common pool.',
      ['Which JDK code uses managed blocking?', 'CompletableFuture waiting and some java.util.concurrent synchronizers use it when called from pool threads.'],
      ['What is the risk of compensation threads?', 'Unbounded blocking can create many extra threads and memory pressure.']],
    ['Scenario: after adding a parallel stream that calls a pricing API per item, unrelated CompletableFuture code became slow. Why?', 'The blocking API calls occupy common pool workers that the CompletableFuture stages also use.', 'Both features share ForkJoinPool.commonPool(), sized for CPU work. Blocking HTTP calls hold those few workers, so other stages queue. I move the API calls to a dedicated executor, ideally virtual threads with a semaphore limit, and keep parallel streams for CPU-only work.', 'Do not raise common pool parallelism as the main fix.',
      ['How would a thread dump show it?', 'ForkJoinPool.commonPool-worker threads waiting in socket reads inside the stream lambda.'],
      ['Why add a semaphore with virtual threads?', 'To respect the pricing API\u2019s concurrency limit now that threads are cheap.']],
    ['Scenario: a parallel stream summing invoice totals gives a different result on every run. Find the bug.', 'The lambda updates a shared variable, such as a plain field or list, without synchronisation.', 'forEach with total += x or list.add from several workers races and loses updates. Replace it with a reduction such as mapToLong(...).sum() or a collector, which combines per-thread results safely. If money is involved, use BigDecimal with reduce and an identity of ZERO.', 'Do not wrap the update in synchronized and keep the parallel stream.',
      ['Why does a collector work in parallel?', 'Each thread fills its own container and the combiner merges them at the end.'],
      ['Is ArrayList safe as a target of parallel forEach?', 'No, it is not thread-safe; use collect(Collectors.toList()) or toList().']],
    ['Scenario: you must process a 50 million element array of price ticks to compute statistics within a batch window. How do you design it?', 'A RecursiveTask or parallel stream over the array on a dedicated ForkJoinPool, with a measured threshold and pure combinable results.', 'Each leaf computes count, sum, min and max for its slice into a small record, and parents merge records. A dedicated pool keeps the job from starving the common pool, and the array splits evenly. I benchmark thresholds and compare against a sequential baseline with JMH.', 'Do not share one mutable statistics object between tasks.',
      ['Why return a record per slice?', 'Merging immutable partial results avoids locks and races.'],
      ['Which JDK class already does this for numbers?', 'LongSummaryStatistics, which parallel streams combine through summaryStatistics().']]
  ],
  mistakes: [
    'Blocking on I/O inside parallel streams or fork/join tasks.',
    'Forking both halves and joining both instead of computing one half.',
    'Mutating shared state from parallel tasks.',
    'Using parallel streams on small inputs or LinkedList sources without measuring.',
    'Expecting cancel(true) to interrupt a running task.'
  ],
  failures: [
    'A catalogue import used a parallel stream that called an image service per product; common pool workers sat in socket reads and checkout CompletableFutures queued behind them for minutes.',
    'A finance job summed amounts with forEach into a shared double; totals changed between runs until it was rewritten as a BigDecimal reduce.',
    'A recursive task used a threshold of 10 elements; millions of tiny tasks made the parallel version five times slower than the sequential loop.'
  ],
  tradeoffs: [
    ['Parallel stream', 'Bulk CPU work over large, well-splitting collections.', 'Small inputs, blocking calls or ordered side effects.', 'A sequential stream or explicit executor.'],
    ['Custom RecursiveTask', 'You need control over splitting and combining, such as arrays or trees.', 'Simple map/filter/reduce over collections.', 'Parallel streams.'],
    ['Dedicated ForkJoinPool', 'Heavy CPU jobs that must not affect the common pool.', 'Small occasional work where an extra pool adds threads for nothing.', 'The common pool through parallel streams.']
  ],
  revision: [
    'Fork/Join = recursive split below a threshold; RecursiveTask returns, RecursiveAction does not.',
    'Pattern: fork() one half, compute() the other, then join().',
    'Work stealing: own deque LIFO, thieves take the oldest from the other end.',
    'Common pool = parallel streams + default CompletableFuture async; parallelism = CPUs - 1.',
    'CPU-bound only; blocking I/O belongs on another executor or virtual threads.',
    'Measure with JMH; avoid shared mutable state; join() rethrows unchecked.'
  ],
  docs: [{ title: 'Java 21 API · ForkJoinPool', url: 'https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ForkJoinPool.html' }]
});

const { diagram, code, docs, kind, ...rest } = built;
export const forkJoinPages = { 'con-forkjoin': { ...rest, steps: diagram.steps } };
