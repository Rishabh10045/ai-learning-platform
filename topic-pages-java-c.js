// Java + Spring Boot, JVM pages (P1): memory areas, garbage collection (G1, ZGC), class loading, heap dumps, thread dumps.
// Subtopic rows java-stacks, java-heap-layout, java-g1 and java-zgc are sections of their parent pages.
import { makePage, section, source } from './topic-pages-format-v2.js';
import { javaCode } from './topic-pages-java-code.js';

const api = path => 'https://docs.oracle.com/en/java/javase/21/docs/api/' + path;
const gcGuide = page => 'https://docs.oracle.com/en/java/javase/21/gctuning/' + page;
const tools = page => 'https://docs.oracle.com/en/java/javase/21/docs/specs/man/' + page;

export const javaPagesC = {
  'java-jvm-memory': makePage('java-jvm-memory', {
    title: 'JVM memory',
    why: 'Memory questions test whether you can debug a production JVM: where objects and locals live, what each OutOfMemoryError message means, why a container kills a JVM that never threw OOM, and which flags matter. At five years you should map StackOverflowError, heap OOM, Metaspace OOM and native memory growth to their causes without guessing.',
    visual: 'Picture an office. Each worker (thread) has a small personal notepad (the stack) for the task in hand. Everyone shares one big warehouse (the heap) for the actual goods (objects). The building plans of every product type are kept in a separate archive (Metaspace).',
    sections: [
      section('java-stacks', 'Thread stacks: frames, locals and StackOverflowError',
        'Every Java thread has its own stack. Each method call pushes a frame that holds local variables, operand values and the return address; the frame is popped when the method returns. Primitive locals live in the frame itself, while object locals hold only a reference; the object is on the heap. Because stacks are private to a thread, local variables are thread-safe by nature.',
        'The stack has a fixed maximum size, set with -Xss (often 1 MB by default on 64-bit Linux) or per thread through the Thread constructor, as the example shows. Unbounded or very deep recursion exhausts it and throws StackOverflowError. The usual fixes are to turn recursion into iteration with an explicit Deque, or fix the missing base case; raising -Xss only hides the bug and multiplies memory per thread.',
        'Platform threads reserve their stack in native memory, so thousands of threads cost real RAM. Virtual threads (Java 21) keep their stack frames on the heap as small chunks while parked, which is why millions of them are possible. Escape analysis can also let the JIT allocate short-lived objects on the stack or in registers (scalar replacement) when they never leave the method.'),
      section('java-heap-layout', 'The heap layout and object size',
        'The heap holds all objects and arrays and is shared by all threads; its size is bounded by -Xms (initial) and -Xmx (maximum). In containers, prefer -XX:MaxRAMPercentage (for example 75) so the heap follows the container limit. Collectors divide the heap into regions: G1 uses equal-size regions tagged young (eden, survivor) or old, and objects larger than half a region are "humongous" and go straight to dedicated old regions.',
        'Each object has a header (mark word for locking and hashing plus a class pointer, usually 12 bytes with compressed class pointers) followed by its fields, padded to 8 bytes. A small object with one int field is therefore 16 bytes. Compressed oops let 32-bit references address heaps up to about 32 GB, which is why heaps just above 32 GB can hold fewer objects than a 31 GB heap.',
        'Outside the heap the JVM also uses Metaspace (class metadata, sized by -XX:MaxMetaspaceSize), the code cache for JIT-compiled code, thread stacks, GC data structures and direct ByteBuffers (-XX:MaxDirectMemorySize, used by Netty and NIO). Total process memory = heap + all of these, so a container limit must leave room above -Xmx. Native Memory Tracking (-XX:NativeMemoryTracking=summary with jcmd VM.native_memory) shows the breakdown.'),
      section('java-memory-errors', 'Reading OutOfMemoryError messages',
        '"java.lang.OutOfMemoryError: Java heap space" means live objects exceed -Xmx: either a leak (something keeps references, like a static map) or a real need for more memory. "GC overhead limit exceeded" means the GC is running almost all the time and freeing almost nothing, typically the same leak seen earlier. Take a heap dump with -XX:+HeapDumpOnOutOfMemoryError to find out which.',
        '"Metaspace" means too many classes are loaded, often from a class loader leak in hot redeploys or unbounded generation of proxy or lambda classes. "unable to create native thread" means the OS refused another thread: too many threads or a low ulimit, not heap size. "Direct buffer memory" points to NIO buffers not released or a limit set too low.',
        'If a container is killed with exit code 137 (OOMKilled) without any Java OutOfMemoryError, the process as a whole exceeded the container limit while the heap was fine. Check native memory: too many threads, large Metaspace, direct buffers or a -Xmx set too close to the container limit. Leave roughly 25 percent headroom for non-heap memory.')
    ],
    steps: ['Thread calls a method: a new frame is pushed on its stack', 'new Booking() allocates the object on the shared heap (TLAB in eden)', 'The frame holds only the reference', 'Method returns: frame popped; object lives while reachable from a GC root', 'Unreachable objects are reclaimed by the GC; class metadata stays in Metaspace'],
    code: javaCode['java-jvm-memory'],
    mistakes: [
      'Saying objects created inside a method live on the stack.',
      'Raising -Xss to fix a StackOverflowError caused by a recursion bug.',
      'Setting -Xmx equal to the container memory limit.',
      'Treating every OutOfMemoryError as "increase the heap".',
      'Forgetting Metaspace, thread stacks and direct buffers when sizing memory.'
    ],
    failures: [
      'A pod was OOMKilled every few hours although heap usage stayed at 60 percent; 900 threads with 1 MB stacks and Netty direct buffers pushed the process over the limit.',
      'A recursive JSON tree walker hit StackOverflowError on a deeply nested payload from a partner, crashing the import job.',
      'Hot redeploys in a shared application server leaked class loaders until Metaspace OOM forced a restart.'
    ],
    tradeoffs: [
      ['Larger heap', 'Live data truly needs it and GC logs show frequent full collections.', 'The heap is filling because of a leak.', 'Fix the leak; bound caches.'],
      ['MaxRAMPercentage instead of -Xmx', 'Containers where limits change per environment.', 'Bare metal with a fixed, carefully tuned heap.', 'Explicit -Xms/-Xmx.'],
      ['Iteration with an explicit stack', 'Deep or untrusted input depth.', 'Small, bounded recursion that reads better recursively.', 'Recursion with a depth limit.']
    ],
    questions: [
      ['What is stored on the stack and what on the heap?', 'Stack: frames with locals and references per thread. Heap: all objects and arrays, shared.', 'Each thread has a stack of frames holding primitives and references for its active methods. Every object and array lives on the shared heap, reachable through those references. Class metadata lives in Metaspace, outside the heap.', 'Do not say local objects live on the stack.',
        ['Why are local variables thread-safe?', 'Each thread has its own stack, so locals are not shared unless the object they point to is.'],
        ['What is a TLAB?', 'A thread-local allocation buffer in eden that makes most allocations a pointer bump without locking.']],
      ['What causes StackOverflowError and how do you fix it?', 'Too-deep recursion exhausting the thread stack; fix the recursion, do not just raise -Xss.', 'Each call adds a frame, and unbounded or very deep recursion runs out of stack space. I check for a missing base case or untrusted input depth, and convert deep recursion to iteration with a Deque. -Xss only moves the limit and costs memory per thread.', 'Do not answer "increase -Xss" as the main fix.',
        ['Can you catch StackOverflowError?', 'Technically yes, but the state may be inconsistent; treat it as a bug.'],
        ['How do you limit recursion on untrusted input?', 'Track depth and reject input beyond a maximum, as JSON parsers do.']],
      ['What is Metaspace?', 'Native memory holding class metadata, replacing PermGen since Java 8.', 'Class structures, method data and constant pools live in Metaspace, which grows dynamically by default. It is freed when a class loader is collected. A Metaspace OOM usually points to a class loader leak or runaway class generation.', 'Do not say Metaspace is part of the heap.',
        ['How do you cap it?', 'With -XX:MaxMetaspaceSize, for example -XX:MaxMetaspaceSize=256m. Without it, Metaspace can grow until native memory runs out.'],
        ['What generates many classes at runtime?', 'Proxies, lambdas, scripting engines and bytecode libraries.']],
      ['How do you size JVM memory in a container?', 'Use MaxRAMPercentage around 70 to 75 percent and leave room for non-heap memory.', 'The container limit covers the whole process: heap, Metaspace, thread stacks, code cache and direct buffers. I set -XX:MaxRAMPercentage so the heap follows the limit, and check native memory with NMT. Modern JDKs detect container limits automatically.', 'Do not set -Xmx to the full container limit.',
        ['What does exit code 137 mean?', 'The process was killed with SIGKILL, typically by the OOM killer for exceeding the limit.'],
        ['How do you see native memory usage?', 'Run with -XX:NativeMemoryTracking=summary and use jcmd <pid> VM.native_memory summary.']],
      ['What are compressed oops and why does 32 GB matter?', 'Compressed oops store references in 32 bits, which only works for heaps below about 32 GB.', 'With compressed oops, references take 4 bytes instead of 8, saving a lot of memory. Above roughly 32 GB the JVM switches to 64-bit references. A 33 GB heap can therefore hold less data than a 31 GB heap.', 'Do not set heaps just over 32 GB without measuring.',
        ['How big is an object header?', 'Usually 12 bytes with compressed class pointers, padded to 8-byte alignment overall.'],
        ['How do you measure object layout?', 'With JOL (Java Object Layout).']],
      ['Explain the different OutOfMemoryError messages.', 'Heap space, GC overhead, Metaspace, native thread and direct buffer each point to a different resource.', 'Heap space and GC overhead mean live data exceeds the heap, often a leak. Metaspace means too many classes; "unable to create native thread" means OS thread limits; "Direct buffer memory" means NIO buffers. Each needs a different investigation, so I read the message first.', 'Do not treat all OOMs as a heap size problem.',
        ['Which flag captures evidence on OOM?', '-XX:+HeapDumpOnOutOfMemoryError together with -XX:HeapDumpPath. The JVM writes a heap dump at the moment of the error, so you can open it later in a tool like Eclipse MAT.'],
        ['What should happen after an OOM in production?', 'Exit and restart with -XX:+ExitOnOutOfMemoryError, because state may be corrupt.']],
      ['How do virtual threads change memory use?', 'Their stacks live on the heap in small chunks, so millions are possible.', 'A platform thread reserves a native stack of around 1 MB. A virtual thread stores its frames on the heap while parked and grows only as needed. This makes thread-per-request cheap for I/O-bound work.', 'Do not say virtual threads have no memory cost.',
        ['What pins a virtual thread in Java 21?', 'Blocking inside synchronized or a native frame keeps it on its carrier thread.'],
        ['Do virtual threads help CPU-bound work?', 'No, CPU-bound work is limited by cores.']],
      ['Scenario: a pod is OOMKilled every few hours but heap usage is only 60 percent. How do you investigate?', 'Measure native memory: threads, Metaspace, direct buffers and code cache.', 'The container killed the whole process, so non-heap memory pushed it over. I would enable Native Memory Tracking, check thread count and direct buffer usage, and compare -Xmx with the container limit. Usually reducing heap percentage, bounding thread pools or capping direct memory fixes it.', 'Do not just raise -Xmx, which makes it worse.',
        ['Which metric shows direct buffers?', 'jvm.buffer.memory.used for the direct pool in Micrometer.'],
        ['How do you count threads quickly?', 'jcmd <pid> Thread.print or the jvm.threads.live metric.']],
      ['Scenario: an import job crashes with StackOverflowError on one partner file. What do you do?', 'Find the recursive parser, add a depth limit or make it iterative, and reject malicious depth.', 'Deeply nested input drove recursion beyond the stack. I would rewrite the tree walk iteratively with a Deque or enforce a maximum depth, and return a clear validation error. A test with a deeply nested file prevents regression.', 'Do not raise -Xss for the whole JVM.',
        ['Why is input depth a security issue?', 'An attacker can send nesting that crashes threads, a denial of service.'],
        ['Does Jackson limit nesting?', 'Yes, recent Jackson versions enforce a maximum nesting depth through StreamReadConstraints.']],
      ['Scenario: "GC overhead limit exceeded" appears after a new feature. What is your first step?', 'Take a heap dump and find what retains memory.', 'The message means the heap is nearly full of live objects and GC frees almost nothing. I would capture a heap dump, open the dominator tree, and look for the feature\'s data structures, such as an unbounded cache or list. Then I would bound or evict it and confirm with GC logs.', 'Do not disable the check with -XX:-UseGCOverheadLimit.',
        ['How do you take a heap dump of a live process?', 'jcmd <pid> GC.heap_dump /path/file.hprof.'],
        ['Why might a heap dump pause the app?', 'Dumping walks the whole heap at a safepoint, so it stops application threads.']]
    ],
    revision: [
      'Stack per thread: frames, primitives, references. Heap shared: all objects.',
      'Metaspace, code cache, thread stacks, direct buffers are outside the heap.',
      'StackOverflowError: fix recursion; OOM: read the message first.',
      'Containers: MaxRAMPercentage ~75, leave non-heap headroom; 137 = OOMKilled.',
      'Compressed oops below ~32 GB heap.',
      'HeapDumpOnOutOfMemoryError + ExitOnOutOfMemoryError in production.'
    ],
    docs: [source('Java 21 · java command (memory options)', tools('java.html')), source('Java 21 · Troubleshooting guide: memory leaks', 'https://docs.oracle.com/en/java/javase/21/troubleshoot/troubleshooting-memory-leaks.html'), source('Java 21 · Native Memory Tracking', 'https://docs.oracle.com/en/java/javase/21/vm/native-memory-tracking.html')]
  }),

  'java-gc': makePage('java-gc', {
    title: 'Garbage collection',
    why: 'GC questions check whether you can read a latency problem: why p99 spikes every few minutes, why a service pauses for seconds, and which collector to choose. Java 21 developers are expected to know G1 (the default) and ZGC (generational in Java 21), the generational hypothesis, and how to read GC logs before touching flags.',
    visual: 'Think of a restaurant. Most plates (objects) are cleared minutes after serving (die young), so a busboy sweeps the small serving area often and quickly. A few plates stay for hours (long-lived caches) and are moved to a back room that is cleaned rarely. ZGC is a cleaning crew that works while customers keep eating.',
    sections: [
      section('java-gc-basics', 'Reachability and the generational idea',
        'The GC frees objects that are no longer reachable from GC roots: local variables in active frames, static fields, active threads, JNI references and a few JVM internals. Reference counting is not used, so cycles of objects that point at each other are collected once nothing reachable points into the cycle. A memory leak in Java therefore means something reachable still holds references you no longer need.',
        'The weak generational hypothesis says most objects die young. Collectors exploit it by allocating into a young area (eden) and collecting it often. A young collection copies only the surviving objects, so its cost is proportional to live data, not to garbage, as the example shows: 27 survivors were copied while 108 dead objects cost nothing. Objects that survive several collections are promoted to the old generation.',
        'Collections involve pauses (stop-the-world phases at safepoints) and concurrent phases that run alongside the application. The three goals pull against each other: low pause time, high throughput (little CPU spent in GC) and small memory footprint. Choosing a collector means choosing which goal matters most for the service.'),
      section('java-g1', 'G1: the default collector',
        'G1 (Garbage-First) is the default collector since Java 9. It splits the heap into equal-size regions (1 to 32 MB) and labels them eden, survivor, old or humongous. Young collections evacuate live objects from eden and survivor regions into new regions. When the old generation passes a threshold (the initiating heap occupancy), G1 runs a concurrent marking cycle and then mixed collections that also evacuate the old regions with the most garbage first, which gives the collector its name.',
        'G1 aims for a pause time goal, -XX:MaxGCPauseMillis, 200 ms by default, by choosing how many regions to collect per pause. It is a good general-purpose choice for heaps from a few GB to tens of GB. Its weak spots are humongous objects (arrays larger than half a region), which can fragment the heap, and full GCs when concurrent marking cannot keep up with the allocation rate (an evacuation failure or "to-space exhausted").',
        'Tuning G1 usually means: set the heap size properly, leave MaxGCPauseMillis near the default, avoid huge temporary arrays, and read the logs (-Xlog:gc*). Do not set young generation size flags like -Xmn with G1, because they stop it from adapting to the pause goal.'),
      section('java-zgc', 'ZGC: low-latency, concurrent collection',
        'ZGC does almost all its work concurrently, including relocating (moving) objects, using coloured pointers and load barriers that fix up references as the application reads them. Pauses stay below a millisecond regardless of heap size, from a few hundred MB up to terabytes. Enable it with -XX:+UseZGC; in Java 21 add -XX:+ZGenerational to get the generational mode (JEP 439), which became the default ZGC mode in later releases.',
        'ZGC trades some throughput and memory headroom for its low pauses: the load barriers cost a little CPU on every reference read, and the collector needs spare heap to allocate while it works concurrently. If the allocation rate outruns the collector, application threads stall during allocation ("allocation stall" in the logs), which looks like a pause from the outside.',
        'Choose ZGC for latency-sensitive services with large heaps where p99 matters, such as trading, ad bidding or real-time APIs. Keep G1 for typical microservices where 50 to 200 ms pauses are acceptable and throughput matters. Parallel GC still wins for batch jobs that only care about total throughput. Always compare with production-like load and GC logs, not intuition.')
    ],
    steps: ['Objects are allocated in eden (fast TLAB bump)', 'Eden fills: young pause copies survivors to survivor regions', 'Objects surviving several cycles are promoted to old regions', 'Old occupancy passes the threshold: concurrent marking finds live data', 'Mixed collections (G1) or concurrent relocation (ZGC) reclaim old regions'],
    code: javaCode['java-gc'],
    mistakes: [
      'Calling System.gc() to "help" the collector.',
      'Tuning many GC flags before reading GC logs.',
      'Setting -Xmn or NewRatio with G1, which disables its adaptive sizing.',
      'Picking ZGC for a small batch job that only needs throughput.',
      'Assuming reference counting and worrying about cycles.'
    ],
    failures: [
      'A reporting endpoint built 200 MB byte arrays, each a humongous allocation in G1; fragmentation led to full GCs and 4-second pauses.',
      'A cache without a bound grew until G1 ran back-to-back mixed collections and CPU went to GC; latency tripled before an OOM.',
      'A service moved to ZGC without extra heap headroom; under peak allocation it hit allocation stalls that looked like pauses.'
    ],
    tradeoffs: [
      ['G1', 'General-purpose services, heaps of a few to tens of GB, 100-200 ms pauses acceptable.', 'Strict sub-10 ms p99 latency at large heap sizes.', 'ZGC.'],
      ['ZGC (generational)', 'Latency-critical services and very large heaps.', 'Small heaps with tight memory or pure throughput batch work.', 'G1 or Parallel GC.'],
      ['Parallel GC', 'Batch jobs that care only about total throughput.', 'Interactive services with latency targets.', 'G1.']
    ],
    questions: [
      ['How does the JVM decide an object is garbage?', 'It is unreachable from any GC root.', 'GC roots include locals in active frames, static fields, active threads and JNI references. Anything not reachable from them can be reclaimed, including cycles. A leak means something reachable still holds references you no longer need.', 'Do not say Java uses reference counting.',
        ['Are cyclic references a leak in Java?', 'No, a cycle unreachable from roots is collected.'],
        ['What are weak references for?', 'Caches and metadata that should not keep objects alive, like WeakHashMap keys.']],
      ['What is the generational hypothesis?', 'Most objects die young, so collecting the young area often is cheap.', 'Young collections copy only survivors, so their cost depends on live data, not garbage. Long-lived objects are promoted to the old generation and collected less often. Both G1 and generational ZGC rely on this.', 'Do not say young collections scan every dead object.',
        ['What is premature promotion?', 'Short-lived objects promoted to old because survivors overflowed, raising old-gen pressure.'],
        ['What is a TLAB?', 'A thread-local allocation buffer that makes allocation a pointer bump.']],
      ['How does G1 work?', 'Region-based heap; young evacuations, concurrent marking, then mixed collections of the regions with most garbage.', 'G1 divides the heap into equal regions labelled eden, survivor, old or humongous. Young pauses evacuate live objects; when old occupancy passes a threshold, concurrent marking runs and mixed collections reclaim the most garbage-filled old regions first. It sizes each pause to meet MaxGCPauseMillis.', 'Do not describe G1 as a single contiguous young and old space.',
        ['What is a humongous object?', 'An object at least half a region in size, allocated directly into old regions.'],
        ['What causes a G1 full GC?', 'Evacuation failure or marking not keeping up with allocation, often due to leaks or humongous churn.']],
      ['What makes ZGC low latency?', 'It marks and relocates concurrently using coloured pointers and load barriers.', 'Application threads fix references through load barriers while ZGC moves objects in the background. Stop-the-world pauses stay under a millisecond regardless of heap size. Java 21 adds generational ZGC with -XX:+ZGenerational.', 'Do not say ZGC has no cost; it trades throughput and headroom.',
        ['What is an allocation stall?', 'An application thread waiting for memory because the collector cannot keep up.'],
        ['What heap sizes does ZGC support?', 'From hundreds of megabytes up to multiple terabytes.']],
      ['How do you choose between G1, ZGC and Parallel GC?', 'G1 for general services, ZGC for strict latency or huge heaps, Parallel for throughput batch jobs.', 'I start from the requirement: p99 target, heap size and CPU budget. G1 covers most microservices; ZGC fits latency-critical APIs with large heaps; Parallel GC suits batch jobs. Then I validate with GC logs under realistic load.', 'Do not pick a collector without a latency or throughput goal.',
        ['How do you turn on GC logging in Java 21?', '-Xlog:gc*:file=gc.log:time,uptime,level,tags. This is unified logging in Java 9 and later; it writes every GC event with timestamps to gc.log.'],
        ['Which tool reads GC logs?', 'GCeasy, GCViewer or JDK Mission Control.']],
      ['Why should you not call System.gc()?', 'It requests a full collection, causing an unnecessary long pause.', 'The collector already decides timing better than application code. A forced full GC can pause the service for seconds on large heaps. Some libraries call it, and -XX:+DisableExplicitGC can neutralise that, with care for direct buffer cleanup.', 'Do not use System.gc() to "free memory" after a big request.',
        ['When is explicit GC sometimes used?', 'In benchmarks or tests between runs, not in production code.'],
        ['What does ExplicitGCInvokesConcurrent do?', 'Makes System.gc() start a concurrent cycle instead of a full stop-the-world GC.']],
      ['What do you look for in a GC log?', 'Pause times, frequency, heap after GC, promotion and any full GCs or allocation stalls.', 'Heap occupancy after each collection shows live data and leak trends. Pause durations and frequency explain latency spikes. Full GCs, evacuation failures or allocation stalls are red flags that need action.', 'Do not look only at the average pause.',
        ['What does rising heap-after-GC mean?', 'Live data is growing, a likely leak.'],
        ['What is GC throughput?', 'The share of time the application runs rather than GC.']],
      ['Scenario: p99 latency spikes to 3 seconds a few times a day. GC logs show full GCs. What do you do?', 'Find why G1 fell back to full GC: leak, humongous allocations or undersized heap.', 'I check heap-after-GC trend, humongous allocation counts and evacuation failures in the log. If live data keeps growing, I take a heap dump to find the leak; if humongous arrays dominate, I stream data instead of building huge arrays. Only after that would I adjust heap size or region size.', 'Do not immediately switch collectors without diagnosis.',
        ['How do you reduce humongous allocations?', 'Stream or chunk data, or raise G1HeapRegionSize so objects are not humongous.'],
        ['How do you correlate GC with latency?', 'Plot GC pause events next to request latency in the same dashboard.']],
      ['Scenario: you move a latency-critical API to ZGC and see allocation stalls. What next?', 'Give ZGC more heap headroom and reduce allocation rate.', 'Stalls mean the collector cannot free memory as fast as the app allocates. I would increase the heap, ensure generational mode is on in Java 21, and profile allocation hotspots with JFR. Reducing garbage, for example by reusing buffers, also helps.', 'Do not conclude ZGC is broken.',
        ['Which JFR event shows allocation hotspots?', 'jdk.ObjectAllocationSample. This JFR event samples allocations with stack traces, so you can see which code allocates the most.'],
        ['Does ZGC need more CPU?', 'Yes, concurrent work and barriers use some CPU, so check headroom.']],
      ['Scenario: a batch job takes 40 minutes and spends 25 percent of time in GC. How do you improve it?', 'Reduce allocation, size the heap properly and consider Parallel GC for throughput.', 'For batch work, total time matters more than pause length. I would profile allocations, process data in streams or chunks, size the heap to avoid constant collections, and try Parallel GC. I would compare runs with GC logs.', 'Do not choose ZGC for a pure throughput job by default.',
        ['How does chunking help GC?', 'Less live data at once means cheaper collections and fewer promotions.'],
        ['What is a good target GC time share?', 'Typically under 5 to 10 percent for batch work.']]
    ],
    revision: [
      'Garbage = unreachable from GC roots; cycles are collected.',
      'Most objects die young; young GC cost ∝ live objects.',
      'G1: regions, young + concurrent mark + mixed; MaxGCPauseMillis 200 ms default.',
      'ZGC: concurrent relocation, sub-ms pauses; Java 21 -XX:+UseZGC -XX:+ZGenerational.',
      'Parallel GC for throughput batch jobs.',
      'Read -Xlog:gc* logs before tuning; never call System.gc().'
    ],
    docs: [source('Java 21 GC tuning guide · Garbage-First collector', gcGuide('garbage-first-g1-garbage-collector1.html')), source('Java 21 GC tuning guide · Z Garbage Collector', gcGuide('z-garbage-collector.html')), source('JEP 439 · Generational ZGC', 'https://openjdk.org/jeps/439')]
  }),

  'java-classloading': makePage('java-classloading', {
    title: 'Class loading',
    why: 'Class loading explains a family of production errors: ClassNotFoundException, NoClassDefFoundError, NoSuchMethodError after a dependency upgrade, and Metaspace leaks. Interviewers ask about parent delegation, the loading-linking-initialization phases and when static initializers run, because these explain singleton idioms and Spring Boot fat jars.',
    visual: 'Class loaders are a chain of librarians. When you ask for a book (class), the junior librarian first asks the senior one, who asks the head librarian. Only if nobody above has it does the junior go to their own shelf. That is why your own java.lang.String can never replace the real one.',
    sections: [
      section('java-classloading-hierarchy', 'The loader hierarchy and parent delegation',
        'Java 9+ has three built-in loaders. The bootstrap loader (written in native code, shown as null) loads core modules such as java.base. The platform loader loads other Java SE and JDK modules such as java.sql. The application (system) loader loads classes from the class path or module path, which is your code and libraries.',
        'Loading follows parent-first delegation: a loader asks its parent before searching itself. This guarantees that core classes always come from the JDK and that a class is loaded once per loader chain. A class is identified by its name plus its defining loader, so the same class file loaded by two loaders gives two different classes, and casting between them throws ClassCastException.',
        'Frameworks create their own loaders: Spring Boot fat jars use a launcher loader that reads nested jars in BOOT-INF/lib, application servers give each web app its own loader (some child-first), and dev tools use a restart loader for fast reloads. Many "it works in the IDE but not in the jar" bugs come from these loaders.'),
      section('java-classloading-phases', 'Loading, linking and initialization',
        'Loading reads the bytes and creates the Class object. Linking verifies the bytecode, prepares static fields with default values and resolves symbolic references (often lazily). Initialization runs static initializers and static field assignments in textual order, exactly once, under a lock held by the JVM, so it is thread-safe.',
        'Initialization is lazy: it happens on the first active use, such as creating an instance, calling a static method or reading a non-constant static field. Reading a compile-time constant (static final String or primitive with a constant value) does not trigger it, because the compiler inlined the value, as the example shows. Class.forName(name) initializes by default; the three-argument form with initialize=false only loads.',
        'The initialization-on-demand holder idiom uses this: a nested Holder class with static final INSTANCE is initialized only when getInstance() first touches it, giving lazy, thread-safe singletons without synchronization. An exception in a static initializer causes ExceptionInInitializerError the first time, and NoClassDefFoundError on every later attempt, which often confuses people reading logs.'),
      section('java-classloading-errors', 'Diagnosing loading errors',
        'ClassNotFoundException is a checked exception thrown when code asks for a class by name (Class.forName, loadClass) and no loader finds it: a missing dependency or wrong scope. NoClassDefFoundError is an Error thrown when a class that existed at compile time is missing at runtime, or failed its static initialization earlier.',
        'NoSuchMethodError and NoSuchFieldError at runtime almost always mean version conflicts: code was compiled against one version of a library but another version is on the class path. In Maven, mvn dependency:tree shows which version won; the fix is to align versions with a BOM or dependencyManagement. -verbose:class or -Xlog:class+load shows which jar each class came from.',
        'Metaspace leaks come from class loaders that never become unreachable, for example a ThreadLocal or a static registry in a shared library holding an object from a redeployed web app. The whole loader and all its classes then stay in memory. Heap dumps show many instances of the same class name under different loaders.')
    ],
    steps: ['Code first uses class Config', 'App loader delegates to platform, then bootstrap', 'No parent has it: app loader reads Config.class from the class path', 'Linking verifies bytecode and prepares statics', 'Initialization runs static blocks once, on first active use'],
    code: javaCode['java-classloading'],
    mistakes: [
      'Confusing ClassNotFoundException with NoClassDefFoundError.',
      'Expecting a static block to run when a compile-time constant is read.',
      'Fixing NoSuchMethodError by adding another copy of the library instead of aligning versions.',
      'Assuming the same class loaded by two loaders is the same type.',
      'Doing heavy work or remote calls in static initializers.'
    ],
    failures: [
      'After upgrading one Spring module, the app failed with NoSuchMethodError because another starter pulled an older spring-core; a BOM alignment fixed it.',
      'A static initializer read a config file that was missing in one environment; the first call threw ExceptionInInitializerError and every later call NoClassDefFoundError.',
      'A JDBC driver registered by a web app in a shared server kept its class loader alive across redeploys, until Metaspace ran out.'
    ],
    tradeoffs: [
      ['Holder idiom singleton', 'Lazy, thread-safe singleton without frameworks.', 'Spring-managed code, where the container controls lifecycle.', 'A Spring singleton bean.'],
      ['Parent-first delegation', 'Normal applications; guarantees JDK classes win.', 'Plugin systems needing isolated library versions.', 'Child-first loaders or module layers.'],
      ['Static initialization', 'Cheap constants and lookup tables.', 'I/O, network calls or anything that can fail.', 'Lazy initialization in a bean or method.']
    ],
    questions: [
      ['What are the built-in class loaders in Java 21?', 'Bootstrap, platform and application loaders.', 'Bootstrap loads core modules like java.base and appears as null. The platform loader loads other JDK modules such as java.sql. The application loader loads your class path or module path.', 'Do not mention the extension loader as current; it was replaced by the platform loader in Java 9.',
        ['Why does String.class.getClassLoader() return null?', 'It was loaded by the bootstrap loader, which has no Java object.'],
        ['Which loader loads Spring Boot jar contents?', 'Spring Boot\'s launcher class loader for nested jars.']],
      ['What is parent delegation?', 'A loader asks its parent first and loads a class itself only if the parent cannot.', 'This guarantees core classes come from the JDK and avoids duplicate loading. A class is identified by name plus defining loader. Some containers use child-first loading for web apps to isolate library versions.', 'Do not say each loader searches its own path first by default.',
        ['Why can you not replace java.lang.String?', 'Delegation reaches bootstrap first, and java.* packages are protected.'],
        ['What happens if two loaders load the same class?', 'You get two distinct types, and casts between them fail.']],
      ['When is a class initialized?', 'On first active use: new instance, static method call, or non-constant static field access.', 'Initialization runs static initializers once, thread-safely, under a JVM lock. Reading a compile-time constant does not trigger it because the value is inlined. Class.forName initializes by default unless you pass initialize=false.', 'Do not say classes are initialized when the JVM starts.',
        ['Is class initialization thread-safe?', 'Yes, the JVM guarantees it runs once while other threads wait.'],
        ['Does loading a subclass initialize the parent?', 'Yes, superclasses are initialized first.']],
      ['ClassNotFoundException versus NoClassDefFoundError?', 'CNFE: a class requested by name is not found. NCDFE: a class present at compile time is missing or failed to initialize at runtime.', 'ClassNotFoundException is checked and comes from reflective loading such as Class.forName. NoClassDefFoundError is an Error raised when the JVM links a class reference that cannot be satisfied. NCDFE also appears after an earlier ExceptionInInitializerError for the same class.', 'Do not treat them as the same error.',
        ['How do you find which jar a class came from?', 'Run with -Xlog:class+load or -verbose:class.'],
        ['Where does NCDFE often come from in Maven?', 'A dependency in provided or test scope that is needed at runtime.']],
      ['What causes NoSuchMethodError and how do you fix it?', 'A library version conflict: compiled against one version, running with another.', 'The class exists but not with the expected method signature. I run mvn dependency:tree to see which version won and align versions with a BOM or dependencyManagement. Spring Boot\'s dependency management avoids most of these.', 'Do not add exclusions randomly until it starts.',
        ['How does Gradle show the conflict?', 'gradle dependencies or dependencyInsight for the module.'],
        ['What is a shaded jar?', 'A jar that relocates its dependencies\' packages to avoid conflicts.']],
      ['Explain the initialization-on-demand holder idiom.', 'A nested static Holder class holds the singleton and is initialized only on first access.', 'The JVM initializes Holder lazily when getInstance() first reads Holder.INSTANCE, and class initialization is thread-safe. That gives lazy, safe singletons without volatile or synchronized. An enum singleton is the other safe idiom.', 'Do not use double-checked locking without volatile.',
        ['Why is an enum singleton safe against reflection?', 'The JVM forbids creating enum instances reflectively.'],
        ['When is a lazy singleton not worth it?', 'When creation is cheap; eager static final is simpler.']],
      ['How do class loader leaks happen?', 'Something long-lived keeps a reference to an object from a loader that should be discarded.', 'A static registry, ThreadLocal or thread in a shared parent loader holding an app object keeps the whole app loader and its classes alive. On each redeploy another copy accumulates in Metaspace. Heap dumps show duplicate class names under different loaders.', 'Do not only raise MaxMetaspaceSize.',
        ['How do ThreadLocals cause it?', 'Pool threads outlive the app and keep values from its loader.'],
        ['How do you fix driver registration leaks?', 'Deregister JDBC drivers and stop threads on shutdown.']],
      ['Scenario: after a dependency upgrade the app fails at startup with NoSuchMethodError in a Spring class. What do you do?', 'Inspect the dependency tree, find the mixed versions and align them through the Spring Boot BOM.', 'Usually one starter or library pulled an older or newer Spring artifact. I would run mvn dependency:tree for the class\'s artifact, remove explicit version pins that fight the BOM, and rebuild. A startup test in CI catches this before deployment.', 'Do not roll forward with random exclusions.',
        ['What if a library needs an incompatible version?', 'Upgrade the library, or isolate it, for example by shading.'],
        ['How do you prevent drift?', 'Use the platform BOM and dependency convergence checks in the build.']],
      ['Scenario: the first request fails with ExceptionInInitializerError, then all later requests fail with NoClassDefFoundError. Explain.', 'A static initializer threw once; the JVM marks the class as failed and refuses later use.', 'The first error carries the real cause, for example a missing config file read in a static block. After that the class is in an erroneous state, so every use throws NoClassDefFoundError without the cause. I would find the first error in the logs and move the risky work out of the static initializer.', 'Do not debug the later NoClassDefFoundError alone.',
        ['How do you recover without restart?', 'You cannot; the class stays unusable in that loader, so restart after fixing.'],
        ['Where should config loading go instead?', 'Into a Spring bean or lazy method with proper error handling.']],
      ['Scenario: a Spring Boot fat jar works with mvn spring-boot:run but fails with java -jar on a resource lookup. Why?', 'Resources inside nested jars are not files; code using File paths breaks in the jar.', 'In the IDE, resources are on the file system, but in a fat jar they live inside BOOT-INF/classes. Code using new File(getResource(...).getPath()) fails. Reading through getResourceAsStream or Spring\'s Resource abstraction works in both.', 'Do not unpack the jar as a fix.',
        ['How do you list resources in the jar?', 'Use Spring\'s PathMatchingResourcePatternResolver, for example with a classpath*: pattern. It lists resources inside the jar, which java.io.File cannot do.'],
        ['What is BOOT-INF/lib?', 'The folder holding dependency jars inside a Spring Boot executable jar.']]
    ],
    revision: [
      'Loaders: bootstrap (null) → platform → application; parent-first.',
      'Class identity = name + defining loader.',
      'Load → link (verify, prepare, resolve) → initialize once on first active use.',
      'Constants are inlined: reading them does not initialize the class.',
      'CNFE = lookup by name failed; NCDFE = missing at runtime or failed init.',
      'NoSuchMethodError = version conflict; align with a BOM.'
    ],
    docs: [source('Java 21 API · ClassLoader', api('java.base/java/lang/ClassLoader.html')), source('JVM Specification 21 · Loading, Linking, and Initializing', 'https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-5.html'), source('Spring Boot reference · The executable jar format', 'https://docs.spring.io/spring-boot/specification/executable-jar/index.html')]
  }),

  'java-heapdump': makePage('java-heapdump', {
    title: 'Heap dumps',
    why: 'A heap dump is the main evidence for memory leaks and OutOfMemoryErrors. Interviewers ask how you capture one safely in production, what shallow and retained size mean, how to use the dominator tree, and how you found a real leak. A concrete story here is one of the strongest senior signals.',
    visual: 'A heap dump is a photograph of every object in the warehouse with strings showing who holds what. Retained size answers: if I cut this one string, how many boxes fall to the floor and get thrown away?',
    sections: [
      section('java-heapdump-capture', 'Capturing a heap dump',
        'Configure every production JVM with -XX:+HeapDumpOnOutOfMemoryError and -XX:HeapDumpPath pointing at a volume with enough space, so the evidence exists when it matters. For a live process, jcmd <pid> GC.heap_dump /tmp/app.hprof writes an .hprof file; jmap -dump:live,format=b,file=app.hprof <pid> also works. The live option forces a full GC first, so only reachable objects are dumped.',
        'Dumping stops the application at a safepoint and writes the whole heap, which can take seconds to minutes for large heaps and needs disk space roughly the size of the used heap. Take the instance out of the load balancer first if possible. In Kubernetes, write to a mounted volume, not the container\'s ephemeral layer, or the dump disappears with the pod.',
        'Heap dumps contain everything in memory: passwords, tokens, personal data and card numbers. Treat them as sensitive data, restrict access, encrypt them in transit and delete them after the investigation. Spring Boot Actuator\'s heapdump endpoint must never be exposed publicly.'),
      section('java-heapdump-analysis', 'Shallow size, retained size and the dominator tree',
        'Shallow size is the memory of the object itself: header plus fields. A HashMap object is small, but its table array and entries are separate objects. Retained size is the memory that would be freed if the object became unreachable, counting everything only it keeps alive. In the example, SessionCache has a shallow size of 48 bytes but retains about 12.5 KB; SharedConfig is not part of Session3\'s retained size because a GC root also references it.',
        'Eclipse MAT builds the dominator tree: object A dominates B if every path from the roots to B goes through A. The top of that tree, sorted by retained size, shows which objects own most of the heap. MAT\'s Leak Suspects report starts from the same idea. VisualVM and IntelliJ\'s profiler can also open .hprof files.',
        'From a suspect, use "Path to GC Roots" (excluding weak and soft references) to see the chain that keeps it alive: for example Thread → ThreadLocalMap → Session → byte[]. That chain usually names the bug, such as a static map, a listener never removed or a ThreadLocal never cleared.'),
      section('java-heapdump-leaks', 'Common leak patterns and a workflow',
        'Typical Java leaks: unbounded caches in static maps; collections that only grow (event lists, retry queues); listeners or callbacks registered and never removed; ThreadLocals in pool threads that are never removed; mutable keys whose hashCode changed; and large results loaded entirely into memory. Each looks like one collection retaining most of the heap.',
        'A practical workflow: confirm the trend first (heap-after-GC rising over hours in metrics or GC logs), then take two dumps some time apart and compare which classes grew. Look at the dominator tree, follow the path to GC roots, and map it to code. Fix by bounding (Caffeine with maximumSize and expiry), removing (try-finally around ThreadLocal.remove) or streaming data.',
        'Not every OutOfMemoryError is a leak. If retained memory is dominated by legitimate data, such as one request loading 2 million rows, the fix is pagination or streaming. If memory is mostly free in the dump but the container died, the problem is native memory, not the heap.')
    ],
    steps: ['Metrics show heap-after-GC rising over hours', 'Capture: jcmd <pid> GC.heap_dump (or the dump from HeapDumpOnOutOfMemoryError)', 'Open in Eclipse MAT: dominator tree sorted by retained size', 'Path to GC roots shows who keeps the suspect alive', 'Fix in code (bound, remove, stream) and verify the trend is flat'],
    code: javaCode['java-heapdump'],
    mistakes: [
      'Confusing shallow size with retained size.',
      'Taking a dump on a live instance under full traffic without warning anyone.',
      'Writing dumps to ephemeral container storage that vanishes on restart.',
      'Sharing heap dumps casually although they contain secrets and personal data.',
      'Assuming every OOM is a leak without checking whether the data is legitimate.'
    ],
    failures: [
      'A static ConcurrentHashMap cache keyed by request id grew forever; MAT showed it retaining 80 percent of the heap.',
      'A ThreadLocal holding user context was never removed; Tomcat pool threads kept large objects from old requests alive.',
      'An export endpoint built a List of 3 million DTOs before writing CSV; the dump showed legitimate data, and streaming fixed it.'
    ],
    tradeoffs: [
      ['Heap dump', 'Finding which objects retain memory and why.', 'Answering where allocations happen over time.', 'JFR allocation profiling.'],
      ['jcmd GC.heap_dump live', 'Smaller dumps with only reachable objects.', 'You need to see garbage patterns too.', 'Dump without the live option.'],
      ['Automatic dump on OOM', 'Always-on evidence for production failures.', 'Disk is too small for the heap size.', 'Mount a larger volume or use a dedicated path.']
    ],
    questions: [
      ['How do you take a heap dump of a running JVM?', 'jcmd <pid> GC.heap_dump /path/file.hprof, or jmap -dump.', 'jcmd writes an .hprof file of the live process, and the live option keeps only reachable objects. In production I also run with HeapDumpOnOutOfMemoryError and a HeapDumpPath on a persistent volume. I warn the team because dumping pauses the JVM.', 'Do not expose the actuator heapdump endpoint publicly.',
        ['Why does dumping pause the app?', 'The JVM walks the heap at a safepoint while application threads are stopped.'],
        ['How large is the file?', 'Roughly the size of the used heap.']],
      ['What is the difference between shallow and retained size?', 'Shallow is the object itself; retained is everything that would be freed if it became unreachable.', 'A HashMap object is small, but it can retain gigabytes through its table and entries. Retained size counts only objects kept alive exclusively through it. Leak hunting starts from retained size.', 'Do not sort by shallow size to find leaks.',
        ['Why can an object shared by two owners not be in one owner\'s retained size?', 'Removing one owner leaves it reachable through the other.'],
        ['Which objects usually have the biggest shallow sizes?', 'Arrays, such as byte[] and Object[].']],
      ['What is a dominator tree?', 'A tree where each object\'s parent is the object every path from the roots must pass through.', 'If A dominates B, freeing A frees B. Sorting the tree by retained size shows the few objects that own most of the heap. Eclipse MAT uses it for its Leak Suspects report.', 'Do not confuse it with the plain reference graph.',
        ['What does "path to GC roots" show?', 'The reference chain keeping an object alive.'],
        ['Why exclude weak references in that view?', 'Weak and soft references do not keep objects alive.']],
      ['What are common causes of Java memory leaks?', 'Unbounded static caches, growing collections, unremoved listeners, ThreadLocals in pools and mutable keys.', 'All of them keep references reachable after the data is no longer needed. In a dump they appear as one collection retaining a large share of the heap. The fix is bounding, removing or not holding the data.', 'Do not say Java cannot leak because it has GC.',
        ['How do you make a cache safe?', 'Use Caffeine with maximumSize and expireAfterWrite.'],
        ['How do you clean a ThreadLocal in a pool?', 'Call remove() in a finally block after the request.']],
      ['How do you confirm a leak before taking a dump?', 'Watch heap-after-GC or old-gen usage trend upward over time.', 'Heap usage naturally saw-tooths, so I look at the minimum after each GC. A steady rise across hours or days suggests a leak. Two dumps taken apart, compared by class histogram, show what grows.', 'Do not decide from a single high heap reading.',
        ['Which metric shows it in Spring Boot?', 'jvm.memory.used for the old gen pool, or jvm.gc.live.data.size.'],
        ['What is a quick class histogram?', 'jcmd <pid> GC.class_histogram, no full dump needed.']],
      ['What security care do heap dumps need?', 'They contain all in-memory data, including secrets and personal data.', 'Tokens, passwords, card numbers and user data all appear in a dump. I restrict access, transfer it encrypted, keep it only as long as needed and delete it afterwards. Production dumps should not go to personal laptops without approval.', 'Do not attach heap dumps to public tickets.',
        ['How do you protect actuator endpoints?', 'Expose only safe endpoints and secure the management port.'],
        ['Can you anonymise a dump?', 'Some tools can scrub strings, but treat dumps as sensitive anyway.']],
      ['Heap dump versus JFR: which and when?', 'Heap dump shows what retains memory; JFR shows where allocation and CPU time go.', 'A dump is a snapshot answering "who holds this memory". JFR records continuously with low overhead and answers "what allocates the most" and "where is CPU spent". For leaks I use dumps; for high allocation rates or GC pressure I use JFR.', 'Do not run a heavy profiler in production when JFR is enough.',
        ['How do you start JFR on a running JVM?', 'jcmd <pid> JFR.start duration=60s filename=rec.jfr.'],
        ['Which tool opens JFR files?', 'JDK Mission Control, often called JMC. It opens .jfr recordings and shows allocation, locking, GC and CPU views.']],
      ['Scenario: OOM in production at 3 AM. Walk me through your investigation.', 'Collect the automatic dump and logs, restart, analyze the dominator tree and path to roots, then fix and verify.', 'First I restore service by restarting, keeping the dump from HeapDumpOnOutOfMemoryError. In MAT I check Leak Suspects and the dominator tree, follow the path to GC roots and map it to code. After the fix I watch heap-after-GC to confirm it stays flat.', 'Do not raise -Xmx and close the incident.',
        ['What if no dump was written?', 'Enable the flags, add memory metrics and reproduce under load.'],
        ['What goes into the incident report?', 'Timeline, root cause chain from the dump, fix and the monitoring added.']],
      ['Scenario: the dominator tree shows a ThreadLocalMap retaining large objects. What happened?', 'A ThreadLocal value was set in a pool thread and never removed.', 'Pool threads live forever, so values set per request stay reachable until overwritten. I would wrap the usage in try-finally with remove(), or avoid ThreadLocal in favour of passing context explicitly or ScopedValue in newer Java. Then verify the retained size drops.', 'Do not rely on ThreadLocal values being garbage collected after the request.',
        ['Why do virtual threads change ThreadLocal advice?', 'Millions of threads each with ThreadLocals can use a lot of memory.'],
        ['What is ScopedValue?', 'An immutable, bounded alternative to ThreadLocal, previewed in Java 21.']],
      ['Scenario: a dump after OOM shows one request\'s List of 3 million DTOs. Is it a leak?', 'No, it is legitimate data that was too big for memory; stream or paginate it.', 'The data was reachable because the request was still using it, so there is no leak. The fix is to stream rows from the database to the response, or paginate the export. I would also add a limit and a test with large data.', 'Do not add a cache eviction fix for a non-leak.',
        ['How do you stream with Spring Data JPA?', 'Return a Stream<T> from the repository inside a read-only transaction and close it.'],
        ['How do you stream to the client?', 'Use StreamingResponseBody or write directly to the output stream.']]
    ],
    revision: [
      'Always run with HeapDumpOnOutOfMemoryError + HeapDumpPath on a persistent volume.',
      'Live capture: jcmd <pid> GC.heap_dump file.hprof (pauses the JVM).',
      'Shallow = itself; retained = what would be freed with it.',
      'Dominator tree + path to GC roots find the owner.',
      'Leaks: static caches, growing lists, listeners, ThreadLocals, mutable keys.',
      'Dumps contain secrets: restrict, encrypt, delete.'
    ],
    docs: [source('Java 21 · jcmd command', tools('jcmd.html')), source('Java 21 · Troubleshooting guide: memory leaks', 'https://docs.oracle.com/en/java/javase/21/troubleshoot/troubleshooting-memory-leaks.html'), source('Eclipse Memory Analyzer (MAT)', 'https://eclipse.dev/mat/')]
  }),

  'java-threaddump': makePage('java-threaddump', {
    title: 'Thread dumps',
    why: 'When a service hangs, slows down or burns CPU, a thread dump is the first evidence to collect. Interviewers ask how to take one, how to read thread states, how to spot a deadlock or pool exhaustion, and how to find the thread using CPU. Being able to narrate a real thread-dump investigation is a strong senior signal.',
    visual: 'A thread dump is a group photo of every worker at one instant, each holding a sign saying what they are doing and what they are waiting for. Three photos a few seconds apart show who is truly stuck and who is just busy.',
    sections: [
      section('java-threaddump-capture', 'Taking and reading a thread dump',
        'jcmd <pid> Thread.print (or jstack <pid>) prints every thread with its name, state and stack trace, plus the locks it holds ("- locked <0x...>") and is waiting for ("- waiting to lock <0x...>"). kill -3 <pid> prints the dump to the process\'s standard output. Spring Boot Actuator exposes /actuator/threaddump, which must stay private. For virtual threads in Java 21, jcmd <pid> Thread.dump_to_file -format=json file.json includes them.',
        'Always take three or more dumps 5 to 10 seconds apart. A single dump shows a moment; repeated dumps show which threads are stuck in the same place and which are making progress. Thread names matter: name your pools (for example booking-executor-1) so dumps are readable.',
        'Thread states: RUNNABLE (running or ready; note that a thread blocked in socket I/O also shows RUNNABLE), BLOCKED (waiting to enter a synchronized block held by another thread), WAITING (Object.wait, LockSupport.park, Thread.join without timeout), TIMED_WAITING (sleep or waits with timeout), NEW and TERMINATED.'),
      section('java-threaddump-patterns', 'Patterns to recognise',
        'Deadlock: the JVM detects monitor and ownable-synchronizer deadlocks and prints "Found one Java-level deadlock" at the end of the dump with the cycle, as the example reproduces through ThreadMXBean.findDeadlockedThreads(). The fix is consistent lock ordering, tryLock with timeouts, or removing nested locks.',
        'Pool exhaustion: all Tomcat http-nio-exec threads in WAITING inside HikariPool.getConnection means the database pool is exhausted, usually by slow queries or long transactions. All threads in RUNNABLE in socketRead of an HTTP client means a downstream service is slow and there is no timeout. Many threads BLOCKED on the same lock show contention on a synchronized hot spot.',
        'High CPU: run top -H -p <pid> to find the busiest native thread ids, convert the id to hexadecimal, and search for nid=0x... in the dump to see that thread\'s stack. Repeated dumps showing the same RUNNABLE frames in a loop (for example a regex or a HashMap corrupted by concurrent writes) point to the culprit. GC threads at high CPU instead point to memory pressure.'),
      section('java-threaddump-tools', 'Tools and prevention',
        'fastthread.io and IBM Thread and Monitor Dump Analyzer group threads by stack and state, which helps with dumps of hundreds of threads. JDK Mission Control with JFR shows lock contention and thread states over time with low overhead, often better than snapshots for intermittent problems.',
        'Prevention is design: set timeouts on every remote call and on connection acquisition, bound thread pools and queues, avoid holding locks during I/O, and keep transactions short. Expose pool metrics (hikaricp.connections.pending, executor queue size, tomcat.threads.busy) so you see exhaustion before users do.',
        'Virtual threads change what dumps look like: there may be thousands of threads, and a virtual thread pinned to its carrier while blocking inside synchronized (Java 21) can starve the small carrier pool. -Djdk.tracePinnedThreads=full prints stack traces when pinning happens, which helps find synchronized blocks that should become ReentrantLock.')
    ],
    steps: ['Symptom: requests hang or CPU is high', 'Take 3 dumps 5-10 s apart (jcmd <pid> Thread.print)', 'Group threads by state and top frames', 'Check the deadlock section and lock owners', 'Map the stuck frames to code: lock order, missing timeout, pool size'],
    code: javaCode['java-threaddump'],
    mistakes: [
      'Taking a single dump and drawing conclusions from one moment.',
      'Assuming RUNNABLE means using CPU; threads in socket reads also show RUNNABLE.',
      'Leaving thread pools unnamed so dumps are unreadable.',
      'Exposing /actuator/threaddump publicly.',
      'Fixing pool exhaustion by only enlarging the pool.'
    ],
    failures: [
      'All 200 Tomcat threads were WAITING in HikariPool.getConnection; a report query held connections for minutes, and the API stopped responding.',
      'A payment client without a read timeout left threads RUNNABLE in socketRead for 15 minutes when the bank API hung.',
      'Two services locked seat and payment rows in opposite order; dumps showed a Java-level deadlock between booking and refund workers.'
    ],
    tradeoffs: [
      ['Thread dump snapshots', 'Hangs, deadlocks and pool exhaustion happening now.', 'Intermittent contention that comes and goes.', 'JFR recording over time.'],
      ['Bigger thread pool', 'Work is I/O-bound and downstreams can take more load.', 'The bottleneck is a lock or the database.', 'Fix the slow dependency, add timeouts.'],
      ['ReentrantLock with tryLock', 'You need timeouts or fairness on a lock.', 'Simple short critical sections.', 'synchronized.']
    ],
    questions: [
      ['How do you take a thread dump?', 'jcmd <pid> Thread.print, jstack <pid>, or kill -3 <pid>.', 'jcmd prints all threads with states, stacks and held locks. I take three dumps several seconds apart to separate stuck threads from busy ones. In Kubernetes I run jcmd through kubectl exec.', 'Do not rely on a single dump.',
        ['How do you include virtual threads?', 'jcmd <pid> Thread.dump_to_file -format=json file.json.'],
        ['Why name your thread pools?', 'Names like booking-executor-3 make dumps readable.']],
      ['What do the thread states mean?', 'RUNNABLE, BLOCKED on a monitor, WAITING or TIMED_WAITING on a condition, NEW and TERMINATED.', 'BLOCKED means waiting to enter a synchronized block. WAITING and TIMED_WAITING mean parked, sleeping or waiting on a condition, with or without timeout. RUNNABLE includes threads blocked in native socket I/O.', 'Do not say RUNNABLE always means using CPU.',
        ['Which state does ReentrantLock waiting show?', 'WAITING, parked in LockSupport.park.'],
        ['What does "waiting to lock" mean in a dump?', 'The thread is BLOCKED trying to acquire that monitor.']],
      ['How do you detect a deadlock?', 'The dump\'s "Found one Java-level deadlock" section, or ThreadMXBean.findDeadlockedThreads().', 'The JVM finds cycles of threads waiting for monitors or ownable synchronizers held by each other. The dump lists each thread, the lock it waits for and its owner. The fix is consistent lock ordering or tryLock with timeouts.', 'Do not restart and forget; the deadlock will return.',
        ['Can the JVM detect database deadlocks?', 'No, those are detected by the database, which aborts one transaction.'],
        ['How do you prevent lock-order deadlocks?', 'Always acquire locks in a global order, for example by id.']],
      ['How do you find which thread is burning CPU?', 'top -H -p <pid>, convert the thread id to hex, and find nid=0x... in the dump.', 'top shows native thread ids with their CPU usage. The dump shows the same id as nid in hexadecimal, so I can see that thread\'s stack. Repeated dumps with the same frames confirm a hot loop.', 'Do not guess from the dump alone without CPU data.',
        ['What if GC threads use the CPU?', 'That indicates memory pressure; check GC logs and heap.'],
        ['Which profiler gives this with less effort?', 'async-profiler or JFR CPU sampling.']],
      ['What does connection pool exhaustion look like in a dump?', 'Many request threads WAITING in HikariPool.getConnection.', 'Every request thread is parked waiting for a connection, while a few threads hold connections in slow queries or long transactions. Fixes include shorter transactions, faster queries, timeouts and right-sized pools. Raising the pool size alone can overload the database.', 'Do not just double maximumPoolSize.',
        ['Which Hikari setting fails fast?', 'connectionTimeout, so callers get an error instead of waiting forever.'],
        ['Which metric shows it early?', 'hikaricp.connections.pending above zero for long periods.']],
      ['Why do you take multiple dumps?', 'To tell stuck threads from threads that are just busy.', 'A thread in the same frame in all dumps is stuck or in a long operation. Threads whose stacks change are making progress. Comparing dumps also shows whether the problem is growing.', 'Do not draw conclusions from one snapshot.',
        ['How far apart?', 'Usually 5 to 10 seconds.'],
        ['How many?', 'Three to five is typical.']],
      ['How do virtual threads affect thread dump analysis?', 'There can be thousands, and pinning inside synchronized can starve carrier threads in Java 21.', 'Virtual threads appear in JSON dumps from Thread.dump_to_file, grouped by container. When a virtual thread blocks inside synchronized it pins its carrier, and a few pinned carriers can stall everything. -Djdk.tracePinnedThreads=full reveals such sites.', 'Do not expect jstack output to show all virtual threads.',
        ['How do you fix pinning in Java 21?', 'Replace synchronized around blocking I/O with ReentrantLock.'],
        ['How many carrier threads are there?', 'By default, as many as available processors.']],
      ['Scenario: the API stops responding but CPU is low. What do you do first?', 'Take three thread dumps and look for threads stuck in the same frames.', 'Low CPU with a hang suggests waiting: on DB connections, locks or slow downstream calls. The dumps show whether Tomcat threads are in getConnection, socketRead or BLOCKED on one lock. Then I fix the root cause, such as a missing timeout.', 'Do not restart before collecting dumps.',
        ['What if all threads wait on socketRead to one host?', 'That downstream is slow; add timeouts and a circuit breaker.'],
        ['How do you restore service quickly?', 'Collect evidence, then restart or scale while fixing the cause.']],
      ['Scenario: CPU is at 100 percent on one pod after a deploy. How do you find the code?', 'Match top -H thread ids to dump stacks, or use async-profiler.', 'I find the hottest thread ids with top -H, convert to hex and read their stacks in repeated dumps. If the same frames repeat, such as a regex or an infinite loop, that is the cause. A flame graph from async-profiler confirms it quickly.', 'Do not roll back without capturing evidence first, unless users are badly affected.',
        ['What is catastrophic backtracking?', 'A regex with nested quantifiers that takes exponential time on certain input.'],
        ['Can a HashMap loop forever?', 'Concurrent writes to a plain HashMap can corrupt it and cause endless loops or lost entries.']],
      ['Scenario: dumps show booking and refund threads deadlocked. How do you fix the code?', 'Impose one lock order, or use tryLock with timeout and retry.', 'One path locks seat then payment and the other locks payment then seat, forming a cycle. I would always lock by a stable order, for example seat first, or lock by sorted ids. If ordering is hard, tryLock with a timeout breaks the cycle.', 'Do not add a sleep or random delays.',
        ['How do you prevent the same issue in the database?', 'Update rows in a consistent order, for example by primary key.'],
        ['How do you test it?', 'A concurrent test with latches that forces both orders at once.']]
    ],
    revision: [
      'jcmd <pid> Thread.print / jstack; take 3 dumps 5-10 s apart.',
      'States: RUNNABLE (incl. socket I/O), BLOCKED, WAITING, TIMED_WAITING.',
      'Deadlock section lists the cycle; fix with lock ordering or tryLock.',
      'Many threads in getConnection = DB pool exhaustion.',
      'High CPU: top -H → hex → nid in the dump.',
      'Virtual threads: JSON dump; watch pinning in synchronized.'
    ],
    docs: [source('Java 21 · jcmd command', tools('jcmd.html')), source('Java 21 · Troubleshooting guide: diagnostic tools', 'https://docs.oracle.com/en/java/javase/21/troubleshoot/diagnostic-tools.html'), source('Java 21 API · ThreadMXBean', api('java.management/java/lang/management/ThreadMXBean.html'))]
  })
};
