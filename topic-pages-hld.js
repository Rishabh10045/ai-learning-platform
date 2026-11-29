import { hldPage, section as s, source as doc } from './topic-pages-hld-format.js';
import { hldCode } from './topic-pages-hld-code.js';
import { hldVideos } from './topic-pages-hld-media.js';

const concepts = {
  'hld-requirements': {
    title: 'Requirements and estimation',
    why: 'At senior level, an interviewer wants to see how you turn an ambiguous goal into a measurable design and identify the assumptions that can invalidate the first architecture.',
    sections: [
      s('hld-functional', 'Clarify behavior and quality targets',
        'Functional requirements describe behavior the user can observe: browse shows, hold a seat, confirm a booking and recover a lost response. Non-functional requirements put numbers and boundaries on operation: maximum tolerated booking latency at the assumed peak, acceptable seat-map staleness and what must survive failure. Name the actors, the primary write path, what is out of scope and the service-level measurement window.',
        'Start the booking interview by asking whether a hold reserves one or several seats, when it expires and what happens if payment succeeds after expiry. Write down that ownership cannot be assigned twice and that a stale seat map is acceptable for browsing. Day 18 develops functional requirements and one traffic estimate for this booking lab.'),
      s('hld-estimation', 'Estimate another workload from assumptions',
        'Assume a hypothetical image library has 200,000 users per day and each reads 20 images. The service gets 4 million reads per day, about 46 reads/s on average (4 million / 86,400). With an assumed 10× peak, size for roughly 463 reads/s before retries. At 500 kB per response, that is about 231 MB/s or 1.85 Gbit/s of peak client egress using decimal units.',
        'Assume 40,000 uploads per day and 500 kB per stored original. That adds 20 GB/day and 600 GB over 30 days before replicas, thumbnails and metadata. Three complete copies take about 1.8 TB. A measured 90% edge cache hit ratio would reduce peak origin reads to roughly 46/s if hits are distributed similarly across the burst. User-facing egress stays about 231 MB/s. Estimate the busiest key and retry traffic separately.',
        'An average can hide a release burst or one extremely popular image. Validate input assumptions, change the peak multiplier and object size independently, and name the next measurement that would reduce uncertainty.')
    ],
    steps: ['Product owner → defines upload, read and retention', 'Engineer → writes peak and file-size assumptions', 'Capacity model → predicts storage and bandwidth', 'Load test → measures peak and hotspot deviations'],
    questions: [
      ['What is a functional requirement here?', 'A user can create an expiring seat hold and confirm it.', 'Specify the valid state change and what response another buyer sees when the hold exists.', 'The system must be scalable.'],
      ['What makes an NFR measurable?', 'A metric, target, workload and time window.', 'For example, measure successful hold p95 at the stated peak and record conflicts separately from faults.', 'It must be fast.'],
      ['Which clarification changes the seat model most?', 'Whether a multi-seat hold is all-or-nothing.', 'If it is, evaluate and write every seat in one authoritative transaction, with a deterministic lock order.', 'Ask about the frontend first.'],
      ['How do you estimate reads per second?', 'Divide 4 million daily reads by 86,400 and apply the assumed peak multiplier.', 'Label the resulting 463 reads/s as an illustrative peak and separate distinct reads from retries.', 'Size using the daily average alone.'],
      ['How can storage be the bottleneck even at low QPS?', 'Large uploads accumulate over the retention window.', 'At 20 GB/day, 30 days and three copies produce 1.8 TB of originals before metadata and derivatives.', 'Storage is just the size of one day.'],
      ['What is the effect of a 90% edge hit rate?', 'Origin reads drop to about one tenth if peak traffic has the same hit rate.', 'Client egress still carries 500 kB per image, so origin and edge limits need distinct budgets.', 'The CDN removes client bandwidth.'],
      ['How do you validate the capacity estimate?', 'Test a representative request mix and a hotspot separately.', 'Compare tail latency, throttling and origin bandwidth to the assumed peak before selecting a scale step.', 'A single-user benchmark proves capacity.'],
      ['What if a launch concentrates 10% of reads into one minute?', 'That minute averages about 6,667 reads/s.', 'Recompute using 400,000 / 60 and test the hottest cache key and origin fallback at that load.', 'The 10× multiplier already covers any release.'],
      ['What if users demand one-year originals?', 'Keep the read calculation, and change the storage horizon.', 'At 20 GB/day and 365 days expect 7.3 TB for one copy, then calculate replication and deletion overhead.', 'Multiply read QPS by 12.'],
      ['What if the estimate is off by 2×?', 'Re-run the design with doubled demand and identify its first limit.', 'If origin egress saturates before requests do, prioritize smaller objects or edge serving before adding API capacity.', 'Buy 2× every component.']
    ],
    mistakes: ['Treating an illustrative assumption as measured production traffic.', 'Mixing average and peak rates or bytes and bits.'],
    failures: ['A traffic spike overwhelms one key even while fleet-wide averages look normal.', 'A retention policy changes and object storage grows beyond the budget.'],
    tradeoffs: [['Baseline plus sensitivity test','The workload is underspecified and a first design is needed.','A measured workload is already available and contradicts the assumptions.','Fit the model to observed peak and per-key demand.']],
    revision: ['Ask about actors, scope and invariant.', 'Write measurable NFRs with a window.', 'Separate average from peak.', 'Estimate payload and retention.', 'Name the uncertainty and validation.'],
    docs: [doc('Google SRE · Service level objectives','https://sre.google/sre-book/service-level-objectives/')]
  },
  'hld-scaling': {
    title: 'Vertical and horizontal scaling',
    why: 'Backend interviewers look for the ability to identify a bottleneck, move work across processes safely, and explain why adding replicas still leaves shared constraints.',
    sections: [
      s('hld-horizontal','Spread stateless work',
        'Horizontal scaling adds application instances behind a router. An instance can hold performance hints, but request correctness depends on shared or verified state. Two copies of the application may each have a Java Seat object. A synchronized section on either object protects one monitor in one JVM. The database update WHERE owner IS NULL guards the shared seat row.',
        'A basket stored in this JVM disappears on restart and can be invisible to a retry routed to another instance. Store the basket in an appropriate external store or send a signed session reference with the client. Day 17 traces two app processes with one database. The lesson is the process boundary and shared write authority.'),
      s('hld-vertical','Buy headroom or add machines',
        'Vertical scaling gives one machine more CPU, memory, IOPS or bandwidth. It is often faster to operate and preserves local state access, though it has hardware limits and can involve restart downtime. Horizontal app scaling lets requests survive individual worker loss and helps parallelizable work.',
        'If one application handles 200 requests/s and the database sustains 500 queries/s at two queries per request, two application instances offer up to 400 requests/s locally while the database limits the system to about 250 requests/s under these assumptions. Measure pool wait, query shape and contention before adding another instance.')
    ],
    steps: ['User → router selects app A', 'Concurrent request → app B', 'Both apps → guarded write on the same database row', 'Database → one success, one conflict'],
    questions: [
      ['What is vertical scaling?', 'Give an existing node more resources.', 'Choose the constrained resource first and account for maintenance and the capacity of the largest instance.', 'Vertical scaling means adding replicas.'],
      ['What is horizontal scaling?', 'Add independent instances and route work among them.', 'It helps when requests can run on any healthy instance under the same shared contract.', 'It makes any workload scale linearly.'],
      ['What does stateless mean for an API instance?', 'Another instance can handle the next request with shared state and the same contract.', 'Keep correctness-critical state external and bound optional local caches.', 'A stateless process cannot use memory.'],
      ['Why does a JVM lock fail across replicas?', 'Each process holds a different monitor and memory.', 'Protect owner changes at the database or another authoritative resource shared by replicas.', 'Make synchronized static and both processes share it.'],
      ['What caps the worked estimate?', '500 database queries/s at two per request caps it at roughly 250 requests/s.', 'Writes, hotspots and pool limits can make the practical cap lower, so validate at target p95.', 'Two apps always deliver 400 requests/s.'],
      ['When would you scale up first?', 'When one known machine resource is exhausted and a larger node gives fast headroom.', 'Estimate cost, disruption, expiry of headroom and recovery capacity before committing.', 'Always shard before resizing.'],
      ['How do you avoid a connection storm as pods scale?', 'Set a fleet-wide database budget and cap each pool.', 'With a 100-connection limit and ten pods, leave admin and recovery headroom before dividing permits.', 'Give every pod the full pool size.'],
      ['An instance dies after committing a hold. What happens on retry?', 'The surviving instance reads the durable booking outcome.', 'Use a scoped idempotency key so it replays the same result when the original response was lost.', 'Recover the booking from the failed instance heap.'],
      ['A rollout drops local user sessions. What do you change?', 'Move session correctness outside the application process.', 'Drain on shutdown and let a shared session store or validated client token carry continuity.', 'Affinity alone survives a process crash.'],
      ['Database CPU is low and pool wait rises. What do you inspect?', 'Check held transactions, lock waits and the connection cap.', 'One hot seat or a slow dependency inside a transaction can consume capacity without high database CPU.', 'Low CPU proves the database is fast.']
    ],
    mistakes: ['Treating a second process as a second database authority.', 'Scaling the application before locating the bottleneck.'],
    failures: ['Autoscaling starts many connection pools and exhausts the database.', 'Session affinity keeps clients on a hot instance that should be drained.'],
    tradeoffs: [['Add stateless workers','Measured application capacity limits parallel requests.','A serialized database update already limits throughput.','Improve the database access path or apply controlled admission.']],
    revision: ['Vertical adds node resources.', 'Horizontal adds instances.', 'Per-JVM locks stay local.', 'Shared writes need one authority.', 'Measure downstream capacity.'],
    docs: [doc('Kubernetes · Horizontal pod autoscaling','https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/')]
  },
  'hld-load-balancing': {
    title: 'Load balancing',
    why: 'The interviewer wants to see which signal routes a request, how routing behaves during a crash or rollout, and whether the chosen layer can inspect the relevant protocol.',
    sections: [
      s('hld-l4-l7','Routing layer, policy and health',
        'An L4 balancer typically routes TCP or UDP flows using connection properties. An L7 proxy understands protocol details such as HTTP host, path or header. With HTTPS passthrough the client authenticates the backend-facing TLS endpoint. With TLS termination at the proxy the proxy decrypts traffic for HTTP routing, and re-encryption plus service identity can protect the next hop.',
        'Round robin is simple for similar requests. Weighted round robin accounts for different capacity. Least outstanding requests helps when request duration varies, if the proxy measures that HTTP work. Consistent hashing can help affinity when independent owners are keyed. Sticky sessions preserve routing under normal operation and can skew load or lose in-memory state on failure.',
        'Day 24 runs a bounded workload and reads latency and error rate. Here add a hypothetical balancer: A has two outstanding requests, B has ten and both are equally healthy. Route a new short request to A under least-outstanding, then drain A on failed readiness. Keep distinct liveness and readiness checks. Design redundant ingress and monitor health probe lag. A single proxy instance can fail even when all backends are ready.')
    ],
    steps: ['Client → redundant ingress presents TLS certificate', 'L7 proxy → /bookings routes to ready pool', 'Least outstanding policy → app A handles request', 'Readiness fails → drain A, route new work to B'],
    questions: [
      ['What is the job of a load balancer?', 'Route requests or connections to available backends.', 'Define the eligible pool and how quickly membership changes after a failure.', 'It fixes slow application code.'],
      ['How do L4 and L7 differ?', 'L4 routes transport connections. L7 can route on HTTP semantics.', 'Select the protocol based on whether you need path routing, termination or connection transparency.', 'L4 reads HTTP paths through encrypted traffic.'],
      ['When is weighted round robin helpful?', 'When backend capacities differ and request costs are comparable.', 'Set weights from observed sustainable throughput, revisit them after rollouts and exclude unready targets.', 'Use ping time as the only capacity measurement.'],
      ['Why use readiness checks?', 'They gate new traffic to a backend that can serve it now.', 'Use a bounded health check and tune thresholds to balance removal and flapping.', 'A running PID is always ready.'],
      ['What changes at TLS termination?', 'The proxy becomes the TLS endpoint and can inspect HTTP.', 'Manage certificate renewal, trusted forwarded identity and encrypted next hops as needed.', 'The backend automatically knows the original client TLS identity.'],
      ['What is the risk of sticky sessions?', 'Uneven load and lost continuity when the target disappears.', 'Externalize session state and use affinity for locality only when the behavior can survive remapping.', 'Stickiness is durable session storage.'],
      ['How do you avoid an ingress single point of failure?', 'Run redundant ingress and test node or zone failure.', 'Check the endpoint and control-plane recovery as well as aggregate target capacity during loss.', 'One proxy is safe because the app has replicas.'],
      ['A opens fewer connections than B but is busier. Why?', 'Connections and in-flight requests can be very different.', 'One HTTP/2 connection can multiplex many requests. Measure requests at L7 when that matches the constraint.', 'Fewest TCP connections means least application work.'],
      ['What happens to an in-flight booking during drain?', 'Allow it to finish within the drain window or surface an uncertain result.', 'A client can retry with the original key and retrieve the committed result from the backend.', 'Drain cancels all prior database writes.'],
      ['When can a health check take down every healthy worker?', 'When a shared dependency failure drives all targets unready.', 'Choose dependency-specific degraded behavior or bounded fallback and protect the dependency from synchronized recovery.', 'Every reachable dependency must always be part of liveness.']
    ],
    mistakes: ['Choosing a layer before defining the protocol and route policy.', 'Counting connections as a direct proxy for multiplexed work.'],
    failures: ['Certificate expiry makes healthy targets unreachable through ingress.', 'A probe storm and flapping readiness remove capacity at peak traffic.'],
    tradeoffs: [['L7 routing','Host or path, TLS policy and request-level telemetry matter.','Traffic needs transport passthrough and protocol transparency.','Use L4 with end-to-end TLS and route by connection.']],
    revision: ['Compare routing signals.', 'Choose an algorithm for the work distribution.', 'Separate readiness and liveness.', 'Keep affinity disposable.', 'Drain and remove ingress single points.'],
    docs: [doc('AWS · Load balancer types','https://docs.aws.amazon.com/elasticloadbalancing/latest/userguide/what-is-load-balancing.html')]
  },
  'hld-caching': {
    title: 'Caching',
    why: 'Senior backend interviews ask how read latency improves while correctness stays with the source of truth, and how a cache failure can accidentally overload that source.',
    sections: [
      s('hld-cache-patterns','Place the read and write policies',
        'In cache-aside the application reads the cache, loads the source on miss and writes the cached copy. In read-through the cache-facing component performs that load. Write-through coordinates an authoritative write with a cache update in the write path. Write-back acknowledges a buffered change before durable source persistence, which demands a durable buffer and a different loss budget.',
        'Day 22 uses cache-aside for advisory seat reads with TTL and invalidate-after-commit, and its cache can be in-process. The guarded booking write always checks the authoritative row. If U1 commits and invalidation fails, a browsing client can still see free until expiry, but U2 gets conflict on the write.'),
      s('hld-redis','Redis memory and eviction',
        'Redis can expire individual keys by TTL and separately evict keys when maxmemory requires space. allkeys-lru approximates LRU across all keys. volatile policies operate on expiring keys, and noeviction rejects relevant write commands under memory pressure. Choose policies by data purpose, separate caches from durable coordination state and monitor evictions and rejected writes.'),
      s('hld-cdn','Edge caching',
        'A CDN caches responses close to users. Cache immutable catalogue images by a versioned URL and route cache misses to the origin. The origin serves dynamic ownership claims. Cache keys need the actual representation dimensions such as language and encoding, with deliberate rules for authorization and user-specific content.'),
      s('hld-http-cache','HTTP freshness and validators',
        'Cache-Control max-age specifies freshness. no-cache allows storage and requires validation before reuse. no-store directs caches against storage. A client can send If-None-Match with an ETag; a matching representation can return 304 and reuse its body. Vary names request headers that select a representation. Set private policy on personalized responses.'),
      s('hld-stampede','Protect the origin on a miss burst',
        'When a popular key expires, thousands of callers can miss together. Coalesce refresh to one owner with a bounded lease, add expiry jitter across keys and consider a stale placeholder where the product allows it. Use token-checked release so a slow loader cannot delete a successor lock. A cache outage still requires origin admission control.'),
      s('hld-ttl','Expiry and invalidation',
        'TTL bounds reuse of that cached entry. Invalidate after commit to avoid promptly recaching the old value. A loader that started before the commit can still publish old data after eviction. If the freshness contract needs more, use versioned keys or a monotonic generation fence and test that race. CDN behavior, HTTP headers and stampede are covered here as separate design material.')
    ],
    steps: ['Browser → seat service reads cache', 'Miss → load authoritative seat and save with expiry', 'Booking transaction → commits ownership then invalidates', 'Stale display → claim still checks database and returns conflict'],
    questions: [
      ['What is cache-aside?', 'The app loads and fills only on a miss.', 'Set bounded TTL and choose what to do when the cache or origin fails.', 'The cache is the source of truth.'],
      ['How does eviction differ from TTL?', 'TTL expires by time. Eviction responds to a memory policy.', 'Choose a Redis maxmemory policy for the key population and leave headroom.', 'An LRU cache requires one identical TTL.'],
      ['When should you use a CDN?', 'For cacheable content requested across locations.', 'Use versioned public assets and explicit response/cache-key policies for variants.', 'A CDN should cache private booking results for everyone.'],
      ['What does If-None-Match buy?', 'A client can reuse a body when its validator still matches.', 'A 304 validates one selected representation, so Vary and the correct cache key still matter.', 'A 304 contains the full body.'],
      ['How does write-back change failure semantics?', 'It can acknowledge before the source write is durable.', 'Use a durable buffer and recovery/replay rules if the product tolerates that boundary.', 'The acknowledged change always survives any buffer crash.'],
      ['What race remains after invalidate-after-commit?', 'A slow old read can refill the cache after the delete.', 'Use a monotonic version fence or versioned key and test old loader versus committed update.', 'Deleting after commit makes stale reads impossible.'],
      ['How do you keep a cache outage from becoming a database outage?', 'Bound concurrent fallback and selectively serve permitted stale content.', 'Rate-limit misses, measure database saturation and exclude correctness-critical writes from stale fallback.', 'Always bypass with unlimited database reads.'],
      ['One hot key expires at peak. What helps?', 'Coalesce refresh and wait within bounded budgets.', 'Use a lease, owner token and a stale placeholder only if the caller can tolerate it.', 'Set the same longer TTL for every key.'],
      ['A cached seat says free after payment. What does booking do?', 'Read or claim at the authoritative database.', 'A conflict is a legitimate result. Refresh the advisory view after conflict.', 'Use the cache because it is fastest.'],
      ['Why might Redis start rejecting writes without expiry jumps?', 'The memory limit and eviction policy may reject the command.', 'Inspect memory, policy and eviction counts before raising TTL or RAM.', 'A failed Redis write always means a network outage.']
    ],
    mistakes: ['Using a cached seat read to confirm ownership.', 'Conflating no-cache, no-store and expiry.'],
    failures: ['Eviction of hot keys leads to a refill storm at the origin.', 'A late old-value fill defeats a fast post-commit deletion.'],
    tradeoffs: [['Cache-aside','Repeated advisory reads tolerate bounded staleness.','A caller needs the current ownership decision.','Read the authoritative database for that operation.'], ['Serve stale while refreshing','The representation is safe to reuse briefly.','Access rights or write correctness can change.','Coalesce refresh and enforce a short deadline.']],
    revision: ['Compare the four cache read and write patterns.', 'Keep write authority in the database.', 'Separate TTL from eviction.', 'Validate cache keys and HTTP policy.', 'Protect the origin during refresh and failure.'],
    docs: [doc('Redis · Key eviction','https://redis.io/docs/latest/develop/reference/eviction/'), doc('IETF RFC 9111 · HTTP caching','https://www.rfc-editor.org/rfc/rfc9111.html')]
  },
  'hld-databases': {
    title: 'Databases and distribution',
    why: 'Interviewers want to see that you choose a datastore and scaling path based on actual access patterns, invariants and failure modes, with evidence from a query plan.',
    sections: [
      s('hld-sql-nosql','Choose by access patterns and invariants',
        'Relational storage suits join-heavy booking data and shared transactional constraints. A document, key-value or wide-column system can suit known access patterns and high partition-local throughput. Some NoSQL systems support transactions, and SQL engines can scale in several ways. Write the queries and invariants before choosing an engine. Days 12–16 work with the relational booking schema.'),
      s('hld-indexes','Index for the query and inspect execution',
        'For WHERE show_id = ? AND starts_at BETWEEN ?,? ORDER BY starts_at, a B-tree beginning with show_id then starts_at can narrow the scan and provide order. Use EXPLAIN to inspect chosen paths and estimates. EXPLAIN ANALYZE actually runs the statement and reports observed rows and timing. Run write analysis safely against disposable data or an explicit rollback where appropriate. Each added index costs space and write maintenance.'),
      s('hld-replication','Choose the right replica for the operation',
        'A primary can commit before an asynchronous replica applies the transaction. Route authoritative booking and immediate post-write ownership reads to the primary or wait for an explicit replay watermark. A slightly stale catalogue can use replicas. A failover policy must fence the old writer and document possible acknowledged data loss under asynchronous replication.'),
      s('hld-sharding','Place queries near their data',
        'A shard owns a subset of keys across servers. A local partition can still live within one server. Group seat inventory for one show with a show shard key to make a multi-seat hold local. A hit show can overload a single shard. Queries across many shows can fan out, merge result order and suffer tail latency. A separately maintained search projection can handle catalogue discovery. Day 21 discusses partitions, indexes and replicas. It has no shard-key lab.'),
      s('hld-consistent-hashing','Move key ranges deliberately',
        'Hash nodes and keys onto the same ordered ring and take the first node clockwise, wrapping to the first point. Add a node at position 40 between nodes at 20 and 60. Keys in (20,40] move to the new node while the rest keep their prior owner. Virtual nodes scatter each physical node at many positions and smooth normal assignment variance. They do not split the load of one hot logical key. Day 21 practises a hash-ring algorithm in the DSA lane.')
    ],
    steps: ['Booking API → guarded write on the show shard primary', 'Seat-map GET → allowed read replica', 'Search API → asynchronously updated catalogue projection', 'Version check → immediate confirmation uses primary'],
    questions: [
      ['When is SQL a good starting point?', 'When related data and transactional constraints are central.', 'Show how seats, holds and payments are checked together and name independent read projections.', 'SQL is always superior to NoSQL.'],
      ['What does an index trade off?', 'Faster suitable reads for write work and storage.', 'Derive column order from predicates and traversal before inspecting a real plan.', 'Index every column.'],
      ['What does EXPLAIN ANALYZE add?', 'It shows observed execution alongside planner estimates.', 'Compare rows and loops, and remember write statements run during analysis.', 'EXPLAIN ANALYZE is always read-only.'],
      ['What should an asynchronous replica answer?', 'Reads whose allowed staleness exceeds possible lag.', 'Use primary or a bounded watermark wait for immediate confirmed ownership.', 'A replica sees every committed write immediately.'],
      ['How do you choose a shard key?', 'Prefer balanced writes and locality for the invariant and queries.', 'Group one show’s seats together and plan for a hot show and cross-show browse via projection.', 'Use any random key and all joins stay local.'],
      ['How are virtual nodes useful?', 'They distribute each physical node over several ring ranges.', 'Choose placement/weights and plan migration; one viral key still belongs to one logical owner.', 'Virtual nodes make a hot key disappear.'],
      ['What happens on resharding?', 'Some keys move and requests must follow new ownership safely.', 'Use a versioned map, verify copied records and prevent both owners from accepting writes during transition.', 'Just deploy a new hash and discard old values.'],
      ['A buyer cannot see a payment that just completed. Where do you check?', 'Check whether the response read came from a lagging projection or replica.', 'Use the authoritative booking/payment record to present the committed result for that operation.', 'Retry the payment to force a fresh read.'],
      ['The planner chooses a sequential scan. Is it wrong?', 'A scan can be cheapest when many rows qualify.', 'Compare estimated selectivity, observed rows and buffers before forcing a different plan.', 'An index must always be used.'],
      ['A single show dominates writes. What is the next move?', 'Measure where contention occurs and regulate admission.', 'Batched access or finer partitioning may help, but preserve the multi-seat transaction contract.', 'Add more read replicas to unblock the hot write row.']
    ],
    mistakes: ['Using replica reads as proof a seat is still free.', 'Treating sharding and local partitions as interchangeable.'],
    failures: ['A bad shard key creates hotspots and cross-shard transactions.', 'A faltering replica returns stale status long after the write acknowledgement.'],
    tradeoffs: [['Show-based sharding','The booking invariant and common operations stay inside one show.','One show exceeds a single shard or almost all requests are cross-show.','Use a read projection and admission, then explicitly design further split boundaries.']],
    revision: ['Start with query and constraint.', 'Inspect plans before adding indexes.', 'Route by allowed staleness.', 'Keep shard locality and hotspots visible.', 'Understand ring movement and virtual nodes.'],
    docs: [doc('PostgreSQL · Using EXPLAIN','https://www.postgresql.org/docs/current/using-explain.html'), doc('PostgreSQL · High availability','https://www.postgresql.org/docs/current/high-availability.html'), doc('Amazon · Dynamo paper','https://www.amazon.science/publications/dynamo-amazons-highly-available-key-value-store')]
  },
  'hld-cap': {
    title: 'CAP during a network partition',
    why: 'At senior level, CAP is a question about the actual response under a split network, including whether an ownership invariant or a successful response takes priority.',
    sections: [s('hld-cap-mechanism','Choose the behavior of an operation during a partition',
      'In the CAP model, consistency means linearizable operations that respect real-time order. Availability means every request received by a non-failing node eventually completes according to the operation’s contract. A node remaining online and returning “cannot read/write” does not meet the intended availability guarantee for that operation. A partition prevents timely communication between groups of nodes.',
      'The slogan “pick two of three” hides the conditional choice. If partitions are possible, a design cannot guarantee both linearizable operations and a usable response from every reachable non-failing side during the split. When communication works, the theorem imposes no partition choice. CAP availability also differs from a practical time-bound uptime SLO.',
      'Suppose two regions both receive a request for A1 after the link splits. If both sides independently confirm, each can tell a different user they hold the only seat. Give writes to the side with valid authority, for example a consensus majority, and reject or queue attempts on the isolated side. Browsing can show clearly advisory cached availability. Day 25 studies this booking-path choice during a partition.')],
    steps: ['Region A and B → lose communication', 'Both users → ask to claim A1', 'Authoritative side → conditionally commits one owner', 'Isolated side → returns unavailability; stale browse stays advisory'],
    questions: [
      ['What is C in CAP?', 'Linearizability of the operations being discussed.', 'A completed write must be respected by later operations in real time.', 'It means any ACID constraint.'],
      ['What is A in CAP?', 'Requests at non-failing nodes eventually receive usable responses.', 'Specify the operation and its contract when distinguishing a result from refusal.', 'It means 99.9% availability.'],
      ['What is misleading about pick two of three?', 'The C-versus-A choice arises under partition assumptions.', 'Choose behavior per operation, including reads and writes that have different contracts.', 'Select CA and network splits disappear.'],
      ['Why can seat browsing stay up when claims stop?', 'Browsing displays an advisory view and can tolerate staleness.', 'Label it and keep the confirmed owner decision with the single write authority.', 'Cached available means safe to confirm.'],
      ['How can a quorum preserve the invariant?', 'Allow a majority-backed leader to make an authoritative commit.', 'Use a consensus protocol with terms and fencing, not just quorum counts and independent writers.', 'W plus R is enough for any system.'],
      ['How should the isolated region respond?', 'Return explicit unavailability or queue without claiming success.', 'Keep idempotency semantics so retried requests find their definitive outcome when authority returns.', 'Tentatively tell users they definitely won.'],
      ['What would an available mergeable design look like?', 'Accept local updates to an explicitly mergeable value.', 'Choose a merge contract suited to ratings or counts and explain what conflicts mean to the product.', 'A seat can be merged by last-writer-wins without harm.'],
      ['Both regions confirmed A1. What broke?', 'The one-owner promise was violated during the split.', 'Choosing one last write after recovery cannot retract the promise made to the other user.', 'The system is correct because the final row has one owner.'],
      ['A server can talk to some nodes but not others. What matters?', 'Whether it can reach the authority required by the operation.', 'Measure quorum availability, leader tenure and client timeouts instead of a generic network-up flag.', 'Any reachable replica can become primary.'],
      ['How do you test this interview answer?', 'Cut inter-region connectivity and issue concurrent claims and reads.', 'Read authoritative state after recovery and verify no two success receipts for the same seat.', 'Kill one idle process and that proves CAP behavior.']
    ],
    mistakes: ['Applying CAP to an entire product without naming the operation.', 'Counting errors as successful linearizable writes.'],
    failures: ['A former leader accepts writes after it lost ownership.', 'Clients confuse a stale display with an actual reservation.'],
    tradeoffs: [['Reject claims without authority','A conflicting confirmation is unacceptable.','The operation is explicitly mergeable and should accept local writes.','Give each region exclusive rights to different seats or use a mergeable data type for other operations.']],
    revision: ['Name the operation and invariant.', 'State the partition.', 'Define C and A accurately.', 'Identify which side can commit.', 'Test the promised outcome after recovery.'],
    docs: [doc('Gilbert and Lynch · Perspectives on the CAP theorem','https://dspace.mit.edu/entities/publication/dfcb6512-af44-4fc9-8e8b-1a8f28f1b53a')]
  },
  'hld-pacelc': {
    title: 'PACELC',
    why: 'Senior interviewers expect you to reason about normal-operation latency as well as outage semantics, because cross-region coordination has a real cost even on healthy days.',
    sections: [s('hld-pacelc-mechanism','Compare a partition with normal operation',
      'PACELC asks two questions. Under a Partition, does an operation favor Availability or Consistency? Else, during normal operation, does it favor Latency or Consistency? Apply it to the configured read/write path, not a product acronym detached from deployment. This is standalone material beyond the scheduled lessons.',
      'Consider two regions with an assumed 80 ms round trip between them. A regional acknowledgement can be fast and may leave a remote read stale. A policy that waits for a required cross-region durable acknowledgement adds at least that communication dependency to the critical path. A client requesting inventory may tolerate staleness while a confirmed hold needs an authoritative decision.',
      'A region split then exposes the separate decision of whether to block the write or accept a mergeable local change. Compare failure behavior and observed tail latency independently. Waits for replication can increase tails before the network is judged partitioned.')],
    steps: ['Healthy request → local read or coordinated write', 'Coordinated write → waits for remote acknowledgement', 'Partition → authoritative operations rely on reachable agreement', 'Read policy → allowed stale browse or explicit failure'],
    questions: [
      ['What is PACELC?', 'Partition: availability or consistency. Else: latency or consistency.', 'Use it to compare behavior in both failure and healthy traffic.', 'It is a replacement for a service-level objective.'],
      ['When is it more useful than CAP alone?', 'When healthy-path coordination cost matters.', 'A design with only one rare partition still pays for every synchronous replica acknowledgement.', 'Only when the network is already down.'],
      ['What can make a local read stale?', 'Asynchronous replication has not applied the last write yet.', 'Pick a staleness budget or use primary or version-based reads for immediate follow-up.', 'A replica read is always up to date if it returns fast.'],
      ['What makes the 80 ms relevant?', 'It is communication latency on a required path.', 'Measure actual acknowledgement and p99 rather than treating 80 ms as the full service time.', 'Add exactly 80 ms to every request regardless of its policy.'],
      ['Can one system have different answers?', 'Yes. Inventory confirmation and catalogue browse can have different policies.', 'Name the operation and consistency contract, including the replica/read settings used.', 'Every product must have one universal label.'],
      ['What does asynchronous acknowledgement give up?', 'It can return before a remote copy is durable or visible.', 'Specify promotion and loss windows, and distinguish a failed read from a lost acknowledged write.', 'It is always equally durable after failover.'],
      ['What evidence would change your trade-off?', 'Compare observed latency and stale-result rates against the product targets.', 'Track remote acknowledgement time and simplify geography or alter the read class before changing a correctness invariant.', 'Choose the lowest average response time.'],
      ['A write is 25 ms locally and 95 ms synchronously. What do you tell product?', 'Share both measured costs and the durability/visibility difference.', 'Show which acknowledgement must survive failures and where app behavior can tolerate a weaker policy.', '95 ms proves there is a partition.'],
      ['A user wants immediate confirmation in another region. What can help?', 'Route to authority or wait for the returned version at the replica.', 'Give the wait a deadline and explain fallback routing if the version is not visible.', 'Increase TTL on the stale read.'],
      ['How would you compare test results under a split?', 'Test who can commit and what callers receive on each side.', 'Then restore the network and separately retest ordinary latency and convergence.', 'Run one benchmark and label the system AP.']
    ],
    mistakes: ['Applying a vendor label to every operation.', 'Conflating a replication delay with a declared partition.'],
    failures: ['Remote acknowledgement latency dominates the tail before monitors signal an outage.', 'Failover promotes a replica missing previously acknowledged local writes.'],
    tradeoffs: [['Synchronous remote durability','Acknowledged writes must survive an agreed remote failure.','Fast writes matter and the accepted loss budget permits asynchronous replication.','Use regional affinity or separate weaker read paths with a freshness contract.']],
    revision: ['Answer the partition question.', 'Answer the healthy latency question.', 'Name operation and configuration.', 'Measure acknowledgement delay.', 'Explain failover and staleness.'],
    docs: [doc('Daniel Abadi · Consistency tradeoffs and PACELC','https://www.cs.umd.edu/~abadi/papers/abadi-pacelc.pdf')]
  },
  'hld-consistency': {
    title: 'Consistency models',
    why: 'A 5+ year backend interview tests whether you can translate a user-visible anomaly into the weakest safe consistency guarantee and enforce the right database rule.',
    sections: [s('hld-consistency-models','Choose the guarantee a caller actually needs',
      'A linearizable read reflects preceding completed writes in real time. Eventual consistency promises convergence if updates stop and communication continues. Read-your-writes makes your completed write visible to your following reads. Monotonic reads prevent one session from moving back to an older observed version. The last two guarantees can be supplied using a version watermark or appropriate session routing.',
      'Serializability says concurrent transactions have an effect equivalent to some serial order. Linearizability adds a real-time order requirement to operations. Strict serializability captures both for transactions. Define the scope when someone says strong consistency, since the phrase can stand for several contracts.',
      'Day 25 separates an advisory seat map from the guarded claim. If U1 gets version 9 on write and a replica offers version 7, route U1 to the primary or wait for version 9 within a deadline. A second client may see a stale map. A claim still must check authoritative ownership. On loss of authority the write fails closed.')],
    steps: ['Commit → owner U1 at version 9', 'Read path → replica only has version 7', 'Session watermark 9 → wait or send to primary', 'Other booking attempt → authoritative check returns conflict'],
    questions: [
      ['What does eventual consistency promise?', 'Replicas converge when updates cease and replication can deliver.', 'Give a staleness objective separately if the product needs a bound.', 'It has a fixed global delay by definition.'],
      ['What does read-your-writes mean?', 'My later reads can see my completed write.', 'Carry a commit version or use the authoritative read route for this session.', 'Everyone sees it at the same time.'],
      ['What is a monotonic read?', 'A session never sees an older version after a newer one.', 'Carry an observed version across replica routing and bound the wait or route to authority.', 'A client must see every new write immediately.'],
      ['What does linearizability add?', 'Each operation appears atomic and respects real-time precedence.', 'State the objects and operations that share the guarantee before discussing transactions.', 'It is another spelling of eventual consistency.'],
      ['How is serializability different?', 'Transactions match some serial execution.', 'A real-time-respecting serial order is a stronger transactional guarantee: strict serializability.', 'Every serializable read respects external clock order.'],
      ['How can a session token improve replica reads?', 'It contains a minimum version or position needed for the response.', 'The server can wait, choose another replica or route to primary, with observability for each outcome.', 'Trust a user-provided version to authenticate ownership.'],
      ['Where should you pay for strong coordination?', 'At operations protecting the business invariant.', 'Use cheaper advisory reads elsewhere with explicit TTL, version and stale-state behavior.', 'Make every seat-map read synchronous across regions.'],
      ['The receipt says paid and the screen shows pending. Why?', 'A projection or replica may lag the authoritative record.', 'Inspect the commit and replay versions, surface the durable result and avoid repeating the charge.', 'Pending means payment never happened.'],
      ['Two time-stamped clients disagree about the latest value. What is your first check?', 'Check read routes and server-visible ordering, including clock skew.', 'Use write versions or logical sequence and define when each operation actually finished.', 'Wall-clock timestamps always prove a total order.'],
      ['A network split makes ownership unknown. Can a cache break the tie?', 'Use the write authority or decline to confirm.', 'A cached answer can support browsing with a label but cannot enforce one owner.', 'Choose the most recently cached ownership result.']
    ],
    mistakes: ['Saying strong consistency without naming an operation or guarantee.', 'Using client clocks for ordering without an explicit clock model.'],
    failures: ['Read routing switches replicas and a user sees their status go backwards.', 'A stale read is used as permission to perform a conflicting irreversible write.'],
    tradeoffs: [['Read with version floor','A session needs continuity but most reads can use replicas.','The read is a permission or ownership decision that directly requires authority.','Use a primary read or a coordinated write.']],
    revision: ['Define freshness per operation.', 'Convergence has a condition.', 'Track session floors.', 'Distinguish transaction order from real time.', 'Protect the authoritative write.'],
    docs: [doc('PostgreSQL · Transaction isolation','https://www.postgresql.org/docs/current/transaction-iso.html'),doc('Jepsen · Consistency models','https://jepsen.io/consistency')]
  },
  'hld-queues': {
    title: 'Queues and Kafka',
    why: 'Senior backend interviewers look for which order is preserved, how offsets and side effects survive crashes, and how the system behaves when downstream work lags.',
    sections: [
      s('hld-kafka-order','Partitions, keys and consumer groups',
        'Kafka stores an ordered log per partition. Key booking events by booking ID when one booking’s event sequence matters. Producers and consumers need compatible key routing and ordered processing. A consumer group divides partitions among active members. Independent groups consume independently. Lag compares the group position with the latest log position. Day 23 models booking events, assignment and a duplicate.'),
      s('hld-exactly-once','Bound guarantees to a durable operation',
        'Processing then committing an offset can deliver the same event again after a crash. Committing first can skip work. In an external database, insert the event ID under a unique constraint and write the side effect in that same transaction, then checkpoint. Broker transactions can make Kafka consume-transform-produce and offsets atomic with appropriate isolation within Kafka. External email or payment needs its own deduplication or reconciliation contract.'),
      s('hld-dlq','Retry transient failures and isolate poison messages',
        'Cap retries and add backoff/jitter. Persistent invalid schema or permanent business rejections can go to a dead-letter destination with source position, reason and redacted metadata. Alert and investigate before replay. Sending one event aside can break a strict per-key sequence. Pause or quarantine that key if downstream cannot safely apply its successors. DLQ is standalone design material.')
    ],
    steps: ['Producer → booking ID selects partition', 'Consumer group → owns the partition and takes event', 'Database → dedupe and effect commit together', 'Offset advances; irreparable failure → quarantine and alert'],
    questions: [
      ['Where is Kafka order defined?', 'Within a partition, by log position.', 'A key groups related events if producers and consumers respect the same partition and order policy.', 'Kafka gives one global order across all partitions.'],
      ['What does a consumer group do?', 'Members divide the partitions of each subscribing group.', 'Additional group members beyond assigned partition capacity can be idle.', 'Every group member receives every event.'],
      ['Why can at-least-once deliver duplicates?', 'The effect may commit before the offset, then the worker crashes.', 'The restarted consumer sees the record again, so make the durable effect idempotent.', 'Kafka lost the original event.'],
      ['What does consumer lag say?', 'The consumer group is behind the log head by some amount.', 'Track oldest-event age, per-partition lag and processing saturation to assess user impact.', 'A fixed lag number always gives delay in seconds.'],
      ['How can you apply an event once in an external DB?', 'Write a unique processed-event marker and business mutation in one transaction.', 'Treat duplicate markers as successful no-ops before advancing the offset.', 'Log deduplication after writing the effect in a separate transaction.'],
      ['What is transactional exactly-once scoped to?', 'Kafka operations participating in the same transaction and visibility contract.', 'Consumers use appropriate isolation, and a separate external side effect requires its own coordination.', 'Enable Kafka transactions and email can never duplicate.'],
      ['When should you DLQ an event?', 'When documented retries are exhausted or failure is permanent.', 'Preserve diagnostic attributes safely and ensure replay plus per-key sequence have an explicit policy.', 'Put every slow record in a hidden dead-letter queue.'],
      ['A hot booking key stalls one partition. What do you change?', 'First reduce work or isolate traffic that can safely split.', 'Changing the key can break ordering; keep single-key work ordered or explicitly redesign sequence state.', 'Add consumers and the hot partition automatically splits.'],
      ['An event failed and its successor arrived. Apply it?', 'Only if the business sequence permits it.', 'Use gap detection or quarantine the key until the failed predecessor is handled.', 'DLQ means order can be ignored.'],
      ['A consumer rebalances during a long batch. What matters?', 'Some in-flight work may be reprocessed by a new owner.', 'Bound processing, handle partition revocation and test redelivery plus durable dedupe.', 'Rebalance guarantees that offsets and effects match.']
    ],
    mistakes: ['Using random partitioning for required per-booking order.', 'Treating an advanced offset as proof of an external effect.'],
    failures: ['An invalid event loops forever and stalls a partition.', 'A group consumes faster than an external dependency can absorb and retries amplify lag.'],
    tradeoffs: [['Keep strict per-key ordering','Later transitions depend on earlier ones.','The events commute or can be independently replayed.','Use a version-aware sink or split independent operations onto separate keys.']],
    revision: ['Order is partition scoped.', 'Groups own offsets independently.', 'Effect and dedupe share a transaction.', 'Keep retry and DLQ observable.', 'Measure age and lag.'],
    docs: [doc('Apache Kafka · Documentation','https://kafka.apache.org/documentation/')]
  },
  'hld-rate-limiting': {
    title: 'Rate limiting',
    why: 'Senior candidates need to connect admission algorithms to fairness, identity, resource budgets and predictable rejection under overload or dependency failure.',
    sections: [s('hld-rate-policy','Pick the resource, policy and enforcement point',
      'Put a coarse policy at the edge to protect ingress and finer policy at the service to reflect business or downstream cost. Use an authenticated tenant, user or API key when fairness depends on ownership. An IP budget is useful before authentication, but many users can share an address and one user can use many. Apply per-route cost and prioritize an essential operation where appropriate.',
      'Fixed windows are cheap, but a 100/minute limit allows 100 requests just before a boundary and 100 just after. A sliding log counts timestamps in the exact last interval; a sliding counter approximates with weighted buckets. A token bucket refills at a configured rate and allows a burst up to capacity. A leaky-bucket queue releases work at a steady pace and needs queue limits and timeouts.',
      'For an illustrative token bucket of capacity 10 and refill 2/s, ten immediate requests can pass. The next request waits or returns HTTP 429 with applicable Retry-After, and two new tokens are available after a full second without traffic. Day 42 is a local sliding-window DSA exercise. The fleet-wide owner, consistency and regional failure design is in #topic/hld-rate-limiter-case.')],
    steps: ['Edge → applies coarse IP or credential policy', 'Service → computes authenticated tenant and route cost', 'Limiter → attempts token admission', 'Service → starts work or returns 429 with retry guidance'],
    questions: [
      ['What problem does a rate limiter solve?', 'It bounds admission against a defined resource budget.', 'Include burst allowance, identity, unit and failure policy in the design.', 'It makes the service infinitely scalable.'],
      ['What is a token bucket?', 'A bounded number of tokens refills over time and admission spends them.', 'Set refill from sustainable throughput and capacity from safe burst size.', 'It delays every request to an even interval.'],
      ['Why can fixed windows burst?', 'Requests just before and after a boundary use separate windows.', 'Use sliding accounting or token semantics if a sharp boundary violates downstream constraints.', 'Fixed windows enforce every rolling interval exactly.'],
      ['Where should you place the policy?', 'Near ingress for coarse protection and near the operation for cost-aware rules.', 'Share policy identifiers and ensure layered budgets do not unexpectedly penalize one traffic class.', 'A load balancer automatically applies business fairness.'],
      ['Which identity is safest for a user quota?', 'Use the authenticated principal and tenant scope.', 'Use IP as a coarse pre-authentication signal and treat forwarded IP as trusted only through expected proxies.', 'Use arbitrary X-Forwarded-For values.'],
      ['How do you pick fail-open or fail-closed?', 'Compare harm from excessive work against harm from rejecting safe traffic.', 'Use a bounded local fallback or a safe rejection for a costly write, and measure failover behavior.', 'Every product should always fail open.'],
      ['How do concurrency limits complement rate limits?', 'They bound work in flight even if admitted requests become slow.', 'A token bucket controls arrivals over time while semaphore or pool budgets bound active calls.', 'Average RPS guarantees a bounded queue.'],
      ['A tenant with one key exhausts a shared endpoint. What helps?', 'Apply tenant and overall downstream budgets together.', 'Weight costly operations and preserve bounded capacity for other traffic classes.', 'Increase the single global limit.'],
      ['How should clients respond to 429?', 'Respect Retry-After if present and retry with backoff and jitter as appropriate.', 'Keep an overall deadline and avoid retrying non-replay-safe operations blindly.', 'Retry immediately on every instance.'],
      ['What happens after one second in the worked example?', 'Two requests can consume the two newly available tokens.', 'Update elapsed time and token balance atomically in the scope enforcing the policy.', 'All ten tokens are restored every second.']
    ],
    mistakes: ['Using only IP to identify a signed-in tenant.', 'Leaving the burst size and reject policy unspecified.'],
    failures: ['Retries synchronize after limit reset and create another burst.', 'One expensive request class consumes shared permits while cheap requests starve.'],
    tradeoffs: [['Token bucket','Bursts are useful and the sustainable average is known.','Every rolling window must meet an exact legal or contractual ceiling.','Use an exact rolling log with bounded retention and atomic admission.']],
    revision: ['Name resource, principal and budget.', 'Separate burst from steady rate.', 'Locate enforcement before expensive work.', 'Pair rate with concurrency where useful.', 'Define reject and dependency failure behavior.'],
    docs: [doc('IETF RFC 6585 · 429 Too Many Requests','https://www.rfc-editor.org/rfc/rfc6585.html#section-4')]
  },
  'hld-idempotency': {
    title: 'Idempotency',
    why: 'An interviewer expects retries to survive lost responses and concurrent duplicates without causing a second irreversible effect or accidentally sharing one customer’s result.',
    sections: [s('hld-idempotency-contract','Store operation identity and the definitive outcome',
      'Define a unique key scoped by tenant and operation. Bind the key to the normalized intent or payload hash. The first attempt reserves it and stores the successful business result or a definitive replayable outcome. A repeat of the same key and payload returns that outcome. A key reused with different intent gets a conflict under the chosen API contract.',
      'Consider a seat claim that commits and returns after the client timeout. Store the idempotency row and booking change in the same database transaction. The retry hits another instance and returns the committed receipt rather than attempting a new booking. Day 20 demonstrates a key and result with repeated-payload checking.',
      'A second arrival while the first owns the same key can wait inside a bounded deadline or get a clear in-progress result. A durable pending state can be recovered using a lease and fenced takeover. Define when the record expires relative to client retries and upstream duplicate delivery. After expiry, the same key alone no longer proves the original write was absent. Cross-provider work needs its own downstream key and reconciliation.')],
    steps: ['Client → POST with scoped key and payload', 'Database → reserves key and commits result with the booking', 'Response lost → client repeats the same key', 'New instance → reads matching fingerprint and replays receipt'],
    questions: [
      ['What does idempotency promise?', 'Repeating an operation with the same intent has no additional intended effect.', 'A stored reply can let a client resolve ambiguous outcomes without repeating the write.', 'Every duplicate must return a new success.'],
      ['How should a key be scoped?', 'Scope it to the caller or tenant and operation.', 'Use a unique composite database constraint and apply authorization before replay.', 'Share one global client key without identity checks.'],
      ['What if the payload changes?', 'Reject mismatched intent for an existing key.', 'Canonicalize fields using an explicit contract and persist the fingerprint with the scope.', 'A matching key always overrides the new payload.'],
      ['Why save the result with the write?', 'The retry needs an unambiguous outcome after response loss.', 'Use the same commit when the business state and key belong to one datastore.', 'Save the idempotency row in a later best-effort request.'],
      ['How do you handle concurrent same-key requests?', 'Elect one owner through a unique key or conditional claim.', 'Bound the waiting caller and design recovery of abandoned pending records with fencing.', 'Both can execute and the latest response wins.'],
      ['How do you choose TTL?', 'Cover the documented replay and uncertain-result window.', 'Observe retries and retain a separate business identity for sensitive operations spanning a longer history.', 'Any TTL is safe after the first response.'],
      ['What changes when a payment provider is involved?', 'The provider must share a stable request identity or be reconciled.', 'Do not infer failure from a timeout. Query status and reconcile before another economic effect.', 'The local SQL transaction covers the provider call.'],
      ['A claim committed, then the laptop disconnected. What do we send?', 'Send the same scoped key and payload and expect the recorded outcome.', 'Distinguish terminal conflicts from a transient networking error or in-progress response.', 'Always send a fresh key after a timeout.'],
      ['A worker dies after marking pending. How do you recover?', 'Determine whether the authoritative effect committed before takeover.', 'Atomically fence the old attempt and converge through the recorded result or provider outcome.', 'Delete the pending row and try again immediately.'],
      ['An expired key reappears after 48 hours. Is it safe to run?', 'Only if another durable business rule prevents unintended duplication or the contract permits it.', 'Document expiry and expose reconciliation by the booking reference for delayed clients.', 'Expiration proves the operation was canceled.']
    ],
    mistakes: ['Using in-memory keys in a multi-process service.', 'Mixing retryable transport failures with definitive results.'],
    failures: ['A late retry lands after key TTL and repeats a debit.', 'A key shared across tenants leaks the stored response.'],
    tradeoffs: [['Durable replay record','Writes can succeed despite a lost response.','The operation already has a natural stable resource identity and fetch contract.','Use a conditional write on the resource key and expose the committed state.']],
    revision: ['Scope the key.', 'Bind intent to the record.', 'Serialize concurrent claims.', 'Persist the result with the effect.', 'Reconcile after expiry and remote timeouts.'],
    docs: [doc('AWS Builders’ Library · Making retries safe with idempotent APIs','https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/')]
  },
  'hld-saga': {
    title: 'Saga and transactional outbox',
    why: 'Senior interviews test whether service workflows remain correct after a crash, duplicate delivery or irreversible external action when the participants own separate transactions.',
    sections: [
      s('hld-outbox','Save the event with the business change',
        'A dual write to a database and a broker has a crash gap whichever happens first. Insert an outbox row with a fresh event ID in the same database transaction as the booking change. A polling or change-data-capture relay publishes it, waits for acknowledgement and tracks progress. A crash after publishing and before checkpointing can repeat delivery. Deduplicate the consumer effect transactionally. Keep event ID separate from the aggregate key used for ordering.',
        'Day 50 pairs booking and outbox and traces a failed later step. For A1, BookingCommitted and BookingCancelled are distinct events even when they refer to the same booking. Retrying one publication preserves its event ID. Version each aggregate and decide how consumers handle gaps.'),
      s('hld-saga-comp','Run compensation as a business operation',
        'A saga is a sequence of local transactions with forward retries and explicit compensation for selected completed steps. An orchestrator stores the workflow state and decides the next command. Choreography reacts to events in each participant and needs clear contracts and a way to trace the workflow.',
        'Hold A1, authorize payment, then attempt confirmation. On a definitive failure before capture, void the authorization and release the hold. If capture is irreversible or the response was lost, reconcile with the provider and use a separate refund when policy allows it. That refund has its own currency, fees, state and retry key. Other users may already have observed the intermediate states.')
    ],
    steps: ['Booking DB → commits hold and outbox row together','Relay → publishes stable event ID, may repeat delivery','Workflow → authorizes payment then attempts confirmation','Failed confirmation → reconcile provider, void or refund if appropriate, release hold'],
    questions: [
      ['What is the dual-write problem?', 'Two separate resource writes can disagree after a crash.', 'Use one local transaction for business state and the durable publication intent.', 'Just catch the broker exception to roll back other resources.'],
      ['What is a saga?', 'A workflow of independent local commits and controlled forward or compensating actions.', 'Define the business state exposed between commits and the actions that are reversible.', 'A saga is one distributed rollback.'],
      ['How does a relay produce duplicates?', 'It can crash after the broker accepts the event but before its checkpoint.', 'Republish the same event ID and scope consumer dedupe to its durable effect.', 'Once sent, an event cannot be delivered again.'],
      ['What belongs in an outbox row?', 'Event ID, aggregate identity and version, payload/version and dispatch metadata.', 'Record bounded retention and a deliberately stable order per aggregate where necessary.', 'Use the seat ID as the only event ID.'],
      ['When is orchestration useful?', 'A workflow has important sequencing, timeouts and recovery branches.', 'Keep durable steps, idempotent commands and history so restarts resume the right point.', 'The orchestrator makes local transactions globally atomic.'],
      ['How do you compensate capture?', 'Use a recorded, separately identified refund after checking the captured outcome.', 'Fees and external effects may persist. Show the refund pending or failed state to operations.', 'Undo capture by deleting the ledger entry.'],
      ['Where is the point of no return?', 'At the business action after which prior work will be retried forward or reconciled.', 'Write it explicitly for the workflow and align actual compensation with that policy.', 'Every step has a perfect inverse.'],
      ['The broker is down after commit. What does the user see?', 'The booking state remains durable and the event stays pending.', 'Return the real booking result, monitor publication age and cap retry traffic.', 'The committed booking is automatically gone.'],
      ['A payment response times out. Which action comes next?', 'Check its recorded/provider status with the same request identity.', 'Avoid issuing a second capture or initiating compensation until the outcome is established or routed for review.', 'Mark failed and blindly capture again.'],
      ['How do you recover from a stuck compensation?', 'Retry with bounded backoff and preserve the current compensation state.', 'Escalate an unresolved case with identifiers, amount and observed authority for manual repair.', 'Pretend compensated when sending the command.']
    ],
    mistakes: ['Calling compensation a database rollback.', 'Generating a different event ID on every relay retry.'],
    failures: ['A published event is replayed and downstream side effects double without dedupe.', 'A timed-out capture is mistakenly repeated or refunded prematurely.'],
    tradeoffs: [['Durable orchestration','A stateful workflow needs ordered recovery and decision history.','Steps are independent reactions with simple terminal states.','Use choreography with explicit contracts, correlation and operational ownership.']],
    revision: ['Commit event intent with business data.', 'Carry stable event identity.', 'Treat delivery as repeatable.', 'Persist saga state and recovery decisions.', 'Compensate according to business policy.'],
    docs: [doc('Debezium · Outbox event router','https://debezium.io/documentation/reference/stable/transformations/outbox-event-router.html'),doc('Microsoft Azure · Saga pattern','https://learn.microsoft.com/en-us/azure/architecture/patterns/saga')]
  },
  'hld-microservices': {
    title: 'Microservices and service boundaries',
    why: 'Senior candidates are expected to justify the size and ownership of service boundaries and explain how splitting a transaction changes reliability and on-call work.',
    sections: [
      s('hld-boundaries','Split around ownership and reasons to deploy independently',
        'Start from business capabilities and the invariants they own. A modular monolith can put Inventory, Billing and Notification behind interfaces while preserving one process and transaction boundary where useful. Split when independent scaling, release cadence, failure isolation or team ownership outweigh network latency, operations and migration cost. Keep one authoritative writer for each business fact; physical shared infrastructure can still have separate schemas/roles and clear ownership.',
        'A Booking service creates one committed change. A Notification service consumes its event and builds its own view. Notification owns delivery status and cannot assign seats by writing Booking tables. Days 17, 49 and 50 teach process scaling, gateway and saga pieces; they do not provide a service-mesh lab.'),
      s('hld-2pc','When one commit decision spans resources',
        'Two-phase commit asks participants to durably prepare, then a coordinator records and shares a commit or abort decision. A prepared participant can hold resources while waiting to discover the decision. Recovery needs durable logs and a way to resolve uncertain participants. Successful 2PC gives a coordinated atomic outcome under its protocol, but adds latency, coupling and restricted participant choices.',
        'Prefer one local transaction for a tightly coupled invariant when possible. Long-running payment plus provider work often calls for local commits, a durable outbox, idempotent steps and reconciliation. 2PC is standalone background here; the day plan exercises outbox and saga instead.')
    ],
    steps: ['Booking → owns seats and booking transactions','Booking outbox → publishes change to broker','Notification → records and retries delivery independently','Failure → replay event without editing booking tables'],
    questions: [
      ['When would you start with a modular monolith?', 'When the domain and team boundaries are evolving and a single deploy suits the workload.', 'Keep modules and contracts explicit so a future split has a migration path.', 'A monolith cannot scale.'],
      ['What is data ownership?', 'One domain authority defines writes to a business fact.', 'Others consume an API or projection rather than editing the authority’s tables.', 'Every service can share and mutate the same tables.'],
      ['What makes a useful split?', 'A cohesive capability can evolve and operate independently.', 'Check how many business changes and synchronous calls still cross the boundary.', 'Split by controller, service and DAO.'],
      ['How do two services integrate asynchronously?', 'Publish durable facts and let receivers update owned state.', 'Choose event versions, replay and deduplication with a monitored freshness objective.', 'Write directly into the consumer’s database.'],
      ['What are the phases of 2PC?', 'Prepare participants, then deliver the durable commit or abort decision.', 'A prepared participant needs coordinator recovery information and may retain locks while uncertain.', 'It is ordinary retry with two requests.'],
      ['Why avoid 2PC for long external workflows?', 'It couples availability and can hold resources across failures.', 'Some providers cannot participate. Use explicit workflow state with compensation and reconciliation.', '2PC is impossible in all distributed databases.'],
      ['What makes a distributed monolith?', 'Separate processes still require coordinated changes or synchronous availability.', 'Measure call-graph depth, shared schema assumptions and coordinated release frequency.', 'A service is independent because it has a new repository.'],
      ['Marketing exports need bookings. How should they read it?', 'Use an owned projection or a versioned read API.', 'Include access scope and freshness, and let schema changes flow through a contract.', 'Give export jobs write access to the Booking schema.'],
      ['A new service adds 150 ms to checkout. What do you do?', 'Separate decisions required on the write path from optional work.', 'Collapse a chattery dependency, use events for asynchronous work and impose an end-to-end budget.', 'Add more microservices to fix latency.'],
      ['How do you migrate a boundary safely?', 'Give one owner control of writes through the switch.', 'Backfill and compare a projection, use forwards-compatible contracts and plan rollback before cutover.', 'Let both implementations accept writes until you see a problem.']
    ],
    mistakes: ['Splitting by technical layers.', 'Treating coordinated commits and business compensation as equivalent.'],
    failures: ['A synchronous dependency cascade interrupts every downstream feature.', 'A prepared transaction remains unresolved and holds a critical lock.'],
    tradeoffs: [['Modular monolith','Modules need fast local invariants and a common release train.','A domain has independent scaling or isolation demands that cannot be met within the process.','Split one capability with clear ownership and versioned contracts.']],
    revision: ['Start with ownership.', 'Name the split benefit.', 'Account for every network dependency.', 'Define 2PC recovery.', 'Choose local atomicity or explicit workflow semantics.'],
    docs: [doc('PostgreSQL · PREPARE TRANSACTION','https://www.postgresql.org/docs/current/sql-prepare-transaction.html'),doc('Microsoft Azure · Domain analysis','https://learn.microsoft.com/en-us/azure/architecture/microservices/model/domain-analysis')]
  },
  'hld-gateway': {
    title: 'API gateway',
    why: 'The interview tests whether ingress policy, client composition and service authorization are correctly placed and still behave under timeout, retry and rollout.',
    sections: [s('hld-gateway-routing','Give the ingress layer a narrow contract',
      'A gateway routes traffic and can terminate TLS, authenticate, enforce an admission budget and add correlation fields. Resource services retain their own authorization and authoritative decisions. A backend for frontend (BFF) adapts requests and responses for a particular client, such as mobile screen aggregation. It can sit behind a shared gateway rather than becoming the entire policy layer.',
      'A mobile seat screen might request show metadata and explanatory policy in parallel. Pass the remaining deadline, return permitted partial data if an optional dependency fails and keep booking writes separate. The checkout claim goes to the Booking service and guarded database transaction. Reuse the same idempotency key on a permitted retry.',
      'Day 49 draws the gateway and compares REST, gRPC, GraphQL, SSE and WebSockets. A shared gateway can saturate connection slots or CPU, especially with long-lived streams and complex transformations. Separate budgets for streams and short requests, and keep health and rollout paths independent enough to recover.')],
    steps: ['Client → gateway authenticates and rate limits','Gateway → mobile BFF gathers optional screen data','POST claim → Booking service checks resource authority','Deadline exceeded → explicit partial read or write status/replay'],
    questions: [
      ['What is an API gateway?', 'A shared entry point for routing and cross-cutting traffic policy.', 'Keep domain decisions and resource authorization with the service that owns the resource.', 'The gateway is the database owner.'],
      ['What is a BFF?', 'A backend tailored to one client experience.', 'A mobile BFF can aggregate a screen while the shared gateway enforces edge policy.', 'Every route must use a different gateway deployment.'],
      ['Where do you authenticate and authorize?', 'The edge can authenticate, and the owning service checks the action on the resource.', 'Propagate trusted identity, audience and deadline through an authenticated downstream hop.', 'The user passed the gateway and may edit any resource.'],
      ['How do you aggregate responses safely?', 'Bound parallel requests and choose which fields can be partial.', 'Budget per dependency under the overall deadline and measure fan-out tails.', 'Wait indefinitely for every card.'],
      ['What makes a gateway a bottleneck?', 'Shared sockets, expensive transformations, retries or a single deployment boundary.', 'Measure saturation by route and separate slow streams from short requests where necessary.', 'It is stateless so it has no resource limits.'],
      ['How do you design write retries?', 'Retry only with an explicit replay-safe contract.', 'Give the upstream a stable key and distinguish definitive conflict from an unknown commit.', 'Retry every POST on every timeout.'],
      ['How would you roll out a new path?', 'Deploy a backward-compatible route with controlled traffic and observability.', 'Use route templates, canary errors and latency, and a clear rollback condition.', 'A routing table change needs no testing.'],
      ['The mobile metadata service is down. Should booking stop?', 'Only if it is required for the booking invariant.', 'Return a bounded degraded read and keep writes on the authoritative service path.', 'Any failed optional call makes all routes fail.'],
      ['SSE overloads the gateway. What changes?', 'Apply connection and per-tenant budgets separately from request QPS.', 'Check idle timeouts, drain behavior and replay after reconnect.', 'Tune only requests per second.'],
      ['A downstream sees a spoofable user header. What is the remedy?', 'Strip or replace client-supplied identity headers at the trust boundary.', 'Authenticate the downstream hop and derive resource permissions from a verified identity.', 'Trust anything named X-User.']
    ],
    mistakes: ['Moving all business rules into the gateway.', 'Disregarding streaming and per-request load differences.'],
    failures: ['Shared fan-out errors exhaust gateway worker slots.', 'Trusted identity headers cross the boundary without provenance.'],
    tradeoffs: [['Client-specific BFF','Mobile and web have meaningfully different aggregation needs.','Most clients use the same API shape and a BFF duplicates logic.','Serve a stable API and allow selective composition.']],
    revision: ['Separate gateway and BFF.', 'Keep resource authorization downstream.', 'Propagate a deadline.', 'Budget long connections.', 'Make rollout observable.'],
    docs: [doc('Microsoft Azure · Gateway aggregation','https://learn.microsoft.com/en-us/azure/architecture/patterns/gateway-aggregation'),doc('Microsoft Azure · Backends for frontends','https://learn.microsoft.com/en-us/azure/architecture/patterns/backends-for-frontends')]
  },
  'hld-discovery': {
    title: 'Service discovery',
    why: 'A senior backend design should explain how a caller finds healthy dynamic instances and what happens to existing connections and stale routing data during failures.',
    sections: [s('hld-discovery-mechanism','Turn a stable service name into usable instances',
      'A registry tracks instances and health or readiness. Registration may come from the app, orchestrator or control plane. With client-side discovery the caller resolves instances and picks one. With server-side discovery it calls a stable endpoint and a proxy/router picks an instance. A DNS name, service proxy and direct endpoint list are different interfaces with distinct refresh behavior.',
      'Suppose Booking calls Service X with replicas X1 and X2. After X1 fails, health marks it unavailable and a new snapshot removes it. A caller with an older DNS answer or open pooled connection can still hit X1. Close or drain stale connections, bound each attempt and refresh membership. Retry only when the request can be safely replayed. This is a standalone topic outside the scheduled lessons.',
      'When registry connectivity fails, use a bounded last-known-good snapshot for appropriately safe operations or reject when membership and authority are uncertain. Monitor discovery refresh lag and backend failure rates rather than relying solely on a “registry up” probe.')],
    steps: ['Orchestrator → publishes ready X1 and X2','Caller → resolves a service or calls its proxy','X1 fails → registry removes it; old connections may persist','Caller → refreshes and safely reconnects to X2'],
    questions: [
      ['What is service discovery?', 'The mechanism that resolves a service name to current reachable instances.', 'Include how instances enter and leave the routeable set and how clients learn changes.', 'Every app address is hardcoded.'],
      ['What is client-side discovery?', 'The client resolves candidates and chooses a backend.', 'It can apply locality, but each client must handle refresh, policies and stale snapshots.', 'A proxy always picks the backend.'],
      ['What is server-side discovery?', 'The caller uses a stable endpoint and a router selects the instance.', 'It centralizes policy but adds a data-path component and rollout dependency.', 'It removes the need for a registry or health.'],
      ['Why use readiness instead of process existence?', 'A booting or draining process should not receive new work.', 'Separate service health, member readiness and process liveness.', 'If the registry contains it, it is ready.'],
      ['What does DNS TTL trade off?', 'Short TTL can reduce stale routing at higher query cost.', 'Connection pools and client resolver caching also matter after DNS has refreshed.', 'TTL closes any old connections.'],
      ['How do you handle registry failure?', 'Choose a bounded last-known snapshot or explicit failure according to operation risk.', 'Separate discovering an address from proving control-plane or write authority.', 'Route to any stale record forever.'],
      ['How do you decommission a node?', 'Remove it from new routing and drain existing requests to a deadline.', 'Check application in-flight counts and registry propagation before shutting it down.', 'Terminate it and ignore partial writes.'],
      ['X1 dies and the caller still has it in a pool. What do you see?', 'The next attempt may fail despite discovery already listing only X2.', 'Bound connect/read timeouts, invalidate pooled connections and use safe retry rules.', 'Registry update guarantees zero errors.'],
      ['A new node starts before its DB migration. What route is safe?', 'Keep it unready until it meets the service contract.', 'Use compatible schema changes and distinguish starting from serving states.', 'Liveness should add it to the pool.'],
      ['One zone becomes unreachable. How do you limit the impact?', 'Prefer local healthy routes and apply bounded failover.', 'Check capacity of survivors with traffic amplification from retries and degraded dependencies.', 'Retry cross-zone forever.']
    ],
    mistakes: ['Treating DNS TTL as the only discovery clock.', 'Conflating a reachable IP with authorization or writer authority.'],
    failures: ['A stale route causes partial errors during rollout.', 'A registry restart empties membership and a client treats the empty snapshot as unquestionable truth.'],
    tradeoffs: [['Stable proxy endpoint','Clients should share routing policy and stay simple.','The extra path or central proxy capacity is an unacceptable constraint.','Use direct discovery with a shared client policy and monitored updates.']],
    revision: ['Name registry and ready set.', 'Choose client or proxy selection.', 'Refresh stale snapshots.', 'Drain pooled connections.', 'Budget retries during removal.'],
    docs: [doc('Kubernetes · Service and EndpointSlices','https://kubernetes.io/docs/concepts/services-networking/service/')]
  },
  'hld-observability': {
    title: 'Observability and service objectives',
    why: 'At senior level, the interviewer expects user-centered reliability metrics and a concrete diagnosis path from a symptom to a saturated dependency.',
    sections: [
      s('hld-signals','Use signals together',
        'Metrics aggregate rates, errors and duration (RED) for request-facing services. Utilization, saturation and errors (USE) fit resources such as CPU, pools and disks. Structured logs record discrete facts with safe identifiers. Traces carry an end-to-end trace ID across component spans so a latency or error can be located. Correlation IDs help join logs, but a single ID alone does not record span timing or parent-child relationships.',
        'Day 24 examines latency and Day 34 links a log to a response. To go deeper, trace a slow POST across edge, booking process and database spans. If service CPU is low but a database span spends 450 ms waiting for a row lock, check lock waits and pool saturation. Avoid raw user IDs as metric labels and redact sensitive log fields. Sample traces deliberately so rare failures can still be diagnosed.'),
      s('hld-slo','Convert an objective into a decision',
        'An SLI defines good events and eligible events. An SLO sets a target over a window. An SLA can attach contractual consequences. For an illustrative 99.9% availability target over 30 days and 1 million eligible requests, the error budget is 0.001 × 1 million = 1,000 bad requests. Count expected conflicts according to the written SLI, and give latency its own threshold.',
        'At 400 bad requests in one tenth of the 30-day window, 40% of the budget is spent, or four times the sustainable burn rate. Use fast and slow windows for alerting and a documented response policy such as deferring risky launches. Day 51 teaches the SLI and budget exercise.')
    ],
    steps: ['Gateway → assigns trace context and route metrics','Service → emits structured logs and DB child span','Database → reports lock and pool saturation','SLO alert → uses eligible bad-event rate across two windows'],
    questions: [
      ['How do metrics, logs and traces differ?', 'Metrics summarize behavior, logs record events and traces connect timed spans.', 'Use all three to explain one symptom across the request path.', 'All three are interchangeable text logs.'],
      ['What is an SLI?', 'A defined observed indicator of service behavior.', 'Specify the numerator, denominator and eligible requests before choosing a target.', 'It is a target percentage alone.'],
      ['What do RED and USE measure?', 'RED tracks requests, errors and duration. USE looks at resource utilization, saturation and errors.', 'Use RED to see user impact and USE to find the constrained resource.', 'Low average CPU rules out saturation.'],
      ['Why propagate trace context?', 'It relates spans across service boundaries.', 'Report duration and parent relationships while applying a controlled sampling policy.', 'A correlation ID alone provides the entire timing tree.'],
      ['How do you compute the error budget?', 'Multiply eligible requests by one minus the objective fraction.', 'For 99.9% and one million requests, allow 1,000 bad events over the window.', 'The error budget is always measured in downtime minutes.'],
      ['What is a burn rate?', 'The current bad-event fraction divided by the budget fraction.', 'Require sustained evidence across complementary windows when choosing paging thresholds.', 'One bad request should page everyone.'],
      ['Which labels belong on a latency metric?', 'Choose bounded labels such as route template and response class.', 'Keep individual identifiers in appropriately controlled logs or traces.', 'Add all user IDs as labels to find a user.'],
      ['p99 rises with normal CPU. Where do you look?', 'Check dependency spans, lock waits, queues and pool saturation.', 'Separate wait time from service time and compare a healthy route against the problem route.', 'Increase CPU until latency falls.'],
      ['Conflicts rise on sale day. Are they failed SLI events?', 'Use the written eligibility and success policy.', 'A correct 409 may be healthy, while excess timeouts or incorrect claims remain faults.', 'Every non-200 response consumes the same budget.'],
      ['A release burns the budget four times too fast. What now?', 'Mitigate first, then apply the release policy tied to the objective.', 'Check correlated release and traffic changes, pause or roll back risky changes and verify recovery.', 'Page once and keep shipping unchanged.']
    ],
    mistakes: ['Treating logs alone as distributed tracing.', 'Adding unbounded metric-label cardinality.'],
    failures: ['Aggregate success hides one slow region or critical route.', 'Missing trace propagation leaves the worst dependency invisible.'],
    tradeoffs: [['Tail-aware trace sampling','Rare slow or failed operations need detailed evidence.','Collection capacity or privacy boundaries are unclear.','Start with bounded head sampling plus exemplars and good aggregate metrics.']],
    revision: ['Pick an eligible request definition.', 'Use RED for requests and USE for resources.', 'Propagate trace IDs and spans.', 'Calculate budget in the right units.', 'Use burn to drive concrete actions.'],
    docs: [doc('OpenTelemetry · Signals','https://opentelemetry.io/docs/concepts/signals/'),doc('Google SRE Workbook · Alerting on SLOs','https://sre.google/workbook/alerting-on-slos/')]
  }
};

const models = {
  'hld-caching': hldCode.HldCacheAside,
  'hld-databases': hldCode.HldHashRing,
  'hld-rate-limiting': hldCode.HldTokenBucket,
  'hld-idempotency': hldCode.HldIdempotency,
  'hld-saga': hldCode.HldOutbox
};

export const topicPagesHld = Object.fromEntries(
  Object.entries(concepts).map(([id, data]) => [id, hldPage(id, {
    ...data,
    sections: models[id] ? [...data.sections, s(id + '-local-model', 'Run the single-process model',
      'Predict the displayed result, run the Java 21 file, and identify which storage, replication or process failures would need a separate integration test. The program uses local memory and a controlled trace.')] : data.sections,
    code: models[id],
    videos: hldVideos(id)
  })])
);
