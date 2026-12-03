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
        {
          id: "lld-tictactoe", title: "Tic-tac-toe", depth: "Mid",
          days: [], coming: true,
          summary: "Board, players, turn order, O(1) win detection and an N×N extension.",
          subtopics: []
        },
        {
          id: "lld-atm", title: "ATM", depth: "Senior",
          days: [], coming: true,
          summary: "States from card insert to cash out, PIN retries, cash dispensing by denomination and the bank call.",
          subtopics: []
        },
        {
          id: "lld-food-delivery", title: "Food delivery (Swiggy/Zomato)", depth: "Senior",
          days: [], coming: true,
          summary: "Restaurants, carts, orders, an order state machine and assigning the nearest free delivery partner.",
          subtopics: []
        },
        {
          id: "lld-cab", title: "Cab booking", depth: "Senior",
          days: [], coming: true,
          summary: "Riders, drivers, ride states, matching by distance, pricing strategy and one driver per ride under concurrency.",
          subtopics: []
        },
        {
          id: "lld-pubsub", title: "Pub-sub message queue", depth: "Senior",
          days: [], coming: true,
          summary: "Topics, subscribers with their own offsets, at-least-once delivery, retries and a dead-letter list.",
          subtopics: []
        },
        {
          id: "lld-kv-ttl", title: "Key-value store with TTL", depth: "Senior",
          days: [], coming: true,
          summary: "Get, put and delete with expiry, lazy plus active expiry, an injectable clock and thread safety.",
          subtopics: []
        }
      ]
    },
    {
      id: "hld", title: "HLD (System Design)",
      blurb: "System design on the booking lab, plus the classic cases that are still missing.",
      topics: [
        {
          id: "hld-requirements", title: "Requirements and estimation", depth: "Mid",
          days: [18], coming: false,
          summary: "Translate product needs into requirements and capacity estimates, as Day 18 begins with booking.",
          subtopics: [
            {
              id: "hld-functional", title: "Functional and non-functional requirements", depth: "Mid",
              days: [18], coming: false,
              summary: "Define observable behavior and measurable quality targets, building on Day 18’s booking requirements.",
              subtopics: []
            },
            {
              id: "hld-estimation", title: "Capacity estimation", depth: "Mid",
              days: [18], coming: false,
              summary: "Calculate peak traffic, storage and bandwidth, extending Day 18’s single booking estimate.",
              subtopics: []
            },
          ]
        },
        {
          id: "hld-scaling", title: "Scaling", depth: "Mid",
          days: [17], coming: false,
          summary: "Compare adding machine resources with adding replicas, building on Day 17’s two app processes and shared database.",
          subtopics: [
            {
              id: "hld-horizontal", title: "More than one instance", depth: "Mid",
              days: [17], coming: false,
              summary: "Add replicas while keeping one write authority, as illustrated by Day 17.",
              subtopics: []
            },
            {
              id: "hld-vertical", title: "Vertical versus horizontal scaling", depth: "Senior",
              days: [], coming: true,
              summary: "Compare increasing one node’s capacity with distributing independent work across nodes.",
              subtopics: []
            },
          ]
        },
        {
          id: "hld-load-balancing", title: "Load balancing", depth: "Mid",
          days: [24], coming: false,
          summary: "Route work across healthy targets, extending Day 24’s traffic and latency exercise beyond its unconfigured balancer.",
          subtopics: [
            {
              id: "hld-l4-l7", title: "L4 versus L7", depth: "Senior",
              days: [], coming: true,
              summary: "Choose connection or application routing based on protocol, routing signals and TLS policy.",
              subtopics: []
            },
          ]
        },
        {
          id: "hld-caching", title: "Caching", depth: "Mid",
          days: [22], coming: false,
          summary: "Speed up advisory reads while retaining write authority, as Day 22 models with cache-aside, TTL and post-commit invalidation.",
          subtopics: [
            {
              id: "hld-redis", title: "Redis", depth: "Mid",
              days: [22], coming: false,
              summary: "Choose memory and eviction policy, introduced in Day 22’s Redis reading and potentially in-process lab.",
              subtopics: []
            },
            {
              id: "hld-cdn", title: "CDN", depth: "Senior",
              days: [], coming: true,
              summary: "Cache suitable representations close to users with an explicit cache key and origin fallback.",
              subtopics: []
            },
            {
              id: "hld-http-cache", title: "HTTP caching headers", depth: "Senior",
              days: [], coming: true,
              summary: "Use response directives, freshness and validators to control safe reuse.",
              subtopics: []
            },
            {
              id: "hld-stampede", title: "Cache stampede", depth: "Senior",
              days: [], coming: true,
              summary: "Protect the origin when hot entries expire with request coalescing, jitter and safe stale responses.",
              subtopics: []
            },
            {
              id: "hld-ttl", title: "TTL and invalidation", depth: "Mid",
              days: [22], coming: false,
              summary: "Balance freshness and cache load, as Day 22 illustrates with TTL and invalidation after commit.",
              subtopics: []
            },
          ]
        },
        {
          id: "hld-databases", title: "Databases", depth: "Mid",
          days: [12, 21], coming: false,
          summary: "Choose storage and scale by access pattern, building on the SQL schema in Days 12–16 and Day 21’s indexes, replicas and partitions.",
          subtopics: [
            {
              id: "hld-sql-nosql", title: "SQL versus NoSQL", depth: "Senior",
              days: [], coming: true,
              summary: "Compare datastore types by invariant, queries, partition locality and consistency.",
              subtopics: []
            },
            {
              id: "hld-indexes", title: "Indexes and EXPLAIN", depth: "Mid",
              days: [21], coming: false,
              summary: "Choose an index from a query and inspect planner and execution evidence, as introduced on Day 21.",
              subtopics: []
            },
            {
              id: "hld-replication", title: "Replication", depth: "Mid",
              days: [21], coming: false,
              summary: "Route reads by allowed staleness, including Day 21’s decision about what a lagging replica can answer.",
              subtopics: []
            },
            {
              id: "hld-sharding", title: "Sharding", depth: "Mid",
              days: [21], coming: false,
              summary: "Distribute ownership by shard key, which Day 21 names alongside partitions without a shard-key lab.",
              subtopics: []
            },
            {
              id: "hld-consistent-hashing", title: "Consistent hashing", depth: "Mid",
              days: [21], coming: false,
              summary: "Use ring ranges and virtual nodes to limit movement under membership changes, as Day 21’s DSA lane introduces.",
              subtopics: []
            },
          ]
        },
        {
          id: "hld-cap", title: "CAP", depth: "Mid",
          days: [25], coming: false,
          summary: "Choose the guarantee an operation offers during a partition, as Day 25 does for booking writes.",
          subtopics: []
        },
        {
          id: "hld-pacelc", title: "PACELC", depth: "Senior",
          days: [], coming: true,
          summary: "Compare the partition decision with the latency and consistency trade-off on a healthy network.",
          subtopics: []
        },
        {
          id: "hld-consistency", title: "Consistency models", depth: "Mid",
          days: [25], coming: false,
          summary: "Choose operation-specific freshness and write guarantees, as Day 25 illustrates with advisory reads and guarded claims.",
          subtopics: []
        },
        {
          id: "hld-queues", title: "Queues and Kafka", depth: "Mid",
          days: [23], coming: false,
          summary: "Design ordering, replay and lag around durable events, building on Day 23’s booking event and consumer group trace.",
          subtopics: [
            {
              id: "hld-kafka-order", title: "Partitions, keys and ordering", depth: "Mid",
              days: [23], coming: false,
              summary: "Preserve order within a keyed partition, extending Day 23’s group and duplicate-delivery model.",
              subtopics: []
            },
            {
              id: "hld-exactly-once", title: "Exactly-once", depth: "Basic",
              days: [23], coming: false,
              summary: "Scope duplicate-free effects to the transaction that can enforce them, extending the limitation introduced on Day 23.",
              subtopics: []
            },
            {
              id: "hld-dlq", title: "Dead-letter queue", depth: "Senior",
              days: [], coming: true,
              summary: "Quarantine permanently failed work with an explicit retry, order and replay policy.",
              subtopics: []
            },
          ]
        },
        {
          id: "hld-rate-limiting", title: "Rate limiting", depth: "Mid",
          days: [42], coming: false,
          summary: "Set resource budgets and choose an admission algorithm, extending Day 42’s local sliding-window exercise.",
          subtopics: []
        },
        {
          id: "hld-idempotency", title: "Idempotency", depth: "Mid",
          days: [20], coming: false,
          summary: "Converge retries on one durable outcome with scoped keys and payload checks, as introduced in Day 20.",
          subtopics: []
        },
        {
          id: "hld-saga", title: "Saga and outbox", depth: "Senior",
          days: [50], coming: false,
          summary: "Coordinate local commits through event intent and recovery actions, as Day 50 models.",
          subtopics: [
            {
              id: "hld-outbox", title: "Transactional outbox", depth: "Senior",
              days: [50], coming: false,
              summary: "Persist publish intent with the business write and tolerate relay replay, building on Day 50’s paired write.",
              subtopics: []
            },
            {
              id: "hld-saga-comp", title: "Saga compensation", depth: "Senior",
              days: [50], coming: false,
              summary: "Choose a business recovery action for definitive downstream failures, as Day 50 models.",
              subtopics: []
            },
          ]
        },
        {
          id: "hld-microservices", title: "Microservices", depth: "Mid",
          days: [17, 49, 50], coming: false,
          summary: "Choose owned boundaries using the scaling, gateway and saga prerequisites in Days 17, 49 and 50.",
          subtopics: [
            {
              id: "hld-boundaries", title: "Service boundaries", depth: "Mid",
              days: [17], coming: false,
              summary: "Choose owners and deployment boundaries beyond the two replicas illustrated in Day 17.",
              subtopics: []
            },
            {
              id: "hld-2pc", title: "Distributed transactions", depth: "Senior",
              days: [], coming: true,
              summary: "Compare coordinated prepare and commit with local transactions and compensating workflows.",
              subtopics: []
            },
          ]
        },
        {
          id: "hld-gateway", title: "API gateway", depth: "Senior",
          days: [49], coming: false,
          summary: "Place ingress routing and policy around owning services, building on Day 49’s gateway and protocol comparison.",
          subtopics: []
        },
        {
          id: "hld-discovery", title: "Service discovery", depth: "Senior",
          days: [], coming: true,
          summary: "Discover healthy dynamic instances and handle stale routes, old connections and registry failures.",
          subtopics: []
        },
        {
          id: "hld-observability", title: "Observability", depth: "Mid",
          days: [24, 34, 51], coming: false,
          summary: "Diagnose symptoms through telemetry and SLOs, building on latency in Day 24, logs in Day 34 and error budgets in Day 51.",
          subtopics: [
            {
              id: "hld-signals", title: "Logs, metrics and traces", depth: "Mid",
              days: [34], coming: false,
              summary: "Combine metrics, logs and spans, extending Day 34’s log-and-response trace.",
              subtopics: []
            },
            {
              id: "hld-slo", title: "SLOs and error budgets", depth: "Senior",
              days: [51], coming: false,
              summary: "Define eligible events and use a reliability budget for decisions, as Day 51 begins.",
              subtopics: []
            },
          ]
        },
        {
          id: "hld-url-shortener", title: "URL shortener", depth: "Senior",
          days: [], coming: true,
          summary: "Design short-link creation and redirects with unique codes, read-heavy caching and revocation policy.",
          subtopics: []
        },
        {
          id: "hld-bookmyshow", title: "BookMyShow", depth: "Senior",
          days: [], coming: true,
          summary: "Design catalogue, search, show-scoped seat holds, payments and delivery beyond the seat lab.",
          subtopics: []
        },
        {
          id: "hld-whatsapp", title: "WhatsApp and chat", depth: "Senior",
          days: [], coming: true,
          summary: "Design chat with per-conversation order, offline delivery, media, presence and group fan-out.",
          subtopics: []
        },
        {
          id: "hld-news-feed", title: "News feed", depth: "Senior",
          days: [], coming: true,
          summary: "Design a ranked feed with hybrid fan-out, bounded candidates and visibility checks.",
          subtopics: []
        },
        {
          id: "hld-payment", title: "Payment system", depth: "Senior",
          days: [], coming: true,
          summary: "Design payment intent, ledger, refunds and provider reconciliation beyond the Day 50 saga example.",
          subtopics: []
        },
        {
          id: "hld-notification", title: "Notification system", depth: "Senior",
          days: [], coming: true,
          summary: "Design preference-aware channel delivery with templates, queues, quotas and bounded retries beyond the study reminder.",
          subtopics: []
        },
        {
          id: "hld-distributed-cache", title: "Distributed cache", depth: "Basic",
          days: [22], coming: false,
          summary: "Design sharding, replication, hotspot handling and consistency beyond Day 22’s single advisory cache.",
          subtopics: []
        },
        {
          id: "hld-autocomplete", title: "Autocomplete", depth: "Senior",
          days: [], coming: true,
          summary: "Design ranked typeahead, regional/cache load and prefix indexing beyond Day 38’s trie exercise.",
          subtopics: []
        },
        {
          id: "hld-file-storage", title: "File storage", depth: "Senior",
          days: [], coming: true,
          summary: "Design resumable uploads and a metadata boundary for visible file versions.",
          subtopics: []
        },
        {
          id: "hld-rate-limiter-case", title: "Rate limiter design case", depth: "Senior",
          days: [], coming: true,
          summary: "Design global admission with explicit counter ownership and partition behavior beyond Day 42’s local algorithm.",
          subtopics: []
        },
        {
          id: "hld-ride-sharing", title: "Ride sharing", depth: "Senior",
          days: [], coming: true,
          summary: "Design GPS ingestion, nearby matching, fenced dispatch and authoritative trip status.",
          subtopics: []
        },
        {
          id: "hld-video-streaming", title: "YouTube and Netflix video streaming", depth: "Senior",
          days: [], coming: true,
          summary: "Upload, transcoding to an adaptive-bitrate ladder, segments and manifests, CDN delivery, metadata and view counts.",
          subtopics: []
        },
        {
          id: "hld-id-generator", title: "Unique ID generator (Snowflake)", depth: "Senior",
          days: [], coming: true,
          summary: "Snowflake bit layout, worker ids, clock skew, sequence overflow and the alternatives: UUID v7, DB sequences and ranges.",
          subtopics: []
        },
        {
          id: "hld-web-crawler", title: "Web crawler", depth: "Senior",
          days: [], coming: true,
          summary: "URL frontier, politeness per host, robots.txt, dedupe of URLs and content, and scaling fetchers.",
          subtopics: []
        },
        {
          id: "hld-google-docs", title: "Google Docs collaborative editing", depth: "Senior",
          days: [], coming: true,
          summary: "Operational transformation versus CRDTs, a per-document sequencer, presence, snapshots and offline edits.",
          subtopics: []
        },
        {
          id: "hld-flash-sale", title: "E-commerce flash sale", depth: "Senior",
          days: [], coming: true,
          summary: "Inventory that never oversells, a queue in front of checkout, Redis reservation, payment timeouts and bots.",
          subtopics: []
        }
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
        {
          id: "con-forkjoin", title: "ForkJoin and parallel streams", depth: "Senior",
          days: [], coming: true,
          summary: "Work stealing, RecursiveTask, the common pool, parallel stream pitfalls and when parallelism actually helps.",
          subtopics: []
        }
      ]
    },
    {
      id: "llm", title: "LLM in Java (GenAI)",
      blurb: "Models, retrieval, tools, and a Java port. The course builds with Spring AI; the LangChain4j page covers the other common Java framework.",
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
              days: [39], coming: false,
              summary: "Split by structure, tune overlap, and measure retrieval against labeled examples.",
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
          summary: "Not used in the 56-day course, which builds with Spring AI. The topic page covers LangChain4j for interviews.",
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
        {
          id: "llm-mcp", title: "Model Context Protocol (MCP)", depth: "Senior",
          days: [], coming: true,
          summary: "Hosts, clients and servers, tools, resources and prompts, JSON-RPC over stdio or Streamable HTTP, and security.",
          subtopics: []
        }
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
        {
          id: "java-string-pool", title: "String pool and intern()", depth: "Mid",
          days: [], coming: true,
          summary: "String literals, the pool in the heap, intern(), == versus equals, compile-time constants and String deduplication.",
          subtopics: []
        },
        {
          id: "java-optional", title: "Optional", depth: "Mid",
          days: [], coming: true,
          summary: "Where Optional belongs, map/flatMap/orElseGet, orElse versus orElseGet, and the anti-patterns interviewers look for.",
          subtopics: []
        },
        {
          id: "java-iterators", title: "Fail-fast and fail-safe iterators", depth: "Mid",
          days: [], coming: true,
          summary: "modCount and ConcurrentModificationException, safe removal, CopyOnWriteArrayList snapshots and weakly consistent iterators.",
          subtopics: []
        },
        {
          id: "java-list-impl", title: "ArrayList versus LinkedList", depth: "Mid",
          days: [], coming: true,
          summary: "Array growth, cache locality, real costs of add, get and remove, ArrayDeque and when LinkedList is still used.",
          subtopics: []
        },
        {
          id: "java-comparators", title: "Comparable and Comparator", depth: "Mid",
          days: [], coming: true,
          summary: "Natural order, comparator chains, the compare contract, consistency with equals and TreeMap/TreeSet traps.",
          subtopics: []
        },
        {
          id: "java-functional", title: "Functional interfaces and lambdas", depth: "Mid",
          days: [], coming: true,
          summary: "java.util.function, method references, effectively final captures, checked exceptions and lambdas versus anonymous classes.",
          subtopics: []
        },
        {
          id: "java-boot-startup", title: "Spring Boot startup: what SpringApplication.run does", depth: "Senior",
          days: [], coming: true,
          summary: "Environment, ApplicationContext creation, refresh, auto-configuration, embedded server start, runners and startup events.",
          subtopics: []
        },
        {
          id: "java-scheduling", title: "@Scheduled and ShedLock", depth: "Senior",
          days: [], coming: true,
          summary: "@EnableScheduling, fixedRate versus fixedDelay versus cron, the scheduler thread pool and one-run-per-cluster with ShedLock.",
          subtopics: []
        },
        {
          id: "java-filters", title: "Filter versus HandlerInterceptor versus AOP", depth: "Senior",
          days: [], coming: true,
          summary: "Where each runs in a Spring MVC request, what each can see, ordering and which to pick for auth, logging and auditing.",
          subtopics: []
        },
        {
          id: "java-webflux", title: "WebFlux and reactive basics", depth: "Senior",
          days: [], coming: true,
          summary: "Mono and Flux, the event loop, backpressure, blocking traps and when WebFlux beats virtual threads or not.",
          subtopics: []
        },
        {
          id: "java-http-clients", title: "RestClient, WebClient, Feign and Spring Cloud", depth: "Senior",
          days: [], coming: true,
          summary: "Choosing an HTTP client, timeouts and retries, HTTP interface clients, OpenFeign, load balancing and config.",
          subtopics: []
        }
      ]
    },
    {
      id: "story", title: "Interview & Project Story",
      blurb: "Self-introduction, your project, eight STAR story templates, why switch, salary and notice talk, and questions to ask.",
      topics: [
        {
          id: "story-intro", title: "Self-introduction", depth: "Mid",
          days: [], coming: true,
          summary: "A 60-second and a 2-minute answer to Tell me about yourself: present, past proof points with numbers, future, and a hook.",
          subtopics: []
        },
        {
          id: "story-project", title: "Explain your project", depth: "Senior",
          days: [], coming: true,
          summary: "Business problem, one request path, your module, scale, one hard problem and what you would change.",
          subtopics: []
        },
        {
          id: "story-star-delivery", title: "STAR: delivery stories", depth: "Senior",
          days: [], coming: true,
          summary: "Templates for a production incident, ownership, a tight deadline and a performance fix.",
          subtopics: [
            {
              id: "story-star-incident", title: "Production incident", depth: "Senior",
              days: [], coming: true,
              summary: "Mitigate first, find the root cause, close with a postmortem and an alert.",
              subtopics: []
            },
            {
              id: "story-star-ownership", title: "Ownership", depth: "Mid",
              days: [], coming: true,
              summary: "A problem nobody owned, fixed after aligning with your lead.",
              subtopics: []
            },
            {
              id: "story-star-deadline", title: "Tight deadline", depth: "Mid",
              days: [], coming: true,
              summary: "Scope split and early communication, not heroics.",
              subtopics: []
            },
            {
              id: "story-star-performance", title: "Performance fix", depth: "Senior",
              days: [], coming: true,
              summary: "Measure, find the root cause, fix and verify with before and after numbers.",
              subtopics: []
            },
          ]
        },
        {
          id: "story-star-people", title: "STAR: people and judgment stories", depth: "Senior",
          days: [], coming: true,
          summary: "Templates for a conflict, a failure, mentoring and a design decision you drove.",
          subtopics: [
            {
              id: "story-star-conflict", title: "Conflict or disagreement", depth: "Senior",
              days: [], coming: true,
              summary: "Listen, bring data, agree a decision, keep the relationship.",
              subtopics: []
            },
            {
              id: "story-star-failure", title: "Failure or mistake", depth: "Mid",
              days: [], coming: true,
              summary: "Own it, contain it fast, change the process.",
              subtopics: []
            },
            {
              id: "story-star-mentoring", title: "Mentoring", depth: "Mid",
              days: [], coming: true,
              summary: "Structure, pairing on real work and measurable progress.",
              subtopics: []
            },
            {
              id: "story-star-design", title: "Design decision", depth: "Senior",
              days: [], coming: true,
              summary: "Options, criteria, evidence, a decision record and a revisit signal.",
              subtopics: []
            },
          ]
        },
        {
          id: "story-why-switch", title: "Why switch, why this company", depth: "Mid",
          days: [], coming: true,
          summary: "Pull, not push: the growth you want next and two specific facts about the company.",
          subtopics: []
        },
        {
          id: "story-salary", title: "Salary and notice period", depth: "Mid",
          days: [], coming: true,
          summary: "Current and expected CTC, notice period, counter-offers and polite negotiation.",
          subtopics: []
        },
        {
          id: "story-questions", title: "Questions to ask the interviewer", depth: "Basic",
          days: [], coming: true,
          summary: "Questions about success, team, engineering practice and stability, and closing the round.",
          subtopics: []
        },
      ]
    },
    {
      id: "sql", title: "SQL & Databases",
      blurb: "Indexes, isolation and MVCC, locking, pagination and connection pools, with PostgreSQL as the reference.",
      topics: [
        {
          id: "sql-indexes", title: "B-tree, composite and covering indexes", depth: "Senior",
          days: [], coming: true,
          summary: "How a B-tree seeks, the leftmost-prefix rule, covering indexes and when an index is ignored.",
          subtopics: []
        },
        {
          id: "sql-isolation", title: "Isolation levels and MVCC", depth: "Senior",
          days: [], coming: true,
          summary: "Anomalies, snapshots per statement or transaction, lost updates and write skew.",
          subtopics: []
        },
        {
          id: "sql-locking", title: "Row locks, optimistic locking and deadlocks", depth: "Senior",
          days: [], coming: true,
          summary: "FOR UPDATE, SKIP LOCKED, version columns, lock order and retries.",
          subtopics: []
        },
        {
          id: "sql-pagination", title: "OFFSET versus keyset pagination", depth: "Mid",
          days: [], coming: true,
          summary: "Why deep OFFSET is slow and inconsistent, and how cursors fix it.",
          subtopics: []
        },
        {
          id: "sql-pool", title: "Connection pools and transaction scope", depth: "Senior",
          days: [], coming: true,
          summary: "HikariCP settings, pool sizing, and why remote calls inside transactions exhaust the pool.",
          subtopics: []
        },
        {
          id: "sql-joins", title: "JOINs: inner, outer, semi and anti joins", depth: "Mid",
          days: [], coming: true,
          summary: "INNER, LEFT, RIGHT, FULL and CROSS joins, self joins, EXISTS semi joins and NOT EXISTS anti joins, with the NULL traps.",
          subtopics: []
        },
        {
          id: "sql-aggregation", title: "GROUP BY, HAVING and aggregates", depth: "Mid",
          days: [], coming: true,
          summary: "Logical query order, COUNT(*) versus COUNT(col), WHERE versus HAVING, grouping rules and conditional aggregation.",
          subtopics: []
        },
        {
          id: "sql-subqueries", title: "Subqueries and CTEs", depth: "Senior",
          days: [], coming: true,
          summary: "Scalar, IN, EXISTS and correlated subqueries, WITH clauses, recursive CTEs and when the planner inlines them.",
          subtopics: []
        },
        {
          id: "sql-window", title: "Window functions", depth: "Senior",
          days: [], coming: true,
          summary: "ROW_NUMBER, RANK, DENSE_RANK, LAG, LEAD, running totals, frames and PARTITION BY versus GROUP BY.",
          subtopics: []
        },
        {
          id: "sql-query-practice", title: "Classic SQL interview queries", depth: "Senior",
          days: [], coming: true,
          summary: "Nth highest salary, top N per group, duplicates, gaps and islands, consecutive days, second purchase and pivoting.",
          subtopics: []
        },
        {
          id: "sql-nosql", title: "Choosing SQL or NoSQL: MongoDB, Cassandra, DynamoDB", depth: "Senior",
          days: [], coming: true,
          summary: "Data models, access-pattern design, consistency knobs and when a relational database is still the right choice.",
          subtopics: []
        }
      ]
    },
    {
      id: "kafka", title: "Kafka & Messaging",
      blurb: "Partitions, consumer groups, delivery guarantees, ordering and retries, the outbox pattern and Spring for Apache Kafka.",
      topics: [
        {
          id: "kafka-core", title: "Topics, partitions and consumer groups", depth: "Senior",
          days: [], coming: true,
          summary: "How a partitioned log stores records, how offsets and consumer groups share work, and how rebalancing works.",
          subtopics: []
        },
        {
          id: "kafka-delivery", title: "Delivery guarantees and idempotent producers", depth: "Senior",
          days: [], coming: true,
          summary: "acks, retries, idempotent producers, transactions and what exactly-once really covers.",
          subtopics: []
        },
        {
          id: "kafka-ordering", title: "Ordering, retries and dead-letter topics", depth: "Senior",
          days: [], coming: true,
          summary: "Keys for per-entity order, retry topics without blocking a partition, and dead-letter handling.",
          subtopics: []
        },
        {
          id: "kafka-outbox", title: "Transactional outbox and idempotent consumers", depth: "Senior",
          days: [], coming: true,
          summary: "Publishing events without dual writes, change data capture, and consumers that tolerate duplicates.",
          subtopics: []
        },
        {
          id: "kafka-spring", title: "Spring for Apache Kafka in production", depth: "Senior",
          days: [], coming: true,
          summary: "KafkaTemplate, @KafkaListener, error handlers, retryable topics, concurrency and Testcontainers tests.",
          subtopics: []
        }
      ]
    },
    {
      id: "redis", title: "Redis & Caching",
      blurb: "Redis data structures, caching patterns and stampedes, Spring Cache, locks and counters, and running Redis reliably.",
      topics: [
        {
          id: "redis-structures", title: "Data structures and the single-threaded model", depth: "Mid",
          days: [], coming: true,
          summary: "Strings, hashes, lists, sets, sorted sets and streams, atomic commands, pipelining and Lua.",
          subtopics: []
        },
        {
          id: "redis-cache-patterns", title: "Cache-aside, TTLs and stampedes", depth: "Senior",
          days: [], coming: true,
          summary: "Cache-aside versus write-through, TTL and jitter, invalidation, stampede protection and hot keys.",
          subtopics: []
        },
        {
          id: "redis-spring", title: "Spring Cache and Spring Data Redis", depth: "Mid",
          days: [], coming: true,
          summary: "@Cacheable and friends, RedisCacheManager, serialisation, TTL per cache and the proxy pitfalls.",
          subtopics: []
        },
        {
          id: "redis-locks", title: "Distributed locks and counters", depth: "Senior",
          days: [], coming: true,
          summary: "SET NX PX locks with fencing tokens, why Redlock is debated, and atomic rate-limit counters.",
          subtopics: []
        },
        {
          id: "redis-ha", title: "Persistence, eviction, replication and Cluster", depth: "Senior",
          days: [], coming: true,
          summary: "RDB and AOF, maxmemory policies, replicas and Sentinel, Cluster hash slots and failover behaviour.",
          subtopics: []
        }
      ]
    },
    {
      id: "resilience", title: "Resilience & Observability",
      blurb: "Timeouts, retries, circuit breakers and bulkheads with Resilience4j, plus metrics, logs, traces and SLOs.",
      topics: [
        {
          id: "res-timeouts", title: "Timeouts and retries with backoff", depth: "Senior",
          days: [], coming: true,
          summary: "Connect and read timeouts, deadline budgets, retries with exponential backoff and jitter, and retry storms.",
          subtopics: []
        },
        {
          id: "res-circuit", title: "Circuit breakers, bulkheads and fallbacks", depth: "Senior",
          days: [], coming: true,
          summary: "Resilience4j circuit breaker states, bulkheads, rate limiters and safe fallbacks.",
          subtopics: []
        },
        {
          id: "res-metrics", title: "Metrics and logs with Micrometer", depth: "Senior",
          days: [], coming: true,
          summary: "Counters, timers and gauges, RED and USE methods, cardinality, structured logs and correlation.",
          subtopics: []
        },
        {
          id: "res-tracing", title: "Distributed tracing", depth: "Senior",
          days: [], coming: true,
          summary: "Trace and span context, W3C traceparent propagation, Micrometer Tracing with OpenTelemetry, and sampling.",
          subtopics: []
        },
        {
          id: "res-slo", title: "SLOs, alerting and incident response", depth: "Senior",
          days: [], coming: true,
          summary: "SLIs, SLOs and error budgets, burn-rate alerts, dashboards and running an incident.",
          subtopics: []
        }
      ]
    },
    {
      id: "dsa", title: "DSA Patterns",
      blurb: "About 150 medium LeetCode problems grouped by pattern, with a Java 21 template for each pattern.",
      topics: [
        {
          id: "dsa-two-pointers", title: "Two pointers", depth: "Mid",
          days: [], coming: true,
          summary: "Opposite-end and same-direction pointers on sorted arrays and strings.",
          subtopics: []
        },
        {
          id: "dsa-sliding-window", title: "Sliding window", depth: "Mid",
          days: [], coming: true,
          summary: "Variable and fixed windows with counts, for longest or shortest subarrays and substrings.",
          subtopics: []
        },
        {
          id: "dsa-prefix-hash", title: "Prefix sums and hashing", depth: "Mid",
          days: [], coming: true,
          summary: "Prefix sums with a hash map of seen values, counting and grouping by key.",
          subtopics: []
        },
        {
          id: "dsa-binary-search", title: "Binary search", depth: "Mid",
          days: [], coming: true,
          summary: "Search on sorted data and on the answer, with a lower-bound template.",
          subtopics: []
        },
        {
          id: "dsa-monotonic-stack", title: "Stacks and monotonic stacks", depth: "Mid",
          days: [], coming: true,
          summary: "Next greater element, spans, parsing and expression evaluation.",
          subtopics: []
        },
        {
          id: "dsa-heap", title: "Heaps and top K", depth: "Mid",
          days: [], coming: true,
          summary: "Priority queues for top K, k-way merge, scheduling and running medians.",
          subtopics: []
        },
        {
          id: "dsa-intervals", title: "Intervals", depth: "Mid",
          days: [], coming: true,
          summary: "Sort by start, merge, insert, and count overlaps with a sweep.",
          subtopics: []
        },
        {
          id: "dsa-linked-list", title: "Linked lists", depth: "Mid",
          days: [], coming: true,
          summary: "Dummy heads, fast and slow pointers, reversal and reordering.",
          subtopics: []
        },
        {
          id: "dsa-trees", title: "Trees and BST", depth: "Mid",
          days: [], coming: true,
          summary: "DFS returning values, BFS by level, BST properties and construction.",
          subtopics: []
        },
        {
          id: "dsa-graphs", title: "Graphs", depth: "Senior",
          days: [], coming: true,
          summary: "BFS and DFS on grids and graphs, topological sort, union-find and shortest paths.",
          subtopics: []
        },
        {
          id: "dsa-backtracking", title: "Backtracking", depth: "Mid",
          days: [], coming: true,
          summary: "Choose, explore, un-choose for subsets, permutations, combinations and boards.",
          subtopics: []
        },
        {
          id: "dsa-dp-1d", title: "Dynamic programming: 1D", depth: "Senior",
          days: [], coming: true,
          summary: "State, transition and base case for sequences, with tabulation and space optimisation.",
          subtopics: []
        },
        {
          id: "dsa-dp-2d", title: "Dynamic programming: 2D and strings", depth: "Senior",
          days: [], coming: true,
          summary: "Grids, two-string problems, knapsack-style choices and interval DP.",
          subtopics: []
        },
        {
          id: "dsa-greedy", title: "Greedy", depth: "Mid",
          days: [], coming: true,
          summary: "Locally optimal choices with an exchange argument, jumps, gas stations and partitions.",
          subtopics: []
        },
        {
          id: "dsa-trie", title: "Tries", depth: "Mid",
          days: [], coming: true,
          summary: "Prefix trees for word search, autocomplete and word games, with array versus map children.",
          subtopics: []
        },
        {
          id: "dsa-union-find", title: "Union-Find (disjoint set)", depth: "Mid",
          days: [], coming: true,
          summary: "Find with path compression, union by rank or size, counting components and detecting cycles.",
          subtopics: []
        }
      ]
    },
    {
      id: "devops", title: "DevOps & Cloud",
      blurb: "Docker, Kubernetes, AWS, CI/CD and Git for a Java backend engineer.",
      topics: [
        {
          id: "devops-docker", title: "Docker for Java services", depth: "Mid",
          days: [], coming: true,
          summary: "Images and layers, a multi-stage Dockerfile for Spring Boot, JVM memory in containers and image hygiene.",
          subtopics: []
        },
        {
          id: "devops-kubernetes", title: "Kubernetes for backend developers", depth: "Senior",
          days: [], coming: true,
          summary: "Pods, Deployments, Services, probes, resources, ConfigMaps and Secrets, rolling updates and autoscaling.",
          subtopics: []
        },
        {
          id: "devops-aws", title: "AWS core services for backend developers", depth: "Senior",
          days: [], coming: true,
          summary: "EC2, ECS/EKS, Lambda, S3, RDS, DynamoDB, SQS/SNS, IAM roles, VPC basics and CloudWatch.",
          subtopics: []
        },
        {
          id: "devops-cicd", title: "CI/CD pipelines", depth: "Mid",
          days: [], coming: true,
          summary: "Build, test, scan, package and deploy stages, GitHub Actions, artifact promotion and safe rollout strategies.",
          subtopics: []
        },
        {
          id: "devops-git", title: "Git workflow and interview questions", depth: "Mid",
          days: [], coming: true,
          summary: "Branching models, merge versus rebase, resolving conflicts, cherry-pick, revert versus reset and reflog.",
          subtopics: []
        }
      ]
    },
  ]
};

export function topicProgressStatus(entry, progress, sessionByDay, hasPage) {
  if (!entry || hasPage === false) return 'coming';
  if (!entry.days?.length) return hasPage ? 'not-studied' : 'coming';
  if (hasPage === undefined && entry.coming) return 'coming';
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

