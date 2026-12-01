// Java + Spring Boot, first pages (P0-3): collections internals, equals/hashCode, @Transactional pitfalls, N+1 queries.
// Index ids, days and coming flags are unchanged; these pages fill rows that already existed.
import { makePage, section, source } from './topic-pages-format-v2.js';
import { javaCode } from './topic-pages-java-code.js';

const api = path => 'https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/' + path;
const spring = source('Spring Framework reference · Declarative transaction management', 'https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative.html');
const springProxy = source('Spring Framework reference · Understanding AOP proxies', 'https://docs.spring.io/spring-framework/reference/core/aop/proxying.html');
const hibernateFetch = source('Hibernate ORM user guide · Fetching', 'https://docs.jboss.org/hibernate/orm/6.4/userguide/html_single/Hibernate_User_Guide.html#fetching');
const springDataJpa = source('Spring Data JPA reference · JPA query methods and entity graphs', 'https://docs.spring.io/spring-data/jpa/reference/jpa/query-methods.html');

export const javaPagesA = {
  'java-collections': makePage('java-collections', {
    title: 'Collections internals: HashMap and ConcurrentHashMap',
    why: 'HashMap internals is one of the most asked Core Java questions for 3 to 8 years of experience, because it tests hashing, equals and hashCode, resizing, trees, and thread safety in one topic. Interviewers then move to ConcurrentHashMap to see whether you understand concurrency beyond "use synchronized". A clear, step-by-step explanation here immediately signals a solid Java base.',
    visual: 'Picture an array of 16 buckets. A key’s hash picks one bucket. Most buckets hold zero or one entry; a crowded bucket turns from a short linked chain into a small balanced tree. When three quarters of the buckets’ capacity is used, the whole array doubles and entries are spread out again.',
    sections: [
      section('java-hashmap', 'How HashMap stores and finds a key',
        'A HashMap is an array of buckets (the table). To put a key, HashMap calls key.hashCode(), spreads the bits with h ^ (h >>> 16) so the high bits also influence the result, and picks the bucket with hash & (capacity - 1). Capacity is always a power of two, which is why a bit mask can replace the slower modulo operation.',
        'Inside a bucket, entries are kept as a linked list of nodes holding hash, key, value and next. On get, HashMap finds the bucket, then walks the nodes comparing the stored hash first and calling equals only when the hashes match. That is why both methods matter: hashCode picks the bucket, equals picks the entry inside it.',
        'Since Java 8, when one bucket holds more than 8 entries and the table has at least 64 buckets, the list is converted to a red-black tree, so worst-case lookups in that bucket become O(log n) instead of O(n). With a smaller table, HashMap prefers to resize instead. Trees turn back into lists when they shrink to 6 entries.'),
      section('java-hashmap-resize', 'Load factor and resizing',
        'The default capacity is 16 and the default load factor is 0.75, so the threshold is 12 entries. Adding the 13th entry doubles the table to 32 and redistributes every entry. Because capacity doubles, each entry either stays at the same index or moves to index + old capacity, decided by one extra bit of its hash, which makes resizing cheaper than rehashing from scratch.',
        'Resizing is O(n) and allocates a new array, so when you know the size up front, presize the map. HashMap.newHashMap(n), added in Java 19, computes the right capacity for n entries. new HashMap<>(n) is a common mistake, because n is the capacity, not the number of entries, so it still resizes once you go past 0.75 × capacity.',
        'HashMap allows one null key, which always goes to bucket 0, and any number of null values. Iteration order is not defined and can change after a resize; use LinkedHashMap when insertion or access order matters, for example in a simple LRU cache with removeEldestEntry.'),
      section('java-chm', 'ConcurrentHashMap: thread safety without one big lock',
        'HashMap is not thread-safe: concurrent puts can lose entries, and before Java 8 a concurrent resize could even create a cycle in a bucket. Collections.synchronizedMap and Hashtable fix that with a single lock around every method, which serialises all threads. ConcurrentHashMap gives thread safety with much better concurrency.',
        'In Java 8 and later, ConcurrentHashMap reads are lock-free using volatile reads of the table and nodes. An insert into an empty bucket uses a CAS (compare-and-set); an insert into a non-empty bucket locks only the first node of that bucket with synchronized. Resizing is shared: threads that hit a bucket during a resize help move entries.',
        'Compound operations need atomic methods. if (!map.containsKey(k)) map.put(k, v) is a race even on ConcurrentHashMap; use putIfAbsent, computeIfAbsent, compute or merge, which run atomically per key. ConcurrentHashMap does not allow null keys or values, because null would be ambiguous between "absent" and "present with null" in concurrent code. size() is an estimate under concurrent updates; use mappingCount() for large maps.')
    ],
    steps: ['put(key, value): call key.hashCode()', 'Spread: h ^ (h >>> 16)', 'Bucket index: hash & (capacity - 1)', 'Empty bucket: store node; else compare hash, then equals', 'More than 8 nodes and capacity >= 64: treeify', 'Size > capacity × 0.75: double the table and split buckets'],
    code: javaCode['java-collections'],
    mistakes: [
      'Overriding equals without hashCode, so equal keys land in different buckets.',
      'Using mutable objects as keys and changing them after insertion.',
      'Writing new HashMap<>(n) and believing it holds n entries without resizing.',
      'Using check-then-act (containsKey then put) on a ConcurrentHashMap.',
      'Sharing a plain HashMap between threads, for example in a singleton Spring bean.'
    ],
    failures: [
      'A singleton Spring service caches data in a plain HashMap; under load some entries vanish and CPU spikes during concurrent resizes.',
      'A key class with a constant hashCode turns a cache into a few huge buckets, and lookups slow down as traffic grows.',
      'Two requests both miss a ConcurrentHashMap cache with containsKey and both run an expensive load, doubling database traffic.'
    ],
    tradeoffs: [
      ['HashMap', 'Single-threaded or confined data, fastest general map.', 'Shared mutable state across threads.', 'ConcurrentHashMap, or an immutable Map.copyOf snapshot.'],
      ['ConcurrentHashMap', 'Shared caches and counters accessed by many threads.', 'When you need a consistent snapshot of many keys at once.', 'Copy-on-write snapshot or a lock around a plain map.'],
      ['LinkedHashMap / TreeMap', 'Predictable iteration order or sorted keys and range queries.', 'Hot paths where only lookups matter.', 'HashMap plus sorting when needed.']
    ],
    questions: [
      ['How does HashMap work internally?', 'An array of buckets; hashCode picks the bucket, equals finds the entry, and the table doubles at 75 percent load.', 'HashMap spreads the key’s hashCode, masks it with capacity minus one to choose a bucket, and stores nodes in that bucket. On get it compares the stored hash and then calls equals. Crowded buckets become red-black trees, and the table doubles when size passes capacity times 0.75.', 'Do not say HashMap lookups are always O(1).',
        ['Why is capacity a power of two?', 'So hash & (capacity - 1) can replace a slower modulo and resizing can split buckets with one bit.'],
        ['What does h ^ (h >>> 16) do?', 'It mixes the high bits into the low bits so keys that differ only in high bits do not collide.']],
      ['What happens on a hash collision?', 'Entries share a bucket as a linked list, or a red-black tree once the bucket is large.', 'Colliding entries are chained in the same bucket and found by comparing hash and then equals. Since Java 8, a bucket with more than 8 entries in a table of at least 64 buckets is treeified, so lookups there are O(log n). A good hashCode keeps collisions rare.', 'Do not say a collision overwrites the old value.',
        ['When does a bucket turn back into a list?', 'When it shrinks to 6 entries, for example after removals or a resize split.'],
        ['What do tree bins need from keys?', 'They order by hash, and use Comparable when keys implement it, to keep lookups efficient.']],
      ['What are the load factor and threshold, and why do they matter?', 'Load factor 0.75 sets when the table doubles; threshold is capacity times load factor.', 'With default capacity 16 the threshold is 12, so the 13th entry triggers a resize to 32. Resizing costs O(n) and allocates memory, so I presize maps when I know the size, using HashMap.newHashMap(n). A lower load factor uses more memory for fewer collisions.', 'Do not pass the expected entry count to new HashMap<>(n) and assume no resize.',
        ['How does an entry move during a resize?', 'It stays at index i or moves to i + old capacity depending on one extra hash bit.'],
        ['Why not use load factor 1.0?', 'More collisions and longer chains, trading speed for memory.']],
      ['Why must you override hashCode when you override equals?', 'Equal objects must have equal hash codes, or hash collections cannot find them.', 'HashMap uses hashCode to choose the bucket before it ever calls equals. If two equal objects have different hash codes, they go to different buckets, so contains and get fail and duplicates appear in a HashSet. Records generate a consistent pair automatically.', 'Do not say hashCode must be unique for every object.',
        ['Can two unequal objects have the same hash code?', 'Yes, that is a collision and is allowed; it only costs performance.'],
        ['What makes a good hashCode?', 'Combining all fields used in equals, for example with Objects.hash or a record.']],
      ['Why is HashMap not thread-safe, and what are the options?', 'Concurrent writes and resizes corrupt its structure; use ConcurrentHashMap or confinement.', 'Two threads putting at the same time can overwrite each other’s nodes or lose entries during a resize, and readers may see a half-updated table. Options are ConcurrentHashMap for shared mutable maps, an immutable copy for read-only data, or confining the map to one thread. A synchronized wrapper works but serialises every access.', 'Do not suggest Hashtable as the modern answer.',
        ['What could happen before Java 8 during a concurrent resize?', 'A cycle could form in a bucket list, causing an infinite loop on get.'],
        ['Is a HashMap field in a Spring singleton safe?', 'Only if it is never modified after startup, or is made immutable.']],
      ['How does ConcurrentHashMap achieve thread safety in Java 8+?', 'Lock-free reads, CAS for empty buckets, and a lock on only the first node of a bucket for other writes.', 'Reads use volatile reads and do not lock. A put into an empty bucket uses compare-and-set, while a put into an occupied bucket synchronizes on that bucket’s head node, so different buckets are updated in parallel. Resizing is cooperative, with writer threads helping transfer buckets.', 'Do not describe the old Java 7 segment design as current.',
        ['How did Java 7 ConcurrentHashMap work?', 'It split the map into segments, each a small locked hash table.'],
        ['Why are null keys and values not allowed?', 'Null would be ambiguous between absent and present-with-null in concurrent code.']],
      ['Why is containsKey followed by put a bug even with ConcurrentHashMap?', 'Each call is atomic, but the pair is not; another thread can act between them.', 'Two threads can both see the key missing and both put, so the expensive work runs twice or one value overwrites the other. computeIfAbsent, putIfAbsent, compute and merge perform the check and update atomically for that key. For a cache I use computeIfAbsent with a fast, side-effect-free loader.', 'Do not wrap a ConcurrentHashMap in synchronized blocks to fix it.',
        ['What is the risk of a slow function inside computeIfAbsent?', 'It holds the bucket lock, blocking other updates to that bucket, so keep it short.'],
        ['How do you count words concurrently?', 'map.merge(word, 1L, Long::sum) or a LongAdder per key.']],
      ['Scenario: a singleton service caches prices in a HashMap, and under load entries go missing. Diagnose and fix.', 'Concurrent writes to a non-thread-safe HashMap; switch to ConcurrentHashMap with atomic methods or a proper cache.', 'The service is shared by all request threads, so concurrent puts and resizes lose entries. I would switch to ConcurrentHashMap and computeIfAbsent, or a cache library such as Caffeine with size limits and expiry. I would also add a concurrency test that hammers the cache from many threads.', 'Do not just add synchronized to every method of the service.',
        ['Why use Caffeine instead of a map?', 'It adds eviction, expiry and statistics, so the cache cannot grow without bound.'],
        ['How would you reproduce the bug?', 'Many threads putting distinct keys concurrently, then asserting the final size.']],
      ['Scenario: a HashMap lookup is slow even though the map is small. What could cause it?', 'A poor or constant hashCode putting many keys in one bucket, or expensive equals or hashCode methods.', 'If hashCode returns the same value for many keys, they share one bucket and lookups become a tree or list walk. Expensive hashCode or equals, for example computing over large collections each call, also hurts. I would check the key class, use a record or Objects.hash over the identity fields, and cache the hash for immutable heavy keys.', 'Do not blame HashMap itself before checking the key class.',
        ['How can you see bucket distribution?', 'Compute the bucket index for sample keys in a test, or profile where time is spent.'],
        ['Why is String a good key?', 'It is immutable and caches its hashCode after the first computation.']],
      ['Scenario: you need an LRU cache of 1,000 entries for a single-threaded batch job. What do you use?', 'LinkedHashMap with access order and removeEldestEntry.', 'I create a LinkedHashMap with accessOrder set to true so each get moves the entry to the end. Overriding removeEldestEntry to return true when size exceeds 1,000 evicts the least recently used entry automatically. For a multi-threaded service I would use Caffeine instead.', 'Do not implement a doubly linked list from scratch in production code.',
        ['Why does accessOrder matter?', 'Without it the map keeps insertion order, which gives FIFO, not LRU.'],
        ['How would you make it thread-safe quickly?', 'Use Caffeine, or wrap it with Collections.synchronizedMap for low contention.']]
    ],
    revision: [
      'Bucket = spread(hashCode) & (capacity - 1); capacity is a power of two.',
      'Collision: chain in the bucket; treeify above 8 entries when capacity >= 64.',
      'Load factor 0.75: resize doubles the table; presize with HashMap.newHashMap(n).',
      'equals and hashCode must agree; keys must be immutable.',
      'ConcurrentHashMap: lock-free reads, CAS on empty bins, per-bin locks.',
      'Use computeIfAbsent, merge and putIfAbsent instead of check-then-act.'
    ],
    docs: [source('Java 21 API · HashMap', api('util/HashMap.html')), source('Java 21 API · ConcurrentHashMap', api('util/concurrent/ConcurrentHashMap.html')), source('Java 21 API · LinkedHashMap', api('util/LinkedHashMap.html'))]
  }),

  'java-equals': makePage('java-equals', {
    title: 'equals and hashCode',
    why: 'equals and hashCode bugs are silent: no exception, just duplicates in a Set, cache misses or entities that cannot be found. Interviewers ask about the contract, why both methods must change together, what records give you for free, and how JPA entities complicate it. Senior candidates are expected to explain mutable keys and the entity identity problem clearly.',
    visual: 'Picture a coat check. hashCode is the rack number; equals is checking the name on the ticket. If two identical coats get different rack numbers, the attendant looks on the wrong rack and says your coat is not there.',
    sections: [
      section('java-equals-contract', 'The contract',
        'equals must be reflexive (x equals x), symmetric (x equals y exactly when y equals x), transitive, consistent across calls while the objects do not change, and x.equals(null) must be false. hashCode must return the same value for equal objects and stay stable while the fields used by equals do not change. Unequal objects may share a hash code; that is a collision, not a bug.',
        'The default Object.equals compares identity (the same instance), and the default hashCode is identity-based. As soon as you override equals to compare values, you must override hashCode with the same fields, or hash-based collections break. Use the same set of fields in both, and prefer immutable fields.',
        'Symmetry is easy to break with inheritance: if a ColouredPoint compares colour but a Point does not, point.equals(colouredPoint) can be true while the reverse is false. Prefer final classes or records for value types, or use getClass() comparison when subclasses must not be equal to parents.'),
      section('java-equals-records', 'Records and value objects',
        'A Java record such as record Seat(String show, String seat) {} generates equals, hashCode and toString from all components, consistently and correctly. Records are shallowly immutable, which makes them ideal map keys and value objects such as Money, SeatId or DateRange.',
        'Records compare components with their own equals, so a record holding a List compares list contents, and a record holding an array compares array references, which is usually not what you want. Wrap arrays in a List or override equals and hashCode explicitly in that case.',
        'Pattern matching makes hand-written equals shorter and safer: return o instanceof Seat s && show.equals(s.show) && seat.equals(s.seat). Combine with Objects.hash(show, seat) for hashCode, or rely on a record.'),
      section('java-equals-entities', 'JPA entities and mutable keys',
        'A mutable object used as a HashMap key or HashSet element must not change the fields used in hashCode while it is inside the collection; otherwise it is stored in a bucket that no longer matches its hash and becomes unreachable. The same happens with entities whose generated id is assigned on persist: a new entity with id null goes into a Set, then gets an id, and its hash changes.',
        'Common, safe approaches for JPA entities: base equality on a stable natural or business key that is set at construction (such as a booking reference), or compare by id only when it is non-null and return a constant hashCode per class, so the hash never changes across the entity’s life. Never include lazy associations in equals or hashCode, because it can trigger extra queries or LazyInitializationException.',
        'Lombok @Data on entities generates equals and hashCode over all fields, including associations, which is a frequent source of performance bugs and stack overflows with bidirectional relations. Write them explicitly for entities.')
    ],
    steps: ['HashSet.add(seat) calls seat.hashCode()', 'Bucket chosen from the hash', 'Existing nodes: compare hash, then equals', 'Equal found: not added; otherwise appended', 'Mutating a key field later: hash no longer matches its bucket', 'Lookup goes to the new bucket and misses'],
    code: javaCode['java-equals'],
    mistakes: [
      'Overriding equals without hashCode.',
      'Using different fields in equals and hashCode.',
      'Mutable fields in hashCode for objects stored in hash collections.',
      'Lombok @Data or generated equals over all fields on JPA entities.',
      'Breaking symmetry with subclass comparisons.'
    ],
    failures: [
      'Duplicate bookings appear in a HashSet-based deduplication because the DTO overrides only equals.',
      'A Set<Booking> of new entities loses elements after persist because generated ids change their hash codes.',
      'equals on an entity touches a lazy collection, causing an N+1 storm when sets of entities are compared.'
    ],
    tradeoffs: [
      ['Record for value objects', 'Keys, DTOs and small immutable values.', 'JPA entities, which need a no-arg constructor and mutability.', 'A final class with explicit equals and hashCode.'],
      ['Business key equality for entities', 'When a stable unique business key exists from creation.', 'When the business key can change.', 'Id-based equals with a constant per-class hashCode.'],
      ['getClass() versus instanceof', 'getClass when subclasses must never equal parents.', 'Hibernate proxies, where getClass differs from the entity class.', 'instanceof with final classes, or Hibernate.getClass for proxies.']
    ],
    questions: [
      ['What is the equals and hashCode contract?', 'Equal objects must have equal hash codes; equals must be reflexive, symmetric, transitive, consistent and false for null.', 'If a.equals(b) is true then a.hashCode() must equal b.hashCode(), and hash codes must stay stable while the compared fields do not change. Unequal objects may share a hash code. equals itself must be reflexive, symmetric, transitive, consistent and return false for null.', 'Do not say equal hash codes mean the objects are equal.',
        ['What is the default equals in Object?', 'Identity: true only for the same instance.'],
        ['Is it a bug if two different objects have the same hash code?', 'No, it is a collision; it only affects performance.']],
      ['What happens if you override equals but not hashCode?', 'Equal objects get different identity hash codes, so hash collections treat them as different.', 'HashSet and HashMap pick the bucket from hashCode before calling equals. With the default identity hashCode, two equal objects land in different buckets, so a Set accepts duplicates and get returns null. Any cache or dedup logic built on them silently fails.', 'Do not say equals alone is enough for HashSet.',
        ['Would a TreeSet have the same problem?', 'No, it uses compareTo or a Comparator, which must be consistent with equals instead.'],
        ['How do you catch this early?', 'Static analysis warnings, records, and tests that put equal objects in a HashSet.']],
      ['What do records give you for equals and hashCode?', 'Generated equals, hashCode and toString over all components.', 'A record compares each component using its equals and combines component hash codes consistently. Records are shallowly immutable, which makes them safe keys. Arrays inside records compare by reference, so I wrap them in a List or override the methods.', 'Do not use a record as a JPA entity.',
        ['Can you customise a record’s equals?', 'Yes, by overriding it, but then you must override hashCode consistently too.'],
        ['What does shallowly immutable mean?', 'Fields cannot be reassigned, but a mutable object inside, such as a list, can still change.']],
      ['Why should hash keys be immutable?', 'If a key’s hash changes after insertion, the map looks in the wrong bucket and the entry is lost.', 'The entry stays in the bucket chosen by the old hash. A lookup with the new value goes to a different bucket, and a lookup with the old value fails equals, so neither finds it. The entry is stranded until the map is rebuilt.', 'Do not mutate objects while they are inside a HashSet or used as HashMap keys.',
        ['How can you recover such an entry?', 'Iterate over the map, or remove and re-insert keys after changing them; better to avoid it.'],
        ['Which JDK classes make good keys?', 'String, boxed primitives, enums, records and other immutable types.']],
      ['How do you write equals and hashCode correctly by hand?', 'Use the same fields in both, pattern-matching instanceof in equals, and Objects.hash in hashCode.', 'I check identity first, then use o instanceof Seat s and compare the identity fields with Objects.equals. hashCode returns Objects.hash over exactly the same fields. I make the class final or use getClass when subclasses must not be equal.', 'Do not include derived or transient fields that change independently.',
        ['Why compare with Objects.equals?', 'It handles null fields safely.'],
        ['Is Objects.hash fast enough?', 'It allocates a varargs array; fine for most code, but hand-combine fields on very hot paths.']],
      ['How should JPA entities implement equals and hashCode?', 'On a stable business key, or on id with a constant per-class hashCode, never on lazy associations.', 'Generated ids are null until persist, so id-based hashCode changes after saving and breaks Sets. I either use a natural key that exists from construction, or compare by non-null id and return a constant hashCode such as getClass().hashCode(). I never include associations, which can trigger lazy loading.', 'Do not use Lombok @Data on entities.',
        ['Why is a constant hashCode acceptable for entities?', 'Entity sets are usually small, and stability matters more than distribution.'],
        ['What breaks with Hibernate proxies?', 'getClass() returns the proxy class, so instanceof-based checks are safer.']],
      ['How can inheritance break equals?', 'A subclass adding fields can make equals asymmetric or non-transitive.', 'If Point compares x and y, and ColouredPoint also compares colour, then point.equals(colouredPoint) may be true while colouredPoint.equals(point) is false. There is no way to extend an instantiable class with a value field and keep the contract, as Effective Java explains. I prefer composition or final value classes and records.', 'Do not mix instanceof in the parent with extra fields in the child.',
        ['What does getClass comparison change?', 'Subclass instances are never equal to parent instances, keeping symmetry but breaking substitutability.'],
        ['How does composition help?', 'ColouredPoint holds a Point instead of extending it, so each has its own equals.']],
      ['Scenario: a Set<BookingDto> used for deduplication still contains duplicates. What do you check?', 'Whether equals and hashCode are both overridden on the same fields, and whether the DTO is mutated after insertion.', 'First I check the DTO class: overriding only equals, or using different fields, causes this. Then I check if fields are modified after adding to the Set. Converting the DTO to a record usually fixes both problems.', 'Do not switch to a List and dedupe with nested loops.',
        ['How would you test the fix?', 'Add two equal DTOs to a HashSet and assert the size is 1.'],
        ['What if the DTO has a timestamp that differs?', 'Decide which fields define identity and exclude the rest from equals.']],
      ['Scenario: new Booking entities are added to a HashSet, saved, and then contains returns false for them. Why?', 'Their id-based hashCode changed when the database assigned ids.', 'Before persist the id was null, so the hash was based on null and the entity sat in that bucket. After save the id is set, the hash changes, and lookups go to a different bucket. I would use a business key or a constant per-class hashCode.', 'Do not call save before adding to sets as a workaround everywhere.',
        ['Does a List have this problem?', 'No, List.contains uses equals only, but it is O(n).'],
        ['How do you choose a business key?', 'A unique, immutable value set at creation, such as a booking reference.']],
      ['Scenario: comparing two Show entities triggers dozens of SQL queries. What is wrong?', 'equals or hashCode touches lazy associations, loading them from the database.', 'Generated equals often includes collections such as seats, so comparing or hashing a Show loads every seat lazily. With bidirectional relations it can even recurse. I would rewrite equals and hashCode to use only the id or business key and confirm with SQL logging.', 'Do not fix it by making the associations eager.',
        ['How do you see the queries?', 'Enable SQL logging or use a datasource proxy in tests to count statements.'],
        ['Why can toString cause the same issue?', 'Generated toString may also traverse lazy associations and cycles.']]
    ],
    revision: [
      'Equal objects must have equal hash codes; collisions are allowed.',
      'Override both methods with the same fields.',
      'Records generate correct equals and hashCode; arrays compare by reference.',
      'Never mutate hash keys while inside a collection.',
      'JPA entities: business key or id with a constant hashCode; no lazy fields.',
      'Avoid inheritance for value types; prefer final classes and records.'
    ],
    docs: [source('Java 21 API · Object.equals and hashCode', api('lang/Object.html')), source('Java 21 API · Record', api('lang/Record.html')), source('Java 21 API · Objects', api('util/Objects.html'))]
  }),

  'java-transactional': makePage('java-transactional', {
    title: '@Transactional pitfalls in Spring',
    why: '@Transactional looks like one annotation, but most Spring transaction bugs in production come from misunderstanding it: self-invocation, private methods, checked exceptions that do not roll back, propagation surprises and long transactions. Interviewers for 5-year roles almost always ask "why did my @Transactional not work?" and expect you to explain proxies.',
    visual: 'Picture a receptionist (the proxy) standing in front of an office (your bean). Visitors who come through reception get a transaction opened and closed for them. A person already inside the office who walks to the next desk never passes reception, so no transaction is opened.',
    sections: [
      section('java-transactional-proxy', 'How @Transactional actually works',
        'Spring creates a proxy around a bean that has @Transactional methods: a JDK dynamic proxy for interfaces or a CGLIB subclass otherwise. When a caller invokes a method through the proxy, a TransactionInterceptor asks the PlatformTransactionManager to begin or join a transaction, calls the real method, and commits or rolls back depending on the outcome.',
        'Consequences follow directly. Calls from inside the same object (this.method()) bypass the proxy, so annotations on the inner method are ignored. With CGLIB proxies, private and final methods cannot be intercepted; since Spring 6, protected and package-visible methods can be transactional with class-based proxies, but public is still the clear, safe choice. The transaction is bound to the current thread, so work started on another thread or in an async task is not part of it.',
        'Fixes for self-invocation: put @Transactional on the public entry method that is called from outside, move the inner method to a separate bean, or use TransactionTemplate for programmatic control of a specific block.'),
      section('java-transactional-rollback', 'Rollback rules and exceptions',
        'By default Spring rolls back on unchecked exceptions (RuntimeException and Error) and commits on checked exceptions. A service that throws a checked exception such as IOException after writing to the database will commit those writes unless you declare rollbackFor = Exception.class or convert the exception to an unchecked one.',
        'Catching an exception inside a transactional method and not rethrowing it also means commit. A worse variant: an inner REQUIRED method throws, its interceptor marks the shared transaction rollback-only, the outer method catches the exception and returns normally, and the commit fails with UnexpectedRollbackException.',
        'Make failure explicit: let exceptions propagate to the transaction boundary, use domain-specific runtime exceptions, and map them to HTTP responses in a @ControllerAdvice outside the transaction.'),
      section('java-transactional-propagation', 'Propagation, read-only and transaction length',
        'REQUIRED (the default) joins an existing transaction or starts one. REQUIRES_NEW suspends the current transaction and starts an independent one, which is useful for audit logs that must be saved even if the main work rolls back, but it uses a second database connection at the same time. NESTED uses savepoints within the same connection where the driver supports it.',
        'readOnly = true is a hint: Hibernate can skip dirty checking and flushes, and some drivers or routing data sources send read-only transactions to replicas. It does not by itself prevent writes in every database.',
        'Keep transactions short. A @Transactional method holds a database connection until commit, so remote HTTP calls, message publishing that waits for acknowledgements, or file processing inside it can exhaust the connection pool. Do remote work before or after, and use the outbox pattern when an event must be published reliably after commit.')
    ],
    steps: ['Caller invokes bookingService.bookAll() through the proxy', 'TransactionInterceptor: begin transaction (REQUIRED)', 'Real method runs; this.bookOne() bypasses the proxy', 'Runtime exception: mark rollback; checked exception: commit by default', 'Interceptor commits or rolls back', 'Connection returns to the pool'],
    code: javaCode['java-transactional'],
    mistakes: [
      'Putting @Transactional on a private method or calling it via this.',
      'Expecting checked exceptions to roll back by default.',
      'Catching exceptions inside the transaction and continuing as if nothing happened.',
      'Calling remote services inside long transactions.',
      'Using REQUIRES_NEW freely and running out of connections.'
    ],
    failures: [
      'A bulk import calls this.saveRow() annotated with @Transactional(REQUIRES_NEW); nothing is per-row, and one bad row rolls back thousands.',
      'An IOException after inserting an order commits a half-finished order because rollbackFor was not set.',
      'Outer code catches an inner failure and returns 200, but the commit throws UnexpectedRollbackException, and the client sees a 500 after already showing success.'
    ],
    tradeoffs: [
      ['Declarative @Transactional', 'Most service methods with clear boundaries.', 'Fine-grained control inside loops or partial commits.', 'TransactionTemplate for specific blocks.'],
      ['REQUIRES_NEW', 'Audit or outbox records that must survive a rollback.', 'Hot paths under connection pressure.', 'Write the audit record after the main transaction, or use events after commit.'],
      ['readOnly = true', 'Query-only service methods; skips dirty checking.', 'Methods that write, even occasionally.', 'Separate read and write services or methods.']
    ],
    questions: [
      ['How does @Transactional work in Spring?', 'Spring wraps the bean in a proxy whose interceptor begins, commits or rolls back a transaction around the method call.', 'The proxy intercepts calls from outside the bean and asks the transaction manager to start or join a transaction. The real method runs on the same thread with a bound connection. On normal return the interceptor commits, and on a runtime exception it rolls back.', 'Do not say the annotation itself opens a database transaction inside the method body.',
        ['What kinds of proxy does Spring use?', 'JDK dynamic proxies for interfaces and CGLIB subclasses for classes.'],
        ['Which component actually talks to the database?', 'The PlatformTransactionManager, for example JpaTransactionManager or DataSourceTransactionManager.']],
      ['Why does @Transactional not work on a method called from the same class?', 'The call does not go through the proxy, so no interceptor runs.', 'Inside the bean, this.inner() calls the target object directly and skips the proxy that applies the advice. So the annotation on inner is ignored and it runs in whatever transaction the outer call has, or none. I fix it by moving the method to another bean, annotating the entry method, or using TransactionTemplate.', 'Do not fix it by making the method public only; the call still bypasses the proxy.',
        ['Can you inject the bean into itself to fix it?', 'It works with lazy self-injection but is a code smell; a separate bean is clearer.'],
        ['Does AspectJ weaving change this?', 'Yes, compile-time or load-time weaving applies advice to self-calls too, at the cost of build complexity.']],
      ['Which exceptions trigger a rollback by default?', 'Unchecked exceptions and errors roll back; checked exceptions commit.', 'Spring follows the EJB convention: RuntimeException and Error mark the transaction for rollback, while checked exceptions are treated as business outcomes and commit. I set rollbackFor = Exception.class when a checked exception should undo the work. Or I wrap it in a runtime exception at the boundary.', 'Do not assume every exception rolls back.',
        ['How do you prevent rollback for a specific runtime exception?', 'noRollbackFor on the annotation.'],
        ['What happens if you catch the exception inside the method?', 'The interceptor never sees it, so the transaction commits.']],
      ['What is UnexpectedRollbackException?', 'The commit failed because an inner participant marked the shared transaction rollback-only.', 'An inner REQUIRED method threw a runtime exception, and its interceptor marked the shared transaction rollback-only. The outer method caught the exception and returned normally, so the commit attempt finds the rollback flag and throws. Either let the exception propagate, or use REQUIRES_NEW or NESTED for the inner work if partial failure is acceptable.', 'Do not swallow exceptions from inner transactional calls.',
        ['How does NESTED differ from REQUIRES_NEW?', 'NESTED uses a savepoint in the same transaction and connection; REQUIRES_NEW uses a separate transaction and connection.'],
        ['How do you make the failure visible to the client?', 'Propagate a domain exception and map it in @ControllerAdvice.']],
      ['When would you use REQUIRES_NEW, and what does it cost?', 'For work that must commit independently, such as an audit record, at the cost of a second connection.', 'REQUIRES_NEW suspends the current transaction and starts a new one, so its commit survives an outer rollback. It holds a second connection while the outer transaction is suspended, which can deadlock the pool under load if many requests do it. I use it sparingly and prefer after-commit events for side effects.', 'Do not use REQUIRES_NEW in a loop over thousands of rows without thinking about connections.',
        ['How can REQUIRES_NEW exhaust the pool?', 'Each request holds one connection and waits for a second; with a small pool all requests wait on each other.'],
        ['What is @TransactionalEventListener?', 'A listener that runs at a transaction phase such as AFTER_COMMIT.']],
      ['What does readOnly = true do?', 'It hints that the transaction will not write, letting Hibernate skip flushes and dirty checking.', 'With JPA, the session can be set to manual flush, so no dirty checking work is done at commit. Some routing setups send read-only transactions to replicas, and some drivers optimise them. It is not a security guarantee against writes in every database.', 'Do not rely on readOnly to block writes.',
        ['Where is readOnly most useful?', 'Large read-only queries that load many entities.'],
        ['Can you put readOnly on the class and override per method?', 'Yes, a method-level annotation overrides the class-level one.']],
      ['Why should transactions be short, and how do you design around remote calls?', 'A transaction holds a connection and locks; remote calls inside it block both.', 'While the method runs, its connection is unavailable to others and any row locks are held. A slow payment call inside the transaction can exhaust the pool and block other writers. I do remote calls before or after the transaction, and use an outbox table so events are published reliably after commit.', 'Do not wrap a whole request flow in one @Transactional controller method.',
        ['What is the outbox pattern?', 'Writing the event to a table in the same transaction, then publishing it asynchronously.'],
        ['How do you detect long transactions?', 'Pool metrics, database views of open transactions, and tracing spans.']],
      ['Scenario: a bulk import marks saveRow() as REQUIRES_NEW and calls it in a loop with this.saveRow(). One bad row rolls back everything. Why?', 'Self-invocation bypasses the proxy, so REQUIRES_NEW never applies and all rows share one transaction.', 'Because the loop calls this.saveRow(), the proxy is skipped and every row runs in the outer transaction. The first failure rolls back the whole batch. I move saveRow to a separate bean or use TransactionTemplate per chunk, and commit in chunks rather than per row for speed.', 'Do not add more annotations to the same class expecting a different result.',
        ['Why commit in chunks instead of per row?', 'Per-row transactions are slow; chunks balance speed and failure isolation.'],
        ['How do you report the failed rows?', 'Collect failures with row numbers and reasons in a separate result table or file.']],
      ['Scenario: placeOrder() writes the order, then calls a method that throws IOException, and the order stays in the database. Fix it.', 'Checked exceptions commit by default; add rollbackFor or convert to a runtime exception.', 'The IOException is checked, so the interceptor commits the partial order. I would add rollbackFor = Exception.class on that method, or wrap the IOException in a domain runtime exception. I would also question whether the I/O belongs inside the transaction at all.', 'Do not catch and ignore the IOException.',
        ['How do you test that rollback happens?', 'An integration test that forces the failure and asserts no order row exists.'],
        ['Should file writing be inside the transaction?', 'Usually no; do it after commit or make it idempotent.']],
      ['Scenario: a @Transactional method starts work with CompletableFuture.supplyAsync, and the async part does not see uncommitted data or roll back with the parent. Why?', 'Transactions are bound to the calling thread; work on another thread runs outside it.', 'Spring stores the transaction and connection in thread-local state, so the async task has no transaction or a separate one. It cannot see uncommitted rows and is not rolled back with the parent. I would run async work after commit, for example from an AFTER_COMMIT event, with its own transaction.', 'Do not share entities or connections across threads.',
        ['Does this change with virtual threads?', 'No, each virtual thread has its own thread-local state too.'],
        ['How do you pass data to the async task safely?', 'Pass ids or immutable DTOs and reload in a new transaction.']]
    ],
    revision: [
      '@Transactional works through a proxy; self-invocation bypasses it.',
      'Use public entry methods or move inner methods to another bean.',
      'Runtime exceptions roll back; checked exceptions commit unless rollbackFor.',
      'Swallowed inner failures cause UnexpectedRollbackException.',
      'REQUIRES_NEW uses a second connection; use sparingly.',
      'Keep transactions short; no remote calls inside; outbox for events.'
    ],
    docs: [spring, springProxy, source('Spring Framework reference · Transaction propagation', 'https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/tx-propagation.html')]
  }),

  'java-nplus1': makePage('java-nplus1', {
    title: 'N+1 queries in JPA and Hibernate',
    why: 'The N+1 problem is the most common performance bug in Spring Data JPA applications and a favourite interview question, because it tests ORM understanding, SQL awareness and debugging. A candidate who can explain why it happens, how to detect it and the trade-offs between join fetch, entity graphs, batch fetching and DTO projections shows real production experience.',
    visual: 'Picture a waiter taking a table’s order one person at a time, walking to the kitchen after each person. Fifty people means fifty trips. A join fetch is taking the whole table’s order in one trip.',
    sections: [
      section('java-nplus1-cause', 'Why N+1 happens',
        'JPA associations such as @OneToMany are lazy by default, and @ManyToOne is eager by default but still often loaded with separate queries. Loading 50 shows with findAll() is one query; touching show.getSeats() for each show triggers one query per show, giving 1 + 50 queries. Each query is fast alone, but together they add latency, database load and connection time.',
        'It often hides in serialization: a controller returns entities, Jackson walks every association, and each lazy collection fires a query, or throws LazyInitializationException when open-in-view is disabled. It also appears in toString, equals and logging.',
        'Eager fetching is not the fix. Making associations EAGER loads them everywhere, even where not needed, and for collections often still uses separate selects or produces huge joins. Fetch strategy should be decided per use case, at query time.'),
      section('java-nplus1-detect', 'Detecting N+1',
        'Turn on SQL logging in development (spring.jpa.show-sql or the org.hibernate.SQL logger) and look for repeated identical statements with different ids. Hibernate statistics (hibernate.generate_statistics) report query counts per session, and a datasource proxy can count statements in tests.',
        'Make it a test: in a repository or service integration test with Testcontainers, assert that loading a page of shows with seats executes at most a fixed number of statements. This catches regressions when someone adds a new field to a DTO mapping.',
        'In production, APM traces show a single request span with dozens of near-identical database child spans, which is the signature of N+1.'),
      section('java-nplus1-fix', 'Fixes and their trade-offs',
        'JOIN FETCH in JPQL (select s from Show s join fetch s.seats where ...) loads parents and children in one query. It is precise, but join-fetching collections duplicates parent rows (Hibernate 6 deduplicates automatically) and cannot be combined safely with pagination on the parent; Hibernate warns and paginates in memory. Fetching two collections at once can cause a MultipleBagFetchException or a Cartesian product.',
        '@EntityGraph on a Spring Data repository method declares which associations to load for that query without writing JPQL. Batch fetching (@BatchSize or hibernate.default_batch_fetch_size) keeps lazy loading but loads children for many parents at once with IN (...), turning 1 + N into 1 + N / batch size, which works well with pagination.',
        'DTO projections often beat entity graphs for read endpoints: select new com.example.SeatView(s.id, s.seatNo, sh.title) or interface projections fetch exactly the columns needed in one query, with no dirty checking or lazy loading at all. Use entities for write use cases and projections for read-heavy lists.')
    ],
    steps: ['findAll(): 1 query loads 50 shows', 'Loop calls show.getSeats()', 'Each lazy collection fires its own SELECT: 50 more', 'Total 51 queries for one request', 'Fix: join fetch or entity graph: 1 query', 'Or batch fetch size 25: 1 + 2 queries'],
    code: javaCode['java-nplus1'],
    mistakes: [
      'Switching associations to EAGER to "fix" N+1.',
      'Returning entities directly from controllers so Jackson triggers lazy loads.',
      'Join-fetching a collection together with pagination on the parent.',
      'Fetching two bag collections in one query.',
      'Not having any test that counts queries.'
    ],
    failures: [
      'A list endpoint is fast with 10 rows in staging and takes 4 seconds in production with 500 rows because of 1 + 500 queries.',
      'A join fetch with pagination makes Hibernate load all rows into memory and paginate there, causing high memory usage.',
      'Making a collection EAGER to fix one screen slows down every other query that loads that entity.'
    ],
    tradeoffs: [
      ['JOIN FETCH / @EntityGraph', 'Loading one parent or a small list with its children in one query.', 'Paginating parents with collection fetches, or fetching several collections.', 'Batch fetching or a two-step query: page ids first, then fetch by ids.'],
      ['Batch fetching (@BatchSize)', 'Paginated lists with lazy collections; minimal code change.', 'When you need a single query for latency.', 'Join fetch for small result sets.'],
      ['DTO projection', 'Read-only list endpoints needing a few columns.', 'Write use cases that need managed entities.', 'Entity graphs when entity behaviour is needed.']
    ],
    questions: [
      ['What is the N+1 query problem?', 'One query loads N parents, then one extra query per parent loads its association.', 'With lazy associations, loading 50 shows is one query and touching each show’s seats fires 50 more. Each query is fast, but together they add latency and database load. It grows with data size, so it often passes in testing and fails in production.', 'Do not say N+1 is only a Hibernate bug; it is a usage pattern.',
        ['Why does it pass in testing?', 'Test data is small, so 1 + 5 queries look fine while production has 1 + 500.'],
        ['Can it happen with @ManyToOne?', 'Yes, eager ManyToOne relations are often loaded with separate selects per row.']],
      ['How do you detect N+1 queries?', 'SQL logging, Hibernate statistics, query-count assertions in tests and APM traces.', 'In development I enable SQL logging and look for repeated statements with different ids. In tests I count statements with Hibernate statistics or a datasource proxy and assert a limit. In production, traces show one request with many near-identical database spans.', 'Do not rely on response time alone to find it.',
        ['Which logger shows SQL in Hibernate?', 'org.hibernate.SQL, with bind parameters on org.hibernate.orm.jdbc.bind in Hibernate 6.'],
        ['What tool counts queries in tests?', 'Hibernate statistics or a datasource-proxy library.']],
      ['How does JOIN FETCH fix N+1, and what are its limits?', 'It loads parents and children in one SQL join, but it does not combine well with pagination or multiple collections.', 'JOIN FETCH tells Hibernate to initialise the association from the same query. Fetching a collection multiplies parent rows, and with setFirstResult/setMaxResults Hibernate paginates in memory with a warning. Fetching two bag collections at once fails or creates a Cartesian product.', 'Do not combine collection join fetch with database pagination blindly.',
        ['How do you paginate with fetched collections?', 'Page parent ids first, then load those parents with join fetch by id.'],
        ['What is a MultipleBagFetchException?', 'Hibernate refusing to fetch two List collections in one query because of the Cartesian product.']],
      ['What is an entity graph?', 'A declaration of which associations to load for a query, used with @EntityGraph in Spring Data.', 'I annotate a repository method with @EntityGraph(attributePaths = "seats") so that query loads seats eagerly while the mapping stays lazy. It keeps fetch decisions per use case without JPQL. Under the hood it usually becomes a join, so the same pagination caveats apply.', 'Do not define one global eager graph for every query.',
        ['What is the difference between fetch and load graphs?', 'A fetch graph treats unlisted attributes as lazy; a load graph keeps their mapped fetch types.'],
        ['Can you use entity graphs with derived queries?', 'Yes, @EntityGraph works on derived query methods such as findByStatus.']],
      ['What is batch fetching?', 'Loading lazy associations for many parents at once with IN, reducing 1 + N to about 1 + N divided by the batch size.', 'With @BatchSize(size = 25) or hibernate.default_batch_fetch_size, touching the first lazy collection loads collections for up to 25 parents in one query. It keeps lazy loading and works with pagination. It is a safe global default in many projects.', 'Do not set a huge batch size; very long IN lists hurt the planner and hit parameter limits.',
        ['Why does batch fetching work well with pagination?', 'The parent query stays a simple paginated query; children load in a few IN queries.'],
        ['Where do you configure it globally?', 'spring.jpa.properties.hibernate.default_batch_fetch_size. Setting it, for example to 50, makes Hibernate load lazy collections and proxies in batches with IN queries instead of one query per row.']],
      ['When should you use DTO projections instead of entities?', 'For read-only endpoints that need specific columns, because one tailored query avoids lazy loading and dirty checking.', 'A constructor expression or interface projection selects only the needed columns, including joined ones, in a single query. There is no persistence context overhead and no risk of lazy loading during serialization. I keep entities for write use cases where behaviour and change tracking matter.', 'Do not return entities from REST controllers by default.',
        ['What is a constructor expression?', 'select new com.example.SeatView(s.id, s.seatNo) from Seat s in JPQL.'],
        ['Can records be projections?', 'Yes, Java records work well as DTO projection types.']],
      ['Why is changing associations to EAGER a bad fix?', 'It loads data everywhere, even where not needed, and often still issues separate queries.', 'EAGER is a global mapping decision, so every query that loads the entity pays for the association. For collections Hibernate may still use extra selects, and several eager collections can create huge joins. Fetch plans should be chosen per use case with join fetch, entity graphs or projections.', 'Do not mark collections EAGER to fix one screen.',
        ['Is @ManyToOne EAGER by default?', 'Yes in JPA; many teams set it to LAZY explicitly.'],
        ['How do you find which queries load an entity?', 'Search repository methods and enable SQL logging while exercising the main use cases.']],
      ['Scenario: GET /shows returns 20 shows with seats and takes 2 seconds; logs show 21 queries. Fix it.', 'It is N+1 on seats; use an entity graph or a DTO projection, and add a query-count test.', 'Each show’s seats load separately during serialization. For this read endpoint I would write a projection query returning show and seat fields in one query, or use @EntityGraph on the repository method. Then I add a test asserting the request runs at most two queries.', 'Do not cache the whole response before fixing the query pattern.',
        ['What if the endpoint is paginated?', 'Page the show ids first, then fetch seats for those ids, or use batch fetching.'],
        ['Why add a test?', 'So a future mapping change cannot silently reintroduce N+1.']],
      ['Scenario: after disabling open-in-view, a controller throws LazyInitializationException. What do you do?', 'Fetch what the response needs in the service layer, inside the transaction, or map to DTOs there.', 'The exception shows the controller touched a lazy association after the transaction ended. I add a join fetch, entity graph or projection in the service method so the data is loaded inside the transaction. The controller then receives a DTO, not an entity.', 'Do not turn open-in-view back on or make the association EAGER.',
        ['Why is open-in-view risky?', 'It keeps a persistence context open during rendering, hiding N+1 queries and holding resources longer.'],
        ['What is Hibernate.initialize?', 'A call that forces a lazy association to load while the session is open.']],
      ['Scenario: a nightly job loads 100,000 bookings with their seats and runs out of memory. How do you redesign it?', 'Process in pages with batch fetching or projections, and clear the persistence context between chunks.', 'Loading everything at once keeps every entity in the persistence context. I would page by id with keyset pagination, fetch with a projection or batch fetching, process a chunk of a few hundred, then clear the EntityManager. Or I would use a JDBC streaming query for pure reads.', 'Do not raise the heap size as the main fix.',
        ['Why clear the EntityManager?', 'Managed entities stay in memory and are dirty-checked until the context is cleared.'],
        ['When is plain JDBC better here?', 'For large read-only exports where entity behaviour is not needed.']]
    ],
    revision: [
      'N+1: one query for parents, then one per parent for a lazy association.',
      'Detect with SQL logging, statistics, query-count tests and traces.',
      'JOIN FETCH or @EntityGraph: one query, but careful with pagination and multiple collections.',
      'Batch fetching: 1 + N / batch size, works with pagination.',
      'DTO projections for read endpoints; entities for writes.',
      'Never fix N+1 by switching to EAGER.'
    ],
    docs: [hibernateFetch, springDataJpa, source('Spring Data JPA reference · Projections', 'https://docs.spring.io/spring-data/jpa/reference/repositories/projections.html')]
  })
};
