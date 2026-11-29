function youtube(id, title, channel, focus) {
  return {
    kind: 'video', source: 'YouTube', channel, title,
    url: 'https://www.youtube.com/watch?v=' + id, focus, minutes: null
  };
}

const jenkov = 'Jakob Jenkov';
const race = focus => youtube('RMR75VzYoos', 'Race Conditions in Java Multithreading', jenkov, focus);
const lock = focus => youtube('MWlqrLiscjQ', 'Java Lock', jenkov, focus);
const blockingQueue = focus => youtube('d3xb1Nj88pw', 'Java BlockingQueue', jenkov, focus);

export const conVideos = {
  'con-threads': [
    youtube('mTGdtC9f4EU', 'Java Concurrency and Multithreading - Introduction', jenkov,
      'Follow shared state across multiple threads, then trace the two workers on the same seat in Day 2.'),
    race('Pause at the two reads and explain how both workers can act on one pre-claim value. Reproduce that ordering with the Day 2 gate.')
  ],
  'con-jmm': [
    youtube('LCSqZyjBwWA', 'The Java Memory Model - The Basics', jenkov,
      'Focus on what different threads can observe. Use the written happens-before trace to justify visibility through the same monitor in Day 3.')
  ],
  'con-volatile': [
    youtube('nhYIEqt-jvY', 'Java Volatile', jenkov,
      'Compare volatile publication with a compound update. Then replay Day 3’s two reads before either claimant writes.')
  ],
  'con-synchronized': [
    lock('Watch the lock acquire and release discussion. Compare that ownership with the intrinsic monitor guarding the full Day 3 claim.')
  ],
  'con-locks': [
    lock('Follow explicit acquire and release and compare them with the intrinsic monitor in Day 3. Day 46 mentions ReentrantLock for pinning. Use the written subtopics for the readers and optimistic stamp traces.')
  ],
  'con-virtual': [
    youtube('d_XmNicqC2I', 'Java 21: Focus on Virtual Threads and Pattern Matching', 'IntelliJ IDEA, a JetBrains IDE',
      'Use the virtual-thread coverage for the Java 21 execution model. Use Day 46 and the written trace for JDBC permits and JDK 21 pinning.')
  ],
  'con-bq': [
    blockingQueue('Distinguish blocking put and take from offer and poll. Then work through the capacity-one trace and its overload outcomes.')
  ],
  'con-pc': [
    blockingQueue('Watch the queue handoff, then explain who owns completion and how to order the stop marker after both accepted items.')
  ],
  'con-latch': [
    race('Identify the read/write gap in the race. Day 2’s separate latch fixture forces both reads before either write.')
  ]
};
