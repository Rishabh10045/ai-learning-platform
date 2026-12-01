import { foundationsPages } from './topic-pages-con-foundations.js';
import { progressPages } from './topic-pages-con-progress.js';
import { coordinationPages } from './topic-pages-con-coordination.js';
import { collectionsPages } from './topic-pages-con-collections.js';
import { problemsPages } from './topic-pages-con-problems.js';
import { conCode } from './topic-pages-con-code.js';
import { conVideos } from './topic-pages-con-media.js';
import { conDepthSections } from './topic-pages-con-depth.js';
import { forkJoinPages } from './topic-pages-con-forkjoin.js';

const java = 'https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/';
const tutorial = 'https://docs.oracle.com/javase/tutorial/essential/concurrency/';
const jls = { title: 'Java 21 Language Specification · Threads and locks', url: 'https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html' };
const doc = (title, url) => ({ title, url });
const api = (name, path = 'util/concurrent/') => doc('Java 21 API · ' + name, java + path + name + '.html');
const locks = name => api(name, 'util/concurrent/locks/');
const atomic = name => api(name, 'util/concurrent/atomic/');

const references = {
  'con-threads': [api('Thread', 'lang/'), doc('Oracle Concurrency Tutorial · Thread interference', tutorial + 'interfere.html')],
  'con-jmm': [jls, api('CountDownLatch'), api('BlockingQueue')],
  'con-volatile': [jls, doc('Oracle Concurrency Tutorial · Atomic access', tutorial + 'atomic.html')],
  'con-synchronized': [jls, doc('Oracle Concurrency Tutorial · Intrinsic locks', tutorial + 'locksync.html')],
  'con-locks': [jls, locks('ReentrantLock'), locks('ReentrantReadWriteLock'), locks('StampedLock')],
  'con-cas': [atomic('AtomicReference'), atomic('AtomicStampedReference')],
  'con-deadlock': [doc('Java 21 API · ThreadMXBean', 'https://docs.oracle.com/en/java/javase/21/docs/api/java.management/java/lang/management/ThreadMXBean.html'), doc('Oracle Concurrency Tutorial · Deadlock', tutorial + 'deadlock.html')],
  'con-livelock': [doc('Oracle Concurrency Tutorial · Starvation and livelock', tutorial + 'starvelive.html'), locks('ReentrantLock')],
  'con-starvation': [doc('Oracle Concurrency Tutorial · Starvation and livelock', tutorial + 'starvelive.html'), locks('ReentrantLock')],
  'con-executors': [api('ExecutorService'), api('ThreadPoolExecutor'), doc('Oracle Concurrency Tutorial · Executor interfaces', tutorial + 'exinter.html')],
  'con-cf': [api('CompletableFuture'), api('CompletionStage')],
  'con-virtual': [doc('Oracle Java 21 · Virtual threads', 'https://docs.oracle.com/en/java/javase/21/core/virtual-threads.html'), doc('Oracle Java 24 · Virtual threads', 'https://docs.oracle.com/en/java/javase/24/core/virtual-threads.html'), api('Executors')],
  'con-chm': [api('ConcurrentHashMap'), doc('OpenJDK 21 · ConcurrentHashMap implementation', 'https://github.com/openjdk/jdk21u/blob/master/src/java.base/share/classes/java/util/concurrent/ConcurrentHashMap.java')],
  'con-bq': [api('BlockingQueue'), api('ArrayBlockingQueue')],
  'con-pc': [api('BlockingQueue'), api('ExecutorService')],
  'con-latch': [api('CountDownLatch'), jls],
  'con-barrier': [api('CyclicBarrier'), api('Phaser')],
  'con-semaphore': [api('Semaphore'), api('TimeUnit')],
  'con-threadlocal': [api('ThreadLocal', 'lang/'), api('InheritableThreadLocal', 'lang/')],
  'con-buffer': [locks('Condition'), locks('ReentrantLock'), api('ArrayBlockingQueue')],
  'con-philosophers': [doc('Oracle Concurrency Tutorial · Deadlock', tutorial + 'deadlock.html'), locks('ReentrantLock'), api('Semaphore')],
  'con-oddeven': [jls, api('Object', 'lang/')],
  'con-forkjoin': [api('ForkJoinPool'), api('RecursiveTask'), api('ForkJoinTask'), doc('Oracle Java Tutorial · Fork/Join', tutorial + 'forkjoin.html')]
};

const examples = {
  'con-jmm': 'ConPublication',
  'con-cas': 'ConCasClaim',
  'con-executors': 'ConBoundedExecutor',
  'con-cf': 'ConFutureComposition',
  'con-virtual': 'ConVirtualPermits',
  'con-bq': 'ConProducerConsumer',
  'con-pc': 'ConProducerConsumer',
  'con-latch': 'ConPublication',
  'con-semaphore': 'ConVirtualPermits',
  'con-buffer': 'ConBoundedBuffer',
  'con-philosophers': 'ConDiningPhilosophers',
  'con-oddeven': 'ConOddEven',
  'con-threads': 'ConThreadLifecycle',
  'con-volatile': 'ConVolatileFlag',
  'con-synchronized': 'ConSynchronizedCounter',
  'con-locks': 'ConLocksDemo',
  'con-deadlock': 'ConDeadlockDetect',
  'con-livelock': 'ConLivelockBackoff',
  'con-starvation': 'ConStarvationPool',
  'con-chm': 'ConChmAtomicOps',
  'con-barrier': 'ConBarrierPhases',
  'con-threadlocal': 'ConThreadLocalLeak',
  'con-forkjoin': 'ConForkJoinSum'
};

const authoredPages = {
  ...foundationsPages, ...progressPages, ...collectionsPages, ...coordinationPages, ...problemsPages, ...forkJoinPages
};

export const topicPagesCon = Object.fromEntries(Object.entries(authoredPages).map(([id, data]) => {
  const { steps, ...page } = data;
  const code = conCode[examples[id]];
  return [id, {
    id, ...page,
    sections: [...page.sections, ...(conDepthSections[id] || [])],
    diagram: { kind: 'sequence', title: 'Thread and resource timeline', steps },
    ...(code && { code }),
    docs: references[id],
    videos: conVideos[id] || []
  }];
}));
