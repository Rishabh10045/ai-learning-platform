// Roadmap for the Index page. Days point at the existing 56-session plan.
// coming is true exactly when days is empty. It is not the on-screen "Coming" pill.
// The pill is "Coming" only when no topic page has been written. Depth on a row with no page is the interview bar.
// Studied and Revised come from saved day progress via topicProgressStatus. A fourth argument, hasPage, opts into the pill rule. Omitting it keeps the old result.

export const topicIndexV2 = {
  version: 1,
  subjects: [
    {
      id: "lld", title: "LLD",
      blurb: "Low-level design, patterns, and machine coding.",
      topics: [
        {
          id: "lld-oop", title: "OOP", depth: "Mid",
          days: [1], coming: false,
          summary: "Day 1 models a seat as an object with a private owner and one booking operation.",
          subtopics: [
            {
              id: "lld-oop-encapsulation", title: "Encapsulation and ownership", depth: "Mid",
              days: [1], coming: false,
              summary: "Callers read state and change it only through book().",
              subtopics: []
            },
            {
              id: "lld-oop-inheritance", title: "Inheritance", depth: "Senior",
              days: [], coming: true,
              summary: "A child type may be used as the parent only when it keeps every parent promise. Day 1 does not use extends.",
              subtopics: []
            },
            {
              id: "lld-oop-polymorphism", title: "Polymorphism", depth: "Senior",
              days: [], coming: true,
              summary: "One call, book(), can run a Seat or a VipSeat. The variable type does not pick the body.",
              subtopics: []
            },
            {
              id: "lld-oop-abstraction", title: "Abstraction", depth: "Senior",
              days: [], coming: true,
              summary: "Bookable hides how a seat stores its owner. Callers see book(), not the field.",
              subtopics: []
            },
          ]
        },
        {
          id: "lld-solid", title: "SOLID", depth: "Mid",
          days: [8], coming: false,
          summary: "Day 8 asks you to pick one SOLID rule and cover the booking contract with tests. It is not one lab per principle.",
          subtopics: [
            {
              id: "lld-srp", title: "Single Responsibility", depth: "Mid",
              days: [8], coming: false,
              summary: "Seat guards the invariant. BookingService coordinates the use case.",
              subtopics: []
            },
            {
              id: "lld-ocp", title: "Open/Closed", depth: "Mid",
              days: [8], coming: false,
              summary: "New behaviour should arrive as a new type. Day 8 names the rule. The pattern pages are where an extension point is actually coded.",
              subtopics: []
            },
            {
              id: "lld-lsp", title: "Liskov Substitution", depth: "Mid",
              days: [8], coming: false,
              summary: "A subtype must keep the parent contract, including a blank user being rejected. Day 8 names the rule.",
              subtopics: []
            },
            {
              id: "lld-isp", title: "Interface Segregation", depth: "Mid",
              days: [8], coming: false,
              summary: "A caller should not depend on methods it does not use. Day 8 names the rule.",
              subtopics: []
            },
            {
              id: "lld-dip", title: "Dependency Inversion", depth: "Mid",
              days: [8], coming: false,
              summary: "Depend on a notifier interface, not on a mail class. Day 9 constructor injection is the later concrete form.",
              subtopics: []
            },
          ]
        },
        {
          id: "lld-uml", title: "UML", depth: "Mid",
          days: [8], coming: false,
          summary: "Day 8 asks for a class picture of Seat and BookingService and a short sequence.",
          subtopics: [
            {
              id: "lld-uml-class", title: "Class diagrams", depth: "Mid",
              days: [8], coming: false,
              summary: "Boxes, fields, and who calls whom.",
              subtopics: []
            },
            {
              id: "lld-uml-sequence", title: "Sequence diagrams", depth: "Mid",
              days: [8], coming: false,
              summary: "One booking attempt, including the rejected second user.",
              subtopics: []
            },
          ]
        },
        {
          id: "lld-creational", title: "Creational patterns", depth: "Senior",
          days: [], coming: true,
          summary: "How an object is created: one shared instance, a method that picks the class, a step-by-step builder, or a copy. None of these is a 56-day lesson.",
          subtopics: [
            {
              id: "lld-singleton", title: "Singleton", depth: "Senior",
              days: [], coming: true,
              summary: "One instance per class loader, created eagerly, in a holder class, as an enum, or with volatile double-checked locking.",
              subtopics: []
            },
            {
              id: "lld-factory", title: "Factory", depth: "Senior",
              days: [], coming: true,
              summary: "A simple factory switches on a string. A factory method lets a subclass choose. Abstract Factory is only a comparison, not its own row.",
              subtopics: []
            },
            {
              id: "lld-builder", title: "Builder", depth: "Senior",
              days: [], coming: true,
              summary: "Build a booking request one field at a time and reject a bad one in build(). A record is enough when every field is required and small.",
              subtopics: []
            },
            {
              id: "lld-prototype", title: "Prototype", depth: "Senior",
              days: [], coming: true,
              summary: "Copy a seat layout. A shallow copy shares the list. A deep copy does not. Object.clone is not used.",
              subtopics: []
            },
          ]
        },
        {
          id: "lld-structural", title: "Structural patterns", depth: "Basic",
          days: [8], coming: false,
          summary: "Day 8 names Adapter as a way to hide two notification APIs. The page codes Adapter, Decorator, a GoF proxy, Facade and Composite.",
          subtopics: [
            {
              id: "lld-adapter", title: "Adapter", depth: "Basic",
              days: [8], coming: false,
              summary: "Day 8 only names Adapter. The page wraps EmailApi and SmsApi behind one Notifier.",
              subtopics: []
            },
            {
              id: "lld-decorator", title: "Decorator", depth: "Senior",
              days: [], coming: true,
              summary: "Add logging around a notifier without a new subclass for every combination.",
              subtopics: []
            },
            {
              id: "lld-proxy", title: "Proxy", depth: "Senior",
              days: [], coming: true,
              summary: "A protection proxy can refuse to open a door. Day 47 is Spring's transactional proxy, not this pattern.",
              subtopics: []
            },
            {
              id: "lld-facade", title: "Facade", depth: "Senior",
              days: [], coming: true,
              summary: "One book() method is the front door. It is not a class that owns every seat rule.",
              subtopics: []
            },
            {
              id: "lld-composite", title: "Composite", depth: "Senior",
              days: [], coming: true,
              summary: "A row and a single seat both answer how many are free. Treating them the same is the point and the usual mistake.",
              subtopics: []
            },
          ]
        },
        {
          id: "lld-behavioral", title: "Behavioral patterns", depth: "Basic",
          days: [8], coming: false,
          summary: "Day 8 names Strategy for a hold duration and State for the seat lifecycle. The page codes those, plus Observer, Command, Chain, Template Method and a cursor.",
          subtopics: [
            {
              id: "lld-strategy", title: "Strategy", depth: "Basic",
              days: [8], coming: false,
              summary: "Day 8 names a swappable hold duration. The page's HoldService asks a policy instead of storing the number.",
              subtopics: []
            },
            {
              id: "lld-observer", title: "Observer", depth: "Senior",
              days: [], coming: true,
              summary: "In-process listeners hear that a seat was booked. This is not a message queue.",
              subtopics: []
            },
            {
              id: "lld-command", title: "Command", depth: "Senior",
              days: [], coming: true,
              summary: "A book command remembers the previous owner so undo can put it back.",
              subtopics: []
            },
            {
              id: "lld-state", title: "State", depth: "Basic",
              days: [8], coming: false,
              summary: "Day 8 names the seat lifecycle. Empty, held and booked decide which call is legal.",
              subtopics: []
            },
            {
              id: "lld-chain", title: "Chain of Responsibility", depth: "Senior",
              days: [], coming: true,
              summary: "Checks run in order and the first failure stops the rest.",
              subtopics: []
            },
            {
              id: "lld-template", title: "Template Method", depth: "Senior",
              days: [], coming: true,
              summary: "The report always prints a header and then a body. The subclass fills the two parts and cannot reorder them.",
              subtopics: []
            },
            {
              id: "lld-iterator", title: "Iterator", depth: "Senior",
              days: [], coming: true,
              summary: "A cursor with hasNext and next. Day 6 Streams are not this pattern.",
              subtopics: []
            },
          ]
        },
        {
          id: "lld-parking", title: "Parking Lot", depth: "Senior",
          days: [], coming: true,
          summary: "A spot accepts a vehicle only when the size allows it. There is no parking-lot session in the 56 days.",
          subtopics: []
        },
        {
          id: "lld-elevator", title: "Elevator", depth: "Senior",
          days: [], coming: true,
          summary: "One car finishes the current direction, then reverses. There is no elevator session in the 56 days.",
          subtopics: []
        },
        {
          id: "lld-vending", title: "Vending Machine", depth: "Senior",
          days: [], coming: true,
          summary: "Insert coins, then select. Short credit is kept. An empty slot refunds. There is no vending session in the 56 days.",
          subtopics: []
        },
        {
          id: "lld-lru", title: "LRU Cache", depth: "Senior",
          days: [29], coming: false,
          summary: "Day 29 already has LruCache.java, a map plus a doubly linked list. This page is that design and the follow-ups, in a separate file.",
          subtopics: []
        },
        {
          id: "lld-splitwise", title: "Splitwise", depth: "Senior",
          days: [], coming: true,
          summary: "Equal, exact and percent splits, then the payments that settle the nets. ExpenseSplit.java is not this ledger and it is not a scheduled lesson.",
          subtopics: []
        },
        {
          id: "lld-bookmyshow", title: "BookMyShow", depth: "Senior",
          days: [], coming: true,
          summary: "One show, with hold, confirm, expire and a payment interface. Days 1, 19 and 44 are a single-seat lab, not this design, and this is not the HLD.",
          subtopics: []
        },
        {
          id: "lld-rate-limiter", title: "Rate Limiter", depth: "Mid",
          days: [42], coming: false,
          summary: "Fixed window, sliding window and token bucket as classes. Day 42 is a DSA sliding-window queue, not this design, and this is not the distributed HLD.",
          subtopics: []
        },
        {
          id: "lld-chess", title: "Chess", depth: "Senior",
          days: [], coming: true,
          summary: "King, rook and pawn moves on an otherwise empty board. Illegal moves do not change the board. There is no chess session in the 56 days.",
          subtopics: []
        },
        {
          id: "lld-snake", title: "Snake and Ladder", depth: "Senior",
          days: [], coming: true,
          summary: "Players share a board of 10 cells and an injected dice. A ladder goes up, a snake goes down, and a roll past the last cell stays put. There is no session in the 56 days.",
          subtopics: []
        },
        {
          id: "lld-library", title: "Library Management", depth: "Senior",
          days: [], coming: true,
          summary: "One copy is borrowed by one member, and a late return has a fine in days. There is no library session in the 56 days.",
          subtopics: []
        },
        {
          id: "lld-logger", title: "Logger", depth: "Senior",
          days: [], coming: true,
          summary: "A level gate drops DEBUG, then INFO and ERROR go through a memory appender and a console appender.",
          subtopics: []
        },
        {
          id: "lld-notification", title: "Notification system", depth: "Senior",
          days: [], coming: true,
          summary: "Email, SMS and push share one channel interface, with one retry. Day 8 only said the seat should not know how mail is sent.",
          subtopics: []
        },
      ]
    },
    {
      id: "hld", title: "HLD (System Design)",
      blurb: "System design on the booking lab, plus the classic cases that are still missing.",
      topics: [
        {
          id: "hld-requirements", title: "Requirements and estimation", depth: "Mid",
          days: [18], coming: false,
          summary: "Day 18 writes functional requirements and one traffic estimate for the booking lab.",
          subtopics: [
            {
              id: "hld-functional", title: "Functional and non-functional requirements", depth: "Mid",
              days: [18], coming: false,
              summary: "",
              subtopics: []
            },
            {
              id: "hld-estimation", title: "Capacity estimation", depth: "Mid",
              days: [18], coming: false,
              summary: "One product, one worked estimate. No second system.",
              subtopics: []
            },
          ]
        },
        {
          id: "hld-scaling", title: "Scaling", depth: "Mid",
          days: [17], coming: false,
          summary: "Day 17 runs two application processes against one database and shows a JVM lock cannot cross that boundary.",
          subtopics: [
            {
              id: "hld-horizontal", title: "More than one instance", depth: "Mid",
              days: [17], coming: false,
              summary: "",
              subtopics: []
            },
            {
              id: "hld-vertical", title: "Vertical versus horizontal scaling", depth: "Senior",
              days: [], coming: true,
              summary: "Not a separate lesson.",
              subtopics: []
            },
          ]
        },
        {
          id: "hld-load-balancing", title: "Load balancing", depth: "Mid",
          days: [24], coming: false,
          summary: "Day 24 sends a bounded mix of traffic and reads error rate and latency. There is no balancer configuration.",
          subtopics: [
            {
              id: "hld-l4-l7", title: "L4 versus L7", depth: "Senior",
              days: [], coming: true,
              summary: "Not taught. Day 24 does not choose a layer.",
              subtopics: []
            },
          ]
        },
        {
          id: "hld-caching", title: "Caching", depth: "Mid",
          days: [22], coming: false,
          summary: "Day 22 is cache-aside for seat reads, with a TTL and an invalidate-after-commit rule.",
          subtopics: [
            {
              id: "hld-redis", title: "Redis", depth: "Mid",
              days: [22], coming: false,
              summary: "Eviction is read from the Redis docs. The lab can be in-process.",
              subtopics: []
            },
            {
              id: "hld-cdn", title: "CDN", depth: "Senior",
              days: [], coming: true,
              summary: "Not a lesson.",
              subtopics: []
            },
            {
              id: "hld-http-cache", title: "HTTP caching headers", depth: "Senior",
              days: [], coming: true,
              summary: "Cache-Control is not a lesson.",
              subtopics: []
            },
            {
              id: "hld-stampede", title: "Cache stampede", depth: "Senior",
              days: [], coming: true,
              summary: "Named in later notes, not practiced.",
              subtopics: []
            },
            {
              id: "hld-ttl", title: "TTL and invalidation", depth: "Mid",
              days: [22], coming: false,
              summary: "",
              subtopics: []
            },
          ]
        },
        {
          id: "hld-databases", title: "Databases", depth: "Mid",
          days: [12, 21], coming: false,
          summary: "Days 12–16 are SQL for the booking schema. Day 21 is indexes, replicas, and partitions.",
          subtopics: [
            {
              id: "hld-sql-nosql", title: "SQL versus NoSQL", depth: "Senior",
              days: [], coming: true,
              summary: "SQL is taught. A NoSQL trade-off lesson is not.",
              subtopics: []
            },
            {
              id: "hld-indexes", title: "Indexes and EXPLAIN", depth: "Mid",
              days: [21], coming: false,
              summary: "",
              subtopics: []
            },
            {
              id: "hld-replication", title: "Replication", depth: "Mid",
              days: [21], coming: false,
              summary: "Includes what a lagging replica must not answer.",
              subtopics: []
            },
            {
              id: "hld-sharding", title: "Sharding", depth: "Mid",
              days: [21], coming: false,
              summary: "Named with partitions. No shard-key lab.",
              subtopics: []
            },
            {
              id: "hld-consistent-hashing", title: "Consistent hashing", depth: "Mid",
              days: [21], coming: false,
              summary: "The day 21 DSA lane is a hash ring.",
              subtopics: []
            },
          ]
        },
        {
          id: "hld-cap", title: "CAP", depth: "Mid",
          days: [25], coming: false,
          summary: "Day 25 is consistency during a partition of the booking path, not a survey of every theorem.",
          subtopics: []
        },
        {
          id: "hld-pacelc", title: "PACELC", depth: "Senior",
          days: [], coming: true,
          summary: "A few mentions in later notes. Not a lesson.",
          subtopics: []
        },
        {
          id: "hld-consistency", title: "Consistency models", depth: "Mid",
          days: [25], coming: false,
          summary: "What may be stale, and which write must fail closed.",
          subtopics: []
        },
        {
          id: "hld-queues", title: "Queues and Kafka", depth: "Mid",
          days: [23], coming: false,
          summary: "Day 23 models a booking event, a consumer group, and a duplicate delivery.",
          subtopics: [
            {
              id: "hld-kafka-order", title: "Partitions, keys and ordering", depth: "Mid",
              days: [23], coming: false,
              summary: "",
              subtopics: []
            },
            {
              id: "hld-exactly-once", title: "Exactly-once", depth: "Basic",
              days: [23], coming: false,
              summary: "Taught as a limit, not as a configuration you turn on.",
              subtopics: []
            },
            {
              id: "hld-dlq", title: "Dead-letter queue", depth: "Senior",
              days: [], coming: true,
              summary: "Not a lesson.",
              subtopics: []
            },
          ]
        },
        {
          id: "hld-rate-limiting", title: "Rate limiting", depth: "Mid",
          days: [42], coming: false,
          summary: "Same sliding-window lane as the LLD row. Not a multi-node limiter design.",
          subtopics: []
        },
        {
          id: "hld-idempotency", title: "Idempotency", depth: "Mid",
          days: [20], coming: false,
          summary: "Day 20 stores an idempotency key with the booking result and checks a repeated payload.",
          subtopics: []
        },
        {
          id: "hld-saga", title: "Saga and outbox", depth: "Senior",
          days: [50], coming: false,
          summary: "Day 50 writes the booking and the outbox row together, then compensates a failed downstream step.",
          subtopics: [
            {
              id: "hld-outbox", title: "Transactional outbox", depth: "Senior",
              days: [50], coming: false,
              summary: "",
              subtopics: []
            },
            {
              id: "hld-saga-comp", title: "Saga compensation", depth: "Senior",
              days: [50], coming: false,
              summary: "",
              subtopics: []
            },
          ]
        },
        {
          id: "hld-microservices", title: "Microservices", depth: "Mid",
          days: [17, 49, 50], coming: false,
          summary: "Two processes, a gateway boundary, and a saga. Not a service-mesh lesson.",
          subtopics: [
            {
              id: "hld-boundaries", title: "Service boundaries", depth: "Mid",
              days: [17], coming: false,
              summary: "",
              subtopics: []
            },
            {
              id: "hld-2pc", title: "Distributed transactions", depth: "Senior",
              days: [], coming: true,
              summary: "The course uses an outbox and a saga instead of two-phase commit. 2PC is not its own lesson.",
              subtopics: []
            },
          ]
        },
        {
          id: "hld-gateway", title: "API gateway", depth: "Senior",
          days: [49], coming: false,
          summary: "Day 49 draws the gateway and compares REST, gRPC, GraphQL, SSE and WebSockets.",
          subtopics: []
        },
        {
          id: "hld-discovery", title: "Service discovery", depth: "Senior",
          days: [], coming: true,
          summary: "Not in learner-facing lessons.",
          subtopics: []
        },
        {
          id: "hld-observability", title: "Observability", depth: "Mid",
          days: [24, 34, 51], coming: false,
          summary: "Latency on day 24, health and logs on day 34, an SLI and error budget on day 51.",
          subtopics: [
            {
              id: "hld-signals", title: "Logs, metrics and traces", depth: "Mid",
              days: [34], coming: false,
              summary: "Day 34 correlates one request with a log and a response. Tracing is thin.",
              subtopics: []
            },
            {
              id: "hld-slo", title: "SLOs and error budgets", depth: "Senior",
              days: [51], coming: false,
              summary: "",
              subtopics: []
            },
          ]
        },
        {
          id: "hld-url-shortener", title: "URL shortener", depth: "Senior",
          days: [], coming: true,
          summary: "Not designed.",
          subtopics: []
        },
        {
          id: "hld-bookmyshow", title: "BookMyShow", depth: "Senior",
          days: [], coming: true,
          summary: "The seat lab is not this design: catalogues, holds across shows, and payments are missing.",
          subtopics: []
        },
        {
          id: "hld-whatsapp", title: "WhatsApp and chat", depth: "Senior",
          days: [], coming: true,
          summary: "Not designed.",
          subtopics: []
        },
        {
          id: "hld-news-feed", title: "News feed", depth: "Senior",
          days: [], coming: true,
          summary: "Not designed.",
          subtopics: []
        },
        {
          id: "hld-payment", title: "Payment system", depth: "Senior",
          days: [], coming: true,
          summary: "Payments appear inside the day 50 saga notes. There is no payment-system design.",
          subtopics: []
        },
        {
          id: "hld-notification", title: "Notification system", depth: "Senior",
          days: [], coming: true,
          summary: "Not designed. The in-app reminder mail is a study feature, not this case.",
          subtopics: []
        },
        {
          id: "hld-distributed-cache", title: "Distributed cache", depth: "Basic",
          days: [22], coming: false,
          summary: "Day 22 is one cache in front of seat reads. It is not a distributed cache (sharding, replication, stampede).",
          subtopics: []
        },
        {
          id: "hld-autocomplete", title: "Autocomplete", depth: "Senior",
          days: [], coming: true,
          summary: "Day 38's lane is a trie. That is not a search-autocomplete design.",
          subtopics: []
        },
        {
          id: "hld-file-storage", title: "File storage", depth: "Senior",
          days: [], coming: true,
          summary: "Not designed.",
          subtopics: []
        },
        {
          id: "hld-rate-limiter-case", title: "Rate limiter design case", depth: "Senior",
          days: [], coming: true,
          summary: "The day 42 lane is an algorithm. A fleet-wide rate limiter (where the counter lives, what happens at the edge) is not designed.",
          subtopics: []
        },
        {
          id: "hld-ride-sharing", title: "Ride sharing", depth: "Senior",
          days: [], coming: true,
          summary: "Not designed.",
          subtopics: []
        },
      ]
    },
    {
      id: "concurrency", title: "Concurrency + Multithreading",
      blurb: "Threads, the memory model, pools, and virtual threads.",
      topics: [
        {
          id: "con-threads", title: "Threads and lifecycle", depth: "Mid",
          days: [2], coming: false,
          summary: "Day 2 starts two threads on one seat and forces them to interleave.",
          subtopics: []
        },
        {
          id: "con-jmm", title: "Java Memory Model and happens-before", depth: "Mid",
          days: [3], coming: false,
          summary: "Day 3 explains the happens-before edge of one shared monitor. It is not the full JMM cookbook.",
          subtopics: []
        },
        {
          id: "con-volatile", title: "volatile", depth: "Mid",
          days: [3], coming: false,
          summary: "Day 3: volatile publishes the field and still loses the check-then-act race.",
          subtopics: []
        },
        {
          id: "con-synchronized", title: "synchronized", depth: "Mid",
          days: [3], coming: false,
          summary: "Day 3 puts the whole check and update on one monitor.",
          subtopics: []
        },
        {
          id: "con-locks", title: "Locks", depth: "Basic",
          days: [3, 46], coming: false,
          summary: "Day 3 is the intrinsic lock. Day 46 explains why JDK 21 pinning pushes you to ReentrantLock. ReadWriteLock and StampedLock are absent.",
          subtopics: [
            {
              id: "con-intrinsic", title: "Intrinsic locks", depth: "Mid",
              days: [3], coming: false,
              summary: "",
              subtopics: []
            },
            {
              id: "con-reentrant", title: "ReentrantLock", depth: "Basic",
              days: [46], coming: false,
              summary: "Named for pinning. Not a coded lock lab.",
              subtopics: []
            },
            {
              id: "con-rw", title: "ReadWriteLock", depth: "Senior",
              days: [], coming: true,
              summary: "",
              subtopics: []
            },
            {
              id: "con-stamped", title: "StampedLock", depth: "Senior",
              days: [], coming: true,
              summary: "",
              subtopics: []
            },
          ]
        },
        {
          id: "con-cas", title: "Atomics and CAS", depth: "Senior",
          days: [], coming: true,
          summary: "compareAndSet is a stretch remark on day 3, not a lesson.",
          subtopics: []
        },
        {
          id: "con-deadlock", title: "Deadlock", depth: "Mid",
          days: [46], coming: false,
          summary: "The day 46 lane builds a wait-for cycle. Prevention is lock ordering, discussed in the notes.",
          subtopics: []
        },
        {
          id: "con-livelock", title: "Livelock", depth: "Senior",
          days: [], coming: true,
          summary: "Not a lesson.",
          subtopics: []
        },
        {
          id: "con-starvation", title: "Starvation", depth: "Senior",
          days: [], coming: true,
          summary: "Not a lesson.",
          subtopics: []
        },
        {
          id: "con-executors", title: "Executors and thread pools", depth: "Mid",
          days: [7], coming: false,
          summary: "Day 7 submits a fixed set of bookings to an ExecutorService and shuts it down.",
          subtopics: []
        },
        {
          id: "con-cf", title: "CompletableFuture", depth: "Basic",
          days: [37], coming: false,
          summary: "Day 37 uses orTimeout around a model call. There is no composition lesson (thenCompose, exception handling).",
          subtopics: []
        },
        {
          id: "con-virtual", title: "Virtual threads", depth: "Senior",
          days: [46], coming: false,
          summary: "Day 46: virtual threads do not enlarge a JDBC pool. JDK 21 pinning is part of that lesson.",
          subtopics: []
        },
        {
          id: "con-chm", title: "ConcurrentHashMap", depth: "Senior",
          days: [], coming: true,
          summary: "Mentioned in later notes. Not a lesson on bins, trees, or compute().",
          subtopics: []
        },
        {
          id: "con-bq", title: "BlockingQueue", depth: "Senior",
          days: [], coming: true,
          summary: "Not a lesson.",
          subtopics: []
        },
        {
          id: "con-pc", title: "Producer-consumer", depth: "Senior",
          days: [], coming: true,
          summary: "Not a lesson.",
          subtopics: []
        },
        {
          id: "con-latch", title: "CountDownLatch", depth: "Mid",
          days: [2], coming: false,
          summary: "Day 2's race fixture parks both threads after the read with a latch. Oracle's CountDownLatch page is linked.",
          subtopics: []
        },
        {
          id: "con-barrier", title: "CyclicBarrier", depth: "Basic",
          days: [17], coming: false,
          summary: "Later notes use a start gate so many rounds begin together. Not its own lesson.",
          subtopics: []
        },
        {
          id: "con-semaphore", title: "Semaphore", depth: "Basic",
          days: [46], coming: false,
          summary: "Day 46 uses a semaphore as the cap on a scarce resource. Not a permit-handoff lab.",
          subtopics: []
        },
        {
          id: "con-threadlocal", title: "ThreadLocal", depth: "Basic",
          days: [46], coming: false,
          summary: "Day 46 warns that a ThreadLocal cache is per virtual thread. Not a lesson on leaks.",
          subtopics: []
        },
        {
          id: "con-buffer", title: "Bounded buffer", depth: "Senior",
          days: [], coming: true,
          summary: "Not a lesson.",
          subtopics: []
        },
        {
          id: "con-philosophers", title: "Dining philosophers", depth: "Senior",
          days: [], coming: true,
          summary: "Not a lesson.",
          subtopics: []
        },
        {
          id: "con-oddeven", title: "Print odd-even", depth: "Senior",
          days: [], coming: true,
          summary: "Not a lesson.",
          subtopics: []
        },
      ]
    },
    {
      id: "llm", title: "LLM in Java (GenAI)",
      blurb: "Models, retrieval, tools, and a Java port. LangChain4j is not in the course.",
      topics: [
        {
          id: "llm-basics", title: "LLM basics", depth: "Senior",
          days: [35], coming: false,
          summary: "Day 1 separates training from inference. Day 35 is the senior pass: tokens, attention at a glossary level, and model choice.",
          subtopics: [
            {
              id: "llm-train-infer", title: "Training versus inference", depth: "Mid",
              days: [1], coming: false,
              summary: "",
              subtopics: []
            },
          ]
        },
        {
          id: "llm-tokens", title: "Tokens and context window", depth: "Senior",
          days: [35], coming: false,
          summary: "",
          subtopics: []
        },
        {
          id: "llm-temperature", title: "Temperature", depth: "Mid",
          days: [35], coming: false,
          summary: "Lower temperature concentrates the sample. It does not make a fact true. Day 35's notes say this.",
          subtopics: []
        },
        {
          id: "llm-embeddings", title: "Embeddings", depth: "Senior",
          days: [38], coming: false,
          summary: "Day 38 ranks a handful of fixture vectors and explains a bad nearest neighbour.",
          subtopics: []
        },
        {
          id: "llm-vectordb", title: "Vector databases", depth: "Senior",
          days: [], coming: true,
          summary: "Day 38 does not run a vector database, filters, or an index.",
          subtopics: []
        },
        {
          id: "llm-rag", title: "RAG", depth: "Mid",
          days: [39], coming: false,
          summary: "Day 39 retrieves short passages, cites ids, and refuses when nothing supports the claim. 717 words in the main lesson.",
          subtopics: [
            {
              id: "llm-chunking", title: "Chunking", depth: "Senior",
              days: [], coming: true,
              summary: "Not a lesson.",
              subtopics: []
            },
          ]
        },
        {
          id: "llm-prompts", title: "Prompt engineering", depth: "Senior",
          days: [36], coming: false,
          summary: "Day 36: instructions, examples, constraints, and a typed schema.",
          subtopics: []
        },
        {
          id: "llm-tools", title: "Tool calling", depth: "Senior",
          days: [41], coming: false,
          summary: "Day 41 traces one read-only tool call and where the application checks permission.",
          subtopics: []
        },
        {
          id: "llm-agents", title: "Agents", depth: "Senior",
          days: [], coming: true,
          summary: "Day 41 is not an agent loop. There is no planner, memory, or stop condition.",
          subtopics: []
        },
        {
          id: "llm-structured", title: "Structured output", depth: "Senior",
          days: [36], coming: false,
          summary: "A schema-valid answer can still be false. Day 36's lesson says so.",
          subtopics: []
        },
        {
          id: "llm-eval", title: "Evaluation", depth: "Senior",
          days: [40], coming: false,
          summary: "A small sheet of normal, ambiguous, and unanswerable questions. Not an offline/online eval program.",
          subtopics: []
        },
        {
          id: "llm-guardrails", title: "Hallucination and guardrails", depth: "Mid",
          days: [36, 42], coming: false,
          summary: "Cite-or-refuse on day 36 and 39. Day 42 adds a timeout, a size limit, and a document that contains instructions.",
          subtopics: []
        },
        {
          id: "llm-cost", title: "Cost and latency", depth: "Mid",
          days: [42], coming: false,
          summary: "Day 42 connects retries with latency and cost. There is no worked bill.",
          subtopics: []
        },
        {
          id: "llm-spring-ai", title: "Spring AI", depth: "Senior",
          days: [37], coming: false,
          summary: "A ChatClient-shaped port, a fake adapter, timeout, and invalid output. A live model is optional.",
          subtopics: []
        },
        {
          id: "llm-langchain4j", title: "LangChain4j", depth: "Senior",
          days: [], coming: true,
          summary: "Not used. The stack in the course is Spring AI.",
          subtopics: []
        },
        {
          id: "llm-rag-chatbot", title: "RAG chatbot", depth: "Mid",
          days: [39, 54], coming: false,
          summary: "The booking help feature cites a passage or falls back. It is not a general chatbot design.",
          subtopics: []
        },
        {
          id: "llm-support", title: "Support assistant", depth: "Mid",
          days: [54], coming: false,
          summary: "Day 54 keeps booking on its own path while the model adapter is down.",
          subtopics: []
        },
      ]
    },
    {
      id: "java", title: "Java + Spring Boot",
      blurb: "Core Java, the JVM, Spring Boot, data access, and security.",
      topics: [
        {
          id: "java-oop", title: "OOP internals", depth: "Mid",
          days: [1], coming: false,
          summary: "References versus copies, constructors, this, and private fields. Not a JVM layout of an object header.",
          subtopics: []
        },
        {
          id: "java-equals", title: "equals and hashCode", depth: "Mid",
          days: [4], coming: false,
          summary: "Day 4: equal keys share a hash, and a mutable key breaks the map. The runnable program that day sits on the DSA lane, not in the main lesson.",
          subtopics: []
        },
        {
          id: "java-collections", title: "Collections internals", depth: "Mid",
          days: [4], coming: false,
          summary: "HashMap buckets and the equality contract. ConcurrentHashMap is not this day.",
          subtopics: [
            {
              id: "java-hashmap", title: "HashMap", depth: "Mid",
              days: [4], coming: false,
              summary: "",
              subtopics: []
            },
            {
              id: "java-chm", title: "ConcurrentHashMap internals", depth: "Senior",
              days: [], coming: true,
              summary: "",
              subtopics: []
            },
          ]
        },
        {
          id: "java-generics", title: "Generics", depth: "Mid",
          days: [6], coming: false,
          summary: "Day 6 builds a typed list of seat ids. Wildcards are light. The main lesson has no main().",
          subtopics: []
        },
        {
          id: "java-streams", title: "Streams", depth: "Mid",
          days: [6], coming: false,
          summary: "Lazy pipelines versus a loop. Parallel streams are not a lesson.",
          subtopics: []
        },
        {
          id: "java-records", title: "Records", depth: "Senior",
          days: [], coming: true,
          summary: "No scheduled lesson.",
          subtopics: []
        },
        {
          id: "java-sealed", title: "Sealed classes", depth: "Senior",
          days: [], coming: true,
          summary: "RagPipeline.java uses a sealed interface. It is not a scheduled lesson.",
          subtopics: []
        },
        {
          id: "java-exceptions", title: "Exceptions", depth: "Mid",
          days: [5], coming: false,
          summary: "IllegalArgumentException versus a normal booking conflict that returns false.",
          subtopics: []
        },
        {
          id: "java-immutability", title: "Immutability", depth: "Mid",
          days: [4], coming: false,
          summary: "An immutable SeatId is the map key.",
          subtopics: []
        },
        {
          id: "java-jvm-memory", title: "JVM memory", depth: "Mid",
          days: [7, 46], coming: false,
          summary: "Day 7: stacks versus the heap where the shared seat lives. Day 46: what a thread dump can show. No heap-layout lesson.",
          subtopics: [
            {
              id: "java-stacks", title: "Thread stacks and shared objects", depth: "Mid",
              days: [7], coming: false,
              summary: "",
              subtopics: []
            },
            {
              id: "java-heap-layout", title: "Heap layout", depth: "Senior",
              days: [], coming: true,
              summary: "",
              subtopics: []
            },
          ]
        },
        {
          id: "java-gc", title: "Garbage collection", depth: "Senior",
          days: [], coming: true,
          summary: "G1 and ZGC are not in the learner-facing lessons.",
          subtopics: [
            {
              id: "java-g1", title: "G1", depth: "Senior",
              days: [], coming: true,
              summary: "",
              subtopics: []
            },
            {
              id: "java-zgc", title: "ZGC", depth: "Senior",
              days: [], coming: true,
              summary: "",
              subtopics: []
            },
          ]
        },
        {
          id: "java-classloading", title: "Class loading", depth: "Senior",
          days: [], coming: true,
          summary: "Not a lesson.",
          subtopics: []
        },
        {
          id: "java-heapdump", title: "Heap dumps", depth: "Senior",
          days: [], coming: true,
          summary: "Thread dumps are day 46. Heap dumps and jmap are not.",
          subtopics: []
        },
        {
          id: "java-threaddump", title: "Thread dumps", depth: "Senior",
          days: [46], coming: false,
          summary: "Day 46 captures a dump under contention and reads BLOCKED versus WAITING. jcmd is the cited tool.",
          subtopics: []
        },
        {
          id: "java-di", title: "Inversion of Control and dependency injection", depth: "Mid",
          days: [9], coming: false,
          summary: "Day 9: Spring constructs BookingService and passes it to the controller. Bean lifecycle is not taught.",
          subtopics: []
        },
        {
          id: "java-lifecycle", title: "Bean lifecycle", depth: "Senior",
          days: [], coming: true,
          summary: "Not a lesson.",
          subtopics: []
        },
        {
          id: "java-scopes", title: "Bean scopes", depth: "Senior",
          days: [], coming: true,
          summary: "Not a lesson.",
          subtopics: []
        },
        {
          id: "java-autoconfig", title: "Auto-configuration", depth: "Senior",
          days: [], coming: true,
          summary: "Not a lesson.",
          subtopics: []
        },
        {
          id: "java-aop", title: "AOP", depth: "Senior",
          days: [], coming: true,
          summary: "Day 47 shows the transactional proxy, which is one use of AOP. There is no pointcut lesson.",
          subtopics: []
        },
        {
          id: "java-transactional", title: "Transactional pitfalls", depth: "Senior",
          days: [47], coming: false,
          summary: "Self-invocation does not cross the proxy. Rollback needs a runtime exception or rollbackFor. Propagation is part of this day.",
          subtopics: []
        },
        {
          id: "java-profiles", title: "Profiles", depth: "Senior",
          days: [], coming: true,
          summary: "Not a lesson. Day 9 mentions choosing a repository per environment in one answer.",
          subtopics: []
        },
        {
          id: "java-actuator", title: "Actuator", depth: "Basic",
          days: [34], coming: false,
          summary: "Day 34 records a health check. Actuator endpoints are named, not walked.",
          subtopics: []
        },
        {
          id: "java-rest", title: "REST design", depth: "Mid",
          days: [10], coming: false,
          summary: "POST creates, GET observes, 201 versus 409. Pagination and versioning are not lessons.",
          subtopics: []
        },
        {
          id: "java-validation", title: "Validation", depth: "Mid",
          days: [11], coming: false,
          summary: "Request DTOs are validated at the HTTP boundary. The domain still checks the invariant.",
          subtopics: []
        },
        {
          id: "java-rfc9457", title: "RFC 9457", depth: "Senior",
          days: [], coming: true,
          summary: "Problem Details is one mention in later notes, not a lesson.",
          subtopics: []
        },
        {
          id: "java-security", title: "Spring Security", depth: "Mid",
          days: [33, 48], coming: false,
          summary: "Day 33 is an authorization regression. Day 48 maps token claims to a booking permission.",
          subtopics: []
        },
        {
          id: "java-jwt", title: "JWT", depth: "Basic",
          days: [48], coming: false,
          summary: "Claims, audience, and scope are the lesson. Building or verifying a JWT by hand is not.",
          subtopics: []
        },
        {
          id: "java-oauth", title: "OAuth 2 and OIDC", depth: "Senior",
          days: [48], coming: false,
          summary: "Resource server, missing token, invalid token, and a valid token that is still not allowed.",
          subtopics: []
        },
        {
          id: "java-nplus1", title: "N+1 queries", depth: "Mid",
          days: [16], coming: false,
          summary: "Day 16 contrasts a managed entity with a row and names the N+1 query.",
          subtopics: []
        },
        {
          id: "java-dirty", title: "Dirty checking", depth: "Senior",
          days: [], coming: true,
          summary: "Not in learner-facing text.",
          subtopics: []
        },
        {
          id: "java-lazy", title: "Lazy loading", depth: "Basic",
          days: [16], coming: false,
          summary: "It shows up as the cause of N+1. There is no lazy-loading session lab.",
          subtopics: []
        },
        {
          id: "java-unit", title: "Unit tests", depth: "Mid",
          days: [8], coming: false,
          summary: "JUnit around the booking contract.",
          subtopics: []
        },
        {
          id: "java-slice", title: "Slice tests", depth: "Senior",
          days: [], coming: true,
          summary: "@WebMvcTest and @DataJpaTest are not a lesson.",
          subtopics: []
        },
        {
          id: "java-testcontainers", title: "Testcontainers", depth: "Basic",
          days: [47], coming: false,
          summary: "Named so a cross-instance test can start PostgreSQL. Not a from-scratch Testcontainers lab.",
          subtopics: []
        },
      ]
    },
  ]
};

export function topicProgressStatus(entry, progress, sessionByDay, hasPage) {
  if (arguments.length < 4) {
    if (!entry || entry.coming || !entry.days || !entry.days.length) return 'coming';
  } else if (!hasPage) {
    return 'coming';
  } else if (!entry || !entry.days || !entry.days.length) {
    return 'not-studied';
  }
  progress = progress || {};
  sessionByDay = sessionByDay || {};
  var studied = entry.days.map(function (n) {
    var s = sessionByDay[n];
    if (!s) return false;
    var row = progress.lessons && progress.lessons[s.lessonId];
    return !!(row && row.status === 'complete');
  });
  if (!studied.some(Boolean)) return 'not-studied';
  var revised = entry.days.map(function (n, i) {
    if (!studied[i]) return false;
    var next = sessionByDay[n + 1];
    if (next && progress.revisions && progress.revisions[next.id]) return true;
    var sid = sessionByDay[n] && sessionByDay[n].id;
    var spaced = progress.spaced || {};
    return !!(sid && (spaced[sid + '+1'] || spaced[sid + '+3'] || spaced[sid + '+7']));
  });
  if (studied.every(Boolean) && revised.every(Boolean)) return 'revised';
  return 'studied';
}

