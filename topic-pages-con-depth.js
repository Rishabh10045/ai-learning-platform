// Concurrency depth pass (Dec 2026 gaps): one extra section for each of the 12 thinnest concurrency pages, written from the
// Java 21 API docs and JEPs, plus the new Fork/Join page. topic-pages-con.js appends these sections after the authored ones.
export const conDepthSections = {
  'con-cf': [{
    id: 'con-cf-executors-timeouts', title: 'Executors, timeouts and joining results in production',
    paragraphs: [
      'Async methods without an executor argument, such as supplyAsync(supplier) and thenApplyAsync(fn), run on ForkJoinPool.commonPool(), unless its parallelism is below two, in which case a new thread is created for each task. The common pool is shared by parallel streams and every library in the JVM and is sized for CPU work, so blocking I/O there starves everyone else. Pass your own executor for I/O stages, or on Java 21 an executor from Executors.newVirtualThreadPerTaskExecutor(), and keep CPU-heavy stages on a bounded pool.',
      'Since Java 9, orTimeout(duration) completes the future exceptionally with a TimeoutException and completeOnTimeout(value, duration) completes it with a fallback value, without blocking any thread. allOf returns a CompletableFuture<Void>, so read each component with join() after it completes; anyOf completes with the first result or failure. join() throws an unchecked CompletionException while get() throws the checked ExecutionException, and both wrap the original cause. Timing out a future does not cancel the underlying HTTP call, so the client still needs its own timeout.'
    ]
  }],
  'con-threadlocal': [{
    id: 'con-threadlocal-scoped', title: 'Virtual threads, MDC and Scoped Values',
    paragraphs: [
      'ThreadLocal works on virtual threads, but the trade-offs change. A pattern that caches an expensive object per thread, such as a parser or buffer, makes sense with a few hundred pooled platform threads and becomes a memory problem with a million short-lived virtual threads, each creating its own copy. Logging MDC, security context and transaction state in Spring are ThreadLocal-based, so they must be copied explicitly when work moves to another thread, for example with a TaskDecorator on an executor or Micrometer context propagation.',
      'Scoped Values (java.lang.ScopedValue) are the newer alternative for passing immutable context down a call tree: a value is bound with ScopedValue.where(KEY, value).run(...) and is readable only inside that dynamic scope, then disappears automatically, so there is nothing to remove in finally. They were a preview API in Java 21 (JEP 446) and became final in JDK 25 (JEP 506). Child tasks created through structured concurrency inherit bindings cheaply. On Java 21 without preview features, keep ThreadLocal with strict set/try/finally/remove discipline.'
    ]
  }],
  'con-livelock': [{
    id: 'con-livelock-retry-storms', title: 'Livelock beyond locks: retry loops and retry storms',
    paragraphs: [
      'Livelock is not limited to two threads and two locks. An optimistic-locking update that retries immediately on every version conflict can livelock under heavy contention: every writer reads, computes, fails the compare-and-set or version check, and retries in lockstep, burning CPU while few updates commit. The fix is the same as for locks: break the symmetry with bounded retries, randomised exponential back-off, or by funnelling conflicting updates for one key through a single writer, such as a partitioned queue.',
      'Distributed systems show the same pattern as retry storms. When a dependency slows down, every client times out and retries at the same moment, the extra load keeps the dependency slow, and the system stays busy without making progress. Exponential back-off with jitter, retry budgets, circuit breakers and server-side load shedding stop the loop. The Java model on this page replays two polite workers in lockstep: without jitter nobody finishes in 10,000 rounds, while random back-off of 0 to 3 rounds lets every one of 1,000 seeded runs finish within 15 rounds.'
    ]
  }],
  'con-executors': [{
    id: 'con-executors-sizing', title: 'How ThreadPoolExecutor really grows, rejects and shuts down',
    paragraphs: [
      'ThreadPoolExecutor applies its rules in a fixed order: while fewer than corePoolSize threads run, a new thread is started for each task; once core threads are busy, tasks go into the work queue; only when the queue is full are extra threads started up to maximumPoolSize; and when both are full, the RejectedExecutionHandler runs. That is why newFixedThreadPool, which uses an unbounded LinkedBlockingQueue, never grows beyond its core size and can queue tasks until memory runs out. The built-in policies are AbortPolicy (the default, which throws RejectedExecutionException), CallerRunsPolicy, DiscardPolicy and DiscardOldestPolicy.',
      'Size CPU-bound pools near the number of cores and I/O-bound pools from the latency and throughput you need, then bound the queue so overload becomes visible as rejections instead of growing latency. Exceptions differ by entry point: a task given to execute() that throws reaches the thread\u2019s uncaught exception handler, while submit() captures it in the Future, where it is silently lost unless someone calls get(). For shutdown, call shutdown(), wait with awaitTermination, then shutdownNow() to interrupt stragglers; since Java 19 ExecutorService is AutoCloseable and close() does this waiting for you.'
    ]
  }],
  'con-starvation': [{
    id: 'con-starvation-fairness', title: 'Fair locks, pool starvation and what priorities cannot fix',
    paragraphs: [
      'ReentrantLock and ReentrantReadWriteLock are non-fair by default: a thread that arrives while the lock is being released can barge ahead of queued threads, which raises throughput but allows a thread to wait for a long time. The ReentrantReadWriteLock javadoc warns that a continuously contended non-fair lock may indefinitely postpone readers or writers. Passing true to the constructor gives roughly FIFO ordering at a throughput cost; untimed tryLock() still barges even on a fair lock. Thread priorities are only hints to the operating system and must not be used to prevent starvation.',
      'The more common production starvation is in thread pools: tasks that wait for other tasks in the same bounded pool, or a few slow requests occupying every worker so fast requests queue behind them. The Java model shows a 1-thread pool whose task waits on a sub-task submitted to the same pool; the sub-task never starts and the wait times out. Fixes are separate pools (bulkheads) for different kinds of work, never blocking a pool thread on work queued to the same pool, timeouts on every wait, and, on Java 21, virtual threads for blocking I/O so threads are no longer the scarce resource.'
    ]
  }],
  'con-virtual': [{
    id: 'con-virtual-pinning', title: 'Pinning, limits and adopting virtual threads safely',
    paragraphs: [
      'A virtual thread is mounted on a carrier platform thread while it runs and unmounts when it blocks in a supported operation, which frees the carrier for other virtual threads. It is pinned, unable to unmount, while running native code and, in Java 21, while holding a monitor inside a synchronized block or method. Pinning during long blocking calls reduces scalability, and in Java 21 the JFR event jdk.VirtualThreadPinned reports it; replacing synchronized with ReentrantLock around blocking I/O avoids it. JDK 24 (JEP 491) removed the synchronized limitation, so monitors no longer pin.',
      'Virtual threads are cheap, so do not pool them: create one per task, for example with Executors.newVirtualThreadPerTaskExecutor() or Spring Boot\u2019s spring.threads.virtual.enabled=true. What still needs limits is the downstream resource. A database pool of 20 connections still allows only 20 concurrent queries, so cap concurrency with a Semaphore or the pool itself rather than with a small thread pool. Virtual threads help throughput for blocking, I/O-bound work; they do not make CPU-bound code faster.'
    ]
  }],
  'con-volatile': [{
    id: 'con-volatile-dcl', title: 'Double-checked locking, 64-bit writes and VarHandle modes',
    paragraphs: [
      'The classic place volatile is mandatory is double-checked locking for lazy initialisation. Without volatile on the instance field, another thread can see a non-null reference to an object whose constructor writes are not yet visible, because the reference write can be reordered before the field writes. Declaring the field volatile creates the happens-before edge that makes the published object fully visible. Often a simpler choice is the initialization-on-demand holder idiom, a static nested class whose static field is initialised by the JVM\u2019s class initialisation lock.',
      'JLS section 17.7 allows writes to non-volatile long and double fields to be split into two 32-bit halves, so a reader may see a torn value; volatile long and double reads and writes are always atomic. VarHandle (Java 9) exposes finer access modes than plain volatile: getAcquire and setRelease give one-directional ordering that is enough for many publication patterns, getOpaque guarantees eventual visibility without ordering, and compareAndSet provides atomic updates. Most application code should stay with volatile, Atomic classes and locks; VarHandle is for library code.'
    ]
  }],
  'con-latch': [{
    id: 'con-latch-patterns', title: 'One-shot semantics, timeouts and alternatives',
    paragraphs: [
      'A CountDownLatch is one-shot: once the count reaches zero it stays open, and there is no reset; the javadoc points to CyclicBarrier when the count must be reused. The memory-consistency guarantee is what makes it useful for handoffs: actions in a thread before countDown() happen-before actions after a successful return from await() in another thread. Always call countDown() in a finally block, otherwise a worker that throws leaves the waiting thread stuck forever, and prefer await(timeout, unit), which returns false when the time runs out.',
      'Typical uses are a start gate, where one countDown releases many threads at once in a test, and a completion gate, where the main thread waits for N workers. For waiting on results rather than just completion, CompletableFuture.allOf or invokeAll on an ExecutorService often express the intent better, because they also carry results and exceptions. Phaser covers a variable number of parties and multiple phases. Since Java 21, structured concurrency (a preview API there) offers scoped fork-and-join for the same problem with automatic cancellation.'
    ]
  }],
  'con-synchronized': [{
    id: 'con-synchronized-jvm', title: 'Choosing the lock object and what the JVM does underneath',
    paragraphs: [
      'Lock on a private final object that no other code can reach, not on this for a public class, not on a String literal, which is pooled and shared across the JVM, and not on boxed values like Integer, which may be cached and shared. Locking on a field that is reassigned is also broken, because threads end up synchronising on different objects. Keep critical sections short and never call unknown code, such as listeners or remote services, while holding a monitor, since that invites deadlocks and long waits.',
      'Uncontended synchronized is cheap in modern JVMs. The JIT can remove locks on objects that never escape a thread (lock elision via escape analysis) and merge adjacent synchronized blocks on the same object (lock coarsening). Biased locking was disabled and deprecated in JDK 15 (JEP 374) and later removed, so advice that depends on it is out of date. Compared with ReentrantLock, synchronized cannot time out, be interrupted while waiting, or offer fairness, but it is always released when the block exits, even on exceptions, which is why it remains the default choice for simple mutual exclusion.'
    ]
  }],
  'con-bq': [{
    id: 'con-bq-choosing', title: 'Choosing a BlockingQueue and shutting consumers down',
    paragraphs: [
      'ArrayBlockingQueue is bounded, backed by an array and guarded by a single lock, with an optional fairness flag. LinkedBlockingQueue is optionally bounded (unbounded by default, which hides overload) and uses separate locks for put and take, so producers and consumers contend less. SynchronousQueue has no capacity: every put waits for a take, which is how newCachedThreadPool hands tasks directly to threads. PriorityBlockingQueue and DelayQueue are unbounded and order elements by priority or delay, and LinkedTransferQueue adds transfer(), where a producer can wait until a consumer receives the element.',
      'The four method families matter in interviews: add and remove throw exceptions, offer and poll return a special value, put and take block, and offer and poll with a timeout block for a bounded time. drainTo moves many elements at once for batch processing. To stop consumers cleanly, either interrupt them, since take() responds to interruption, or enqueue one poison-pill object per consumer that tells it to exit after finishing earlier work. A bounded queue between stages is a simple, effective form of backpressure.'
    ]
  }],
  'con-semaphore': [{
    id: 'con-semaphore-concurrency-limits', title: 'Permits are not ownership: limits, fairness and rate limits',
    paragraphs: [
      'A Semaphore holds a count of permits, and unlike a lock, permits have no owner: any thread may release a permit, even one that never acquired it, and release can raise the count above its initial value if misused. That flexibility is why release() must sit in a finally block that runs only after a successful acquire, typically with tryAcquire(timeout, unit) so callers fail fast under overload. The constructor flag fair=true gives first-in-first-out granting, while untimed tryAcquire() barges regardless of fairness.',
      'With virtual threads, a Semaphore is the recommended way to cap concurrent access to a scarce resource such as a partner API that allows 10 parallel calls, because the number of threads is no longer the limit. Resilience4j\u2019s semaphore bulkhead applies the same idea. Note what a semaphore does not do: it limits how many calls run at the same time, not how many start per second. A rate limit such as 100 requests per minute needs a token bucket or similar algorithm, which is a separate tool.'
    ]
  }],
  'con-cas': [{
    id: 'con-cas-aba-adders', title: 'ABA, contention and LongAdder',
    paragraphs: [
      'Compare-and-set succeeds when the current value equals the expected one, which cannot tell whether the value changed and changed back in between. This ABA problem matters for lock-free data structures that reuse nodes: a stack head can go from A to B and back to A, and a stale CAS then corrupts the structure. AtomicStampedReference pairs the reference with an integer stamp that increases on every update, and AtomicMarkableReference pairs it with a boolean mark. In Java, garbage collection prevents most ABA cases for freshly allocated nodes, but not for reused values such as counters or indexes.',
      'Under heavy contention, many threads retrying CAS on the same AtomicLong waste CPU. LongAdder spreads updates across internal cells and sums them on read, which is much faster for write-heavy counters such as metrics, at the cost of sum() not being an atomic snapshot while updates continue. updateAndGet and accumulateAndGet may call your function more than once when a CAS fails, so the function must be free of side effects. For multi-field invariants, use a lock or an immutable object swapped through AtomicReference.'
    ]
  }]
};
