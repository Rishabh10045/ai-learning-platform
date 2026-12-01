import { hldPage, section as s, source as doc } from './topic-pages-hld-format.js';
import { hldCode } from './topic-pages-hld-code.js';
import { hldVideos } from './topic-pages-hld-media.js';
import { depthSections } from './topic-pages-depth.js';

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
        'An average can hide a release burst or one extremely popular image. Validate input assumptions, change the peak multiplier and object size independently, and name the next measurement that would reduce uncertainty.'),
      s("hld-requirements-requirement-trace", "Translate a promise into a test",
        "Define eligible requests before discussing p95. For a hold, count requests with valid seat IDs and authorized users, then distinguish a legitimate conflict from a server error. Decide whether the latency target includes conflicts. The customer sees all requests, so a useful dashboard shows latency, error rate and seat contention together.",
        "Trace U1 asking for A1 and A2 while U2 asks for A2. If U1 is promised adjacent seats, success requires both rows to belong to U1 in one commit. If U2 already holds A2, U1 must leave A1 unchanged. Now simulate a dropped response after a successful commit. Retrying the same request key should return the existing hold, with the original expiry. This converts vague requirements about reliability into visible test outcomes.")
    ],
    steps: ['Product owner → defines upload, read and retention', 'Engineer → writes peak and file-size assumptions', 'Capacity model → predicts storage and bandwidth', 'Load test → measures peak and hotspot deviations'],
    questions: [
      [
        "What is a functional requirement here?",
        "A user can create an expiring seat hold and confirm it.",
        "I would pin down the observable hold contract before drawing services. A1 must become unavailable to another buyer until the first hold expires or confirms. I would demo a competing request and an expiry at the boundary so the interviewer can check the behavior against requirements.",
        "The system must be scalable.",
        ["Is a browsing hint part of the hold contract?", "No. The map may lag; the authoritative write decides."],
        ["What acceptance test covers expiry?", "Try confirming just before expiry and at the boundary using a controlled clock and the agreed rule."]
      ],
      [
        "What makes an NFR measurable?",
        "A metric, target, workload and time window.",
        "I would define p95 for successful hold requests at a specified peak during a named measurement window. I would keep correctly rejected conflicts visible as a separate series so excluding failures cannot make a broken service look fast.",
        "It must be fast.",
        ["When does the latency clock start?", "At ingress for a server-side SLI, or at user start if the objective is client experience."],
        ["Why record the success rate beside latency?", "Fast errors can improve latency while users still cannot book."]
      ],
      [
        "Which clarification changes the seat model most?",
        "Whether a multi-seat hold is all-or-nothing.",
        "I would ask whether a buyer who selects A1 and A2 can receive one seat. If the promise is all or none, I would validate and claim both within one database transaction using a stable lock order. An A2 conflict must leave A1 available.",
        "Ask about the frontend first.",
        ["What if one request repeats a seat ID?", "Normalize or reject duplicates before counting expected affected rows."],
        ["What breaks if seats are split across shards?", "The local transaction no longer spans the full claim; preserve show locality or change the contract explicitly."]
      ],
      [
        "How do you estimate reads per second?",
        "Divide 4 million daily reads by 86,400 and apply the assumed peak multiplier.",
        "I would keep average and peak in separate rows. Four million reads divided by 86,400 gives about 46 per second; a stated tenfold peak gives 463. I would then check how many calls reach origin, because repeated retries and a hot key can dominate that estimate.",
        "Size using the daily average alone.",
        ["If only 1% of a day arrives in ten seconds, what rate is it?", "About 4,000 reads/s from 40,000 divided by ten."],
        ["What would make the peak multiplier defensible?", "A comparable traffic histogram or a documented launch scenario."]
      ],
      [
        "How can storage be the bottleneck even at low QPS?",
        "Large uploads accumulate over the retention window.",
        "I would estimate retained bytes independently. At 20 GB per day, 30 days and three copies require 1.8 TB of originals; a change in image size or retention can exhaust disk without raising request rate. Indexes and thumbnails get their own line items.",
        "Storage is just the size of one day.",
        ["How much do thumbnails add at 10% of original bytes?", "About 180 GB under the same retention and replication assumptions."],
        ["What is one misleading input?", "The mean file size can hide very large uploads that determine queue and bandwidth limits."]
      ],
      [
        "What is the effect of a 90% edge hit rate?",
        "Origin reads drop to about one tenth if peak traffic has the same hit rate.",
        "I would apply the hit ratio to the service boundary where it was measured. If it holds during 463 reads/s, origin receives about 46 misses/s; client egress still carries every image. I would also budget a cold-cache or eviction event.",
        "The CDN removes client bandwidth.",
        ["What does 95% hit yield at the same peak?", "About 23 origin reads/s before refreshes and retries."],
        ["Can a 90% daily hit ratio predict sale-minute load?", "Only if the hit mix persists at peak. Measure the burst separately."]
      ],
      [
        "How do you validate the capacity estimate?",
        "Test a representative request mix and a hotspot separately.",
        "I would benchmark representative reads and writes with realistic bytes, then repeat for hot-key and cold-cache cases. I would defend the first bottleneck with queueing evidence such as pool wait or egress, rather than treating one successful average-QPS run as proof.",
        "A single-user benchmark proves capacity.",
        ["Which metric exposes slow minority requests?", "A tail percentile by route or region, with sample volume."],
        ["What would invalidate a cache-heavy benchmark?", "Prewarming everything when typical traffic consists of first-time reads."]
      ],
      [
        "What if a launch concentrates 10% of reads into one minute?",
        "That minute averages about 6,667 reads/s.",
        "I would budget the observed burst directly: 400,000 requests in 60 seconds is about 6,667 per second. I would test whether one key dominates the origin and gate work if the downstream cannot stay within its response deadline.",
        "The 10× multiplier already covers any release.",
        ["Can a tenfold average still cover the burst?", "It gives about 463/s here, far below 6,667/s."],
        ["What should the test do at the end of the surge?", "Observe recovery, remaining queue age and whether retries continue amplifying work."]
      ],
      [
        "What if users demand one-year originals?",
        "Keep the read calculation, and change the storage horizon.",
        "I would price the new lifetime and erasure policy separately from reads. At 20 GB/day for 365 days, one copy is roughly 7.3 TB; three copies take about 21.9 TB before variants. I would validate which originals need immediate access.",
        "Multiply read QPS by 12.",
        ["Would a lifecycle policy change read QPS?", "It changes storage placement and retrieval latency, not the request count by itself."],
        ["How do you include deletion?", "Estimate retention and cleanup as explicit policies, including replicas and legal holds."]
      ],
      [
        "What if the estimate is off by 2×?",
        "Re-run the design with doubled demand and identify its first limit.",
        "I would identify which resource reaches its limit first after doubling demand, then change one variable and retest. For example, a saturated origin NIC calls for smaller representations or edge hits before more API CPU. I would keep a baseline trace for comparison.",
        "Buy 2× every component.",
        ["What if tail latency rises before CPU?", "Check queue depth, pool wait, I/O and hot-key lock time."],
        ["Why avoid doubling every component?", "It increases cost without proving where the limit moved."]
      ]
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
        'If one application handles 200 requests/s and the database sustains 500 queries/s at two queries per request, two application instances offer up to 400 requests/s locally while the database limits the system to about 250 requests/s under these assumptions. Measure pool wait, query shape and contention before adding another instance.'),
      s("hld-scaling-scale-trace", "Choose a scale step from the measured bottleneck",
        "Assume two application instances each allow 30 concurrent DB connections. Scaling to six with the same per-instance cap raises the possible database connection count from 60 to 180. That can exceed the DB budget even when average web CPU falls. The remedy may be a tighter pool cap, a write admission limit or a query change. Adding servers cannot make two buyers own the same seat and does not increase throughput of one heavily contended row.",
        "Trace a retry after X1 commits A1 for U1 and loses the response. The router sends the retry to X2. X2 must resume from a durable request identity and shared booking authority, because it has no copy of X1's local monitor or response cache. In a local demo you can use two instances of a seat service guarded by separate Java locks and a shared conditional store. A production test must exercise separate processes and the actual database. Check that concurrent attempts produce one committed winner and that the original request key still returns that winner.",
        "Watch app CPU and application queueing against database connection wait, query latency and conflicts by show. If web workers are CPU-bound and the store has headroom, expand the web fleet and verify tail latency during drain. If waits concentrate on one show, cap contention before changing the shard key. If a larger primary removes an I/O bottleneck with lower operational risk, vertical headroom can be the faster first move while you plan failover.")
    ],
    steps: ['User → router selects app A', 'Concurrent request → app B', 'Both apps → guarded write on the same database row', 'Database → one success, one conflict'],
    questions: [
      [
        "What is vertical scaling?",
        "Give an existing node more resources.",
        "I would resize the node only after identifying a constrained resource such as IOPS or heap. A larger machine gives clear headroom but can require a restart and still has a hard ceiling. I would test failover capacity alongside post-resize throughput.",
        "Vertical scaling means adding replicas.",
        ["Can a larger JVM hurt latency?", "A changed heap/GC profile can shift pause time. Measure tails under the workload."],
        ["What changes in the deployment plan?", "Confirm maintenance or a failover path before moving the workload."]
      ],
      [
        "What is horizontal scaling?",
        "Add independent instances and route work among them.",
        "I would add instances for work that can run on independently selected processes. Each request still needs the same authority for shared state. I would measure pool pressure after scaling, since extra nodes can turn a database cap into queueing.",
        "It makes any workload scale linearly.",
        ["How would you prove a JVM boundary?", "Send competing requests to two running processes and inspect one shared durable result."],
        ["Which requests scale most naturally?", "Independent reads or computation that do not serialize on shared state."]
      ],
      [
        "What does stateless mean for an API instance?",
        "Another instance can handle the next request with shared state and the same contract.",
        "I would let any worker handle the next request using the durable session or a verified token. Local caches are useful for performance and should be disposable. Test an instance restart after login and another after a committed booking.",
        "A stateless process cannot use memory.",
        ["Can a stateless worker cache product details?", "Yes, if losing or remapping that cache changes latency only."],
        ["How do you handle a large cart?", "Store cart state in an appropriate shared datastore and carry an opaque reference."]
      ],
      [
        "Why does a JVM lock fail across replicas?",
        "Each process holds a different monitor and memory.",
        "I would trace two calls beyond the servlet process. Each has its own Java monitor, so the first layer that can arbitrate the shared seat is the database row or another common authority. A conditional write plus checked affected-row count protects that invariant.",
        "Make synchronized static and both processes share it.",
        ["Would a static lock help across pods?", "It remains scoped to its JVM."],
        ["What output proves only one winner?", "One success, one conflict, and the persisted owner equals the successful caller."]
      ],
      [
        "What caps the worked estimate?",
        "500 database queries/s at two per request caps it at roughly 250 requests/s.",
        "I would cap the assumed system at 250 requests/s because 500 queries/s supports two queries per request. I would load test closer to 250 and inspect locks and pool wait. The app’s 400/s local capacity does not change the database’s budget.",
        "Two apps always deliver 400 requests/s.",
        ["What does one query per request change?", "It raises the DB ceiling to 500/s under the same assumptions, so the apps may cap it at 400/s."],
        ["Is this exact during a mixed workload?", "No. Weighted query cost and skew lower or vary the effective ceiling."]
      ],
      [
        "When would you scale up first?",
        "When one known machine resource is exhausted and a larger node gives fast headroom.",
        "I would move to a larger node for a measured single-node limit and a short-term release need. I would record price, maintenance, disruption and the next scaling threshold. A resize makes little difference to a transaction serialized on one hot seat.",
        "Always shard before resizing.",
        ["Which baseline is useful before resizing?", "Throughput and p95 alongside utilization of the resource you are buying."],
        ["When would you choose replicas instead?", "Parallelizable load or the need to survive loss of one worker favors replicas."]
      ],
      [
        "How do you avoid a connection storm as pods scale?",
        "Set a fleet-wide database budget and cap each pool.",
        "I would reserve capacity for maintenance and other consumers before dividing database connections among pods. A ramp-up test has to include autoscaler doubling and cold pool initialization. A short acquisition deadline prevents requests from stacking indefinitely.",
        "Give every pod the full pool size.",
        ["With 20 connections reserved out of 100 across ten pods?", "Eight per pod if allocations are equal and no other service shares that quota."],
        ["What should happen when acquisition fails?", "Return an explicit bounded failure and avoid unbounded immediate retries."]
      ],
      [
        "An instance dies after committing a hold. What happens on retry?",
        "The surviving instance reads the durable booking outcome.",
        "I would replay the saved outcome using the caller and the same operation key. The response can be lost after the write commits, so a surviving instance must query the durable request record before considering any new hold.",
        "Recover the booking from the failed instance heap.",
        ["Where is that record written?", "In the same transaction as the hold when both share the datastore."],
        ["How do you detect mismatched retries?", "Store a request fingerprint and compare it before returning the receipt."]
      ],
      [
        "A rollout drops local user sessions. What do you change?",
        "Move session correctness outside the application process.",
        "I would move sessions or their authoritative reference out of the worker’s heap, then drain still-running connections during rollout. I would test an old session through two app versions. Affinity can improve locality but cannot recover state from a failed process.",
        "Affinity alone survives a process crash.",
        ["Do you need to move a parsed token cache?", "No, if it can be rebuilt without altering authorization decisions."],
        ["How would you avoid logout during a key rotation?", "Verify current and recently valid keys under a bounded overlap policy."]
      ],
      [
        "Database CPU is low and pool wait rises. What do you inspect?",
        "Check held transactions, lock waits and the connection cap.",
        "I would inspect database lock wait, transaction age, and application pool acquisition before changing CPU. A long-held transaction can tie up many callers while the DB barely works. I would compare the hottest operation against an unrelated read.",
        "Low CPU proves the database is fast.",
        ["How can a slow remote API cause this?", "Calling it inside a database transaction holds resources during the network wait."],
        ["When does a bigger pool hurt?", "If it sends more concurrent work into the same lock bottleneck."]
      ]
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
        'Day 24 runs a bounded workload and reads latency and error rate. Here add a hypothetical balancer: A has two outstanding requests, B has ten and both are equally healthy. Route a new short request to A under least-outstanding, then drain A on failed readiness. Keep distinct liveness and readiness checks. Design redundant ingress and monitor health probe lag. A single proxy instance can fail even when all backends are ready.'),
      s("hld-load-balancing-selection-and-health", "Choose a target and manage its lifecycle",
        "Round robin rotates through available targets and suits similar request cost and capacity. Weighted round robin gives larger instances a larger share. Least-connections aims to avoid a worker that holds many active flows, useful when flow lifetimes vary. Connection counts are only a proxy for work. A single HTTP/2 connection can multiplex many requests, so an L7 proxy may instead consider outstanding requests or measured latency. Hash-based affinity keeps repeated requests near a chosen target but an unusually busy key can skew load. Use shared session state for correctness because affinity is lost on target replacement.",
        "Trace a browser sending GET /shows followed by POST /holds. The balancer can see HTTP paths only after TLS is terminated at some hop. With termination at an L7 proxy, the proxy can route differently by path and re-encrypt its connection to the service. TLS passthrough normally leaves the HTTP path opaque and lets the backend terminate. This affects certificate ownership, visibility and connection behavior.",
        "Liveness asks whether the process needs a restart. Readiness asks whether it should receive new work. An instance waiting for a compatible schema can be live and unready. Mark X1 unready before draining and give existing requests a finite completion period. A missed response during drain is still ambiguous, so a booking retry keeps its original request key.",
        "If one load balancer owns the only entry point, adding ten app instances leaves a single point of failure. Use redundant entry capacity across independent failure domains and verify failover. Simulate X1 draining and a balancer node failing while U1 and U2 both ask for A1. Readiness should stop new routing to X1, but only the inventory authority decides who wins A1.")
    ],
    steps: ['Client → redundant ingress presents TLS certificate', 'L7 proxy → /bookings routes to ready pool', 'Least outstanding policy → app A handles request', 'Readiness fails → drain A, route new work to B'],
    questions: [
      [
        "What is the job of a load balancer?",
        "Route requests or connections to available backends.",
        "I would define eligible targets and which work the router observes before choosing an algorithm. A routing policy must survive an instance drain and leave enough capacity on the remaining nodes; I would test with uneven request times and failed readiness.",
        "It fixes slow application code.",
        ["What is the simplest healthy policy?", "Round robin is a good baseline for similarly sized targets and work."],
        ["Do retries belong in the LB capacity plan?", "Yes. They increase both ingress and backend work and need a budget."]
      ],
      [
        "How do L4 and L7 differ?",
        "L4 routes transport connections. L7 can route on HTTP semantics.",
        "I would use transport routing for connections whose application protocol needs passthrough. For a host or path policy I would choose application routing at a TLS endpoint and document who authenticates each hop. Upstream expectations can fail when forwarded identity changes.",
        "L4 reads HTTP paths through encrypted traffic.",
        ["Can an L4 TLS router inspect SNI?", "Some can use visible handshake metadata, but it cannot read encrypted HTTP paths on a passthrough connection."],
        ["What must an L7 backend trust?", "Only authenticated ingress metadata from the stated trust boundary."]
      ],
      [
        "When is weighted round robin helpful?",
        "When backend capacities differ and request costs are comparable.",
        "I would start with sustainable throughput weights, such as 2:1 for targets that can safely process comparable work at that ratio. Then I would compare queueing during rollout and disable routing to unready targets. A weight does not correct slow outlier requests by itself.",
        "Use ping time as the only capacity measurement.",
        ["Does 2:1 mean exactly every third request goes to B?", "It describes allocation over time. Policy and request grouping affect short intervals."],
        ["When reassess the weights?", "After resource, code, or request-mix changes that alter measured capacity."]
      ],
      [
        "Why use readiness checks?",
        "They gate new traffic to a backend that can serve it now.",
        "I would gate new requests on readiness and use separate liveness to decide whether a process should restart. A ready target can be drained deliberately. Probe timeouts and thresholds need tuning so one shared transient fault does not remove every target at once.",
        "A running PID is always ready.",
        ["What does liveness test during startup?", "Process health, with an appropriate startup allowance before restarting."],
        ["Why avoid a deep synchronous DB probe on every tick?", "It can add load and take healthy degraded endpoints out together."]
      ],
      [
        "What changes at TLS termination?",
        "The proxy becomes the TLS endpoint and can inspect HTTP.",
        "I would identify the proxy as the client-facing TLS endpoint and renew its certificates there. If sensitive traffic crosses another trust boundary, I would re-encrypt and authenticate the backend hop. A forward-header contract must say what identity each service can rely on.",
        "The backend automatically knows the original client TLS identity.",
        ["Where is the HTTP path visible?", "At the terminating proxy and at any endpoint that receives decrypted HTTP."],
        ["Does termination preserve mutual TLS identity automatically?", "The backend needs an explicit trusted design for forwarding the verified principal."]
      ],
      [
        "What is the risk of sticky sessions?",
        "Uneven load and lost continuity when the target disappears.",
        "I would keep correctness-critical sessions accessible to every target, then choose affinity only for performance. A user stuck to a hot target can skew utilization. A target crash is an acceptance test for state continuity, especially during a rollout.",
        "Stickiness is durable session storage.",
        ["What could justify short-lived affinity?", "A local cache or established connection may improve latency."],
        ["What does session failover require?", "A durable or otherwise shared session contract that survives remapping."]
      ],
      [
        "How do you avoid an ingress single point of failure?",
        "Run redundant ingress and test node or zone failure.",
        "I would deploy redundant ingress in independent failure domains and test the stable address and routing control plane. Routing replicas must each have enough capacity after a peer fails. The app having replicas does not protect users who cannot reach ingress.",
        "One proxy is safe because the app has replicas.",
        ["What is a useful drill?", "Remove one ingress node during load and check new connections, errors and capacity."],
        ["Can DNS itself be the recovery bottleneck?", "Yes. Client caching and stale records can delay use of replacements."]
      ],
      [
        "A opens fewer connections than B but is busier. Why?",
        "Connections and in-flight requests can be very different.",
        "I would measure active requests at the layer serving HTTP. One multiplexed connection can carry ten requests while many idle connections carry none. Least connections may work for comparable TCP flows; concurrent work and latency are better inputs for variable HTTP requests.",
        "Fewest TCP connections means least application work.",
        ["Where should the metric be collected?", "At the proxy or application boundary where the request duration is visible."],
        ["What if measuring current work is delayed?", "Use bounded updates or a simpler algorithm, and test tail latency under skew."]
      ],
      [
        "What happens to an in-flight booking during drain?",
        "Allow it to finish within the drain window or surface an uncertain result.",
        "I would stop new traffic to the target and permit in-flight work until its grace deadline. If the client loses the response after commit, it should replay through a surviving worker with the original key. I would verify both the recorded state and the observed response.",
        "Drain cancels all prior database writes.",
        ["Can connection termination roll back a committed write?", "No. Transport loss does not replace application reconciliation."],
        ["What determines a sensible drain window?", "Longest permissible request duration, connection protocol and deployment grace period."]
      ],
      [
        "When can a health check take down every healthy worker?",
        "When a shared dependency failure drives all targets unready.",
        "I would avoid readiness criteria that convert a single shared dependency fault into total removal when degraded reads can still meet their contract. Use high-value probes, thresholds and targeted fallback. Test recovery as well as the failure to limit synchronized retries.",
        "Every reachable dependency must always be part of liveness.",
        ["Which route might still be healthy?", "Cached catalogue reads can often tolerate the shared database temporarily being unreachable."],
        ["Could a booking claim use that fallback?", "It must reach the authoritative write path or decline to confirm."]
      ]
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
        'Redis can expire individual keys by TTL and separately evict keys when maxmemory requires space. allkeys-lru approximates LRU across all keys. volatile policies operate on expiring keys, and noeviction rejects relevant write commands under memory pressure. Choose policies by data purpose, separate caches from durable coordination state and monitor evictions and rejected writes.',
        'Imagine filling seat-map:42 from the database with a 10-second TTL. A second GET can use that copy while it exists. At 10 seconds, expiry makes it unavailable even if memory is mostly empty. With allkeys-lru, allocation pressure can evict that same key at 4 seconds. Both paths may look like a miss to the caller. Compare Redis expired_keys and evicted_keys counters and origin reads to identify the likely cause at the instance level.',
        'Suppose U1 confirms A1 while Redis is unavailable. The booking service still commits to its database and handles seat-map invalidation separately. U2 may see an old hint when Redis recovers, but its claim must fail against the database. If Redis loses many keys together, let one bounded loader refill each hot key. Applying noeviction alone would still leave Redis outage, restart and failover behavior to design.'),
      s('hld-cdn','Edge caching',
        'A CDN caches responses close to users. Cache immutable catalogue images by a versioned URL and route cache misses to the origin. The origin serves dynamic ownership claims. Cache keys need the actual representation dimensions such as language and encoding, with deliberate rules for authorization and user-specific content.',
        'A buyer in Mumbai requests /poster/show-42.v3.jpg. The edge misses and fetches it from the origin. The next nearby buyer hits the same cached object. Publishing v4 gives clients a new URL and leaves the immutable v3 object intact. A personalized GET /my-bookings needs a private cache policy so the next buyer cannot receive the first buyer’s receipt.'),
      s('hld-http-cache','HTTP freshness and validators',
        'Cache-Control max-age specifies freshness. no-cache allows storage and requires validation before reuse. no-store directs caches against storage. A client can send If-None-Match with an ETag and reuse its saved body when the server returns 304. Vary names request headers that select a representation. Set private policy on personalized responses.',
        'A catalogue response has max-age=60 and ETag "r7". At age 20 a cache can reuse it. At age 70 it revalidates with If-None-Match "r7". An unchanged record yields 304 without a new body. If the record changed, the origin sends a new body with ETag "r8". With Vary: Accept-Language, an English response cannot satisfy the matching request for a different language.'),
      s('hld-stampede','Protect the origin on a miss burst',
        'When a popular key expires, thousands of callers can miss together. Coalesce refresh to one owner with a bounded lease, add expiry jitter across keys and consider a stale placeholder where the product allows it. Use token-checked release so a slow loader cannot delete a successor lock. A cache outage still requires origin admission control.',
        'Assume 100 requests miss seat-map:42 together. A single loader fetches the map while the others wait briefly or receive an allowed stale copy. If its lease expires and a second loader publishes version 9, the first loader must neither remove the second loader’s lock nor overwrite version 9 with its late version 8. Token-checked release protects the lock and version-checked publication protects the value.'),
      s('hld-ttl','Expiry and invalidation',
        'TTL bounds reuse of that cached entry. Invalidate after commit to avoid promptly recaching the old value. A loader that started before the commit can still publish old data after eviction. If the freshness contract needs more, use versioned keys or a monotonic generation fence and test that race. CDN behavior, HTTP headers and stampede are covered here as separate design material.',
        'Assume a map loaded at t=0 expires at t=30. A booking commits at t=10. With a successful post-commit invalidation, the next cache miss reads the new map. If invalidation is lost, this copy can still show the old map until t=30. A separate slow pre-commit loader could start a fresh TTL on old data, so compare its version with a minimum accepted revision before filling.'),
      s("hld-caching-cache-trace", "Trace a stale fill after a successful write",
        "Suppose a cache miss starts reading free seat A1 at DB version 7. U1 commits the hold at version 8 and the application deletes the cached item. The slow first reader finishes after the delete and can refill version 7. The order of delete and commit is better than deleting first, but it cannot prevent every late fill. Keep a per-key minimum accepted version or validate before install where staleness matters. For cheaper browse, agree on bounded TTL and document the resulting staleness instead.",
        "Try the same example with a missing seat and with a storage timeout. The absence may be cached briefly if the policy allows it. A timeout leaves the state unknown and should not become a cached absence. Observe hits, fill duration, stale rejections, origin error and eviction rate. A high hit rate on catalogue images can mask a seat-map stampede, so check per namespace. Day 22 practices one cache-aside process, while the distributed cache case adds routing, replica lag and ownership changes.")
    ],
    steps: ['Browser → seat service reads cache', 'Miss → load authoritative seat and save with expiry', 'Booking transaction → commits ownership then invalidates', 'Stale display → claim still checks database and returns conflict'],
    questions: [
      [
        "What is cache-aside?",
        "The app loads and fills only on a miss.",
        "I would trace a hit and a miss from the seat-map handler. A miss loads and refills a bounded copy; only an authoritative write can claim the seat. The important failure is a stale display after a commit, so I would test a conflicting claim with the cache still warm.",
        "The cache is the source of truth.",
        ["What sets the TTL?", "The promised freshness, update rate and origin load budget."],
        ["Who owns a read-through load instead?", "The cache-facing component fetches the miss rather than the caller coordinating the two stores."]
      ],
      [
        "How does eviction differ from TTL?",
        "TTL expires by time. Eviction responds to a memory policy.",
        "I would separate expiry from memory-pressure behavior in Redis. A key can disappear before its TTL because of eviction, and a non-expiring key may still be evictable under an allkeys policy. I would monitor evictions and rejected writes to distinguish the two.",
        "An LRU cache requires one identical TTL.",
        ["Does volatile-lru consider persistent keys?", "No. Its candidates are expiring keys."],
        ["What happens under noeviction at the limit?", "Commands needing additional memory can fail; the app must handle that result."]
      ],
      [
        "When should you use a CDN?",
        "For cacheable content requested across locations.",
        "I would put immutable public assets on the edge with versioned URLs. Dynamic or personalized data needs a cache key and reuse policy that respects who may see it. The operational test is a stale or unauthorized variant on an edge cache hit.",
        "A CDN should cache private booking results for everyone.",
        ["Is a catalogue image usually safe to version?", "Yes, if changing its bytes produces a new public URL."],
        ["What happens if Vary omits the language?", "An edge can reuse a response for a different requested language."]
      ],
      [
        "What does If-None-Match buy?",
        "A client can reuse a body when its validator still matches.",
        "I would send the current representation validator on a stale cached read. If the origin returns 304, reuse the stored body and apply updated metadata. Validate the appropriate variant, since a matching validator for another representation cannot justify private or incorrect reuse.",
        "A 304 contains the full body.",
        ["Can a 304 carry a full response body?", "No. It tells the client to use its existing selected representation."],
        ["Is this the same as a fresh cache hit?", "No. A fresh response may be reused without contacting origin under policy."]
      ],
      [
        "How does write-back change failure semantics?",
        "It can acknowledge before the source write is durable.",
        "I would avoid acknowledging before durability unless the product explicitly accepts the risk and the buffer can be replayed. For a write-back design I would record ordering, checkpoint and restart behavior. An acknowledged change disappearing after a buffer crash is the failure to test.",
        "The acknowledged change always survives any buffer crash.",
        ["Does write-through remove every dual-write race?", "No. Define which store commits first and what recovery repairs the other."],
        ["What tends to be safer for seat ownership?", "Commit authoritative ownership before updating or invalidating the advisory cache."]
      ],
      [
        "What race remains after invalidate-after-commit?",
        "A slow old read can refill the cache after the delete.",
        "I would trace the slow reader at version 6 that began before a version 7 commit. Its later cache fill can resurrect old data after deletion. I would use a version watermark and reject older fills, then prove it with a two-request interleaving.",
        "Deleting after commit makes stale reads impossible.",
        ["Where can the generation live?", "In an authoritative version or metadata that survives expiry of the cached value."],
        ["Does TTL still help?", "It bounds reuse for the entries accepted under the freshness policy."]
      ],
      [
        "How do you keep a cache outage from becoming a database outage?",
        "Bound concurrent fallback and selectively serve permitted stale content.",
        "I would define a strict origin budget and decide which callers may see a cached stale copy. Coalesce misses, cap fallback concurrency and watch database pool wait during a full cache flush. Unbounded fallback can make a cache failure take down the authority.",
        "Always bypass with unlimited database reads.",
        ["Should every request wait for a refresh?", "Only inside a bounded deadline and where the contract permits it."],
        ["Which traffic gets protected first?", "Correctness-critical writes and individually important reads get explicit capacity."]
      ],
      [
        "One hot key expires at peak. What helps?",
        "Coalesce refresh and wait within bounded budgets.",
        "I would elect one bounded refresh owner for the hot key and let eligible readers use an acceptable prior value. The refresh lease needs a token so an old loader cannot release the next owner’s lock. I would test expiry during a slow origin response.",
        "Set the same longer TTL for every key.",
        ["Does jitter fix one viral key?", "It spreads expiration across keys but that one key still needs coalescing or safe copies."],
        ["What if the refresh owner dies?", "Its lease expires. A new holder can refresh using a newer token and version check."]
      ],
      [
        "A cached seat says free after payment. What does booking do?",
        "Read or claim at the authoritative database.",
        "I would explain that a browsing result was informational and use the guarded write to determine ownership. A conflict keeps the first reservation intact and tells the client to refresh. I would verify no extra charge, event or owner change on the losing request.",
        "Use the cache because it is fastest.",
        ["Should the cache hit avoid checking ownership?", "No. It is safe only as a display hint."],
        ["Which check is useful in a regression test?", "Assert both API conflict and exact final owner when the cache says free."]
      ],
      [
        "Why might Redis start rejecting writes without expiry jumps?",
        "The memory limit and eviction policy may reject the command.",
        "I would inspect maxmemory, the configured policy and the size of the attempted command. An expired-key count alone cannot explain a refusal from a write policy or a persistent-key-heavy cache. I would inspect both eviction rate and command error counters.",
        "A failed Redis write always means a network outage.",
        ["What if volatile eviction has no expiring candidates?", "It can reject growth because it has no eligible keys to remove."],
        ["Is every rejected Redis write safe to retry immediately?", "No. Retrying into persistent memory pressure amplifies load; apply a bounded policy."]
      ]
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
        'Relational storage suits join-heavy booking data and shared transactional constraints. A document, key-value or wide-column system can suit known access patterns and high partition-local throughput. Some NoSQL systems support transactions, and SQL engines can scale in several ways. Write the queries and invariants before choosing an engine. Days 12–16 work with the relational booking schema.',
        'U1 requests seats A1 and A2 as a group while U2 already holds A2. A relational transaction can reject the group and roll back A1. A key-value design can work if its chosen partition and transaction features enforce the same all-or-nothing guarantee. A separate denormalized catalogue keyed by show can serve browsing even while its availability projection is behind.'),
      s('hld-indexes','Index for the query and inspect execution',
        'For a query filtering on show_id and a starts_at range and ordering by starts_at, a B-tree beginning with show_id then starts_at can narrow the scan and provide order. Use EXPLAIN to inspect chosen paths and estimates. EXPLAIN ANALYZE actually runs the statement and reports observed rows and timing. Run write analysis safely against disposable data or an explicit rollback where appropriate. Each added index costs space and write maintenance.',
        'For show 42 and a Saturday time window, the index can jump to the first matching (42, start time) entry, scan through the upper bound in order and fetch the matching rows. Compare a representative narrow request and a broad request with EXPLAIN (ANALYZE, BUFFERS) on safe SELECTs. A planner can legitimately choose a sequential scan for a broad range with high heap-read cost.'),
      s('hld-replication','Choose the right replica for the operation',
        'A primary can commit before an asynchronous replica applies the transaction. Route authoritative booking and immediate post-write ownership reads to the primary or wait for an explicit replay watermark. A slightly stale catalogue can use replicas. A failover policy must fence the old writer and document possible acknowledged data loss under asynchronous replication.',
        'The primary returns U1’s receipt at version 13 while a replica has applied only version 12. A seat-map request can tolerate the stale result under its contract. Route the receipt read to the primary or wait for the replica to reach version 13 within a deadline. If a replica is promoted while still at 12, fencing prevents a second writer and reconciliation must account for the potentially missing acknowledged write.'),
      s('hld-sharding','Place queries near their data',
        'A shard owns a subset of keys across servers. A local partition can still live within one server. Group seat inventory for one show with a show shard key to make a multi-seat hold local. A hit show can overload a single shard. Queries across many shows can fan out, merge result order and suffer tail latency. A separately maintained search projection can handle catalogue discovery. Day 21 discusses partitions, indexes and replicas. It has no shard-key lab.',
        'Route show 42 to shard A and show 43 to shard B. A2 and A3 for show 42 update in one transaction on A, while a city-wide browse reads a search projection instead of making every shard sort results. If show 42 alone saturates A, cap arrivals into its ownership path before splitting its seats and taking on a cross-shard hold protocol.'),
      s('hld-consistent-hashing','Move key ranges deliberately',
        'Hash nodes and keys onto the same ordered ring and take the first node clockwise, wrapping to the first point. Add a node at position 40 between nodes at 20 and 60. Keys in (20,40] move to the new node while the rest keep their prior owner. Virtual nodes scatter each physical node at many positions and smooth normal assignment variance. They do not split the load of one hot logical key. Day 21 practises a hash-ring algorithm in the DSA lane.',
        'For an illustrative ring with positions 20 and 60, a key at 35 belongs to 60. After inserting 40 it belongs to 40, while a key at 55 still belongs to 60. Position 99 wraps to 20. If those keys represent authoritative records, copy data and switch the routing epoch before the new node can confirm writes. The ring computes ownership and the migration protocol transfers it safely.'),
      s("hld-databases-storage-trace", "Work through a query and an ownership transition",
        "Assume a show table has 100,000 rows and venue V1 matches 200. An index matching venue and start time can find a small range and provide the requested order. If V2 matches 80,000 rows, a sequential scan may need fewer random heap reads. Compare returned rows, actual loops, and examined buffers before concluding the planner is wrong. The numbers here illustrate selectivity; the real break-even depends on physical layout, cache state and the query.",
        "For a sharding trace, put every row of show 42 on shard S1 and hold A1 and A2 atomically there. If S1's async replica has applied version 12 and U1's hold response carries 13, the replica may serve a browsing hint but cannot serve that receipt until it reaches 13. During resharding, record a cutover epoch and fence S1 before S2 can confirm. Comparing counts alone misses a swapped owner, so compare key-level state and write watermarks and run a retry during cutover.")
    ],
    steps: ['Booking API → guarded write on the show shard primary', 'Seat-map GET → allowed read replica', 'Search API → asynchronously updated catalogue projection', 'Version check → immediate confirmation uses primary'],
    questions: [
      [
        "When is SQL a good starting point?",
        "When related data and transactional constraints are central.",
        "I would keep booking writes in one SQL transaction, using a unique seat key and a conditional update. Splitting the invariant across databases makes correctness more expensive, so I would measure the write bottleneck before splitting ownership.",
        "SQL is always superior to NoSQL.",
        ["What if a conditional update reports zero rows?", "Treat it as a conflict or missing seat, using the API contract to distinguish them."],
        ["What belongs outside that transaction?", "Provider calls and event delivery. Commit the outbox record with the state change."]
      ],
      [
        "What does an index trade off?",
        "Faster suitable reads for write work and storage.",
        "I choose indexes from actual filters and sort order. An index on show and seat narrows a seat lookup, but every new index adds writes and storage, so I would compare read savings with the measured update cost.",
        "Index every column.",
        ["Why put show first?", "The same prefix can support queries that filter by show alone."],
        ["Can an index save an unselective query?", "Often no. Fetching most rows through it can cost more than scanning."]
      ],
      [
        "What does EXPLAIN ANALYZE add?",
        "It shows observed execution alongside planner estimates.",
        "I compare estimated and actual rows at each node and account for the loop count. I would run a safe representative query first because the ANALYZE variant executes it, including side effects for writes.",
        "EXPLAIN ANALYZE is always read-only.",
        ["What suggests a cardinality-estimate problem?", "A large gap between estimated and actual rows high in the plan."],
        ["What does BUFFERS add in PostgreSQL?", "It reports buffer activity and helps distinguish cache hits from reads."]
      ],
      [
        "What should an asynchronous replica answer?",
        "Reads whose allowed staleness exceeds possible lag.",
        "I route stale-tolerant reads to replicas under a lag budget. A fresh receipt needs the authority or a replica proven caught up to its commit, because otherwise the customer can see a successful charge as pending.",
        "A replica sees every committed write immediately.",
        ["Which signal can let a replica serve the receipt?", "A replay position at or beyond the receipt's commit watermark."],
        ["How do you stop fallback from overloading the primary?", "Budget fallback traffic, prioritize receipts and shed optional reads."]
      ],
      [
        "How do you choose a shard key?",
        "Prefer balanced writes and locality for the invariant and queries.",
        "I choose the key around ownership and access locality. Show ID co-locates multi-seat holds but can concentrate one popular show, so I would measure skew before introducing seat buckets and cross-bucket coordination.",
        "Use any random key and all joins stay local.",
        ["What query gets harder with hash-by-show?", "Listing a user's bookings across shows needs an index or a projection."],
        ["When would venue ID be worse?", "A busy venue concentrates all of its shows on one shard."]
      ],
      [
        "How are virtual nodes useful?",
        "They distribute each physical node over several ring ranges.",
        "I map multiple ring positions to each node so losing one node spreads its key ranges among several surviving nodes. A single popular key still has one owner, so I treat hot-key relief as a separate mechanism.",
        "Virtual nodes make a hot key disappear.",
        ["How do you weight unequal nodes?", "Assign more ring positions to higher-capacity nodes and verify the actual load balance."],
        ["What defines a node failure domain?", "Place replicas on distinct hosts or zones, even if two tokens are adjacent."]
      ],
      [
        "What happens on resharding?",
        "Some keys move and requests must follow new ownership safely.",
        "I copy a snapshot, replay changes and validate the target before switching the routing epoch. I keep one authoritative writer and reject stale epochs because dual authority can acknowledge conflicting updates.",
        "Just deploy a new hash and discard old values.",
        ["What proves the copy caught up?", "Compare replay watermarks and validate representative row hashes at the same point."],
        ["How do old clients learn the new owner?", "Reject the stale routing epoch and force a refresh."]
      ],
      [
        "A buyer cannot see a payment that just completed. Where do you check?",
        "Check whether the response read came from a lagging projection or replica.",
        "I would look up the payment intent and committed state on the authority, then check the projection watermark. I would leave the payment in an explicit pending state if only the provider knows, since a second charge can turn lag into a financial incident.",
        "Retry the payment to force a fresh read.",
        ["What if the callback arrived before the projection?", "Correlate by provider reference and wait for or rebuild the projection."],
        ["What if the provider and local state disagree?", "Reconcile the original intent against provider evidence."]
      ],
      [
        "The planner chooses a sequential scan. Is it wrong?",
        "A scan can be cheapest when many rows qualify.",
        "I would compare selectivity, table size and actual buffer use before changing the index. For a broad query, sequential access can be cheaper, so I only intervene when representative measurements contradict the plan.",
        "An index must always be used.",
        ["How can a skewed value affect the decision?", "A common value may select enough rows that the scan is genuinely cheaper."],
        ["What if estimates are stale after a data load?", "Refresh table statistics and rerun the representative query."]
      ],
      [
        "A single show dominates writes. What is the next move?",
        "Measure where contention occurs and regulate admission.",
        "I would first cap admission to the hot show and inspect lock contention versus raw capacity. I would split seats only after defining how adjacent bookings remain atomic, since a hash ring alone cannot spread one owner key.",
        "Add more read replicas to unblock the hot write row.",
        ["What could you split first without changing ownership?", "Cache or replicate catalogue and availability hints."],
        ["How do you bound cross-bucket holds?", "Scope supported groups to one authority or introduce a deliberate coordination protocol."]
      ]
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
      'Suppose two regions both receive a request for A1 after the link splits. If both sides independently confirm, each can tell a different user they hold the only seat. Give writes to the side with valid authority, for example a consensus majority, and reject or queue attempts on the isolated side. Browsing can show clearly advisory cached availability. Day 25 studies this booking-path choice during a partition.'),
      s("hld-cap-partition-trace", "Keep one owner while a region is isolated",
        "The slogan “pick two out of three” hides the condition. Consider two serving sides that lose communication while both can still receive traffic. To return a successful claim everywhere, each side would have to answer without knowing what the other accepted. If both sides could sell A1 independently, linearizable ownership fails. You cannot assume the network never partitions, and CAP does not say every successful request during a healthy period must trade away one property.",
        "Trace U1 claiming A1 in a region whose leader still reaches a majority. The authority commits version 13. A replica across the split remains at version 12 and still sees the seat as free. It can return a browse hint within the declared policy. When U2 asks it to confirm A1, it fails closed because the region cannot prove ownership. Once the link heals, the replica installs version 13 and an attempt to claim A1 conflicts. If an old leader is restarted, its outdated term must prevent confirmation.",
        "A degraded API should distinguish no quorum from a legitimate conflict. A 503 can tell the client to retry later with the same idempotency key. It does not count as completing a claim under CAP's availability requirement. If regions sell disjoint preallocated rights, each has a safe subset of local work, but moving those rights across the split cannot be an uncoordinated decision.",
        "Test both client histories and persisted state. If both customers saw success but reconciliation kept one row, the invariant was already violated. Record terms and acknowledged operation order. Contrast the design with a mergeable count, where adding both regional increments can be fine because that operation has a separate invariant.")
    ],
    steps: ['Region A and B → lose communication', 'Both users → ask to claim A1', 'Authoritative side → conditionally commits one owner', 'Isolated side → returns unavailability; stale browse stays advisory'],
    questions: [
      [
        "What is C in CAP?",
        "Linearizability of the operations being discussed.",
        "For seat ownership I want a read after a completed claim to observe that claim or a later one. I use a single fenced authority or a linearizable quorum because an isolated replica can return stale availability.",
        "It means any ACID constraint.",
        ["Can a read overlapping a write see the old state?", "Yes, if the read can be ordered before the write."],
        ["Does SQL alone guarantee this for replicas?", "No. The read and replication path determines the guarantee."]
      ],
      [
        "What is A in CAP?",
        "Requests at non-failing nodes eventually receive usable responses.",
        "I evaluate availability per operation during a split. A healthy endpoint that rejects claims because it lost authority is intentionally withholding that operation, so I track browse and claim separately.",
        "It means 99.9% availability.",
        ["Does a low latency error preserve CAP availability?", "It may meet an operational latency objective, but it did not perform the requested operation."],
        ["What about a node that has crashed?", "CAP availability is stated for requests to non-failing nodes."]
      ],
      [
        "What is misleading about pick two of three?",
        "The C-versus-A choice arises under partition assumptions.",
        "I model a network split rather than listing database traits. Once the two sides cannot coordinate, I can preserve one winner or let both sides respond independently, so I explicitly choose by endpoint.",
        "Select CA and network splits disappear.",
        ["Does normal-operation write latency appear in this choice?", "No. PACELC addresses that separate trade-off."],
        ["What exactly is partitioned in the example?", "Communication between authorities or replicas is unreliable while they can still receive requests."]
      ],
      [
        "Why can seat browsing stay up when claims stop?",
        "Browsing displays an advisory view and can tolerate staleness.",
        "I serve cached catalogue or a clearly stale seat map while sending ownership changes to the authority. A browse cache can remain useful, but showing its data as a confirmation would misrepresent the booking guarantee.",
        "Cached available means safe to confirm.",
        ["What should the UI do when checkout is isolated?", "Disable or reject confirmation with an actionable retry state."],
        ["Which map data can continue to change?", "Locally known browse information, subject to its declared freshness policy."]
      ],
      [
        "How can a quorum preserve the invariant?",
        "Allow a majority-backed leader to make an authoritative commit.",
        "I put the claim in a consensus-backed ownership path with a majority commit. Quorum intersection alone is insufficient if an old leader accepts writes, so I enforce the current term and correct read protocol.",
        "W plus R is enough for any system.",
        ["How many nodes must acknowledge in a three-node majority?", "Two. A majority of three nodes is two, so any two acknowledged writes overlap with any two-node read and the latest value is always seen."],
        ["What happens after an old leader loses its quorum?", "It must stop confirming writes and be rejected wherever fencing is enforced."]
      ],
      [
        "How should the isolated region respond?",
        "Return explicit unavailability or queue without claiming success.",
        "I would return explicit unavailability for a new claim and keep read-only functions separate. I would retry against the authority only under a bounded budget using the same request identity, since a timeout may conceal a committed claim.",
        "Tentatively tell users they definitely won.",
        ["What if the client has an ambiguous previous claim?", "Look up its existing intent at the authority before attempting another."],
        ["Why avoid immediate retries on every client?", "They can amplify the outage and exhaust the healthy region."]
      ],
      [
        "What would an available mergeable design look like?",
        "Accept local updates to an explicitly mergeable value.",
        "I allow independent updates only where a defined merge preserves the business rule. Region-owned non-overlapping inventory or additive counters can fit, while letting either side sell the same seat cannot preserve exclusivity.",
        "A seat can be merged by last-writer-wins without harm.",
        ["Can last-write-wins repair two confirmed bookings?", "It can select a stored winner but cannot retract both promises safely."],
        ["What makes escrow allocations workable?", "Each region can spend only its preallocated disjoint rights."]
      ],
      [
        "Both regions confirmed A1. What broke?",
        "The one-owner promise was violated during the split.",
        "I would stop new confirms on the unsafe path, preserve both acceptance records and reconcile customers. A local primary or stale leader acted beyond its authority, so I would add fencing and inject a network split before restoring traffic.",
        "The system is correct because the final row has one owner.",
        ["Does a unique constraint in each region prevent this?", "No. It constrains rows only within each independent database."],
        ["What timeline evidence matters?", "The acknowledged claims, leader terms, commit positions and replica connectivity."]
      ],
      [
        "A server can talk to some nodes but not others. What matters?",
        "Whether it can reach the authority required by the operation.",
        "I reason from whether each side can reach the current authority and commit quorum, including asymmetric links. I would exercise reads separately because a reachable follower can still be too stale for confirmation.",
        "Any reachable replica can become primary.",
        ["Does connectivity to one of three replicas suffice for a write?", "It does not meet a majority of two."],
        ["Can a health probe establish authority?", "No. It needs role and term information from the ownership protocol."]
      ],
      [
        "How do you test this interview answer?",
        "Cut inter-region connectivity and issue concurrent claims and reads.",
        "I would automate a split with U1 and U2 both racing for A1, then verify that only a committed winner is acknowledged. I also check behavior after healing, since delayed requests and leadership changes expose bugs that a final row check can miss.",
        "Kill one idle process and that proves CAP behavior.",
        ["What do you record besides the final row?", "Acknowledgements, terms and operations before, during and after the split."],
        ["What must remain usable at the edge?", "Browse, if its independent stale-read policy allows it."]
      ]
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
      'A region split then exposes the separate decision of whether to block the write or accept a mergeable local change. Compare failure behavior and observed tail latency independently. Waits for replication can increase tails before the network is judged partitioned.'),
      s("hld-pacelc-normal-and-partition", "Compare the healthy and split paths",
        "Use a contract per operation. A healthy booking claim may wait for a remote durable copy to reduce acknowledged-write loss during regional failure. A nearby read replica might serve catalogue data immediately because the UI can tolerate it being behind. CAP addresses the split case; it alone does not explain the normal-operation latency cost of remote acknowledgement.",
        "Assume the local path takes 25 ms and a cross-region acknowledgement makes that path take 95 ms in one illustrative trace. The difference is 95 − 25 = 70 ms for this trace. The diagram's separate 80 ms round-trip assumption illustrates a possible network cost; neither is a measured production latency. Real responses include queueing, number of rounds and the distribution of remote response times. Compare the p95 and p99 of the complete commit path under load.",
        "Trace U1's A1 commit reaching the local authority while the nearest replica for U2 still shows the prior version. In the healthy case, U1's receipt can carry a commit watermark and wait up to its deadline for the remote replica to catch up, or read the authority. In the split case, the isolated region can show a stale map but cannot confirm a claim. If losing a locally acknowledged write during failover is unacceptable, the write acknowledgement path needs the corresponding durability contract.",
        "Propose a test with latency injection, a lagging reader and a dropped link. Compare time to acknowledgement, time until a receipt can be read across regions, and whether every acknowledged claim remains recoverable. A faster healthy path earns its latency improvement only if its loss and stale-read behavior meet the product's needs.")
    ],
    steps: ['Healthy request → local read or coordinated write', 'Coordinated write → waits for remote acknowledgement', 'Partition → authoritative operations rely on reachable agreement', 'Read policy → allowed stale browse or explicit failure'],
    questions: [
      [
        "What is PACELC?",
        "Partition: availability or consistency. Else: latency or consistency.",
        "I use PACELC as two questions: during a partition can this operation remain available without sacrificing consistency, and during healthy operation is the remote coordination worth the latency? I answer per request type so a fast replica cannot accidentally confirm a seat.",
        "It is a replacement for a service-level objective.",
        ["Can a catalogue read and a claim differ?", "Yes. They may use distinct data paths and guarantees."],
        ["Which side covers a healthy slow link?", "The else branch covers the normal latency-versus-consistency trade-off."]
      ],
      [
        "When is it more useful than CAP alone?",
        "When healthy-path coordination cost matters.",
        "I use the model when a design discussion focuses only on outages. Healthy cross-region acknowledgements also affect tail latency, so I document what I give up with local acknowledgement before optimizing the path.",
        "Only when the network is already down.",
        ["Is it a datastore benchmark?", "No. Benchmark the configured path under actual workload."],
        ["Why look at p99?", "Remote fan-out and retries often show up in the tail before averages move."]
      ],
      [
        "What can make a local read stale?",
        "Asynchronous replication has not applied the last write yet.",
        "A replica can have received the log without applying the latest commit. I would check a replay watermark before sending it a freshness-sensitive read, since a reachable replica with a full backlog can still show old state.",
        "A replica read is always up to date if it returns fast.",
        ["What is a safe fallback when the watermark is behind?", "Use the authority or explicitly return pending if that matches the contract."],
        ["How can lag occur without a network failure?", "A busy replica can receive updates faster than it applies them."]
      ],
      [
        "What makes the 80 ms relevant?",
        "It is communication latency on a required path.",
        "I treat the assumed remote RTT as a cost on the acknowledgement path, not as the whole request duration. I would instrument the commit span because extra rounds, queueing and slow replicas can make the actual tail larger.",
        "Add exactly 80 ms to every request regardless of its policy.",
        ["Does fire-and-forget remove the remote RTT from the response?", "Yes, if the response contract permits acknowledging before that replication."],
        ["What must be stated with the 80 ms?", "Whether it is a round trip and which region pair it describes."]
      ],
      [
        "Can one system have different answers?",
        "Yes. Inventory confirmation and catalogue browse can have different policies.",
        "I would document separate guarantees for catalogue reads, claims and receipts. Sharing one datastore does not make those paths equivalent, and a failover rule that permits stale reads for one cannot silently be inherited by another.",
        "Every product must have one universal label.",
        ["Which path can use a freshness TTL?", "Display hints where staleness is allowed."],
        ["Which choice must remain stable through failover?", "The claim's single-authority guarantee."]
      ],
      [
        "What does asynchronous acknowledgement give up?",
        "It can return before a remote copy is durable or visible.",
        "I could acknowledge after a local commit if the business accepts a bounded loss window on regional failure. Without remote durability the commit can disappear across failover, so I define the recovery point objective and test it.",
        "It is always equally durable after failover.",
        ["What metric describes that loss window?", "Recovery point objective, measured against acknowledged updates."],
        ["What is separate from data loss?", "Recovery time objective, or how long service restoration takes."]
      ],
      [
        "What evidence would change your trade-off?",
        "Compare observed latency and stale-result rates against the product targets.",
        "I would compare end-to-end p95 and p99, replica replay delay and failure recovery under load. If the observed loss or stale-read window exceeds the product contract, I pay for stronger coordination even if averages rise.",
        "Choose the lowest average response time.",
        ["What workload should this trial include?", "Realistic write bursts, cross-region reads and an outage during active writes."],
        ["Which customer-visible errors matter?", "Lost confirmations, stale receipts and explicit unavailability within the defined SLO."]
      ],
      [
        "A write is 25 ms locally and 95 ms synchronously. What do you tell product?",
        "Share both measured costs and the durability/visibility difference.",
        "I would say the assumed synchronous path adds 70 ms, and relate that cost to the promise about losing accepted writes. I would validate both percentile distributions before picking one and reserve the slower path for operations that need it.",
        "95 ms proves there is a partition.",
        ["Can we move everything to the slower path?", "Only after confirming the latency budget and actual correctness needs for each operation."],
        ["Why is 95 minus 25 not a universal overhead?", "It is a difference between two illustrative path measurements."]
      ],
      [
        "A user wants immediate confirmation in another region. What can help?",
        "Route to authority or wait for the returned version at the replica.",
        "I would return a commit watermark with the receipt so the other region can wait briefly for replay or read from the authority. If neither is reachable, I report pending or unavailable, since a stale replica cannot invent an immediate confirmation.",
        "Increase TTL on the stale read.",
        ["What must the token identify?", "The relevant partition or timeline and commit position."],
        ["What stops a long cross-region wait?", "The request deadline and a clearly defined fallback."]
      ],
      [
        "How would you compare test results under a split?",
        "Test who can commit and what callers receive on each side.",
        "I would test the healthy latency distributions and then isolate a region while recording claims, replica reads and lost acknowledgements. A healthy latency win is worthwhile only when the split behavior still matches the promised durability and ownership.",
        "Run one benchmark and label the system AP.",
        ["Why measure allowed responses per endpoint?", "A stale browse response is valid where an ambiguous receipt may be a failure."],
        ["What after healing proves recovery?", "Reconcile all acknowledged claims and verify fenced stale writers."]
      ]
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
      'Day 25 separates an advisory seat map from the guarded claim. If U1 gets version 9 on write and a replica offers version 7, route U1 to the primary or wait for version 9 within a deadline. A second client may see a stale map. A claim still must check authoritative ownership. On loss of authority the write fails closed.'),
      s("hld-consistency-booking-timeline", "Use a session watermark safely",
        "Write down three timelines. First, U1 claims A1 and receives version 9. Then a read of a nearby replica returns version 7 and says pending. Finally a request lands on a different replica at version 8. Converging later is consistent with an eventually consistent display, but the two reads can violate the read-your-writes or monotonic-read promises of a receipt endpoint. These promises describe what the user can observe rather than how many replicas exist.",
        "A receipt request carries a minimum version for that authority. If the follower has applied 8 and the minimum is 9, wait briefly, query the authority or return an explicit pending or unavailable state under the API contract. Do not route once to a newer replica and forget the floor on the next read. Versions are scoped to the relevant stream or shard; comparing unrelated version counters is meaningless.",
        "The seat uniqueness rule is stronger than session freshness. If U2 can reach only an outdated region, a version floor from U1 cannot authorize U2's write. Require an atomic conditional claim in the current authority or fail closed. Conversely, requiring linearizable every-seat-map reads adds coordination and still cannot guarantee the seat stays free between display and claim.",
        "Test stale reads during a split and after recovery. Compare transaction guarantees independently: a serializable outcome can match some serial order without requiring real-time order. With strict serializability, a transaction starting after a completed transaction must also respect that order. For a multi-seat booking, validate that the group change is atomic, alongside the read contract for each endpoint.")
    ],
    steps: ['Commit → owner U1 at version 9', 'Read path → replica only has version 7', 'Session watermark 9 → wait or send to primary', 'Other booking attempt → authoritative check returns conflict'],
    questions: [
      [
        "What does eventual consistency promise?",
        "Replicas converge when updates cease and replication can deliver.",
        "I expect replicas to converge after writes stop and updates can be delivered under the system's conflict rules. That alone gives no freshness bound, so I keep it on browse and explicitly route confirmations to a fresher path.",
        "It has a fixed global delay by definition.",
        ["Can eventual consistency coexist with temporary divergence?", "Yes. Convergence allows different intermediate values."],
        ["Does it choose a winner automatically?", "The replication design needs a conflict resolution policy."]
      ],
      [
        "What does read-your-writes mean?",
        "My later reads can see my completed write.",
        "I would carry a commit watermark after the user's successful write, then route the next read to a replica that has applied it. A stale failover can violate the session promise, so it needs authority fallback or an explicit unavailable response.",
        "Everyone sees it at the same time.",
        ["What if another user later replaces the same value?", "Reading that later version is compatible with seeing at least the session's write."],
        ["Does this guarantee other users see it immediately?", "No. It is a session guarantee."]
      ],
      [
        "What is a monotonic read?",
        "A session never sees an older version after a newer one.",
        "I remember the highest version a client observed and require future reads to meet that floor. Switching from a newer replica to an older one can make a payment appear to regress, so I verify the floor after routing changes.",
        "A client must see every new write immediately.",
        ["How does this differ from read-your-writes?", "It also protects earlier reads of other writers' data."],
        ["What makes cross-shard version comparisons tricky?", "Each shard may have its own independent sequence or timeline."]
      ],
      [
        "What does linearizability add?",
        "Each operation appears atomic and respects real-time precedence.",
        "I need an operation to appear to take effect at one point between its invocation and response, respecting nonoverlapping real-time order. I would verify that property on the actual authority and read path because a replica read can break it.",
        "It is another spelling of eventual consistency.",
        ["What if two claims overlap?", "Either can win, but the observed order must stay consistent with the object rule."],
        ["Does an application clock establish that order?", "No. Observed invocation and completion ordering defines the requirement."]
      ],
      [
        "How is serializability different?",
        "Transactions match some serial execution.",
        "I assess whether transactions have an equivalent serial outcome for the data they touch. That alone does not enforce real-time order, so I ask for strict serializability if I need both guarantees across transactions.",
        "Every serializable read respects external clock order.",
        ["Does snapshot isolation mean serializable?", "No. Write skew is a common counterexample."],
        ["When is a single-seat conditional write enough?", "When the invariant is scoped to that one atomic row operation."]
      ],
      [
        "How can a session token improve replica reads?",
        "It contains a minimum version or position needed for the response.",
        "I attach the observed commit position to a session request and compare it with the replica's applied position. I cap waiting and fall back to the authority because a watermark can be unreachable during a failure.",
        "Trust a user-provided version to authenticate ownership.",
        ["What if the user switches shards?", "Track independent commit positions for the relevant shards."],
        ["Can a raw clock timestamp substitute?", "Only if the system supplies the required ordering semantics, not a generic client clock."]
      ],
      [
        "Where should you pay for strong coordination?",
        "At operations protecting the business invariant.",
        "I coordinate where independently accepted actions could break an invariant, such as claiming a seat or posting money. I keep browse and derived views cheaper, but I disclose their freshness and never use them to adjudicate ownership.",
        "Make every seat-map read synchronous across regions.",
        ["What about reserving several seats together?", "Preserve the group invariant in a suitable atomic transaction or coordinated protocol."],
        ["Can reads be weaker on the same records?", "Yes, if that particular view is allowed to be stale."]
      ],
      [
        "The receipt says paid and the screen shows pending. Why?",
        "A projection or replica may lag the authoritative record.",
        "I would trace the receipt's commit to the screen's projection revision. If the authority is paid but the view lags, I present the receipt's authoritative state and repair the reader rather than starting a new payment.",
        "Pending means payment never happened.",
        ["What if the authority still says pending?", "Check the same provider intent and keep it pending until verified."],
        ["How would you verify the reader fix?", "Commit a payment, force replica lag and validate the contracted screen behavior."]
      ],
      [
        "Two time-stamped clients disagree about the latest value. What is your first check?",
        "Check read routes and server-visible ordering, including clock skew.",
        "I would ask where versions are assigned and whether the ordering is server-controlled. Client clocks can skew or jump, so I use authoritative sequence or commit information before choosing a winner.",
        "Wall-clock timestamps always prove a total order.",
        ["Can two replicas have different notions of latest?", "Yes, if they have applied different prefixes or conflicting writes."],
        ["What if the values are concurrent and both valid?", "Use the declared conflict policy or surface the conflict, depending on the invariant."]
      ],
      [
        "A network split makes ownership unknown. Can a cache break the tie?",
        "Use the write authority or decline to confirm.",
        "I would treat the cache as a hint and reject confirmations that cannot reach the authority. A cached owner cannot prove which writes committed after it was filled, so using it as a tie-breaker can double-sell.",
        "Choose the most recently cached ownership result.",
        ["What remains safe with that cached value?", "Displaying a stale availability hint with an honest UI contract."],
        ["When do claims resume?", "Once a current authority can commit and reject stale writers."]
      ]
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
        'Kafka stores an ordered log per partition. Key booking events by booking ID when one booking’s event sequence matters. Producers and consumers need compatible key routing and ordered processing. A consumer group divides partitions among active members. Independent groups consume independently. Lag compares the group position with the latest log position. Day 23 models booking events, assignment and a duplicate.',
        'For booking B17, Held is at partition 2 offset 40 and Confirmed is at offset 41. A ticket consumer handles those transitions in that order and commits position 42 once both effects are durable. An analytics group advances its own position independently. Offset 40 in partition 3 describes a separate log and gives no ordering guarantee relative to B17.'),
      s('hld-exactly-once','Bound guarantees to a durable operation',
        'Processing then committing an offset can deliver the same event again after a crash. Committing first can skip work. In an external database, insert the event ID under a unique constraint and write the side effect in that same transaction, then checkpoint. Broker transactions can make Kafka consume-transform-produce and offsets atomic with appropriate isolation within Kafka. External email or payment needs its own deduplication or reconciliation contract.',
        'Event evt-41 creates ticket T41 and writes its event ID in the same DB commit. The worker crashes before checkpointing Kafka, so a replacement reads evt-41 again. The unique processed-event row shows the effect already happened and the replacement advances the offset without creating another ticket. A Kafka transaction can cover Kafka output and offsets. A separate email send needs its own duplicate policy.'),
      s('hld-dlq','Retry transient failures and isolate poison messages',
        'Cap retries and add backoff/jitter. Persistent invalid schema or permanent business rejections can go to a dead-letter destination with source position, reason and redacted metadata. Alert and investigate before replay. Sending one event aside can break a strict per-key sequence. Pause or quarantine that key if downstream cannot safely apply its successors. DLQ is standalone design material.',
        'Offset 40 uses an unsupported schema for booking B17. Quarantine the record with topic, partition, offset, event ID and a safe diagnostic. Hold offset 41’s confirmation for B17 if it needs the missing hold. After fixing the decoder, replay the original event ID through the same dedupe guard and release the dependent transition after its predecessor is applied.'),
      s("hld-queues-consumer-trace", "Walk through a crash and a poison record",
        "Assume partition 2 holds events for one booking. Offset 40 records a hold and offset 41 records confirmation. Group A assigns that partition to one worker at a time, while group B can independently read the same events to build a different view. The committed consumer position is the next record to read. If A writes the hold effect and crashes before moving its position to 41, its new worker sees offset 40 again.",
        "Make that replay safe by writing the business effect and a unique processed-event marker in the same database transaction. If the offset is committed first and the process crashes before the database update, the effect can be skipped entirely. When the output is also in Kafka, a Kafka transaction can commit output records and consumed offsets together, and readers using read_committed avoid aborted output. That transaction does not include a separate database or a provider call.",
        "Now suppose offset 40 contains a malformed version. Retry transient failures with a bound, but quarantine a permanent poison event with its source offset and a sanitized explanation. If offset 41 assumes the hold exists, parking only 40 and applying 41 corrupts the workflow. Park dependent work or require an expected version before applying it, then repair and use the original event ID. Check lag in age and sequence distance on the hottest partition. Adding consumers without more safe partition-level work will not clear a single blocked key.")
    ],
    steps: ['Producer → booking ID selects partition', 'Consumer group → owns the partition and takes event', 'Database → dedupe and effect commit together', 'Offset advances; irreparable failure → quarantine and alert'],
    questions: [
      [
        "Where is Kafka order defined?",
        "Within a partition, by log position.",
        "I key events by the entity whose updates must be ordered, such as booking ID. Ordering comes from positions in that partition, so I would avoid comparing offsets across partitions and use explicit versions when producers have business dependencies.",
        "Kafka gives one global order across all partitions.",
        ["What if the topic gains partitions?", "Default key routing may change, so plan the transition if historical ordering matters."],
        ["Can consumers complete records in the wrong order?", "Yes, if they parallelize processing inside a partition without controlling completion."]
      ],
      [
        "What does a consumer group do?",
        "Members divide the partitions of each subscribing group.",
        "I use a group to divide partition assignments among workers, with one assigned consumer per partition within that group at a time. More workers than partitions leave idle capacity, so I size group parallelism against partition count and skew.",
        "Every group member receives every event.",
        ["Can a second group process the same records?", "Yes. Each group maintains its own offsets."],
        ["What does a consumer do during reassignment?", "Stop or drain revoked work and commit only safe completed offsets."]
      ],
      [
        "Why can at-least-once deliver duplicates?",
        "The effect may commit before the offset, then the worker crashes.",
        "I persist the effect before advancing the offset. If the worker dies between them, the new worker sees that event again, so I use a transactional dedupe marker to make replay safe.",
        "Kafka lost the original event.",
        ["What if you commit the offset first?", "A crash before the effect can lose the event after restart."],
        ["Which identifier would you deduplicate on?", "A stable application event ID scoped to the effect."]
      ],
      [
        "What does consumer lag say?",
        "The consumer group is behind the log head by some amount.",
        "I read offsets alongside oldest-message age and throughput per partition. A count can spike during a burst or hide one stalled key, so I alert against time-to-process and investigate the worst partition.",
        "A fixed lag number always gives delay in seconds.",
        ["What can cause lag when CPU is low?", "Blocked downstream I/O, throttling or a poison record."],
        ["How do you estimate drain time?", "Divide backlog by sustainable processing rate minus arrival rate, when that difference is positive."]
      ],
      [
        "How can you apply an event once in an external DB?",
        "Write a unique processed-event marker and business mutation in one transaction.",
        "I insert a unique event ID and update business state in one DB transaction, then acknowledge. If either write fails, both roll back; if replay races, the unique marker lets only one commit the effect.",
        "Log deduplication after writing the effect in a separate transaction.",
        ["Should the marker be inserted after committing the effect?", "No. A crash between separate commits leaves a replay window."],
        ["How long do you retain markers?", "At least through the supported replay and redelivery horizon."]
      ],
      [
        "What is transactional exactly-once scoped to?",
        "Kafka operations participating in the same transaction and visibility contract.",
        "I can transactionally commit Kafka output records and consumed offsets, with downstream readers using read-committed isolation. An external payment call remains outside, so I give the provider an idempotency key and reconcile its outcome.",
        "Enable Kafka transactions and email can never duplicate.",
        ["What happens to aborted output?", "Read-committed consumers do not expose it."],
        ["What prevents a replaced producer from committing?", "Transactional producer fencing. The broker bumps the producer epoch for the same transactional.id, so an old zombie producer can no longer commit."]
      ],
      [
        "When should you DLQ an event?",
        "When documented retries are exhausted or failure is permanent.",
        "I retry failures likely to clear within budget, then quarantine records that cannot be decoded or handled with their error context intact. If later transitions depend on that event, I also park that entity rather than processing out of order.",
        "Put every slow record in a hidden dead-letter queue.",
        ["What travels to the DLQ?", "Original key, event ID and offset, plus sanitized failure details."],
        ["How do you replay repaired messages?", "Use audited tooling and the same deduplication and version checks."]
      ],
      [
        "A hot booking key stalls one partition. What do you change?",
        "First reduce work or isolate traffic that can safely split.",
        "I would measure whether the hot partition is CPU-bound, blocked or carrying one dominant entity. I can distribute independent records, but splitting one booking's dependent transitions into unrelated partitions would sacrifice ordering.",
        "Add consumers and the hot partition automatically splits.",
        ["Can adding consumers fix a single hot partition?", "Only if the processing architecture can safely parallelize within it, not through group size alone."],
        ["What improves a single ordered path?", "Remove slow side effects from the critical processor or batch safe work."]
      ],
      [
        "An event failed and its successor arrived. Apply it?",
        "Only if the business sequence permits it.",
        "I compare the successor's expected predecessor version with stored state. If it depends on the failed event, I park it and alert; independently safe events can progress only under an explicit business rule.",
        "DLQ means order can be ignored.",
        ["Can a later full snapshot supersede a delta?", "Yes, if the contract defines version precedence and replacement."],
        ["What prevents endless parking?", "Bounded retries and an owner responsible for remediation."]
      ],
      [
        "A consumer rebalances during a long batch. What matters?",
        "Some in-flight work may be reprocessed by a new owner.",
        "I would bound work per poll and make the handler safe to replay. Revocation can move a partition before a long batch finishes, so I commit only completed positions still owned and rely on idempotent writes for overlap.",
        "Rebalance guarantees that offsets and effects match.",
        ["What setting relates to time between polls?", "max.poll.interval.ms. If processing between two poll calls takes longer than this, the consumer is removed from the group and a rebalance starts."],
        ["Can a late result safely be ignored?", "Only if any external effect also has idempotency or fencing."]
      ]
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
      'For an illustrative token bucket of capacity 10 and refill 2/s, ten immediate requests can pass. The next request waits or returns HTTP 429 with applicable Retry-After, and two new tokens are available after a full second without traffic. Day 42 is a local sliding-window DSA exercise. The fleet-wide owner, consistency and regional failure design is in #topic/hld-rate-limiter-case.'),
      s("hld-rate-limiting-local-admission-trace", "Exercise the algorithm on one authority",
        "Assume a bucket starts with 10 credits and refills two per second. At t=0 ten unit-cost requests consume it. At t=0.5 s one credit is available and a unit request succeeds. At t=1 s one additional credit is available, so a request costing two fails and leaves the existing credit intact. Evaluate refill and admission as one atomic decision. A time-based unit test should supply the timestamps explicitly.",
        "A fixed counter of 10 per second can accept 10 just before the window ends and 10 just after. The burst is close to 20 across that boundary, despite every individual window meeting its rule. A sliding log that records each successful admission can enforce an exact rolling rule at higher storage cost. A token bucket trades exact window counts for a controllable burst and is often easier to operate.",
        "Test that a long idle never raises credit beyond capacity and a rejected write does not debit the quota. Rate limiting regulates arrivals, while a concurrency pool regulates work already started. If requests last longer after a dependency slows, a fixed arrival rate can still fill its pool. The Day 42 exercise models a single authority. A fleet with two independently refilled local buckets could accept twice the intended quota, so the fleet case introduces an explicit shared authority or finite credits per edge.")
    ],
    steps: ['Edge → applies coarse IP or credential policy', 'Service → computes authenticated tenant and route cost', 'Limiter → attempts token admission', 'Service → starts work or returns 429 with retry guidance'],
    questions: [
      [
        "What problem does a rate limiter solve?",
        "It bounds admission against a defined resource budget.",
        "I limit admissions so bursts cannot exhaust a scarce resource, selecting a key and cost that track that resource. A per-user request rate cannot cap long in-flight work, so I pair it with concurrency control where needed.",
        "It makes the service infinitely scalable.",
        ["What do you reject first under load?", "Low-priority or over-quota requests before expensive processing."],
        ["Where do you count rejected attempts?", "In a separate metric so allowed throughput remains visible."]
      ],
      [
        "What is a token bucket?",
        "A bounded number of tokens refills over time and admission spends them.",
        "I start with a bucket capped at its burst capacity, add elapsed-time refill, and consume the request cost in one operation. A read-modify-write race can overspend, so the owning process or store must update atomically.",
        "It delays every request to an even interval.",
        ["What happens after a long idle period?", "Tokens refill only up to capacity."],
        ["Which clock is useful for elapsed time in one process?", "A monotonic clock, such as System.nanoTime in Java. It only moves forward, so wall-clock corrections cannot add or remove tokens by mistake."]
      ],
      [
        "Why can fixed windows burst?",
        "Requests just before and after a boundary use separate windows.",
        "I demonstrate two allowed bursts on opposite sides of a window boundary. If that spike matters, I choose a rolling policy or a token bucket with a deliberately smaller burst, then verify behavior with boundary tests.",
        "Fixed windows enforce every rolling interval exactly.",
        ["What is the main benefit of a fixed window?", "Cheap counters and straightforward expiry."],
        ["Does a token bucket enforce an exact rolling count?", "No. Its capacity permits bursts in addition to ongoing refill."]
      ],
      [
        "Where should you place the policy?",
        "Near ingress for coarse protection and near the operation for cost-aware rules.",
        "I use an inexpensive edge rule for coarse protection and a domain-side rule for the actual business invariant. Otherwise a trusted internal caller can bypass the only guard, or the edge can charge a cheap request the same as an expensive one.",
        "A load balancer automatically applies business fairness.",
        ["Where do unauthenticated limits get identity?", "A coarse network or client signal, accounting for shared addresses."],
        ["Who defines the expensive operation's cost?", "The service that owns its resource budget."]
      ],
      [
        "Which identity is safest for a user quota?",
        "Use the authenticated principal and tenant scope.",
        "I scope authenticated quota to a trusted tenant and user identity after verifying credentials. Pure IP limits conflate shared networks and are easy to distribute around, so I reserve them for early coarse filtering.",
        "Use arbitrary X-Forwarded-For values.",
        ["How do you apply two ceilings at once?", "Enforce both tenant and user budgets in a defined admission flow."],
        ["What should a malformed identity do?", "Fail authentication before using claimed values to choose a quota."]
      ],
      [
        "How do you pick fail-open or fail-closed?",
        "Compare harm from excessive work against harm from rejecting safe traffic.",
        "I separate a security or financial limit from a best-effort fairness limit. On authority failure I deny or use a conservative local allocation for the former, while the latter may permit bounded traffic under independent service protection.",
        "Every product should always fail open.",
        ["Who owns the degraded-mode decision?", "The endpoint owner with documented threat and availability assumptions."],
        ["How do you detect fallback lasting too long?", "Emit mode and rejection metrics and alert on sustained degradation."]
      ],
      [
        "How do concurrency limits complement rate limits?",
        "They bound work in flight even if admitted requests become slow.",
        "I use rate limits to shape admission over time and concurrency limits to cap ongoing resource use. A slow dependency can fill the pool even at normal rates, so I bound both and propagate request deadlines.",
        "Average RPS guarantees a bounded queue.",
        ["What releases a concurrency slot?", "Completion or cancellation after the work actually stops."],
        ["What prevents an unbounded waiting queue?", "A small bounded queue or immediate admission rejection."]
      ],
      [
        "A tenant with one key exhausts a shared endpoint. What helps?",
        "Apply tenant and overall downstream budgets together.",
        "I would add scoped per-tenant budgets and protect the shared dependency with its own global cap. One unrestricted tenant can consume all downstream capacity, so I measure per-tenant rejections as well as aggregate throughput.",
        "Increase the single global limit.",
        ["Can premium tenants receive more capacity?", "Yes, via explicit weighted budgets while retaining the shared safety cap."],
        ["What if one tenant creates many users?", "The tenant-level quota still constrains their aggregate."]
      ],
      [
        "How should clients respond to 429?",
        "Respect Retry-After if present and retry with backoff and jitter as appropriate.",
        "I would respect Retry-After if supplied, then apply bounded backoff with jitter and preserve any write idempotency key. Synchronized immediate retries turn a quota response into additional load and can duplicate ambiguous writes.",
        "Retry immediately on every instance.",
        ["What if Retry-After is missing?", "Use a reasonable bounded exponential backoff with jitter."],
        ["When should the client stop retrying?", "When its deadline or attempt budget is exhausted."]
      ],
      [
        "What happens after one second in the worked example?",
        "Two requests can consume the two newly available tokens.",
        "I start from the depleted bucket and add two credits over one second. With no intervening admissions, I can accept two unit-cost requests, then reject the next. I would test the timeline with a controlled clock, since an intervening debit changes the outcome.",
        "All ten tokens are restored every second.",
        ["When is refill applied in a lazy bucket?", "As part of the next admission decision."],
        ["Why use a supplied time in the test?", "It avoids scheduler and sleep-related nondeterminism."]
      ]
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
      'A second arrival while the first owns the same key can wait inside a bounded deadline or get a clear in-progress result. A durable pending state can be recovered using a lease and fenced takeover. Define when the record expires relative to client retries and upstream duplicate delivery. After expiry, the same key alone no longer proves the original write was absent. Cross-provider work needs its own downstream key and reconciliation.'),
      s("hld-idempotency-replay-trace", "Trace a lost response and a conflicting payload",
        "Assume U1 submits a hold for A1 with key resume-1. The transaction stores the scoped key, canonical request fingerprint, A1's owner and the response reference. The connection drops after commit. U1 retries with resume-1 on a different instance. It finds the committed result and returns that hold with its original expiry. If the second request instead asks for B2 with resume-1, it must fail with the stated key-reuse conflict.",
        "Two matching requests can both arrive before either writes. A unique constraint on tenant, operation and key elects one owner. Depending on the implementation, the second waits under a deadline or reads a pending operation record. Check this using concurrent requests and an injected failure after commit. Expected outcomes are one durable hold, a replayed receipt, and no new hold when the key is deliberately reused with a changed body.",
        "A provider timeout adds another authority. Store the provider operation identity before calling and consult the provider before cancelling or creating another attempt. Decide key TTL from the supported retry horizon, then retain the business constraint and enough reference data so an old retry cannot accidentally charge again after a transport cache expires.")
    ],
    steps: ['Client → POST with scoped key and payload', 'Database → reserves key and commits result with the booking', 'Response lost → client repeats the same key', 'New instance → reads matching fingerprint and replays receipt'],
    questions: [
      [
        "What does idempotency promise?",
        "Repeating an operation with the same intent has no additional intended effect.",
        "I give retries of one logical operation a stable identity, scope the key by caller and endpoint, and persist its result with the effect. A new key represents a new attempt, so clients must keep the original after a timeout.",
        "Every duplicate must return a new success.",
        ["Is idempotence the same as success?", "No. Repeating the operation preserves the defined effect, even when a result is a conflict."],
        ["Can you apply it to POST?", "Yes, by designing a stable operation identity and replay contract."]
      ],
      [
        "How should a key be scoped?",
        "Scope it to the caller or tenant and operation.",
        "I choose a unique composite of authenticated principal or tenant, operation type and client key. A bare global key risks cross-user collisions and response leakage, so I verify ownership before looking up or replaying.",
        "Share one global client key without identity checks.",
        ["Can the same literal key be used on another endpoint?", "Yes, if that endpoint has a separate operation namespace."],
        ["What if the caller becomes unauthorized later?", "Recheck authorization before exposing a stored response."]
      ],
      [
        "What if the payload changes?",
        "Reject mismatched intent for an existing key.",
        "I compare a canonical fingerprint of relevant command fields with the original. Same-key different-intent retries are rejected because returning the old receipt for a different seat can mislead the customer.",
        "A matching key always overrides the new payload.",
        ["Which fields should the hash exclude?", "Irrelevant transport metadata that may legitimately vary on retry."],
        ["Does a hash replace storing relevant context?", "No. Keep enough context for recovery and diagnosis under applicable retention rules."]
      ],
      [
        "Why save the result with the write?",
        "The retry needs an unambiguous outcome after response loss.",
        "I commit the effect and replayable outcome in a single durability boundary. If the response is lost, the next request can retrieve it; storing it later creates a gap where the server cannot distinguish no effect from an acknowledged effect.",
        "Save the idempotency row in a later best-effort request.",
        ["Should arbitrary large response bodies be stored?", "Store a bounded outcome or a durable reference sufficient to reconstruct it."],
        ["Where does an outbox record fit?", "In the same transaction if external follow-up must be delivered reliably."]
      ],
      [
        "How do you handle concurrent same-key requests?",
        "Elect one owner through a unique key or conditional claim.",
        "I use a unique constraint to elect one writer and return a defined pending response or wait briefly on an in-progress duplicate. The loser must not call downstream independently, even if its HTTP request arrived at nearly the same time.",
        "Both can execute and the latest response wins.",
        ["Should every duplicate wait indefinitely for a lock?", "No. Bound waiting and expose an operation status."],
        ["Can an abandoned owner be replaced?", "Yes, through fenced lease recovery and downstream reconciliation."]
      ],
      [
        "How do you choose TTL?",
        "Cover the documented replay and uncertain-result window.",
        "I base retention on client retry, replay and provider recovery windows. TTL expiry alone does not make a financial action safe to repeat, so I retain a business-level uniqueness record beyond the transport cache where needed.",
        "Any TTL is safe after the first response.",
        ["What is a cost of very long TTL?", "Storage and privacy exposure from retained keys and outcomes."],
        ["What if offline clients retry after TTL?", "Define the contract and use durable intent lookup rather than silently repeating the action."]
      ],
      [
        "What changes when a payment provider is involved?",
        "The provider must share a stable request identity or be reconciled.",
        "I pass a stable provider key derived from our intent and keep the provider reference. A local transaction cannot roll back an external charge, so after timeout I query the existing intent and reconcile before changing state.",
        "The local SQL transaction covers the provider call.",
        ["Can a different provider key be used on retry?", "Only when deliberately creating a new authorized attempt under the business contract."],
        ["What if the callback arrives first?", "Apply its verified state idempotently and reconcile the eventual response."]
      ],
      [
        "A claim committed, then the laptop disconnected. What do we send?",
        "Send the same scoped key and payload and expect the recorded outcome.",
        "I would replay the already committed result for the same authenticated key and matching payload. Issuing a second claim on connection loss is unsafe, so the client retry path must use the stored outcome rather than recreate it.",
        "Always send a fresh key after a timeout.",
        ["What if the same user submits with a new key?", "It is a distinct request, so the seat invariant still has to reject a duplicate claim."],
        ["What if the first request actually rolled back?", "A matching retry can perform the effect once under the uniqueness constraint."]
      ],
      [
        "A worker dies after marking pending. How do you recover?",
        "Determine whether the authoritative effect committed before takeover.",
        "I would inspect durable workflow state and the external provider before letting a new fenced owner resume. Simply deleting pending loses the evidence needed to tell whether a side effect already occurred.",
        "Delete the pending row and try again immediately.",
        ["What if the old worker returns after lease expiry?", "Reject its stale fencing token and use the same downstream operation identity."],
        ["What deadline should trigger intervention?", "A documented pending-state age tied to the operation's normal recovery window."]
      ],
      [
        "An expired key reappears after 48 hours. Is it safe to run?",
        "Only if another durable business rule prevents unintended duplication or the contract permits it.",
        "I would check business intent uniqueness and whether the original provider action can still be looked up. Cache retention is a storage decision, so I reject or reconcile ambiguous late requests instead of treating the absence as authorization.",
        "Expiration proves the operation was canceled.",
        ["Should the client generate a new key to force reexecution?", "Only for a genuinely new operation with explicit user intent."],
        ["What durable fact can establish completion?", "The committed business record or verified provider reference."]
      ]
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
        'Hold A1, authorize payment, then attempt confirmation. On a definitive failure before capture, void the authorization and release the hold. If capture is irreversible or the response was lost, reconcile with the provider and use a separate refund when policy allows it. That refund has its own currency, fees, state and retry key. Other users may already have observed the intermediate states.'),
      s("hld-saga-saga-trace", "Recover a booking after the hold expires",
        "Start with U1 holding A1 under H1. The booking service writes HoldCreated and its outbox row together. A relay publishes it and dies before recording that it sent it. After restart, it sends the same event ID. The payment service recognizes that ID and continues with the same provider intent, so there is no second financial operation. If the broker was down before the first publish, the booking database still holds the event to deliver.",
        "Suppose the provider response arrives after H1 expired and U2 acquired H2. The confirmation compares hold ID and version, sees that H1 is stale and leaves U2 untouched. The orchestrator records the verified payment outcome, voids authorization if still possible or issues an idempotent refund for an already captured charge. The customer can see expired and compensation pending. A refund timeout is itself an unknown outcome and requires reconciliation.",
        "A rollback removes effects within an uncommitted local transaction. Compensation is a later business action observable in the audit history. Test the state history after duplicate publishes and repeat the compensation command after process restart. Expect one committed ownership record, one correction per provider effect, and no false final status while the outcome is unknown.")
    ],
    steps: ['Booking DB → commits hold and outbox row together','Relay → publishes stable event ID, may repeat delivery','Workflow → authorizes payment then attempts confirmation','Failed confirmation → reconcile provider, void or refund if appropriate, release hold'],
    questions: [
      [
        "What is the dual-write problem?",
        "Two separate resource writes can disagree after a crash.",
        "I commit business state and delivery intent in one local transaction. Publishing before or after a separate commit leaves a crash window, so a relay sends from the durable outbox and consumers handle replay.",
        "Just catch the broker exception to roll back other resources.",
        ["What if enqueueing before the DB commit succeeds?", "Consumers can see an event for a change that later rolls back."],
        ["Can CDC replace polling?", "Yes. It can relay committed outbox changes with its own replay handling."]
      ],
      [
        "What is a saga?",
        "A workflow of independent local commits and controlled forward or compensating actions.",
        "I model a saga as a durable series of local transitions with explicit compensation. Failure is visible between stages, so I expose a pending state and decide which already-observed effects need a new business action.",
        "A saga is one distributed rollback.",
        ["Does compensation roll back history?", "No. It records a new reversing or corrective action."],
        ["What if compensation cannot fully undo delivery?", "Escalate or define an acceptable corrective outcome before shipping."]
      ],
      [
        "How does a relay produce duplicates?",
        "It can crash after the broker accepts the event but before its checkpoint.",
        "I design the relay assuming a publish can succeed while its acknowledgement or bookkeeping fails. It will repeat the stable event ID after recovery, so consumers must atomically deduplicate the effect.",
        "Once sent, an event cannot be delivered again.",
        ["Why mark sent after broker acknowledgement?", "Marking earlier can lose the event on a crash."],
        ["Can operators safely replay a batch?", "Yes under the same event identities and consumer dedupe contract."]
      ],
      [
        "What belongs in an outbox row?",
        "Event ID, aggregate identity and version, payload/version and dispatch metadata.",
        "I include event ID, aggregate ID and version, type and schema version, payload, and delivery timing if needed. I omit secrets and keep retention bounded, since relay storage and logs are separate data exposure surfaces.",
        "Use the seat ID as the only event ID.",
        ["Which field helps preserve aggregate ordering?", "A monotonic version or sequence scoped to that aggregate."],
        ["Should closures or class names define event type?", "Use stable contract identifiers independent of executable code."]
      ],
      [
        "When is orchestration useful?",
        "A workflow has important sequencing, timeouts and recovery branches.",
        "I use an orchestrator when the workflow has multiple branches and timers and operators need a single state to inspect. An in-memory coordinator can lose progress, so I persist transitions and emit idempotent commands.",
        "The orchestrator makes local transactions globally atomic.",
        ["When is choreography simpler?", "A small number of independent reactions with clear ownership."],
        ["What prevents an invalid next command?", "Validate it against the workflow's current persisted state and version."]
      ],
      [
        "How do you compensate capture?",
        "Use a recorded, separately identified refund after checking the captured outcome.",
        "I check the provider state and issue a distinct, idempotent refund for a verified capture. If the transaction is only authorized, a void may fit instead; applying either blindly can create the wrong corrective transition.",
        "Undo capture by deleting the ledger entry.",
        ["What if the refund times out?", "Keep it pending and reconcile the same refund intent."],
        ["Where is the reversal visible?", "In append-only financial records and the customer status."]
      ],
      [
        "Where is the point of no return?",
        "At the business action after which prior work will be retried forward or reconciled.",
        "I identify the step after which a simple release cannot more than partially undo the effect, such as sending a ticket tied to accepted money. I make that boundary explicit and define forward recovery or compensation for every later failure.",
        "Every step has a perfect inverse.",
        ["Can there be multiple irreversible effects?", "Yes. Model each, including external delivery and money movement."],
        ["Who decides acceptable compensation?", "The domain owner with payment and operational constraints."]
      ],
      [
        "The broker is down after commit. What does the user see?",
        "The booking state remains durable and the event stays pending.",
        "I would expose committed state with a separate delivery-pending indicator while the outbox retries. Telling the customer the event arrived would overpromise, so I alert on oldest unsent event age and allow repair.",
        "The committed booking is automatically gone.",
        ["Should the write be rolled back because the broker is offline?", "No, if the product contract permits durable asynchronous delivery."],
        ["What proves the notification eventually ran?", "A verified downstream delivery state linked to its event ID."]
      ],
      [
        "A payment response times out. Which action comes next?",
        "Check its recorded/provider status with the same request identity.",
        "I would query the provider using the original intent before issuing another charge or refund. The timeout does not tell me whether the action committed, so the workflow stays pending while retries and reconciliation work that identity.",
        "Mark failed and blindly capture again.",
        ["Can a callback resolve the uncertainty?", "Yes, after verifying its signature and matching the intent."],
        ["What if no definitive result arrives within budget?", "Escalate the unresolved intent and avoid guessing the financial outcome."]
      ],
      [
        "How do you recover from a stuck compensation?",
        "Retry with bounded backoff and preserve the current compensation state.",
        "I would identify the last durable state and replay the original compensating command with its stable key. After bounded retries I send it to an operational queue, because repeated compensation without provenance can duplicate refunds.",
        "Pretend compensated when sending the command.",
        ["What does the operator need?", "State history, provider references, attempts and expected next action."],
        ["When is manual closure safe?", "After recording the verified external outcome and reconciling local state."]
      ]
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
        'Prefer one local transaction for a tightly coupled invariant when possible. Long-running payment plus provider work often calls for local commits, a durable outbox, idempotent steps and reconciliation. 2PC is standalone background here; the day plan exercises outbox and saga instead.'),
      s("hld-microservices-split-trace", "Test a service boundary with a real change",
        "Start with Inventory, Payments and Catalogue as modules with explicit ownership. Catalogue can show A1 as free from a projection. Inventory owns the atomic claim and Payments owns provider attempts and settlement. If changing hold expiry requires editing and deploying all three modules in lockstep, introducing three networked services has not created independent change. First define the versioned commands and events that express the invariant.",
        "Trace a proposed split where checkout synchronously calls Catalogue, Inventory and Payments. An optional image lookup that times out should not stall the write. Move that read out of the critical path and keep the minimum ownership checks mandatory. For longer provider work, record a pending state and an outbox event, then use retry with stable identities and reconciliation. A second system allowed to mutate the inventory table bypasses the contract, so end that access before cutover.",
        "If you need atomic preparation between supported participants, 2PC requires durable prepare and global decision recovery. The costs include uncertainty and held resources if the coordinator cannot publish its decision. Payment providers generally expose operations and reconciliation rather than a participant that can remain prepared under your DB protocol. Pick the architecture by the invariant, operational capacity and measured release or scale pain.")
    ],
    steps: ['Booking → owns seats and booking transactions','Booking outbox → publishes change to broker','Notification → records and retries delivery independently','Failure → replay event without editing booking tables'],
    questions: [
      [
        "When would you start with a modular monolith?",
        "When the domain and team boundaries are evolving and a single deploy suits the workload.",
        "I start modules in one deployment when the domain is still evolving and a local transaction simplifies the invariant. I split once teams or workloads need independent change and the boundary is clear enough to absorb network failure.",
        "A monolith cannot scale.",
        ["How do you enforce a module boundary before splitting?", "Use explicit interfaces and keep private data access in the owning module."],
        ["What evidence makes a split worthwhile?", "Independent release pressure, capacity isolation or a stubborn ownership bottleneck."]
      ],
      [
        "What is data ownership?",
        "One domain authority defines writes to a business fact.",
        "I assign a single service authority over each business record and expose an API or event contract. Shared table writes bypass those rules, so I treat copied projections as derived data with a stated lag.",
        "Every service can share and mutate the same tables.",
        ["May another service store a booking ID?", "Yes, as an external reference rather than write ownership."],
        ["Who handles schema evolution for the event?", "The publishing owner maintains compatibility and coordinates breaking changes."]
      ],
      [
        "What makes a useful split?",
        "A cohesive capability can evolve and operate independently.",
        "I draw a boundary where most operations and invariants remain local. If the proposed services must chat for each small change or deploy together, I keep the boundary within a module until that dependency is reduced.",
        "Split by controller, service and DAO.",
        ["Is a database table a good service boundary?", "Only if it happens to align with an actual business capability and invariant."],
        ["How do you check release coupling?", "Review deployment dependencies and measure changes that require coordinated releases."]
      ],
      [
        "How do two services integrate asynchronously?",
        "Publish durable facts and let receivers update owned state.",
        "I publish versioned domain events from an outbox and let consumers build their own state idempotently. The trade-off is lag and replay complexity, so I keep an explicit operation state where the customer needs immediate feedback.",
        "Write directly into the consumer’s database.",
        ["How do you handle old consumer versions?", "Make compatible changes or support both schema versions during migration."],
        ["What reveals a broken integration?", "End-to-end event age and contract or decode failures in addition to broker health."]
      ],
      [
        "What are the phases of 2PC?",
        "Prepare participants, then deliver the durable commit or abort decision.",
        "I have each participant durably prepare before the coordinator records commit or abort and communicates that decision. A prepared participant may hold resources while uncertain, so I restrict the duration and require recovery of the recorded decision.",
        "It is ordinary retry with two requests.",
        ["Can a participant unilaterally commit after prepare?", "It must follow the protocol's durable global decision."],
        ["What resource is often held in prepare?", "Locks or other reservations on the participating state."]
      ],
      [
        "Why avoid 2PC for long external workflows?",
        "It couples availability and can hold resources across failures.",
        "I would avoid holding prepared resources across a call whose completion time and rollback behavior I do not control. For payment or external fulfillment I use a durable saga with idempotent actions and reconciliation.",
        "2PC is impossible in all distributed databases.",
        ["When might 2PC still fit?", "Within known, supported transactional participants and a bounded workflow."],
        ["Can a saga ensure no intermediate state is visible?", "No. Model its intermediate state explicitly."]
      ],
      [
        "What makes a distributed monolith?",
        "Separate processes still require coordinated changes or synchronous availability.",
        "I look for synchronized deploys, shared data writes and long synchronous call chains. Splitting into processes in that shape adds timeouts without useful independence, so I fix ownership and dependency direction before adding more services.",
        "A service is independent because it has a new repository.",
        ["What is a symptom in incident data?", "One dependency failure propagates through many request paths."],
        ["Can a modular monolith reduce that risk?", "Yes, when clear boundaries permit simpler local communication and change."]
      ],
      [
        "Marketing exports need bookings. How should they read it?",
        "Use an owned projection or a versioned read API.",
        "I would publish a minimal export event stream or governed read replica and let marketing query a projection. Unbounded analytics against checkout can starve writes, so I isolate capacity and enforce retention and access policies.",
        "Give export jobs write access to the Booking schema.",
        ["How fresh should the export be?", "Set a freshness SLO with marketing and measure projection lag."],
        ["What prevents a failing consumer from losing changes?", "Durable offsets, replayable events and idempotent projection updates."]
      ],
      [
        "A new service adds 150 ms to checkout. What do you do?",
        "Separate decisions required on the write path from optional work.",
        "I would use traces to separate network time, queueing and service work. I would remove noncritical synchronous calls or colocate the invariant if the new split cannot meet checkout's deadline under a representative load test.",
        "Add more microservices to fix latency.",
        ["What if the new call is required for correctness?", "Give it a bounded deadline and redesign the boundary if coordination is too costly."],
        ["Why avoid adding blind retries?", "They multiply tail latency and make an overloaded service worse."]
      ],
      [
        "How do you migrate a boundary safely?",
        "Give one owner control of writes through the switch.",
        "I would introduce the contract, backfill a shadow view and compare outputs before changing routing. I switch to one writer and preserve a reversible route because two uncoordinated writers create a harder migration than moving the data.",
        "Let both implementations accept writes until you see a problem.",
        ["What is the key cutover marker?", "A replay position and routing epoch agreed before enabling the new writer."],
        ["How do you roll back writes safely?", "Fence the new writer and reconcile or replay its commits before old authority resumes."]
      ]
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
      'Day 49 draws the gateway and compares REST, gRPC, GraphQL, SSE and WebSockets. A shared gateway can saturate connection slots or CPU, especially with long-lived streams and complex transformations. Separate budgets for streams and short requests, and keep health and rollout paths independent enough to recover.'),
      s("hld-gateway-gateway-trace", "Separate shared ingress from client composition",
        "A gateway owns shared edge policies such as route lookup, TLS, coarse rate limiting and token validation. A back end for front end, or BFF, exists to shape a particular client workflow. A mobile BFF might compose a small show card from catalogue and optional recommendations. A web client might use a richer route. Both delegate seat ownership to Inventory, which still verifies the caller is allowed to act on that specific booking.",
        "Trace GET /show-card. The gateway establishes caller identity, applies a caller budget and sends the request to the mobile BFF. The BFF fans out within one deadline. Catalogue responds while recommendations time out. Return the permitted card with the optional field missing, and record the cause. For POST /holds, preserve the idempotency key and use the authoritative command. If its result times out, the gateway cannot tell whether A1 committed and should never generate a fresh operation key.",
        "Centralizing ingress can saturate connection slots, TLS CPU or memory. An SSE stream keeps a connection open much longer than a short checkout call, even if it uses little CPU. Separate pools, connection budgets and drain policies protect short critical routes. Keep the gateway redundant and compare latency by route before adding replicas or extra fan-out.",
        "Test a spoofed client identity header, a failed optional dependency and a dropped write response. Strip inbound identity overrides, propagate verified identity over an authenticated path, and retain domain authorization. Expect a legitimate truncated card, safe recovery of the original hold and zero accepted spoofed identities.")
    ],
    steps: ['Client → gateway authenticates and rate limits','Gateway → mobile BFF gathers optional screen data','POST claim → Booking service checks resource authority','Deadline exceeded → explicit partial read or write status/replay'],
    questions: [
      [
        "What is an API gateway?",
        "A shared entry point for routing and cross-cutting traffic policy.",
        "I use a gateway for shared edge concerns such as TLS, routing, authentication checks and coarse quotas. Pushing domain logic into that hop couples unrelated services, so I keep seat ownership and permissions in the domain service.",
        "The gateway is the database owner.",
        ["What must stay reliable if a metadata dependency fails?", "The booking route and its core checks, independent of optional data."],
        ["What should a route configuration carry?", "Destination, timeout, allowed methods and any applicable policy."]
      ],
      [
        "What is a BFF?",
        "A backend tailored to one client experience.",
        "I introduce a BFF when a client needs a different response shape or orchestration than others. I keep it out of the ownership path because duplicating booking rules across client-specific services leads to divergent behavior.",
        "Every route must use a different gateway deployment.",
        ["Can a BFF sit behind the same edge?", "Yes. The edge can route requests to the client-specific BFF."],
        ["When would you skip a BFF?", "When clients can use the same contract without substantial extra work."]
      ],
      [
        "Where do you authenticate and authorize?",
        "The edge can authenticate, and the owning service checks the action on the resource.",
        "I validate a token at the edge and transport trusted identity to services over an authenticated boundary. The domain endpoint still checks the caller's permission on the specific booking because gateway authentication does not establish ownership.",
        "The user passed the gateway and may edit any resource.",
        ["What must a service not trust by itself?", "Identity headers that an external client can supply."],
        ["What claims should a token validator check?", "Signature, issuer, audience and expiry under the configured policy."]
      ],
      [
        "How do you aggregate responses safely?",
        "Bound parallel requests and choose which fields can be partial.",
        "I classify required and optional dependencies, fan out under a shared deadline and cap concurrency. If an optional recommendation times out I omit it explicitly, since waiting for every branch makes a small dependency dictate the page tail.",
        "Wait indefinitely for every card.",
        ["Can you retry every fan-out branch?", "No. Share the remaining deadline and budget."],
        ["What should the trace show?", "Separate spans and timing for each dependency and the aggregation step."]
      ],
      [
        "What makes a gateway a bottleneck?",
        "Shared sockets, expensive transformations, retries or a single deployment boundary.",
        "I budget connection slots, memory, CPU and downstream concurrency by route. Long-lived streams can exhaust a gateway even while request rate looks fine, so I isolate different workloads and size against both traffic and connection counts.",
        "It is stateless so it has no resource limits.",
        ["What protects a healthy route during an overload?", "Separate concurrency pools and quotas."],
        ["What if the gateway replicas share one slow dependency?", "Isolate or remove that dependency from the routes that don't need it."]
      ],
      [
        "How do you design write retries?",
        "Retry only with an explicit replay-safe contract.",
        "I retry a write only within a bounded policy with the original idempotency identity. A timeout after a downstream commit is ambiguous, so a gateway must not automatically treat every write timeout as an invitation to try a fresh operation.",
        "Retry every POST on every timeout.",
        ["What if a request body cannot be replayed?", "Do not retry it transparently."],
        ["Where does deduplication belong?", "At the authoritative service that commits the effect."]
      ],
      [
        "How would you roll out a new path?",
        "Deploy a backward-compatible route with controlled traffic and observability.",
        "I canary a small share to the new route and compare path-specific errors and latency before increasing traffic. I keep the old route available and verify auth parity because a successful response alone does not prove the policy survived routing changes.",
        "A routing table change needs no testing.",
        ["What would stop the canary immediately?", "Unauthorized access, or an error or latency regression beyond its agreed guardrail."],
        ["How can you isolate repeated users?", "Use a stable cohort key to keep clients on one variant."]
      ],
      [
        "The mobile metadata service is down. Should booking stop?",
        "Only if it is required for the booking invariant.",
        "I would finish the booking request without optional metadata if its correctness dependencies are healthy. I would return a clearly partial response and short deadline, since making metadata mandatory gives it a larger failure domain than intended.",
        "Any failed optional call makes all routes fail.",
        ["What should still block a claim?", "Failure to authenticate, authorize or reach the authoritative seat operation."],
        ["How would you test it?", "Timeout metadata and assert that booking semantics and deadlines remain intact."]
      ],
      [
        "SSE overloads the gateway. What changes?",
        "Apply connection and per-tenant budgets separately from request QPS.",
        "I would move long-lived streams to a separate gateway route or pool with connection limits, heartbeat policy and drain. That prevents idle connections from taking scarce slots from short checkout requests.",
        "Tune only requests per second.",
        ["What is graceful drain for an SSE client?", "Stop accepting new streams and let old ones finish or reconnect with a cursor."],
        ["How do clients avoid a simultaneous reconnect storm?", "Backoff and jitter, plus server-side admission limits."]
      ],
      [
        "A downstream sees a spoofable user header. What is the remedy?",
        "Strip or replace client-supplied identity headers at the trust boundary.",
        "I would strip client-supplied identity metadata and send verified identity over a trusted internal channel. The service should reject untrusted callers because an edge-only strip rule is ineffective when the service is reachable by another path.",
        "Trust anything named X-User.",
        ["Can mTLS prove the end user's identity by itself?", "It authenticates the service peer; user context still needs its own verified propagation."],
        ["Which authorization check remains in the service?", "Permission to act on the specific resource."]
      ]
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
      'When registry connectivity fails, use a bounded last-known-good snapshot for appropriately safe operations or reject when membership and authority are uncertain. Monitor discovery refresh lag and backend failure rates rather than relying solely on a “registry up” probe.'),
      s("hld-discovery-discovery-trace", "Watch a rolling replacement from the client's side",
        "A service name gives callers a stable address while individual process addresses change. With client-side discovery, the client receives candidates and selects an endpoint. With server-side discovery, a load balancer makes that selection behind a stable destination. The latter centralizes policy but adds a data-path component that needs its own redundancy. Registry data can prove what was advertised, while actual readiness determines what may serve a route.",
        "Start X2 while X1 serves bookings. X2 may register early but wait for a compatible schema before advertising ready. Mark X1 as draining so new requests go to X2. Some clients still hold sockets to X1 because an existing connection is independent of DNS cache expiry. Allow in-flight work to finish under a deadline, retire old pool entries, and use the same request identity when an ambiguous write is retried.",
        "A resolver's TTL bounds reuse according to its implementation, but lowering TTL cannot instantly recall known addresses or existing connections. During registry unavailability, a bounded last-known-good set plus active health checking can keep safe reads working. If remaining healthy targets have insufficient capacity, use controlled shedding rather than redirecting all traffic blindly. For claims, target health does not establish which process or storage leader can confirm.",
        "Run a replacement with a deliberately slow client refresh and simulate one zone loss. Observe endpoint-set age, stale connection failures, recovery time and workload admitted in healthy zones. Assert that X2 accepts no early booking, existing X1 writes either finish or recover by key, and steady traffic does not return to X1 after removal.")
    ],
    steps: ['Orchestrator → publishes ready X1 and X2','Caller → resolves a service or calls its proxy','X1 fails → registry removes it; old connections may persist','Caller → refreshes and safely reconnects to X2'],
    questions: [
      [
        "What is service discovery?",
        "The mechanism that resolves a service name to current reachable instances.",
        "I separate locating a service instance from deciding whether it is ready and authorized to handle a request. A stable service name points to a moving backend set, so clients need graceful handling of stale endpoints.",
        "Every app address is hardcoded.",
        ["What can cause the endpoint set to change?", "Scale-out, rollout, drain or host failure."],
        ["Does finding an address authenticate it?", "No. Authentication belongs to the connection or application protocol."]
      ],
      [
        "What is client-side discovery?",
        "The client resolves candidates and chooses a backend.",
        "I let clients receive the backend set and pick from it, which removes an extra proxy hop but spreads balancing and refresh logic. If libraries differ by language, policy drift can make incidents harder to reproduce.",
        "A proxy always picks the backend.",
        ["Who reacts when an endpoint fails?", "The client pool, through refresh, ejection and bounded retries."],
        ["What does the registry still own?", "The discoverable endpoint set and its freshness semantics."]
      ],
      [
        "What is server-side discovery?",
        "The caller uses a stable endpoint and a router selects the instance.",
        "I point clients to a stable proxy or service address and let it select a ready backend. This centralizes behavior, but I deploy the proxy redundantly and budget its connection capacity since it now sits on every request.",
        "It removes the need for a registry or health.",
        ["Can DNS alone implement a full proxy?", "No. DNS returns address information; a proxy can manage each request or connection."],
        ["What health should the proxy observe?", "Readiness for the operation, not merely a listening port."]
      ],
      [
        "Why use readiness instead of process existence?",
        "A booting or draining process should not receive new work.",
        "I make readiness reflect whether the process can handle the route safely after initialization and during drain. Restarting transiently unready processes can amplify shared outages, so I keep liveness and readiness conditions distinct.",
        "If the registry contains it, it is ready.",
        ["What if a schema migration is required?", "Hold readiness until the instance's supported schema is available."],
        ["Does readiness immediately close current connections?", "No. Drain them separately under a deadline."]
      ],
      [
        "What does DNS TTL trade off?",
        "Short TTL can reduce stale routing at higher query cost.",
        "I shorten DNS TTL to reduce stale endpoints after changes, accepting higher lookup load. Some resolvers and connection pools have independent caching, so I validate actual convergence and do not assume the TTL closes existing connections.",
        "TTL closes any old connections.",
        ["If TTL expires, does a TCP connection move?", "No. It remains connected until closed, drained or broken."],
        ["How do you test convergence?", "Time client behavior during a known endpoint rotation."]
      ],
      [
        "How do you handle registry failure?",
        "Choose a bounded last-known snapshot or explicit failure according to operation risk.",
        "I keep a bounded last-known-good set and avoid discarding usable endpoints on a transient registry failure. Once the set is too stale or the operation requires confirmed authority, I fail explicitly instead of routing indefinitely from memory.",
        "Route to any stale record forever.",
        ["What if local checks still pass?", "They support continued use for suitable routes, but do not prove ownership."],
        ["Which metric shows the fallback worsening?", "Registry data age and request health on cached endpoints."]
      ],
      [
        "How do you decommission a node?",
        "Remove it from new routing and drain existing requests to a deadline.",
        "I remove the instance from new routing, wait for discovery propagation and drain active work, then shut it down. Killing it immediately drops active connections and can leave clients with ambiguous writes.",
        "Terminate it and ignore partial writes.",
        ["What if a stream never ends?", "Enforce a finite drain deadline with a resumable client protocol."],
        ["Why use the same request key after disconnect?", "The original write may already have committed."]
      ],
      [
        "X1 dies and the caller still has it in a pool. What do you see?",
        "The next attempt may fail despite discovery already listing only X2.",
        "I would see connect or read failures on X1 even while fresh discovery excludes it. I remove stale pool entries and retry only safe requests within deadline, since opening more connections to the dead instance wastes capacity.",
        "Registry update guarantees zero errors.",
        ["Can a DNS refresh alone repair current pool entries?", "No. The client must retire old connections."],
        ["What should logs identify?", "The selected backend and failure stage, without leaking credentials."]
      ],
      [
        "A new node starts before its DB migration. What route is safe?",
        "Keep it unready until it meets the service contract.",
        "I would hold X1 out of booking traffic until its supported schema and dependencies are ready. Where possible I use compatible expand-and-contract migrations, because a fleet may run old and new binaries at once.",
        "Liveness should add it to the pool.",
        ["How do you test compatibility?", "Exercise the old and new versions against the transitional schema."],
        ["Can a process liveness probe still succeed?", "Yes. It can be healthy as a process while unready for requests."]
      ],
      [
        "One zone becomes unreachable. How do you limit the impact?",
        "Prefer local healthy routes and apply bounded failover.",
        "I would route away from that zone based on observed health, cap retries and reserve capacity in the remaining zones. Unbounded evacuation can convert a zone outage into a global outage through load concentration.",
        "Retry cross-zone forever.",
        ["What should a recovery rollout do?", "Restore weight gradually and observe errors and capacity."],
        ["What if a zone owns authoritative writes?", "Recover or transfer ownership through its protocol before confirming writes elsewhere."]
      ]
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
        'At 400 bad requests in one tenth of the 30-day window, 40% of the budget is spent, or four times the sustainable burn rate. Use fast and slow windows for alerting and a documented response policy such as deferring risky launches. Day 51 teaches the SLI and budget exercise.'),
      s("hld-observability-incident-trace", "Diagnose a slow checkout and budget its impact",
        "Assume an SLO of 99.9% good checkout requests over a window and 100,000 eligible requests. The error budget is 100,000 × 0.001 = 100 bad outcomes. If 400 fail in an equivalent sample, the observed bad rate is 0.4% and the normalized burn is four. The actual alert needs a chosen window and sufficient sample size. Count confirmed duplicate ownership as a correctness failure regardless of its HTTP status, and distinguish legitimate seat conflict from infrastructure failure.",
        "Trace a p99 spike while CPU remains normal. Compare gateway request duration with its Inventory span and a database span split into pool wait and execution. A large pool wait points to scarce DB connections rather than a slow SQL statement. Check open connections, wait queues and per-show lock time. Adding web instances might increase connections and worsen the tail.",
        "Use route templates and bounded outcome codes for metrics. Put a single booking identifier in appropriately scoped diagnostic traces or logs where allowed, rather than making it a metric label. Inject a saturated pool in a test and verify that the SLI and saturation signal both detect it and that the trace localizes the wait. Roll back or shed expensive work based on the measured user impact.")
    ],
    steps: ['Gateway → assigns trace context and route metrics','Service → emits structured logs and DB child span','Database → reports lock and pool saturation','SLO alert → uses eligible bad-event rate across two windows'],
    questions: [
      [
        "How do metrics, logs and traces differ?",
        "Metrics summarize behavior, logs record events and traces connect timed spans.",
        "I use metrics to detect a fleet symptom, traces to locate the slow dependency and logs to inspect a specific failure. I link them with request context and sample carefully, since uncontrolled cardinality or logging can exhaust the monitoring pipeline.",
        "All three are interchangeable text logs.",
        ["What should a booking log avoid storing?", "Payment secrets, private tokens and other unnecessary customer data."],
        ["When is a trace most useful?", "When one request crosses multiple services or asynchronous boundaries."]
      ],
      [
        "What is an SLI?",
        "A defined observed indicator of service behavior.",
        "I define the population of eligible requests and what counts as a good outcome from the user's view. Using only server success status can miss slow or incorrect results, so I document exclusions and instrument freshness where promised.",
        "It is a target percentage alone.",
        ["What would a booking latency SLI count?", "The fraction of eligible checkout requests meeting the latency threshold."],
        ["Is an expected seat conflict always a service failure?", "No. Classify it against the documented success contract."]
      ],
      [
        "What do RED and USE measure?",
        "RED tracks requests, errors and duration. USE looks at resource utilization, saturation and errors.",
        "I use rate, errors and duration for service requests, and utilization, saturation and errors for resources. One method identifies user impact while the other suggests a constraint, so I compare rather than substitute them.",
        "Low average CPU rules out saturation.",
        ["What suggests pool saturation?", "Growing queue time or waiting callers even if CPU is normal."],
        ["Which method surfaces a slow checkout route?", "RED duration by stable route category."]
      ],
      [
        "Why propagate trace context?",
        "It relates spans across service boundaries.",
        "I pass a trace identity and parent context so spans from the gateway, inventory and payment paths can be joined. Losing that context at a queue creates a disconnected timeline, so I preserve it safely in message metadata.",
        "A correlation ID alone provides the entire timing tree.",
        ["What about a batch that has several parents?", "Use span links when supported."],
        ["Why avoid propagating arbitrary customer headers?", "They can carry sensitive data or unbounded metadata that has no tracing purpose."]
      ],
      [
        "How do you compute the error budget?",
        "Multiply eligible requests by one minus the objective fraction.",
        "I calculate allowed bad events as eligible requests times one minus the target success fraction. I keep the window and taxonomy consistent, because excluding a changed error class after a release can conceal budget consumption.",
        "The error budget is always measured in downtime minutes.",
        ["How many failures are budgeted for 99.9% of 100,000 eligible events?", "100. A 99.9 percent target allows 0.1 percent failures, and 0.1 percent of 100,000 eligible events is 100 failed events in the window."],
        ["Does a budget imply incidents are acceptable without review?", "No. It quantifies tolerable total impact over the chosen window."]
      ],
      [
        "What is a burn rate?",
        "The current bad-event fraction divided by the budget fraction.",
        "I divide the observed bad-event fraction by the allowed bad-event fraction. I alert on short and long windows together because a momentary spike and sustained budget depletion require different responses.",
        "One bad request should page everyone.",
        ["What burn rate is 0.4% at a 99.9% target?", "Four, since 0.4 divided by 0.1 equals four."],
        ["Which data can distort a short window?", "Very low event volume or an incorrectly filtered denominator."]
      ],
      [
        "Which labels belong on a latency metric?",
        "Choose bounded labels such as route template and response class.",
        "I choose bounded dimensions such as route template, method and region. Raw booking IDs or exception messages multiply series, so I put those diagnostic details in sampled traces or structured logs.",
        "Add all user IDs as labels to find a user.",
        ["Why use a route template?", "It groups many concrete IDs into one stable metric dimension."],
        ["Can you add tenant labels safely?", "Only for a deliberately bounded, operationally justified set."]
      ],
      [
        "p99 rises with normal CPU. Where do you look?",
        "Check dependency spans, lock waits, queues and pool saturation.",
        "I would inspect traces for queue delay, pool waits and downstream latency, then compare the tail with a healthy period. Normal CPU can coexist with saturated database connections, so I test the suspected resource before scaling workers.",
        "Increase CPU until latency falls.",
        ["Which symptom separates queuing from execution?", "A long wait before the operation starts."],
        ["What happens if you add web workers to a full DB pool?", "They can increase contention and tail latency."]
      ],
      [
        "Conflicts rise on sale day. Are they failed SLI events?",
        "Use the written eligibility and success policy.",
        "I classify legitimate contention separately from wrong rejects and timeouts. A correct conflict can be a successful business outcome for availability measurement, but a sudden shift still deserves investigation and a product metric.",
        "Every non-200 response consumes the same budget.",
        ["What if conflicts are caused by stale availability hints?", "Track projection freshness and assess the user experience against its contract."],
        ["Where do duplicate confirmations count?", "As a correctness failure even if the HTTP status was successful."]
      ],
      [
        "A release burns the budget four times too fast. What now?",
        "Mitigate first, then apply the release policy tied to the objective.",
        "I would verify the burn alert and tie it to the release before halting rollout or rolling back. Leaving a confirmed regression in place burns future change capacity, so I mitigate first and preserve the evidence for follow-up.",
        "Page once and keep shipping unchanged.",
        ["What if the bad release changed an irreversible schema?", "Use a compatible mitigation or forward fix instead of an unsafe rollback."],
        ["What confirms the recovery?", "Burn rate and user-visible signals return to target over the chosen windows."]
      ]
    ],
    mistakes: ['Treating logs alone as distributed tracing.', 'Adding unbounded metric-label cardinality.'],
    failures: ['Aggregate success hides one slow region or critical route.', 'Missing trace propagation leaves the worst dependency invisible.'],
    tradeoffs: [['Tail-aware trace sampling','Rare slow or failed operations need detailed evidence.','Collection capacity or privacy boundaries are unclear.','Start with bounded head sampling plus exemplars and good aggregate metrics.']],
    revision: ['Pick an eligible request definition.', 'Use RED for requests and USE for resources.', 'Propagate trace IDs and spans.', 'Calculate budget in the right units.', 'Use burn to drive concrete actions.'],
    docs: [doc('OpenTelemetry · Signals','https://opentelemetry.io/docs/concepts/signals/'),doc('Google SRE Workbook · Alerting on SLOs','https://sre.google/workbook/alerting-on-slos/')]
  }
};

const models = {
  'hld-caching': [hldCode.HldCacheAside,
    'Watch the cached free display survive a missed invalidation while the guarded claim rejects U2. At expiry the display reads U1 from the authoritative map. Both maps live in one process, so Redis expiry, eviction, network loss and cluster failover need separate tests.'],
  'hld-databases': [hldCode.HldHashRing,
    'Predict which keys move when the model inserts ring position 40. It checks clockwise ownership at positions 35 and 55 and wraparound at 99 using pre-hashed positions in a TreeMap. It does not migrate data, send network requests or simulate a cluster’s replication and cutover.'],
  'hld-rate-limiting': [hldCode.HldTokenBucket,
    'The controlled clock verifies that ten requests consume the initial capacity and that one elapsed second admits two more. The model checks local refill and admission with whole-second timestamps. Shared Redis quotas, multi-node contention and network partitions need separate tests.'],
  'hld-idempotency': [hldCode.HldIdempotency,
    'Repeat the same scoped key for A1 and observe the original receipt. Changing the intent to A2 yields a conflict, with one booking effect overall. The monitor serializes access to an in-memory map in one JVM. Durable receipts, independent processes and retries after a network failure need separate tests.'],
  'hld-saga': [hldCode.HldOutbox,
    'Trace the same event ID delivered twice and counted once by a set. The immutable booking value groups the business change and event intent for the demonstration. It does not execute a database transaction, publish to Kafka or exercise broker acknowledgements, restarts or network recovery.']
};

export const topicPagesHld = Object.fromEntries(
  Object.entries(concepts).map(([id, data]) => {
    const [code, explanation] = models[id] || [];
    return [id, hldPage(id, {
      ...data,
      sections: [...(code ? [...data.sections, s(id + '-local-model', code.file.split('/').pop(), explanation)] : data.sections), ...(depthSections[id] || [])],
      code,
      videos: hldVideos(id)
    })];
  })
);
