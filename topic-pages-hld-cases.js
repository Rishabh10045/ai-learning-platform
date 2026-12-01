import { hldPage, section, source as doc } from './topic-pages-hld-format.js';
import { hldVideos } from './topic-pages-hld-media.js';
import { casesB } from './topic-pages-hld-cases-b.js';
import { casesC } from './topic-pages-hld-cases-c.js';
import { hldCasesCode } from './topic-pages-hld-cases-code.js';

const outline = [
  ['requirements', '0–5 min · Clarify scope and requirements'],
  ['estimate', '5–10 min · Estimate the workload'],
  ['contract', '10–15 min · Sketch the API and data model'],
  ['components', '15–25 min · Draw the request and data paths'],
  ['invariant', '25–37 min · Work the hard part'],
  ['failure', '37–45 min · Test failures and justify the next scale step']
];

function componentDiagram(names, relations) {
  return { kind: 'class', title: 'System components', boxes: names.map(name => ({ name })), relations };
}

function designCase(id, data) {
  return hldPage(id, {
    ...data,
    sections: outline.map(([key, title]) => section(id + '-' + key, title, ...data[key])),
    code: hldCasesCode[id],
    videos: hldVideos(id)
  });
}

const cases = {
  'hld-url-shortener': {
    title: 'URL shortener',
    diagram: componentDiagram(
      ['Browser', 'Regional gateway', 'Link service', 'Redirect cache', 'Link DB', 'Click event stream'],
      [
        'Browser → Regional gateway · creates or resolves a link',
        'Regional gateway → Link service · routes requests',
        'Link service → Redirect cache · reads and invalidates mappings',
        'Link service → Link DB · reads misses and conditionally inserts codes',
        'Link service → Click event stream · publishes redirect analytics asynchronously'
      ]),
    why: 'This case asks a senior engineer to make a simple read-heavy API robust under collision, deletion, abuse and viral traffic while keeping redirect latency measurable.',
    requirements: [
      'Create a short link to an HTTP(S) destination, resolve it, and let its authenticated owner disable it. Clarify editable versus immutable links, expiry and private links. For this design redirects are public, destinations mutable and detailed analytics asynchronous.',
      'Set an interview target of p95 below 100 ms for redirects in one region, and decide how quickly a disable must reach cached copies. Treat malformed destination or unknown code as defined errors.',
      "Ask whether disabling affects all redirects immediately, including client caches. If the guarantee is strict, pick an authority check and restrictive cache policy before drawing a CDN."
    ],
    estimate: [
      'Assume 1 million new links and 100 million redirects per day. That is about 12 writes/s and 1,157 reads/s on average. At a chosen 5× peak plan for about 58 writes/s and 5,787 reads/s. A 300-byte link record uses about 300 MB/day or 9 GB/month before indexes and copies. A 95% cache hit rate under the same peak leaves about 289 origin reads/s.',
      "In an illustrative cold start, 5,787/s at zero hits is about 20 times the nominal 289/s miss rate. This number is the origin admission risk, independent of stored bytes."
    ],
    contract: [
      'POST /links accepts a destination and optional expiry, with a scoped idempotency key. GET /r/{code} redirects an active link. DELETE /links/{code} requires owner permission. Store Link(code unique, tenant_id, destination, state, expires_at, version) and a separate creation request key.',
      "For a sample alias k7X, the authority stores owner U1, destination A, active state and version 3. An anonymous GET can redirect; only an authorized owner can change the record, using version 3 as its expected revision."
    ],
    components: [
      'Client → regional gateway → link service. The write path validates an allowed URI scheme and inserts into a database with a unique code index. Redirect reads use a distributed cache before the database. A separate event stream accepts best-effort click analytics so it does not delay redirects.',
      "The gateway handles abuse budgets and authentication for writes. The cache stores tiny code-to-destination records and serves the common reads. The unique index remains in the database because cache eviction must never release an alias or transfer ownership."
    ],
    invariant: [
      'Generate a URL-safe random code using a cryptographic random source, insert under the unique index and retry a bounded number of collisions. With eight case-sensitive base62 symbols, the namespace is 62⁸ ≈ 218 trillion. A large namespace reduces collision pressure but uniqueness still comes from the insert. An owner requesting the same vanity code simultaneously gets one successful insert and one conflict.',
      'Trace an edit from destination A to B. A 302 redirect with a short explicit cache policy permits future changes. Store version on the entry and purge by code after commit. If immediate disable is required, route through authority and suppress reusable redirects for those links.',
      "U1 and U2 both request sale. The uniqueness check and insert are one operation, so U1 commits and U2 receives a conflict. A dropped response for U1 is recovered by request key. A later disable advances version 3 to 4; a slow fill for 3 must not undo it on strict paths."
    ],
    failure: [
      'A viral code can overload one cache shard even when aggregate hit rate looks fine. Coalesce origin loads and expand edge caching for suitable immutable redirects. Enforce a clear reject, expiry and abuse-review path. Monitor redirect p95, error rate, collisions and stale hits.',
      "Rehearse cache outage and an abusive destination disable separately. If one code dominates, first expand safe cache locality and bound fills; shard the authority by code only if distinct-code traffic saturates it. Watch stale-serving age during recovery."
    ],
    steps: ['Owner → create alias and validate destination','Database → assigns unique code and stores version','Browser → reads redirect through cache','Disable → check fresh authority or invalidate according to policy'],
    questions: [
      [
        "What are the core operations?",
        "Create, resolve and disable a short link.",
        "I separate the authenticated create or revoke path from the public redirect. That lets me cache the read-heavy route without using the cache to decide alias ownership, which belongs to a unique authoritative record.",
        "Start with a global multi-region write design.",
        ["What minimum record does creation write?", "Code, destination, owner, status and relevant expiry or version."],
        ["Which operation needs authorization?", "Creation, editing and revocation need the appropriate owner or administrator permission."]
      ],
      [
        "Why should redirects be cached?",
        "Reads are far more frequent than writes under the assumed workload.",
        "I cache active mappings to keep repeated redirects off the store, with expiry and invalidation tied to the revocation promise. If abuse revocation must take effect immediately, a long edge TTL alone cannot deliver it.",
        "Cache entries may never expire.",
        ["What about repeated requests for a nonexistent code?", "Brief negative caching, bypassed or invalidated on creation."],
        ["How do you handle bursts after a popular entry expires?", "Coalesce fills and cap origin work."]
      ],
      [
        "How do you avoid code collisions?",
        "Use a unique index and bounded retry on generated collisions.",
        "I generate a sufficiently large random namespace for automatic codes and enforce uniqueness in the authoritative insert. Probability only predicts retries, so I handle the constraint collision and never overwrite an existing custom alias.",
        "Random codes cannot collide.",
        ["What does a collision retry change?", "The random code, within a bounded number of attempts."],
        ["Should a requested alias silently get another code?", "No. Return a clear conflict and let the caller pick."]
      ],
      [
        "How do you choose redirect status and caching?",
        "Use temporary by default for editable links and deliberate cache headers.",
        "I choose a temporary redirect for mutable or revocable mappings and set explicit cache policy. A browser may retain a permanent redirect beyond edge purge control, so I reserve it for a contract that allows that persistence.",
        "Always return 301 for any short link.",
        ["How do CDN TTL and browser TTL differ?", "They govern different caches and may need separate directives."],
        ["What if redirects collect analytics?", "Browser or edge caching can bypass origin logging, so collect at the serving layer where appropriate."]
      ],
      [
        "What datastore or key do you choose?",
        "Look up by unique code and use a separate owner access path.",
        "I start with a unique code key and choose the simplest store that meets authoritative insert and read needs. If a distributed key-value store is used, the conditional put must remain atomic and hot keys need separate cache protection.",
        "Partition by creation month and query every month for every redirect.",
        ["What query needs a separate index or projection?", "Listing aliases by owner."],
        ["Can replication substitute for a globally unique insert?", "Only if the consistency protocol enforces the uniqueness across writers."]
      ],
      [
        "How do you size the read path?",
        "Budget about 5,787/s at the assumed peak, then apply a validated hit rate.",
        "I estimate peak redirects, cache hit ratio and hot-key skew separately, then size origin for misses and recovery. An average hit ratio can hide a flood on one uncached code, so I test a cold-cache trace.",
        "Use average RPS and skip the hot-key case.",
        ["How many origin reads at 10,000 redirects per second and 95% hits?", "500 per second under the stated assumptions."],
        ["What if hit rate drops to 80%?", "Origin reads rise to 2,000 per second at the same request rate."]
      ],
      [
        "How do you keep analytics off the critical path?",
        "Emit click events asynchronously with bounded buffering.",
        "I emit sampled or batched click events with bounded buffering away from the redirect deadline. When analytics is unavailable I protect redirects, while preserving explicit loss metrics or using a durable edge pipeline if the product needs exact counts.",
        "Wait for the analytics database before redirecting.",
        ["Why include a click event identity?", "It allows downstream deduplication when delivery retries."],
        ["What privacy decision comes first?", "Decide which fields are genuinely needed and how long they are retained."]
      ],
      [
        "Two owners request the same alias. What happens?",
        "The unique write selects one owner and the other gets conflict.",
        "I use one conditional insert keyed by alias and return conflict for the loser. A check followed by an unguarded insert can race, so I verify that the response reflects the unique-store outcome.",
        "Check first then insert without unique enforcement.",
        ["What if the same owner retries after timeout?", "Replay the original result under its idempotency identity."],
        ["Can a cache reserve the name?", "A read cache cannot establish durable ownership."]
      ],
      [
        "The cache missed after a hot code expired. What do you do?",
        "Limit concurrent loads and coalesce refresh.",
        "I coalesce cache fills for that key under a bounded wait and rate limit origin calls. If policy allows, I serve a still-valid stale mapping while refreshing, but never serve one past its revocation contract.",
        "Bypass to the origin on every request without a bound.",
        ["Why add TTL jitter?", "It spreads synchronized expiry across otherwise unrelated entries."],
        ["What if origin remains unhealthy?", "Apply the documented stale policy or return controlled unavailability."]
      ],
      [
        "A dangerous destination is disabled. Can the edge still redirect?",
        "An outstanding cache entry might be reusable under the previous policy.",
        "I mark the mapping disabled in the authority and immediately propagate the revocation to serving layers. Edge and browser caches can lag or retain previous redirects, so I document what the design can enforce and use a freshness check for stricter revocations.",
        "A database update recalls every previously cached redirect.",
        ["Does purging one CDN invalidate browser history?", "No. It does not control a redirect already cached by a browser."],
        ["What is the emergency safety metric?", "Time until serving paths stop redirecting the code."]
      ]
    ],
    mistakes: ['Assuming a short hash guarantees uniqueness.', 'Choosing permanent redirects before clarifying edits and revocation.'],
    failures: ['One viral link overloads caches and then the origin.', 'A stale edge entry sends users to a removed destination.'],
    tradeoffs: [['Temporary redirect with explicit freshness','Destinations can change.','The link is immutable and a longer cache window is acceptable.','Use permanent redirects only with a suitable lifecycle.']],
    revision: ['Clarify link lifecycle.', 'Estimate peak reads, writes and retention.', 'Enforce unique codes.', 'Define freshness and revocation.', 'Keep click analytics off the redirect path.'],
    docs: [doc('IETF RFC 9110 · Redirection','https://www.rfc-editor.org/rfc/rfc9110.html#name-redirection-3xx'),doc('PostgreSQL · Unique indexes','https://www.postgresql.org/docs/current/indexes-unique.html')]
  },
  'hld-bookmyshow': {
    diagram: componentDiagram(
      ['Ticket buyer', 'Catalogue and search', 'Seat-map cache', 'Sale admission gate', 'Inventory service', 'Show database', 'Payment service', 'Payment provider', 'Booking events', 'Ticket worker'],
      [
        'Ticket buyer → Catalogue and search · browses shows and seat maps',
        'Catalogue and search → Seat-map cache · reads advisory availability',
        'Ticket buyer → Sale admission gate · requests a hold',
        'Sale admission gate → Inventory service · forwards admitted claims',
        'Inventory service → Show database · commits the hold or booking and event together',
        'Inventory service → Payment service · tracks the attempt by intent ID',
        'Payment service → Payment provider · authorizes or reconciles the charge',
        'Show database → Booking events · relays committed outbox records',
        'Booking events → Ticket worker · delivers confirmed-booking events'
      ]),
    title: 'BookMyShow-style ticketing',
    why: 'A senior ticketing design must balance read-heavy catalogue search with flash-sale admission and enforce multi-seat ownership despite concurrent holds and uncertain payments.',
    requirements: [
      'Browse by city, event and date, see a show’s seat map, hold multiple seats atomically, pay and get a ticket. Clarify hold length, releases, refunds and assigned versus general seating. For this exercise use ten-minute holds within one show and strict no-double-sale. Treat the seat map as advisory. The scheduled seat lab is a prerequisite for this independent HLD.',
      "Clarify whether the group is all-or-nothing and whether expiry is checked at authorization or at confirmation. Here the hold must still be valid at the authoritative transition. Users can browse a stale map, but must see an explicit conflict or temporary failure at checkout."
    ],
    estimate: [
      'Assume 500,000 daily browsers with 6 catalogue requests each, or 3 million reads/day and about 35/s average. Budget 10× (about 347/s) plus a separate hot-show fixture of 20,000 hold attempts in 60 seconds (333/s). If a show has 500 seats and 2,000 shows are listed, there are 1 million show-seat rows. At an assumed 160 bytes each, about 160 MB before indexes and history.',
      "Use per-show demand as well as global averages. An assumed 20,000 visitors in a minute averages 20,000 / 60 ≈ 333 visits/s for one show. If each polls twice in that minute, that is about 667 map reads/s before any hold traffic."
    ],
    contract: [
      'GET /shows?city=...&date=...; GET /shows/{id}/seats; POST /shows/{id}/holds with seat IDs and a scoped key; POST /holds/{id}/confirm; GET /bookings/{id}. Store catalogue(Event, Venue, Screen, Show), ShowSeat(show_id, seat_id, state, hold_id, expires_at), Hold, Booking and provider reference. Use (show_id, seat_id) as the ownership key.',
      "Give each hold an expiry, owner, hold ID and expected seat versions. Persist a provider intent reference for recovery. A1 in show 42 is a different inventory row from A1 in show 43, even at the same venue."
    ],
    components: [
      'Catalogue and search index serve discovery; search updates follow committed catalogue events. Cache eligible seat-map views. Put flash-sale admission before Inventory. Inventory owns holds in an authoritative show shard, Payment talks to the provider, and a durable event fans out tickets, cache updates and notifications.',
      "Search handles many city/date reads without turning them into transactions. Inventory keeps seat-group updates within one show authority. The payment boundary takes a stable intent and returns its status; a ticket worker acts on a durable committed event so email availability cannot decide who owns a seat."
    ],
    invariant: [
      'Lock or conditionally update each show-seat row in stable ID order in one transaction and validate hold authority, expiry and all selected seats before commit. If A2 is taken, a request for A1+A2 leaves A1 unchanged. A1 for another show is a distinct row. Use database time and clear boundary rules. A reaper frees expired holds, but checks in hold and confirm operations still enforce expiry before changing ownership.',
      'Trace authorization before confirm. If provider success arrives after expiry, reconcile the hold and authorization, void it or refund an already captured payment according to policy. A stale response or webhook must not reallocate seats. Emit one ticket intent with a confirmed booking.',
      "Hold H1 for U1 expires on A1. U2 commits H2. A late successful authorization for H1 fails the expected-hold check and cannot overwrite H2. Void H1's authorization or reconcile and refund its capture. On retry use H1's original intent instead of opening a third payment."
    ],
    failure: [
      'Measure per-show contention, rejected admissions and expired holds. For a hot release, use a waiting room with a bounded admitted rate and per-user limits. Maintain the multi-seat atomic contract through any partitioning. Separate redelivery from payment retries and keep a human reconciliation path.',
      "A waiting room should admit holds according to measured inventory capacity and send explicit retry or queue status. If a saturated primary has many independent shows, shard by show. For one dominant show, subdivide only after defining the behavior of multi-seat holds across buckets."
    ],
    steps: ['Browser → search projection discovers show','Waiting room → admits hold requests at measured rate','Inventory DB → locks all selected show-seat rows','Payment and ticket outbox → reconcile late outcome and emit once per booking'],
    questions: [
      [
        "Why separate catalogue and inventory?",
        "Their QPS, freshness and ownership requirements differ.",
        "I serve discovery from a read model optimized for listings and keep one inventory authority for a seat claim. Catalogue lag can be tolerable, but using a stale availability hint as a receipt can sell one seat twice.",
        "Let the search index assign seats.",
        ["Can the search result include availability?", "Yes as a hint whose freshness and limitations are explicit."],
        ["Where does a confirmed owner come from?", "The committed inventory and booking transaction."]
      ],
      [
        "What identifies one bookable seat?",
        "Show ID plus seat ID.",
        "I use a show-scoped seat key, because A1 represents distinct inventory for two showtimes. A hold includes a random or unique hold ID and expiry so a late action cannot confuse two reservations of that same key.",
        "Seat label A1 is globally unique forever.",
        ["Which field separates consecutive holds on A1?", "A hold ID or fencing version."],
        ["Why include show ID?", "It binds seat ownership to that particular performance."]
      ],
      [
        "How do you hold several adjacent seats?",
        "Check and lock them in deterministic order within one transaction.",
        "I check and acquire all requested seats together in one transaction, locking or updating in stable order with the expiry condition. If one seat is unavailable I roll back the group, because partial success changes what the customer agreed to buy.",
        "Hold each seat in a separate request to reduce contention.",
        ["Why sort the seat keys for locking?", "It reduces avoidable deadlocks between overlapping hold requests."],
        ["What does a competing shopper receive?", "An explicit conflict and a refreshed choice, with no partial hold."]
      ],
      [
        "How do search changes propagate?",
        "Commit catalogue data then project an event asynchronously.",
        "I publish committed catalogue changes through an outbox and apply them to search by document version. Replays and lag are normal, so I keep the authoritative checkout check independent of whatever search currently displays.",
        "Writing search and SQL independently is atomic.",
        ["What stops an older event from reviving a cancelled show?", "A version or deletion marker honored by the projection."],
        ["What detects a stalled projection?", "Measure event age and compare source and index versions."]
      ],
      [
        "Which shard key keeps a seat hold on one shard?",
        "Place a show’s seats together so a hold is local.",
        "I start with show ID so a group of seats is co-located for one transaction. If a single release is too hot, I use admission control first and only split seat ownership after agreeing on cross-bucket behavior.",
        "Shard each seat randomly and preserve easy multi-seat commits.",
        ["Can copies of the seat map solve the write bottleneck?", "They reduce read load but do not add write authority."],
        ["How would you identify hot-show lock contention?", "Compare lock wait and conflict timing by show with overall resource utilization."]
      ],
      [
        "How do you publish tickets reliably?",
        "Persist ticket issuance intent with the confirmed booking.",
        "I commit confirmation and a ticket event in the same transaction, then let a relay deliver the event. The relay can replay, so consumers create one ticket for that confirmed booking and the UI can show delivery pending.",
        "A successful email proves inventory is confirmed.",
        ["What makes the ticket operation idempotent?", "A unique booking or ticket issuance identity in the destination."],
        ["What if email is unavailable?", "Keep the booking confirmed and retry delivery independently."]
      ],
      [
        "What can a payment timeout mean?",
        "The provider may already have accepted the request.",
        "I treat a timeout as an unknown provider outcome. I look up the existing payment intent before retrying and only confirm while the matching hold is valid, otherwise I release the verified authorization or compensate a captured charge.",
        "Timeout proves the card was not charged.",
        ["What if the provider eventually reports failure?", "Record the failure and permit a new attempt according to the hold contract."],
        ["Does a timeout justify a new provider key?", "No. That can create a second charge."]
      ],
      [
        "Authorization arrives after expiry. What happens?",
        "Check hold state and expiry at authority before confirmation.",
        "I compare the callback's hold ID and expected version against the currently valid hold. If it expired or another shopper acquired the seat, I do not confirm the old booking and reconcile the original money action.",
        "Give the late-paying user the seat regardless.",
        ["What if expiry and callback race?", "A conditional state transition under the ownership lock chooses the valid outcome."],
        ["What state should U1 see?", "Expired or compensation pending, followed by a verified result."]
      ],
      [
        "20,000 users arrive in a minute. What changes first?",
        "Bound how many attempts reach that show’s inventory.",
        "I estimate the assumed arrival as about 333 users per second on average, then measure burst concentration by show and resource. A waiting room and bounded admission protect scarce seats better than sending all users into one database lock queue.",
        "Add more application pods indefinitely.",
        ["Why cannot 333 users per second size the peak?", "Arrivals can cluster, and each user may generate several requests."],
        ["What can still be served while admission is throttled?", "Cached listings and queue position under separate budgets."]
      ],
      [
        "Users see a free seat and then conflict. Explain it.",
        "The display can lag and the claim uses current ownership.",
        "I would explain that the seat map is an observation and the hold is the atomic claim. I show a clear conflict and refresh alternatives, while measuring how old map data is to reduce avoidable disappointment.",
        "A 409 proves the cached read broke the invariant.",
        ["What should the copy avoid saying?", "That a displayed free seat is guaranteed until the hold succeeds."],
        ["Can stronger map reads eliminate the race?", "No. Another user can claim the seat immediately after the read."]
      ]
    ],
    mistakes: ['Using seat label alone as the inventory key.', 'Treating payment authorization as a completed booking.'],
    failures: ['A reaper and late confirmation race if expiry is checked only in a background job.', 'A search or ticket delivery delay hides a valid booking from the user.'],
    tradeoffs: [['Show-local atomic holds','Buyers require all selected seats together.','A show’s traffic exceeds its authority capacity even with bounded admission.','Design an explicit finer ownership model and revisit group-hold semantics.']],
    revision: ['Separate catalogue from authority.', 'Use a show-scoped seat ID.', 'Guard expiry at write time.', 'Reconcile payment independently.', 'Fan out committed outcomes and shape peak admission.'],
    docs: [doc('PostgreSQL · Explicit locking','https://www.postgresql.org/docs/current/explicit-locking.html'),doc('Stripe · Payment intents','https://docs.stripe.com/payments/payment-intents')]
  },
  'hld-whatsapp': {
    diagram: componentDiagram(
      ['Messaging client', 'Connection gateway', 'Conversation shard', 'Message log', 'Delivery queue', 'Delivery worker', 'Presence leases', 'Media object store'],
      [
        'Messaging client → Connection gateway · sends messages and resumes by cursor',
        'Connection gateway → Conversation shard · forwards messages and history requests',
        'Conversation shard → Message log · assigns the sequence and appends before acknowledgement',
        'Conversation shard → Delivery queue · publishes durable message references',
        'Delivery queue → Delivery worker · hands off fan-out work',
        'Delivery worker → Connection gateway · routes delivery to online devices',
        'Connection gateway → Presence leases · renews heartbeats with expiry',
        'Messaging client → Media object store · transfers bytes through scoped links'
      ]),
    title: 'WhatsApp-style chat',
    why: 'Senior chat interviews ask you to define acknowledgement and ordering separately for senders, devices and groups, then recover offline messages without mixing them with transient presence.',
    requirements: [
      'Send direct and group messages, fetch history, deliver after reconnect, report optional receipts and send media. Set explicit ordering per conversation and no loss of acknowledged messages under the chosen durability model. Presence is approximate. If end-to-end encryption is needed, clients own encryption keys and the server routes ciphertext; key-management details are a separate scope.',
      "Decide which guarantees apply per conversation, per device and to group membership changes. Durable acceptance is distinct from delivered and read. Set a retention and offline catch-up contract before sizing the log."
    ],
    estimate: [
      'Assume 5 million daily senders at 30 sends/day for 150 million sends/day or 1,736/s average, and 6× peak or about 10,417/s. At 500 bytes per text envelope, about 75 GB/day before replicas and indexes. Measure connection count and recipient fan-out separately; one 1,000-member group can cost much more than one direct message.',
      "For an illustrative group of 500 recipient devices and 20 messages/s, fan-out is 500 × 20 = 10,000 delivery operations/s before retries. That group can dominate a worker even if total message inserts are stable."
    ],
    contract: [
      'WebSocket send carries conversation ID, device and client message ID. GET /conversations/{id}/messages?after=sequence fills gaps. ACK and read receipts identify server sequence and device. Store Message(conversation_id, seq, sender, client_message_id, payload_ref), membership timeline, per-device cursor and encrypted media object references.',
      "Store a stable client message ID with its sender and conversation, a canonical sequence, content or media reference, and version for edits or deletion. Maintain a separate contiguous cursor for each device so reconnects do not overwrite another device's position."
    ],
    components: [
      'Connection gateway routes long-lived sessions. The conversation shard validates membership and assigns an ordered sequence before acknowledging durable storage. An event fan-out routes online delivery, while offline clients resume after a cursor. Presence uses heartbeats and expiry. Object storage handles media with short-lived authorized URLs.',
      "The connection gateway manages sockets. The sequencer handles the durable ordered conversation log. A delivery worker fans out asynchronously to isolate slow mobile devices, while media storage serves large bytes separately under membership checks."
    ],
    invariant: [
      'Keep one sequence authority per conversation. A client retry after a lost acknowledgement replays an existing sequence via a scoped unique key. Recipients deduplicate by sequence and can request a gap. Three events can arrive out of order across reconnects and still be presented 42, 43, 44 after gap recovery.',
      'Small groups can fan out lightweight mailbox entries on write. For very large groups keep one message copy and allow active subscribers and offline readers to fetch by cursor. Track membership version and check access when reading media/history. Presence TTL has no effect on message durability.',
      "If a device sees 44 before 43, it fetches the gap and advances its contiguous cursor only after applying 43 and 44. If the original sender also lost its acknowledgement, retrying its original client ID returns the same sequence, not a duplicate message."
    ],
    failure: [
      'A gateway restart drops sockets but cannot erase committed messages. Reconnect with bounded jitter, use a device cursor, and monitor delivery age, shard saturation, membership failures and media access errors. Large groups may need separate scheduling or partitioning policy.',
      "Test a gateway crash and a removal from a group with previously issued media credentials. Scale independently by serving large-group delivery from durable shared pointers and isolating its worker pool. Measure backlog age and reconnect surge alongside sends/s."
    ],
    steps: ['Client → sends conversation and stable message identity','Conversation shard → commits sequence then ACKs sender','Delivery fan-out → online devices or offline cursor','Reconnect → request history after durable applied cursor'],
    questions: [
      [
        "What does send acknowledgement mean?",
        "The server has durably accepted the message.",
        "I acknowledge after the message is durable with its conversation sequence and stable client identity. A socket write only proves delivery to a process, so I expose recipient delivery and read receipts as later states.",
        "Sent means the recipient read it.",
        ["What if the acknowledgement is lost?", "Retry the same client message ID and replay the canonical acknowledgement."],
        ["What does an accepted response carry?", "The stable message identity and assigned conversation position."]
      ],
      [
        "What ordering do you guarantee?",
        "Per conversation, by server sequence.",
        "I provide order within a conversation or other explicit stream via its sequence authority. Wall-clock order across chats is unnecessary and unreliable, so clients use the sequence and detect gaps.",
        "Every message worldwide needs one counter.",
        ["Does delivery order always match stored order?", "No. Reconnects and retries can reorder arrival."],
        ["Why avoid a global sequence?", "It adds centralized coordination with little value to independent chats."]
      ],
      [
        "How do offline devices catch up?",
        "Fetch messages after the last durably applied cursor.",
        "I sync durable messages after each device's contiguous applied cursor. Incrementing the cursor past a gap can lose the missing message permanently from that device's view, so I fetch ranges and apply them idempotently.",
        "Push notifications are the durable backlog.",
        ["Can two devices share one applied cursor?", "Typically no. Each can have a different offline history."],
        ["What if the cursor is older than retention?", "Return an explicit reset or snapshot flow."]
      ],
      [
        "How do you share media?",
        "Upload to object storage and put a reference in the message.",
        "I upload media to object storage and put its identifier and integrity metadata in the message. Short-lived authorized download URLs keep bytes off the messaging service but can outlive membership changes until their defined expiry.",
        "Send every media byte through all chat gateways.",
        ["Who checks access before URL issuance?", "The service with current conversation membership and media ownership."],
        ["What if upload finishes but message creation fails?", "Expire or clean up unreferenced media."]
      ],
      [
        "How do you scale group delivery?",
        "Use fan-out for small groups and a shared log with cursors for large groups.",
        "I keep one durable ordered message and perform fan-out asynchronously, using pull or pointers for very large groups. Synchronous per-recipient writes make sender acknowledgement depend on the slowest recipient, so I isolate delivery work.",
        "One group message has one delivery cost.",
        ["What can delivery workers partition by?", "Recipient or conversation, respecting whichever order the delivery contract needs."],
        ["How do workers recover after a crash?", "Resume from a durable cursor and dedupe by destination and message."]
      ],
      [
        "How do you calculate hot load?",
        "Multiply sender rate by recipient/device distribution to estimate downstream delivery.",
        "I estimate messages and recipient delivery work separately and inspect skew per conversation. A modest send rate multiplied by a huge group can dominate fan-out, so I model large groups and reconnect traffic explicitly.",
        "QPS alone determines WebSocket capacity.",
        ["At 20 messages per second sent to 500 devices each, what is delivery demand?", "10,000 device deliveries per second before retries."],
        ["What is the source of that number?", "An illustrative assumption, to be replaced with measured workload."]
      ],
      [
        "How does presence work?",
        "A short-lived heartbeat indicates a recently connected device.",
        "I update a short-lived presence lease from connected devices and expire it when heartbeats stop. Since disconnect detection is delayed, I treat presence as approximate and avoid using it to decide whether a message is durable.",
        "Use presence as proof a message was delivered.",
        ["What do several active devices mean?", "Presence can aggregate any unexpired lease according to privacy policy."],
        ["How do you reduce heartbeat storms?", "Spread renewals with jitter and choose a reasonable TTL."]
      ],
      [
        "Sender reconnects and retries a message. What happens?",
        "Replay its committed sequence instead of appending a new message.",
        "I would look up the stable client-generated ID scoped to sender and conversation. The response can have been lost after commit, so I return its original sequence rather than appending a second copy.",
        "Generate a fresh server message on every reconnect.",
        ["What if the ID is reused with different content?", "Reject the mismatch. The same message ID with different content is a client bug or an attack, so the server keeps the first message and returns an error instead of overwriting it."],
        ["Does the server need the sender's clock?", "No. The authoritative sequence determines conversation order."]
      ],
      [
        "Device applies 44 but has not seen 43. What now?",
        "Detect the gap and recover history from the earlier safe cursor.",
        "I would buffer 44 or render it as pending, then fetch 43 before moving the contiguous cursor. A retention gap needs an explicit reset rather than silently claiming the missing message was applied.",
        "Advance the cursor past every gap forever.",
        ["What if 43 was a deletion marker?", "Apply the marker and advance under the same ordered stream contract."],
        ["What happens to duplicate 44 after reconnect?", "The device deduplicates by canonical message identity or position."]
      ],
      [
        "A removed group member requests a media URL. What is checked?",
        "Current and historical membership policy for the resource and reference.",
        "I check current membership and object scope before issuing a new download URL. An already issued bearer URL may remain valid briefly, so stricter revocation needs mediation or a stronger key policy.",
        "Anyone with the conversation ID can fetch media.",
        ["Is a short URL TTL complete revocation?", "No. It bounds the residual access window for that credential."],
        ["What about a file already downloaded?", "The service cannot retract a copy already obtained."]
      ]
    ],
    mistakes: ['Equating presence with reliable delivery.', 'Treating socket receipt as durable application progress.'],
    failures: ['Reconnect storms saturate gateways after a zone rollout.', 'A large room starves small conversations when fan-out is unbounded.'],
    tradeoffs: [['Store one message and serve cursors','Very large groups and high fan-out amplification dominate cost.','Tiny groups need fast direct delivery with predictable recipient counts.','Use hybrid fan-out based on room size and active devices.']],
    revision: ['Define acknowledgement stages.', 'Order within a conversation.', 'Replay from a durable cursor.', 'Separate media and presence.', 'Budget per-room fan-out and reconnects.'],
    docs: [doc('IETF RFC 6455 · The WebSocket protocol','https://www.rfc-editor.org/rfc/rfc6455.html'),doc('Signal · Protocol documentation','https://signal.org/docs/')]
  },
  'hld-news-feed': {
    diagram: componentDiagram(
      ['Reader or author', 'Post service', 'Post store', 'Post events', 'Fan-out worker', 'Follower inboxes', 'Feed service', 'Post cache', 'Visibility and ranker'],
      [
        'Reader or author → Post service · publishes or deletes a post',
        'Post service → Post store · commits content and version',
        'Post service → Post events · emits committed changes',
        'Post events → Fan-out worker · supplies ordinary-author updates',
        'Fan-out worker → Follower inboxes · writes recipient and post pointers',
        'Reader or author → Feed service · requests a page',
        'Feed service → Follower inboxes · reads materialized candidates',
        'Feed service → Post cache · hydrates candidates and reads popular author streams with store fallback',
        'Feed service → Visibility and ranker · checks permissions before ranking'
      ]),
    title: 'News feed',
    why: 'A senior feed design must quantify fan-out cost, keep ranking and pagination stable enough to use, and respect deletions or access changes after materializing a feed.',
    requirements: [
      'Publish posts, follow authors, read a paginated ranked feed and remove or hide content. Clarify feed freshness, audience privacy and preference for recency. Assume seconds of feed lag can be acceptable, while reads must enforce current visibility.',
      "Agree how new posts appear across pages and how quickly blocks or removals take effect. Ranking can degrade to recency, but private content must obey its policy on every path, including cache hits."
    ],
    estimate: [
      'Assume 2 million daily readers at 10 page requests each: 20 million reads/day or about 231/s average. At 8× peak that is about 1,852/s. Assume 400,000 posts/day with 100 followers on average. Pure write fan-out creates 40 million timeline inserts/day, about 463/s average, before celebrity bursts. One author with 2 million followers can produce as much fan-out as 20,000 posts at that average.',
      "Assume an author has two million followers, of whom 5% open the feed during the first five minutes. That is 100,000 reads in 300 s, about 333/s on average. Compare post-once plus those reads with scheduling two million inbox insertions."
    ],
    contract: [
      'POST /posts, PUT /following/{author}, GET /feed?cursor=..., DELETE /posts/{id}. Store Post(author_id, post_id, created_at, visibility_version), Follow(follower, author), optional Timeline(viewer, post, rank_hint) and cursor with a feed epoch plus score and stable ID tie-break.',
      "Store author and post IDs, visibility state and version, plus per-viewer candidate pointers and a reversible deletion marker. A stable cursor might hold sort key, post ID tie-breaker and ranking version instead of an offset into a changing list."
    ],
    components: [
      'Post service commits and emits an event. A fan-out worker builds normal follower timelines. On read, merge eligible celebrity posts and the prebuilt candidates, hydrate through a cache, enforce current visibility and rank. A separate ranking projection can update scores without making the post service wait.',
      "The fan-out worker materializes ordinary feeds because most reads then become cheap. For high-degree authors, store one author stream and merge recent candidates at read time. Keep the visibility evaluator in the serving path because an inbox is a projection, not current policy."
    ],
    invariant: [
      'Fan-out-on-write reduces read work at the cost of write amplification and stale materialization. Fan-out-on-read retrieves and merges recent posts from followees on demand. Use a hybrid by follower count or recent activity. Run bounded candidate retrieval, de-duplicate IDs and paginate over a stable window. A deletion installs a tombstone or changes authoritative visibility before asynchronous cache cleanup.',
      "Assume U1 blocks author A after article P has been cached. A stale inbox can still return P as a candidate. The current visibility check removes it before ranking or response. If the evaluator is unavailable and eligibility is unknown, omit P. A time-based cache purge alone would leave an exposure window."
    ],
    failure: [
      'Replay events idempotently by viewer and post. If celebrity or ranking data times out, fall back to recent authorized candidates and measure freshness, candidate retrieval latency and per-author queue age. Increase fan-out workers only after determining whether a single author queue is the bottleneck.',
      "Measure publish-to-visible lag by author degree as well as serving p99. When normal fan-out backs up, move high-degree sources to their own path first. When ranking degrades, serve a bounded recency list of already-permitted posts and preserve the cursor's fallback semantics."
    ],
    steps: ['Author → Post database commits visibility and event','Worker → materializes ordinary authors for followers','Feed GET → merges hot authors, filters and ranks','Visibility change → check authority and remove stale candidates'],
    questions: [
      [
        "What is fan-out on write?",
        "Materialize the post reference into recipient timelines on publication.",
        "I materialize candidate pointers into ordinary followers' inboxes on publish. That trades write amplification for fast reads, so I cap work for very high-degree authors and keep asynchronous replay safe.",
        "Copy full post text everywhere by default.",
        ["Do you copy the entire post to each inbox?", "I prefer IDs and ranking metadata to reduce duplicated content and simplify removal."],
        ["How do retries avoid duplicate pointers?", "Use a unique recipient and post key."]
      ],
      [
        "What is fan-out on read?",
        "Collect and merge posts when each reader asks.",
        "I assemble candidates from followed authors at request time and rank the bounded set. This avoids huge write bursts for celebrities but can overload reads, so I cap dependencies and merge precomputed results where useful.",
        "It has a constant cost independent of follows.",
        ["What determines the candidate window?", "Product freshness, available latency and the distribution of follows."],
        ["Can partial results be returned?", "Yes if they still pass mandatory visibility checks."]
      ],
      [
        "Why choose a hybrid?",
        "Ordinary authors and celebrities have different fan-out costs.",
        "I precompute ordinary accounts and merge high-degree author streams on read. I choose the threshold from measured write fan-out and request latency because follower count alone ignores how many followers are actually active.",
        "Choose one strategy for every user without a load estimate.",
        ["How do you switch strategies without losing a post?", "Temporarily overlap both paths and deduplicate IDs."],
        ["Which cost shows celebrity fan-out is excessive?", "Queue growth and time to reach active eligible followers."]
      ],
      [
        "What does a useful cursor contain?",
        "A stable tie-break and a reference to the feed window or ranking epoch.",
        "I use a cursor with stable sort key, tie-breaker and ranking or snapshot context when required. A bare offset can skip or duplicate items during updates, so I define how new posts interleave across pages.",
        "Use only a row offset as the feed changes.",
        ["Why include a unique tie-breaker?", "Multiple candidates may have equal rank or timestamp."],
        ["When must a cursor expire?", "When its snapshot or ranking context can no longer be served consistently."]
      ],
      [
        "How do you rank candidates?",
        "Rank a bounded, authorized candidate set using a stated objective.",
        "I generate a bounded candidate set, apply visibility and rank only eligible posts under a deadline. A failed ranker can degrade to simple recency but cannot bypass permissions, so I test those branches independently.",
        "Run ranking over every post.",
        ["How would you evaluate rank changes?", "Use offline relevance metrics plus a guarded online experiment."],
        ["Why prefilter candidate sources?", "It saves ranking capacity and reduces exposure of ineligible data."]
      ],
      [
        "How do you enforce deletion and visibility?",
        "Check current access before serving a materialized candidate.",
        "I attach deletion or version signals to feed projections and recheck current visibility on serving when required. A stale candidate can otherwise surface after an ACL change, so invalidation is a performance aid rather than the final gate.",
        "Queue deletion means every cached feed is immediately filtered.",
        ["What should a share or embed check?", "The same visibility policy on its own read path."],
        ["What happens when policy cannot be verified?", "Omit the item or fail according to the safety contract."]
      ],
      [
        "What would you measure at scale?",
        "Fan-out age, read tail latency, cache hit rate and stale or missing candidates.",
        "I monitor publish-to-visible lag, candidate count, tail latency and policy correctness by path. Aggregate p99 can hide a small class with huge fan-out, so I segment by bounded degree bands and dependency mode.",
        "Observe only total requests per second.",
        ["Which metric points to backlog?", "Age of the oldest unprocessed fan-out event."],
        ["What is a correctness test beyond latency?", "Assert deleted and blocked posts are filtered across all serving paths."]
      ],
      [
        "A celebrity publishes to two million followers. What changes?",
        "Avoid synchronous per-follower insertion.",
        "I would route that author through a pull stream and cache recent eligible candidates, instead of scheduling two million inbox writes on the publish path. I would estimate active readership and measure the cost shifted to reads.",
        "Block publishing until every timeline is updated.",
        ["What if the post itself becomes a hot key?", "Replicate or cache safely shareable content and enforce visibility at serving."],
        ["Can ordinary inboxes continue during the burst?", "Yes, with isolated worker budgets by traffic class."]
      ],
      [
        "A user blocks an author while caching is enabled. What prevents leakage?",
        "Authorize at read time according to current block policy.",
        "I would check the current block relationship before serving each relevant candidate and invalidate cached feed entries. Cache expiry alone permits leakage until TTL, so a strict block needs an authoritative or equivalently fresh filter.",
        "A past cache hit authorizes future reads.",
        ["What if the relationship store is down?", "Exclude entries whose visibility cannot be determined."],
        ["Should the cached list include private post bodies?", "Minimize cached personal content and scope any cache by its audience."]
      ],
      [
        "The ranking service times out. What do users see?",
        "Return a bounded recency fallback with policy checks.",
        "I would fall back to a cheap recency ranking of already permitted candidates within deadline. A slow ranker should not stall the page, but the fallback still has to enforce deletion and visibility.",
        "Skip visibility checks to save time.",
        ["How do you keep users from paging inconsistently?", "Carry fallback ranking mode or reset the cursor with explicit behavior."],
        ["What signals recovery to full ranking?", "Healthy latency and error metrics under a controlled return of traffic."]
      ]
    ],
    mistakes: ['Ignoring follower skew in estimates.', 'Returning a cached page without checking mutable audience rules.'],
    failures: ['A large author starves the queue for everyone else.', 'Cursor drift drops or repeats items as ranking changes.'],
    tradeoffs: [['Hybrid fan-out','The follower distribution has strong skew and bounded read work is feasible.','The candidate fetch path cannot meet the latency goal.','Precompute more for active readers and measure its write cost.']],
    revision: ['Quantify both fan-out costs.', 'Split candidate retrieval and ranking.', 'Use stable cursor semantics.', 'Check current visibility.', 'Measure lag by author.'],
    docs: [doc('Apache Kafka · Documentation','https://kafka.apache.org/documentation/'),doc('Google SRE · Handling overload','https://sre.google/sre-book/handling-overload/')]
  },
  'hld-payment': {
    diagram: componentDiagram(
      ['Checkout client', 'Payment API', 'Payment provider', 'Webhook inbox', 'Posting worker', 'Payment and ledger DB', 'Reconciliation worker'],
      [
        'Checkout client → Payment API · creates, queries or retries an intent',
        'Payment API → Payment and ledger DB · stores the intent and provider operation ID',
        'Payment API → Payment provider · submits a capture with stable identity',
        'Payment provider → Webhook inbox · sends authenticated events',
        'Webhook inbox → Posting worker · delivers events for idempotent processing',
        'Posting worker → Payment and ledger DB · advances state and posts balanced entries atomically',
        'Reconciliation worker → Payment provider · reads provider records and statements',
        'Reconciliation worker → Payment and ledger DB · compares authoritative references and effects'
      ]),
    title: 'Payment system',
    why: 'Senior backend interviews test whether you can prevent duplicate economic effects, model uncertain provider outcomes, and explain how a ledger and reconciliation work together.',
    requirements: [
      'Create and confirm an intent, capture, query state and issue full or partial refunds under policy. Clarify currencies, money movement, settlement delays and dispute scope. Protect one capture per capture identity. Day 50 introduces saga concepts; this design separately covers payment records and reconciliation.',
      "Clarify authorization, capture, refund and terminal status with the product owner. A pending response tells the truth when only the provider may know. Choose a clear operational deadline for unresolved attempts and a reconciliation owner."
    ],
    estimate: [
      'Assume 1 million attempts/day at about 12/s average, 10× peak about 116/s, and up to 3 provider status events per intent, adding up to 3 million events/day. At 800 bytes per raw event, plan about 2.4 GB/day for that log before indexes, copies and retention policy. Model provider limits and reconciliation backlog independently.',
      "Under the illustrative 116 peak intents/s and three provider events per intent, the callback path may see roughly 348 events/s before replay. Validate bursts separately because delays can concentrate callbacks into the same minute."
    ],
    contract: [
      'POST /payment-intents, POST /payment-intents/{id}/capture with a scoped key, GET /payment-intents/{id}, POST /refunds. Persist intent with amount in exact minor units and currency, authorization/capture/refund IDs, append-only balanced ledger entries, provider events keyed by provider event ID and reconciliation checkpoints.',
      "Persist amount, currency, intent state, provider reference and version. The ledger records immutable debit and credit legs with a common effect key and original intent reference. Treat ledger append and provider settlement as separate proofs of correctness."
    ],
    components: [
      'Payment service records local state and submits a stable provider operation identity. A verified provider webhook enters a durable inbox. Workers advance state and post balanced entries in one local transaction. A reconciliation worker compares provider records or statements with local intents and ledger postings.',
      "Use the provider for external capture, the payment service to guard legal transitions and the ledger to record local effects atomically. A reconciliation job compares settlement evidence later. Coupling capture to an irreversible local response would leave timeouts impossible to explain."
    ],
    invariant: [
      'An intent is not payment completion. A capture timeout leaves status unknown. Query the provider by stable reference or wait for authenticated callback and reconcile before repeating a capture. If a provider reports an accepted capture of 1000 minor units, post a balanced debit to clearing and credit to merchant payable under a unique capture posting ID. Use a separate reversal journal for eligible refunds. Balance per currency and enforce cumulative refund limits.',
      'An effectively once-only economic effect needs both the external provider’s operation contract and the internal unique ledger posting. Webhooks can be repeated or out of order. Validate provenance and transitions, and acknowledge only the safe durable receipt.',
      "Assume capture C25 for 100 units succeeds but times out. Two verified callbacks reference C25. A unique capture effect and guarded transition post one balanced transaction; the second sees the same result. If the local ledger is correct but settlement is missing, investigate the C25 reference and age before posting any adjustment."
    ],
    failure: [
      'If a provider statement shows a capture unknown locally, flag it, confirm the identity and repair through controlled reconciliation. Keep actionable alerts on unresolved payments, missing journal entries and settlement-age gaps. Shard by merchant/payment ownership only after assessing liquidity, ledger boundaries and query patterns.',
      "First scale webhook verification and ingestion separately from checkout and ledger writes. Rehearse provider timeout, duplicate callback and settlement delay. Alert on aged pending intents and unmatched statements, since normal API latency cannot expose incorrect money movement."
    ],
    steps: ['Client → creates payment intent with scoped key','Payment service → submits stable provider identity','Webhook inbox → durable status update and balanced journal','Statement reconciliation → detects missing or inconsistent outcome'],
    questions: [
      [
        "What is a payment intent?",
        "A durable record of one intended payment and its state.",
        "I use a payment intent as the durable identity and state machine for one authorized business attempt. It binds amount, currency and ownership so a timeout or callback can recover the same attempt without creating another charge.",
        "Creating the intent charges the card.",
        ["Can its amount silently change after authorization?", "No. Follow an explicit provider and product transition or create a new authorized intent."],
        ["Which ID helps support correlate both sides?", "The provider reference linked to our intent ID."]
      ],
      [
        "What does double-entry provide?",
        "Each posted movement has balanced debit and credit entries.",
        "I record equal debit and credit totals per transaction and currency and keep entries append-only. Balanced entries can still post to wrong accounts, so I also enforce posting rules and reconcile against external statements.",
        "Keep one mutable total without an audit trail.",
        ["How do you reverse a posting?", "Post a distinct compensating transaction linked to the original."],
        ["Can USD and INR sum to balance one journal entry?", "Balance each currency or use explicit FX accounting legs."]
      ],
      [
        "How does a webhook change payment state?",
        "Verify origin and persist the event before idempotent processing.",
        "I verify the provider authentication and correlate the event with an intent before applying an allowed transition. A duplicate or older callback must leave a newer final state intact, so I record event identity and guard transitions.",
        "Trust every request sent to the webhook path.",
        ["What if the signature is invalid?", "Reject it without changing payment state."],
        ["How would you deal with an unexpected valid event?", "Persist safe audit context and reconcile the provider's current intent."]
      ],
      [
        "Where is idempotency applied?",
        "On the local API, externally submitted intent and ledger posting.",
        "I use stable identity at the client API, provider call and ledger event insertion. Each boundary has its own failure and replay window, so a single HTTP cache cannot prevent duplicates after external processing.",
        "Deduplicate the HTTP handler only.",
        ["What does a unique ledger constraint reference?", "A stable posting identity such as intent plus effect type or provider event, as appropriate."],
        ["Why scope client keys to the caller?", "To prevent collisions and leakage between accounts."]
      ],
      [
        "What does exactly once mean for money?",
        "At most one intended economic effect and one internal posting per stable identity.",
        "I aim for one financial effect under a business identity, even though transport can deliver multiple times. I enforce unique atomic postings and reconcile provider state because a distributed acknowledgement alone cannot prove exactly one external action.",
        "Transactional Kafka settles money exactly once on its own.",
        ["Can at-least-once delivery support one ledger effect?", "Yes, using durable deduplication in the posting transaction."],
        ["Who verifies actual money movement?", "Provider and settlement reconciliation against the internal record."]
      ],
      [
        "How do you reconcile?",
        "Compare authoritative provider events or statements with local states and postings.",
        "I match provider and bank records against payment and ledger references, amounts and currencies, and flag unmatched rows. Timing differences can be legitimate, so I classify pending settlements separately and investigate aged discrepancies.",
        "Reconcile by summing all amounts regardless of currency.",
        ["What if the same amount appears twice?", "Match by stable references and settlement context, not amount alone."],
        ["What is the corrective action for a real mismatch?", "Document a linked resolution and post an audited adjustment if required."]
      ],
      [
        "How do partial refunds work?",
        "Record separate refund identities against the captured amount.",
        "I model refunds as linked operations with independent idempotency keys and cumulative amount checks. Concurrent partial refunds can exceed captured funds unless the remaining refundable amount is checked atomically.",
        "Change the original capture amount in place.",
        ["Can a pending refund count toward the cap?", "Yes if reserving that amount prevents simultaneous overcommit."],
        ["What if a refund request times out?", "Keep it pending and query or retry that same refund identity."]
      ],
      [
        "The provider times out after capture. What does the API return?",
        "Report a pending or unknown outcome under a documented contract.",
        "I would return a pending state and an intent status reference, then reconcile the existing provider operation. A timeout has no reliable relationship to capture outcome, so starting over risks charging twice.",
        "Assume the provider failed and submit a new capture.",
        ["When may the API return success?", "When the promised capture state is verified and reflected in its authority."],
        ["What should the client retry carry?", "The same operation key and payload."]
      ],
      [
        "The same capture callback arrives twice. What changes?",
        "The receipt can be replayed and the posting remains unique.",
        "I would confirm both callbacks map to the same verified event or effect. One transaction applies the valid transition and ledger posting; the other observes the durable duplicate and acknowledges without posting again.",
        "Credit the merchant twice because two delivery IDs were seen.",
        ["What if they have different event IDs for the same capture?", "Deduplicate the business effect by stable capture identity as well."],
        ["What event trace is useful?", "Event ID, capture reference, intent and transition outcome."]
      ],
      [
        "The ledger is balanced but the statement disagrees. Is everything healthy?",
        "Balanced journals alone do not prove the right event or amount was posted.",
        "I would investigate amount, currency, account, reference and settlement date. An internally balanced ledger only proves debit and credit arithmetic, so an omitted settlement or duplicate balanced posting can still cause external disagreement.",
        "A zero-sum ledger proves provider settlement.",
        ["How would you distinguish timing from a loss?", "Age and match the records using settlement windows and provider evidence."],
        ["Should you edit historical entries to match?", "No. Record an audited correcting entry where needed."]
      ]
    ],
    mistakes: ['Inferring definitive failure from a timeout.', 'Collapsing provider authorization, capture and settlement into one status.'],
    failures: ['Retry with a new provider identity charges twice.', 'An out-of-order success callback reopens a fully refunded payment.'],
    tradeoffs: [['Provider status plus webhooks','Timely updates matter and callbacks can be delayed or missed.','Frequent polling would exceed provider budgets.','Use targeted queries for ambiguous intents plus periodic statement reconciliation.']],
    revision: ['Separate intent, capture and settlement.', 'Use stable provider and journal keys.', 'Persist balanced entries.', 'Reconcile uncertain outcomes.', 'Refund with a separate durable identity.'],
    docs: [doc('Stripe · Idempotent requests','https://docs.stripe.com/api/idempotent_requests'),doc('Stripe · Payment intents','https://docs.stripe.com/payments/payment-intents')]
  },
  'hld-notification': {
    diagram: componentDiagram(
      ['Calling service', 'Notification API', 'Intent and status DB', 'Scheduler', 'Channel queues', 'Delivery worker', 'Preference and template store', 'Email, SMS or push provider', 'Dead-letter queue'],
      [
        'Calling service → Notification API · creates a scheduled intent',
        'Notification API → Intent and status DB · persists the intent and its identity',
        'Scheduler → Intent and status DB · reads due intents',
        'Scheduler → Channel queues · routes by channel and priority',
        'Channel queues → Delivery worker · supplies attempts',
        'Delivery worker → Preference and template store · checks current consent and loads the chosen version',
        'Delivery worker → Email, SMS or push provider · sends under quota',
        'Delivery worker → Intent and status DB · records accepted, failed and delivered outcomes',
        'Delivery worker → Dead-letter queue · moves repairable failures after retries'
      ]),
    title: 'Notification system',
    why: 'A senior design needs to show how a durable notification intent becomes a policy-compliant send across channels and how the platform limits retry and provider failure.',
    requirements: [
      'Schedule or trigger email, SMS or push with user preferences, quiet hours and delivery reporting. Clarify transactional versus promotional policy and acceptable delay. Acknowledge the durable intent separately from delivery. The app’s study reminder is only a feature; this is a separate multichannel case.',
      "Clarify which categories can be delivered in quiet hours, which require opt-in and what each status means. A login code has a harder expiry than a digest, so category drives scheduling and failure behavior."
    ],
    estimate: [
      'Assume 4 million intents/day and 1.5 eligible channels per intent: 6 million attempts/day or about 69/s average before retries. A marketing campaign with 200,000 eligible recipients in ten minutes is 333 sends/s. If a provider permits 120/s, it takes at least 28 minutes to send 200,000 through that provider even without failures.',
      "For illustration, a provider capped at 400 attempts/s needs at least 40,000 / 400 = 100 seconds to drain a 40,000-attempt queue with no new arrivals. Reserve separate urgent capacity if their deadlines are shorter."
    ],
    contract: [
      'POST /notifications with event ID, recipient, template key and deadline. GET /notifications/{id} shows per-channel status. Preference updates use a version. Store Notification, RecipientPreference, TemplateVersion and DeliveryAttempt keyed by notification/recipient/channel. Keep callback and dedupe retention explicit.',
      "Store due and expiry timestamps, category, recipient, channel, dedupe key, consent context and immutable template version. Each delivery attempt records its independent provider identity, state and allowed next retry time."
    ],
    components: [
      'Persist intent then enqueue by priority/channel. Scheduler respects due time and quiet hours. Workers evaluate preferences, render a versioned template, take provider quota and dispatch. Callback workers update delivery status. Dead-letter handling owns exhausted retries and safe replay.',
      "The scheduler chooses eligible work by due time and priority. Separate worker pools stop campaigns from consuming verification-code capacity. A fresh preference and expiry check belongs near the provider send because enqueue is earlier and can be replayed."
    ],
    invariant: [
      'Suppress marketing if the user opts out after enqueue by checking near delivery. Preserve template version for repeatable content. Check a stable send identity on retry. If the provider accepts the request and the response disappears, query outcome or use provider dedupe where available. An SMTP or generic provider may still deliver a duplicate; expose the limitation and choose reconcilable policy.',
      "Suppose campaign N1 was valid at enqueue but U1 unsubscribes before delivery. The worker suppresses N1, records its reason, and makes no provider call. If a previous attempt has unknown provider outcome, reconcile that attempt and avoid a new delivery identity."
    ],
    failure: [
      'Separate high-priority transactional capacity from campaigns. Reduce rate or route permitted work during provider outage. Measure oldest pending age, suppression rate, per-channel error code and callback delay. Expired reminders should be discarded with an explicit terminal reason.',
      "For a 429, reschedule within deadline and slow the affected provider budget. Scale a separate channel or provider pool only where consent and dedupe remain safe. Watch oldest eligible item by priority and expired sends, and quarantine permanent template errors."
    ],
    steps: ['Writer → commits a notification intent with stable ID','Scheduler → applies due time, priority and preferences','Worker → renders version, takes quota and sends','Timeout → resolve provider outcome or retry within policy'],
    questions: [
      [
        "What does accepted mean?",
        "The durable intent exists and can be processed.",
        "I acknowledge when the intent and enough delivery context are durable, not when someone has read the message. Provider acceptance and delivery are separately reported because the receiver or provider can reject it later.",
        "Accepted means the user received it.",
        ["What does the caller receive immediately?", "A notification identity and a durable accepted or rejected status."],
        ["How can the UI tell when delivery occurred?", "Query or consume the recorded delivery outcome where the provider supports it."]
      ],
      [
        "What belongs in a preference?",
        "Channel, purpose permission, quiet hours and locale as required.",
        "I model preferences by stable user, channel and category with consent timestamps and policy version. A single global boolean cannot represent transactional exceptions or quiet hours, so I explicitly resolve policy close to send time.",
        "One global boolean covers legal and product needs.",
        ["What timezone is needed for quiet hours?", "The user's configured time zone with daylight-saving rules."],
        ["How do you handle missing consent data?", "Follow the documented default, suppressing sends when authorization is required."]
      ],
      [
        "How do you select a template version?",
        "Snapshot the selected version or define when it is resolved.",
        "I persist the chosen immutable template version with locale and validated variables. A retry may occur after a rollout, so recreating content from whatever revision is current can alter the intended message or fail rendering.",
        "Render with whatever code happens to be deployed.",
        ["When should locale fallback occur?", "Through an explicit prepared fallback, before persisting or according to a deterministic rule."],
        ["Where do escaping rules live?", "In channel-specific template rendering with validated variable types."]
      ],
      [
        "How do you separate priorities?",
        "Use reserved capacity or queues and budgets per channel.",
        "I reserve separate queues or worker capacity for urgent transactional messages. One campaign can fill a shared queue, so I cap bulk sends and measure backlog age independently for each priority.",
        "Order all notifications FIFO globally.",
        ["Do priority queues permit starving bulk forever?", "Define minimum capacity or expiry so bulk behavior is explicit."],
        ["What time window matters for a login code?", "Its remaining validity, including expected delivery latency."]
      ],
      [
        "How do you handle provider throughput?",
        "Budget sends by provider, account, channel and tenant.",
        "I maintain a provider and channel quota, and slow workers when the provider returns a retry deadline. Several worker pools can each overrun their own local counter, so I coordinate the shared ceiling or allocate independent budgets.",
        "Use more workers to exceed the provider limit.",
        ["What if a provider slows while accepting requests?", "Apply concurrency limits and watch latency and effective throughput."],
        ["When can a fallback provider help?", "When consent and safe cross-provider deduplication are defined."]
      ],
      [
        "What guarantees no duplicate delivery?",
        "Only a clearly defined provider and storage contract can guarantee the effect.",
        "I deduplicate the business intent and use the provider's stable delivery key where supported. If the provider accepts and our worker loses its acknowledgement, a provider without dedupe leaves ambiguity that we handle explicitly rather than promising exactly one receipt.",
        "An outbox alone prevents duplicate SMS delivery.",
        ["Does one database row stop a provider retry from sending twice?", "Only if the retry respects the existing delivery identity and the provider honors it."],
        ["What history do you keep?", "A durable attempt ledger with provider references and outcomes."]
      ],
      [
        "When do you dead-letter work?",
        "Move permanent failures or exhausted retries to a controlled recovery path.",
        "I quarantine permanent render or contract failures and exhausted attempts with enough sanitized context to diagnose. I would not retry expired or opted-out messages from the DLQ, since reruns still need fresh eligibility checks.",
        "Retry bad addresses forever.",
        ["Which failure might be immediately permanent?", "An unsupported template schema or invalid recipient format."],
        ["What does replay require?", "A repair plus current preference, expiry and identity checks."]
      ],
      [
        "A user unsubscribes after enqueue. What happens?",
        "Recheck sender purpose and recipient preferences near dispatch.",
        "I would recheck current consent before calling the provider and record the suppression. An older queue snapshot may show the user was eligible, but it does not authorize an action after withdrawal.",
        "The old preference can authorize any queued send.",
        ["What if the provider already accepted it?", "Suppress future attempts and report that in-flight delivery may be irreversible."],
        ["How do you test the race?", "Enqueue an eligible intent, withdraw consent, and assert no new provider call."]
      ],
      [
        "A provider returns 429. What does the worker do?",
        "Throttle and honor any retry guidance within the deadline.",
        "I would honor Retry-After or calculate jittered backoff and reschedule without blocking the worker. I would reduce admissions for that provider because continuing at the same rate feeds the retry queue and delays urgent work.",
        "Retry immediately in a tight loop.",
        ["Should attempts continue once a message expires?", "No. Persist expired and stop delivery."],
        ["Which graphs guide recovery?", "Provider rejects, queue age and per-priority throughput."]
      ],
      [
        "A scheduled notification misses its expiry. What should users see?",
        "Record an expired or dropped result according to product policy.",
        "I would record an explicit expired outcome and avoid sending stale time-sensitive content. I would let the user request a fresh intent where the product supports it, because retrying a dead code can mislead them.",
        "Send everything eventually, even outdated notices.",
        ["What if it is an informational digest?", "Define a policy for skip or a fresh batch, rather than reviving an expired intent."],
        ["Which clock determines expiry?", "The trusted server-side schedule and stored expiration timestamp."]
      ]
    ],
    mistakes: ['Promising provider receipt is actual read.', 'Letting campaigns consume login or payment notification capacity.'],
    failures: ['Check-at-enqueue only misses late opt-outs.', 'Retry plus fallback provider results in two deliveries.'],
    tradeoffs: [['Separate per-channel queues','Channels have distinct quotas, delays or operational priorities.','There is one small provider and policy can be enforced without separate capacity.','Start with one durable queue and explicit priority and concurrency controls.']],
    revision: ['Persist an intent, not a delivery claim.', 'Recheck preferences at send.', 'Pin template version.', 'Bound quotas and retry.', 'Expose delivery and replay states.'],
    docs: [doc('AWS · SQS dead-letter queues','https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html'),doc('AWS · SES quotas','https://docs.aws.amazon.com/ses/latest/dg/quotas.html')]
  },
  'hld-distributed-cache': {
    diagram: componentDiagram(
      ['Application client', 'Cache router and miss loader', 'Primary cache shards', 'Cache replicas', 'Backing store', 'Membership control plane'],
      [
        'Application client → Cache router and miss loader · looks up a namespaced key',
        'Cache router and miss loader → Primary cache shards · routes by shard and epoch',
        'Primary cache shards → Cache replicas · copies values asynchronously',
        'Cache router and miss loader → Cache replicas · reads where the freshness policy permits',
        'Cache router and miss loader → Backing store · coalesces and caps origin reads on a miss',
        'Membership control plane → Cache router and miss loader · publishes shard ownership and epochs'
      ]),
    title: 'Distributed cache',
    why: 'Senior candidates should distinguish a cluster’s key ownership, freshness, failover and hotspot limits from the mechanism demonstrated by a single in-process cache.',
    requirements: [
      'Serve get, set and invalidate for advisory values with bounded TTL, and specify acceptable staleness and origin protection. Define what happens when a whole shard is unreachable. Day 22 practices a basic single cache in front of seat reads; this case uses separate node ownership, failover and writer fencing.',
      "Compare the Day 22 one-cache exercise with a fleet that can lose nodes and move ownership. The distributed design serves advisory data under a freshness policy, plus explicit origin protection when the fleet misses."
    ],
    estimate: [
      'Assume 50,000 peak reads/s, 90% hits and 2 kB per value. Nominal origin fallback is 5,000/s and cache response payload about 90 MB/s for hits alone. Ten million such values total 20 GB before overhead and copies. With three copies, budget at least 60 GB payload. A sole key attracting 20% of reads can require 10,000/s independently of the average shard load.',
      "At the assumed 50,000 peak reads/s, falling from 90% hits to 70% moves backing-store reads from 5,000 to 15,000/s prior to coalescing. Use that gap to size admission and decide which stale reads may continue."
    ],
    contract: [
      'GET key, SET key/value/TTL/version and INVALIDATE key/version. Key by namespace and object ID with canonical tenant scope. Store value, expiry and source generation. Track an ownership epoch associated with the shard configuration and replica positions.',
      "Store the source version, value, TTL and a minimum allowed version for invalidated keys. Keep routing epoch separate from data version. The former selects the owner and the latter determines whether a returned value is fresh enough."
    ],
    components: [
      'Clients or proxy map keys to a virtual-node ring or slot map. One primary accepts updates per shard; read replicas are eligible only for allowed staleness. The backing store remains authoritative. Coalesce misses and apply per-origin budgets. A control plane manages membership, epochs and failover.',
      "A client maps catalog:42 to its current shard. A near cache may serve an agreed fresh-enough copy without a network hop. A single-flight loader per key joins concurrent misses and caps backing-store work. Replicas can increase read capacity but can return older versions."
    ],
    invariant: [
      'When a shard is added, only affected ranges move under the chosen ring. Transitions need version-aware routing and an old-owner fence where stale writers can matter. On cache-aside refill, a pre-invalidation DB read can publish old data afterward. Accept a fill only if it is current for the key’s generation. Track generation independently from an expiring cached value.',
      'A hot key remains one logical key even with virtual nodes. Serve safe read copies or small near-cache entries, coalesce refresh, use staggered TTLs and cap origin fallback. For reads needing immediate truth, bypass cache under authority.',
      "Start a fill for version 7, then invalidate through version 8 and move to an owner on a newer routing epoch. The old fill returns late. Reject it by both current ownership and the version floor. If the new cache has no valid copy, serve only an allowed hint or ask the backing authority."
    ],
    failure: [
      'On shard loss, degrade with stale-safe responses where allowed, capacity admission and bounded retries. A replica promotion can resurrect an old value when the replication point lags. Verify generation/version behavior and request success during rehash, cache flush and origin overload.',
      "Measure per-shard bandwidth and per-key skew. If a single key dominates, coalesce and replicate suitable reads first. For broad memory saturation, rebalance key ranges and warm gradually. Simulate cold cache with a bounded miss budget and verify booking confirmation still relies on the store."
    ],
    steps: ['Read → ring or slot map routes to primary/eligible replica','Miss → lease owner loads from origin within a budget','Write → committed source version invalidates stale entries','Membership changes → route by current epoch; protect origin on misses'],
    questions: [
      [
        "Why distribute a cache?",
        "Memory and request capacity can exceed one node.",
        "I partition cache keys so memory and throughput scale beyond one process. That adds routing, failure and stale-data states, so I keep the backing store authoritative and size recovery before adding nodes.",
        "A cluster makes cache entries authoritative.",
        ["Does distribution improve consistency by itself?", "No. It introduces additional copies and moving ownership that need explicit policy."],
        ["When is one cache a better start?", "When it fits the workload and a simpler recovery path meets the SLO."]
      ],
      [
        "What is a cache shard?",
        "A responsible node group for part of the key space.",
        "I route a key to a shard responsible for its range and optional replicas. Sharding spreads many keys but leaves one hot key on its owner, so I separately plan coalescing, replication or admission for skew.",
        "Every node holds all keys by definition.",
        ["Can two shards cache different versions?", "Yes during asynchronous replication or migration, so compare authoritative versions."],
        ["What identifies the current routing configuration?", "A version or epoch published to clients."]
      ],
      [
        "Why add virtual nodes?",
        "Spread partition ranges and make membership changes move only some keys.",
        "I assign multiple hash-ring positions per physical node to distribute intervals and movements. This smooths ownership but does not replicate a popular key, so I measure weight distribution and hot-key concentration independently.",
        "Virtual nodes split an individual value across CPU cores.",
        ["How does removing one machine affect the ring?", "Its token ranges move to remaining successors under the placement scheme."],
        ["What if adjacent tokens belong to the same machine?", "Replica selection must skip duplicate physical failure domains."]
      ],
      [
        "What happens on a miss?",
        "Load authority under a bounded budget and fill if the version is valid.",
        "I coalesce concurrent misses for a key and fetch its authoritative record under a deadline. The fill must respect an invalidation or version floor, otherwise a slow miss can put old data back after an update.",
        "Every miss should make an unbounded origin request.",
        ["When can negative caching help?", "Briefly for repeated absent keys where business freshness permits it."],
        ["Can a timeout be cached as absent?", "No. A transient error does not establish absence."]
      ],
      [
        "How do you handle old fills after invalidation?",
        "Compare source versions or use monotonic invalidation generations.",
        "I carry a record version on fills and install only if it meets the current required version. Failing to retain a tombstone or floor during invalidation can let an older in-flight read resurrect stale data.",
        "Deleting alone prevents all stale refreshes.",
        ["Where should the version come from?", "The write authority, not a wall-clock chosen independently by cache clients."],
        ["What sets the tombstone retention need?", "The longest stale fill, replay and migration window allowed by the protocol."]
      ],
      [
        "What if the newest cache write is missing on the replica?",
        "Treat the promoted data according to the allowed freshness policy.",
        "I treat the replica as a lower-freshness cache if it missed the write. I would bypass it when the endpoint needs a known version and rate limit backing-store access, because failover may multiply origin misses.",
        "Promotion guarantees that all cache updates survived.",
        ["Can a replica answer browse if stale?", "Yes within the declared freshness limit."],
        ["Which metric spots this failure?", "Version age or stale-fill rejections alongside fallback load."]
      ],
      [
        "How would you migrate shard ownership?",
        "Publish a versioned mapping and hand off affected ranges.",
        "I publish a new routing epoch and warm the new owner where useful. During migration I treat cache reads as hints and reject stale ownership updates, otherwise clients with old routing can repopulate obsolete state.",
        "All nodes can publish any key during migration.",
        ["How do you move a disposable cache range cheaply?", "Route misses to origin with a controlled warm-up, if origin has capacity."],
        ["What prevents a rollback from resurrecting older values?", "Carry current version or invalidation floors across routing epochs."]
      ],
      [
        "One key attracts 10,000 reads/s. What helps?",
        "Use origin coalescing and permitted near-cache or read copies.",
        "I would add per-key coalescing and a suitable near cache or replicas for that shareable value. I would measure whether replies can be stale and cap origin work, since adding unrelated shards alone does not spread the single hot owner key.",
        "Add more virtual nodes and the key load evenly splits.",
        ["How do you keep near-cache revocation manageable?", "Short freshness limits or versioned invalidation under a negotiated contract."],
        ["At 10,000 reads per second, what does a 99% hit rate leave?", "100 misses per second before coalescing, under that assumption."]
      ],
      [
        "The entire cache is flushed. What protects the DB?",
        "Limit fallback and prewarm hot entries selectively.",
        "I would treat cold-cache recovery as a load-shedding event with origin admission, prioritized warm-up and bounded coalescing. Unbounded cache misses can overload the DB more severely than normal traffic, so I test simultaneous flush behavior.",
        "Send all prior hit traffic to the origin at once.",
        ["What work should warm-up prioritize?", "High-value and frequently used keys within origin capacity."],
        ["Can you serve stale on a complete flush?", "Only if there is another safe retained copy and the contract permits it."]
      ],
      [
        "Would you use this design for booking confirmation?",
        "Use the authoritative DB decision for confirmation.",
        "I would keep confirmation on an atomic authoritative seat write. A cache may show availability or latency hints, but it cannot prove exclusivity across a split or a stale fill, so unknown authority means no confirmation.",
        "A cache hit is proof nobody else owns the seat.",
        ["What is safe to cache from a confirmed booking?", "An authorized read projection under its freshness contract."],
        ["How do you prove the cache is outside write authority?", "Kill or stale it in a test and verify the booking invariant still holds."]
      ]
    ],
    mistakes: ['Equating TTL with a precise read-after-write guarantee.', 'Sizing only by aggregate nodes and ignoring viral keys.'],
    failures: ['Replica failover reintroduces invalidated state.', 'Cache outage amplifies load by re-routing all hot reads to the DB.'],
    tradeoffs: [['Shard plus asynchronous replicas','An advisory cache can tolerate some lag and failover loss.','A strict write invariant requires linearizable shared state.','Use the primary authoritative store for the invariant and keep caching advisory.']],
    revision: ['Define key ownership and epoch.', 'Budget copies and hotspots.', 'Fence stale refills.', 'Coalesce misses.', 'Test partition, eviction and flush.'],
    docs: [doc('Redis · Cluster specification','https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/')]
  },
  'hld-autocomplete': {
    diagram: componentDiagram(
      ['Browser', 'Edge cache', 'Suggest service', 'Prefix index', 'Suppression store', 'Index builder'],
      [
        'Browser → Edge cache · requests a normalized prefix after debounce',
        'Edge cache → Suggest service · loads a bounded result on a miss',
        'Suggest service → Prefix index · reads ranked candidates by locale and version',
        'Suggest service → Suppression store · checks current exclusions',
        'Index builder → Prefix index · publishes a validated index version',
        'Edge cache → Suppression store · enforces current removals on cached results'
      ]),
    title: 'Autocomplete',
    why: 'Typeahead asks senior engineers to reason about latency budgets, prefix popularity, ranking freshness and indexing at a scale the single-trie exercise does not model.',
    requirements: [
      'Return up to ten ranked suggestions for a normalized prefix. Clarify locale, typo tolerance, personalization, privacy and how soon new or removed suggestions should appear. Use a short service deadline and discard obsolete responses from earlier keystrokes. Day 38 provides a trie algorithm, not the distributed suggestion design.',
      "Ask which inputs are eligible, how much freshness matters and whether suggestions are personalized. A popularity model cannot override safety or privacy, so eligibility is a mandatory stage."
    ],
    estimate: [
      'Assume 1 million daily searchers with 20 eligible debounced prefix requests each: 20 million/day or about 231/s average. At 10× peak expect about 2,315/s. Returning ten suggestions at an assumed 60 bytes each is roughly 1.4 MB/s at peak before protocol overhead. A top-prefix cache at 80% hit rate would send about 463 requests/s to the index if hits follow the same burst profile.',
      "An assumed three eligible prefix requests per search can be clustered in a few seconds; do not size from completed search rate alone. Segment traffic by prefix length and locale because hot one-letter queries have very different candidate counts."
    ],
    contract: [
      'GET /suggest?q=ca&locale=en&limit=10 returns suggestions with a ranking version. Store normalized term, display form, locale, policy state and scored windows. Keep an immutable periodically rebuilt prefix/search index, a small fresh overlay when needed and a versioned cache key.',
      "Use a response with suggestion ID, label, locale and ranking version. Keep client generation separate from index version: generation distinguishes user keystrokes, while index version identifies the snapshot used to retrieve candidates."
    ],
    components: [
      'Browser debounces input and attaches a request generation. Edge or API cache handles public normalized prefixes. Suggest service queries a trie with precomputed top-K lists for fixed vocabularies, or an inverted/prefix search index for richer ranking and fuzzy search. An offline job aggregates permitted signals and builds a new index.',
      "The browser debounces writes to the network, while the edge reuses small public result lists. A trie follows normalized characters and can hold top suggestions at a node. A search index supports richer analyzers at higher retrieval cost. Keep ineligible entries out of both return paths."
    ],
    invariant: [
      'Short prefixes such as c match many strings and can dominate load. Precompute top-K, enforce a minimum length or use a separate popular-prefix path. Merge a bounded fresh overlay and filter disallowed terms before returning results. Restrict cache reuse across locale, ranking version and personalized contexts. Use a stable tie-break after scoring.',
      "A request for ca has generation 12; cat has generation 13. If 13 returns first, display it and discard 12 when it arrives. If a suggestion is blocked after generation 13's result was cached, a current suppression check still removes it before returning."
    ],
    failure: [
      'If a user types ca then cat and the ca response arrives last, show cat only. If a trend floods a prefix, cap aggregation influence, cache hot results and monitor p95 by prefix length. A stale suggestion may be tolerable within its policy window; a removed sensitive suggestion requires a current suppression decision.',
      "Compare timeout, empty-result and stale-filter counters by prefix length. Precompute heavy short prefixes first; rebuild or shard the index by locale or traffic only when index work limits the deadline. Test a late response and a suppression that arrives between two request generations."
    ],
    steps: ['Client → debounce and stamp latest prefix request','Suggestion API → checks locale and bounded prefix cache','Search or trie index → returns top candidates after policy filter','Late result → client discards old generation'],
    questions: [
      [
        "What is a prefix query?",
        "Find terms that start with the normalized input.",
        "I normalize the user's initial characters and return a small ranked set matching that prefix. Locale affects normalization and token rules, so I version the index and make the client and server agree on match semantics.",
        "Compare raw bytes across every language.",
        ["Is prefix match the same as substring match?", "No. A substring can begin inside a term."],
        ["Why choose a bounded result count?", "It limits ranking, payload and UI work per keystroke."]
      ],
      [
        "Why debounce requests?",
        "Short pauses reduce unnecessary calls per typing session.",
        "I briefly delay requests until typing pauses and cancel or ignore outdated ones. Debounce lowers traffic but does not preserve response order, so the UI also checks which input generation produced each result.",
        "Debouncing alone guarantees responses arrive in order.",
        ["What happens during a long input pause?", "Send the latest request after the configured delay."],
        ["Can server protection rely on debounce alone?", "No. Other clients and retries may ignore the UI policy."]
      ],
      [
        "When is a trie a good fit?",
        "For bounded dictionaries and fast prefix traversal.",
        "I use a trie for compact vocabularies where walking the prefix path gives fast candidate access. Each node's children and top results consume memory, so I measure vocabulary size and update cost before duplicating per-locale structures.",
        "A trie makes ranking and typographical tolerance free.",
        ["How is trie lookup initiated?", "Walk one edge per normalized prefix character."],
        ["What if every node stores a long top list?", "Memory grows substantially, so cap or selectively materialize it."]
      ],
      [
        "When should you use a search index?",
        "When scoring, tokenization or fuzzy matching needs richer retrieval.",
        "I pick a search index when I need analyzers, fuzzy matching, ranking signals and independent index rebuilds. Flexibility consumes CPU and tail latency, so I bound expansions for short noisy inputs and benchmark realistic queries.",
        "A full-text search service is always faster.",
        ["Can a trie be combined with an index?", "Yes. Use a lightweight hot prefix path and richer search for longer inputs."],
        ["What should the timeout fallback contain?", "Previously safe cached suggestions or an empty list."]
      ],
      [
        "How do you publish rank changes?",
        "Build a new index/version and switch with a controlled cutover.",
        "I build a new version and validate its ranking and filtering before switching the serving alias. Cache keys include the version and locale because a partial switch can produce inconsistent suggestions across repeated queries.",
        "Mutate unrelated replicas with no versioning.",
        ["What lets you revert quickly?", "Retain the previous validated index and restore its serving pointer."],
        ["What remains live during the rebuild?", "Safety removals must apply independently of bulk ranking refresh."]
      ],
      [
        "How do you stop one-letter queries from melting the index?",
        "Serve a bounded ranked list or require a minimum length.",
        "I return a curated cache or enforce a minimum length at the edge for very broad prefixes. Otherwise one character expands many terms, so I cap work and track peak query mix as well as overall QPS.",
        "Fan out one-letter queries to every shard.",
        ["Why not search every matching term?", "Broad enumeration defeats the bounded per-keystroke latency budget."],
        ["Can a useful one-letter result still be returned?", "Yes, through a precomputed small list under the same safety rules."]
      ],
      [
        "How do you rank safely?",
        "Separate candidate generation, policy and score.",
        "I filter prohibited content and private signals before exposure and rank only eligible candidates. Popularity alone can amplify harmful suggestions, so I add live suppression and test the rules across locales and cache hits.",
        "Show any trending input immediately.",
        ["What if the candidate model generates a blocked phrase?", "The serving filter excludes it regardless of ranking score."],
        ["Where do sensitive query logs go?", "Only into governed, minimized telemetry where collection is justified."]
      ],
      [
        "An old request completes after a new one. Which is displayed?",
        "Only the result for the current input generation.",
        "I display only the response tagged with the latest input generation. Cancellation reduces unnecessary work but is best effort, so generation checking prevents a slow response from replacing results for newer input.",
        "Display whichever response completes last.",
        ["What if the user returns to the old prefix?", "Assign a new generation, even if the text repeats."],
        ["Where must this guard run?", "In every UI path that applies asynchronous results."]
      ],
      [
        "A prohibited suggestion is cached. What happens?",
        "Apply an authoritative suppression update and purge affected cached variants.",
        "I would install a fast authoritative suppression entry and purge cached material. If a filter cannot confirm eligibility, I omit that suggestion because waiting for a bulk index rebuild leaves a window of exposure.",
        "Wait for the nightly build and assume eviction.",
        ["Is index deletion alone enough?", "No. Edge or near caches may still hold the suggestion."],
        ["What time measure should owners watch?", "Time from suppression decision to zero serving across routes."]
      ],
      [
        "An upstream index times out at peak. What do you return?",
        "Use bounded stale safe suggestions or an empty result under the contract.",
        "I would return a validated cached or curated set under the request budget. An empty set is acceptable if nothing safe is available, since retries on every keystroke can amplify the slow index.",
        "Block typing while the index catches up.",
        ["Should fallback change per locale?", "Yes. Use appropriately scoped safe results."],
        ["What restores the normal path?", "Healthy error and latency observations followed by controlled reopening."]
      ]
    ],
    mistakes: ['Serving suggestions for an older keystroke.', 'Building a cache key that drops locale or policy scope.'],
    failures: ['A popular short prefix scans huge candidate lists.', 'A stale snapshot resurrects a removed suggestion.'],
    tradeoffs: [['Trie plus top-K','Vocabulary and ranking signals are simple and lookup latency dominates.','Rich linguistic scoring and filters require a more flexible query layer.','Use a completion or prefix index with bounded candidate retrieval.']],
    revision: ['Debounce and reject late client results.', 'Budget worst short prefixes.', 'Choose trie or search with evidence.', 'Version caches and rankings.', 'Enforce current suppression.'],
    docs: [doc('Elastic · Completion suggester','https://www.elastic.co/guide/en/elasticsearch/reference/current/search-suggesters.html#completion-suggester')]
  },
  'hld-file-storage': {
    diagram: componentDiagram(
      ['Upload client', 'Metadata API', 'Metadata DB', 'Object store', 'Scan worker', 'Download CDN'],
      [
        'Upload client → Metadata API · starts or finalizes the upload',
        'Metadata API → Metadata DB · writes ownership, checksums and visibility state',
        'Upload client → Object store · transfers multipart bytes using scoped URLs',
        'Metadata API → Object store · verifies completion, size and integrity before publishing',
        'Scan worker → Object store · reads pending bytes for inspection',
        'Scan worker → Metadata DB · records pass or quarantine',
        'Upload client → Download CDN · reads an authorized immutable version',
        'Download CDN → Object store · fetches eligible bytes on a miss'
      ]),
    title: 'File storage',
    why: 'A senior storage design has to explain how files become visible only after a durable upload, handle large interrupted transfers and choose consistent metadata for access.',
    requirements: [
      'Upload large files, resume interrupted uploads, list owned files and download authorized versions. Clarify size, retention, sharing, acceptable read freshness and deletion policy. Assume content appears only after an explicit successful finalize, and list/read enforce current access.',
      "Clarify file limits, retention, sharing and how quickly revoke must take effect. The service should distinguish bytes received from a verified published version. Define whether a scanning or quarantine stage comes before publication."
    ],
    estimate: [
      'Assume 100,000 uploads/day averaging 20 MB, about 2 TB/day before replicas. At 10× the roughly 1.16 average writes/s, the peak is around 12 new uploads/s, with bytes and in-flight part count more important than that request rate. At 30 retained days, budget about 60 TB of original bytes and separate download egress.',
      "An assumed 10% of 2 TB daily bytes requiring retransmission adds 200 GB/day of ingress. Resume by part to limit that waste. Separately estimate downloads and cache hit ratio, since egress can dominate upload traffic."
    ],
    contract: [
      'POST /uploads creates an upload session with a private object key and size policy. PUT part uses an authorized short-lived URL. POST /uploads/{id}/complete includes parts and expected checksums. GET /files lists only published metadata; GET /files/{id}/versions/{n}/download authorizes before issuing a scoped URL. Store UploadSession(part manifest, expiry, state), File(tenant, ACL), FileVersion(object key, size, checksum, visible).',
      "Persist upload ID, owning user, object key, expiry, expected bytes and part checksums. A FileVersion stores immutable object key and digest and a state like ready or quarantined. The active file pointer advances only after required verification."
    ],
    components: [
      'Metadata DB stores permissions and versions. Client uploads multipart bytes directly to object storage with scoped URLs. A finalize API confirms the completed object and checks size/checksum according to policy. A background scan can hold visibility until it passes. CDN serves eligible immutable downloads with appropriate access policy.',
      "Direct multipart PUT keeps large bytes off the metadata API. The authority checks ownership and chain-of-state before finalizing. Signed download URLs limit access to one method and key for a short time. Immediate revocation needs a mediated or equivalent current authorization path."
    ],
    invariant: [
      'A completed blob and a published FileVersion are different outcomes. Finalize first confirms the committed object version, then conditionally publishes its metadata. Retry after losing the response returns the same file version. If the object exists but the DB commit failed, a reconciliation job can attach it or clean it up using the upload session policy. Never publish incomplete parts or mark an unverified checksum successful.',
      'A client can resume using the manifest of accepted parts. Give each upload a bounded lifespan and collect incomplete multipart transfers. New data uses a new immutable object key rather than overwriting a key referenced by an older metadata version.',
      "Suppose part 3 arrives, multipart assembly succeeds and metadata commit fails. The object remains unpublished. The client queries the same upload session, verifies part state and retries finalize under the stable identity. Collection waits a grace period and verifies no publishable state references the object."
    ],
    failure: [
      'Check quarantine, orphaned uploads, revoked shares, interrupted transfers and metadata/bytes mismatch. Monitor oldest pending upload, finalize failures, checksum rejection and storage/egress. Move hit-heavy authorized immutable objects to carefully scoped cache paths.',
      "Monitor old pending sessions, checksum failures and egress by object size. Add CDN or regional byte-serving capacity for authorized cacheable reads if egress dominates. For high request overhead on small files, tune the data and metadata paths separately, and test that GC does not race a valid finalize."
    ],
    steps: ['Client → creates upload and receives scoped part URLs','Object storage → accepts parts and completes immutable bytes','Finalize → checks object/version and commits visible metadata','Read → authorizes and returns scoped download URL'],
    questions: [
      [
        "Why separate bytes and metadata?",
        "Bytes need object storage throughput while metadata drives ownership, versioning and queries.",
        "I put immutable file data in object storage and keep owner, version and lifecycle state in a metadata authority. Loading large bytes through the same DB taxes transactional capacity, so the API issues controlled data-plane operations.",
        "Keep all large bytes in the request controller memory.",
        ["What belongs in metadata for verification?", "Object key, size, checksum, owner and version or upload state."],
        ["Who grants access to the bytes?", "The metadata authorization path before issuing a scoped URL or proxying."]
      ],
      [
        "What is a resumable upload?",
        "A bounded session lets the client transfer parts and continue from a verified manifest.",
        "I create an upload session and persist acknowledged part numbers and checksums. Clients retry only missing or invalid parts, since treating a failed connection as full upload failure wastes bandwidth and can produce conflicting byte sequences.",
        "Repeat the whole transfer on any disconnect.",
        ["How does a client discover completed parts?", "Ask the upload session or storage multipart API under authorization."],
        ["What happens to an expired session?", "Reject resumption and clean up its incomplete objects after the retention window."]
      ],
      [
        "What should happen on finalize?",
        "Verify the completed object and conditionally make metadata visible.",
        "I verify ownership, expected parts, integrity and object availability before publishing an immutable version in metadata. If the operation fails between stores, the finalization command is replayed with the same identity until stable.",
        "A started upload should appear in all file listings.",
        ["Does upload completion alone make a file visible?", "No. Visibility comes from a committed ready metadata record."],
        ["What if checksum validation fails?", "Leave it unpublished and allow a controlled repair or new upload."]
      ],
      [
        "When is a signed download URL appropriate?",
        "After authorization, with a scoped target and short expiry.",
        "I issue a short-lived bearer URL after verifying current read rights to the specific version. Since the URL can remain usable until expiry, I choose a mediated path when immediate revocation is mandatory.",
        "A signed URL removes the need for an access check.",
        ["Should the link give access to a whole bucket?", "No. Scope it to the minimum method and object needed."],
        ["What if a file requires a new entitlement check per read?", "Proxy access or use an equivalent authorization layer on every request."]
      ],
      [
        "Why keep immutable versions?",
        "Readers can refer to exact bytes while updates publish a new pointer.",
        "I store file versions under immutable keys and update the active pointer conditionally. Overwriting the same key can return mixed cached bytes or break historical references, so versions also simplify rollback and auditing.",
        "Overwrite the same object and assume every cache refreshes.",
        ["How are concurrent replacements resolved?", "Compare and swap the current pointer or use an expected version."],
        ["Can old versions eventually be deleted?", "Yes under retention and reference policies."]
      ],
      [
        "How do you manage orphaned objects?",
        "Relate uploads to sessions and reconcile incomplete finalization.",
        "I list abandoned upload sessions and completed objects without live metadata, then collect after a safety delay. A finalize racing cleanup can create a dangling reference, so I use state checks and bounded retries before deletion.",
        "Delete all objects that are absent from one eventually updated list.",
        ["Which evidence should GC preserve?", "Upload identity, reason and deletion outcome."],
        ["How do you avoid deleting just-uploaded bytes?", "Use a grace period plus a verified unreferenced state."]
      ],
      [
        "What dominates this estimate?",
        "Large bytes, retained versions and egress dominate create-write QPS.",
        "I model stored bytes, download egress and request counts separately. A few large or popular objects often dominate, so the average size alone is inadequate for transfer, storage and cache design.",
        "Twelve upload sessions per second means almost no resource load.",
        ["At 1,000 downloads of 10 MB, how much egress is that?", "About 10 GB using decimal units, before overhead."],
        ["What cost may many tiny objects amplify?", "Per-request and metadata overhead."]
      ],
      [
        "The last part uploaded and the client disconnected. What next?",
        "Resume with the verified part manifest and retry finalize with the same session.",
        "I would resume using the same session, list verified parts and retry finalization if complete. Creating a new session on every disconnect duplicates objects and loses the existing multipart state.",
        "Create a new upload and re-upload every part.",
        ["What if finalization already succeeded?", "Return the existing committed file version."],
        ["What if the last part has a wrong checksum?", "Reupload that part before finalizing."]
      ],
      [
        "The DB is down after object completion. Is the file visible?",
        "Visibility waits for verified metadata publication.",
        "I keep the object unpublished until the metadata state is committed and recover the original finalize request later. An object can exist before its database record, so clients cannot infer visibility directly from storage existence.",
        "Object completion always makes it appear in the app.",
        ["How does cleanup distinguish an orphan from this temporary state?", "Respect the pending session and its recovery grace period."],
        ["What would the caller observe?", "Pending or temporary unavailability according to the API contract."]
      ],
      [
        "An old signed URL leaks. What can you promise?",
        "It remains useful until expiry unless an active access control blocks it.",
        "I would revoke future URL issuance, assess the specific bearer credential and bound what can still be fetched. If the provider cannot revoke one URL instantly, I say so and use short TTL or per-request mediation for stronger guarantees.",
        "Deleting the share record instantly invalidates all CDN copies.",
        ["Does deleting a metadata pointer revoke cached bytes?", "No. It only changes access through paths consulting that metadata."],
        ["What should incident response inspect?", "Key scope, expiration and access logs where available."]
      ]
    ],
    mistakes: ['Conflating completed storage with published metadata.', 'Leaving unfinished multipart uploads without retention.'],
    failures: ['Metadata points to an object that never passed validation.', 'Long download URLs outlive a revoked grant.'],
    tradeoffs: [['Direct multipart uploads','Large bytes should bypass API instances.','A compliance requirement demands inspection inline and direct upload cannot be quarantined.','Upload into a restricted staging bucket and verify before publishing, or use a controlled upload proxy.']],
    revision: ['Separate session, bytes and published version.', 'Verify part integrity and expiry.', 'Publish metadata conditionally.', 'Authorize download per file/version.', 'Reconcile incomplete uploads and orphans.'],
    docs: [doc('AWS S3 · Multipart upload overview','https://docs.aws.amazon.com/AmazonS3/latest/userguide/mpuoverview.html'),doc('AWS S3 · Consistency','https://aws.amazon.com/s3/consistency/')]
  },
  'hld-rate-limiter-case': {
    diagram: componentDiagram(
      ['API client', 'Edge gateway', 'Counter service', 'Quota state', 'Policy control plane', 'Backend service'],
      [
        'API client → Edge gateway · sends a request under a tenant policy',
        'Edge gateway → Counter service · checks strict quota or asks for a lease',
        'Counter service → Quota state · atomically checks and charges the authoritative counter',
        'Policy control plane → Counter service · publishes versioned policy and ownership',
        'Edge gateway → Backend service · forwards admitted traffic',
        'Edge gateway → API client · returns the quota decision or Retry-After'
      ]),
    title: 'Fleet-wide rate limiter',
    why: 'This case separates admission across many replicas from a local bucket and asks a senior engineer to state what remains enforceable during a hot tenant or a regional split.',
    requirements: [
      'Enforce a per-tenant API budget across a fleet, support burst capacity and return a clear reject response. Clarify per-region versus global semantics, strictness, weighted operations and false-reject tolerance. Assume read requests allow a bounded regional allowance during authority loss while protected writes require authority. Day 42 is a local DSA algorithm exercise. See #topic/hld-rate-limiting for algorithm choices.',
      "Specify quota scope and whether cap changes must apply instantly. A strict rolling ceiling is different from permitting bursts. The Day 42 single-authority algorithm is a starting experiment, while the fleet must bound admissions across edges."
    ],
    estimate: [
      'Assume 30,000 admission checks/s at peak across 12 edge instances and 100,000 active budget keys. At 80 bytes of logical state per key, raw bucket state is about 8 MB before store overhead and replication. If one tenant accounts for a tenth of peak traffic, its authority processes roughly 3,000 checks/s independently of the fleet average.',
      "With an assumed uniform 30,000 checks/s across 12 edges, the mean is 2,500/s per edge. A tenant sending 6,000/s can still concentrate one authority. Benchmark per-key contention in addition to aggregate sharding."
    ],
    contract: [
      'Gateway calls admit(tenant, routePolicy, cost) and receives allow, remaining budget and retry interval. Store Bucket(policy_id, tenant, tokens, refill_timestamp, epoch) at the authority. For token leases, persist finite issued amounts, lease IDs and expiry. Derive tenant from authenticated identity.',
      "Record quota key, policy version, algorithm state and authority epoch. A lease also carries edge ID, granted units, expiry and generation. A retry identity is needed if admitting the same logical request twice would consume quota incorrectly."
    ],
    components: [
      'At the edge, apply a local coarse rule. Send strict policies to the key-selected counter service, where a single transaction updates refill and consume. Service-level policies can protect expensive dependencies using weighted cost and parallel concurrency caps. Propagate versioned configuration and record throttled versus unavailable results.',
      "The local gate protects connection and CPU capacity cheaply. Strict checks route to the key's single current authority because simultaneous compare and decrement across independent stores overspends. Leases reduce remote calls when short-lived outstanding credits are acceptable."
    ],
    invariant: [
      'A central owner can implement an atomic token bucket or sliding log per key. A sliding log prunes timestamps and checks/adds one event in one operation. For approximate limits, issue capped token leases to edges instead of remote checks for each request. For six edges holding at most five unspent tokens each, up to thirty already issued tokens can remain usable after a cap reduction or owner loss. Waiting for bounded lease expiry or fencing under the policy determines the overshoot contract.',
      'Reserve leases within one global cap for exact accounting while the owner is healthy. Independent emergency local allowances are separate and can create bounded overage. For strict money-moving writes, a partition without the authority yields unavailability rather than manufacturing tokens.',
      "With six edges holding five unspent credits each, an illustrative cap drop can leave up to 6 × 5 = 30 residual admissions. If revocation must be immediate, require a current authority rather than allowing old leases. Simulate a split concurrent with replacement and reject stale-epoch grants."
    ],
    failure: [
      'A hot key can saturate one owner; measure per-key latency before fragmenting one exact budget. Reduce check frequency with capped leases or choose hierarchical budgets. Bound retries, use a defined server time source, reject old epochs, test regional disconnect and compare admitted counts across the fleet.',
      "Watch limiter latency and degraded-mode admits by policy, then distinguish a saturated key from fleet-wide capacity. Partition independent keys first. For a heavy single key choose smaller verified allocations or fail closed during uncertainty, and test clients obeying a jittered retry interval."
    ],
    steps: ['Edge → derives tenant and chooses policy','Counter owner → atomically refills and consumes','Approved lease → bounded local admission','Partition → strict policy fails closed; eligible reads use bounded local allowance'],
    questions: [
      [
        "What is a fleet-wide limit?",
        "A budget shared by requests that can arrive at different nodes.",
        "I define a quota across all entry points for one stable identity, then choose where admissions are serialized or allocated. Independent local limits multiply the cap by fleet size, so I test cross-edge concurrency rather than trusting a single-process result.",
        "A local limit on each instance is automatically global.",
        ["Does a per-edge cap still have value?", "Yes for local overload protection, with a separate global safety policy."],
        ["What information should the global key include?", "The trusted identity, scope and operation or quota class."]
      ],
      [
        "What is the counter authority?",
        "The owner or transaction boundary responsible for the budget state.",
        "I use an authority capable of atomically comparing and charging each key, ideally routed consistently. If failover can accept on two owners, a strict quota breaks, so I fence stale writers and choose explicit degraded behavior.",
        "Any node can independently spend every token.",
        ["Can the backing store use an atomic script?", "Yes, if reads and updates execute against the correct authority within one atomic unit."],
        ["What does a routing epoch prevent?", "A retired owner continuing to grant admissions after cutover."]
      ],
      [
        "Where do you put edge and service limits?",
        "Apply coarse protection early and precise business cost near the operation.",
        "I reject obviously excessive traffic at the edge and retain domain-level enforcement for scarce or sensitive operations. Calling one remote counter for every anonymous request can turn defense into the bottleneck, so I separate coarse and strict policies.",
        "Use one source-IP rule for all traffic.",
        ["Which layer should count costly downstream work?", "The service or admission point that sees the actual work cost."],
        ["How do you protect the counter itself?", "Limit caller concurrency, shard by quota key and apply bounded deadlines."]
      ],
      [
        "Which algorithm fits a strict rolling ceiling?",
        "An exact sliding log with atomic trim/check/add.",
        "I would use exact timestamped admissions with atomic eviction and count for a strict rolling ceiling if the rate and memory fit. Approximate windows reduce storage, but I would only use them after specifying acceptable overage.",
        "Fixed windows enforce every rolling interval.",
        ["What timestamp defines the window?", "The authority's agreed clock or a clearly defined time model."],
        ["How does an identical timestamp keep two requests distinct?", "Include a unique admission ID for each accepted request."]
      ],
      [
        "Do token leases preserve the global cap?",
        "They can when the authority reserves allocations against that cap.",
        "I can bound issuance with leases if the authority subtracts the allocated credits and each edge can spend them only once. Already issued credits complicate cap changes and exact rolling semantics, so I limit lease size, lifetime and outstanding total.",
        "Each edge may refill itself and remain exact.",
        ["What happens to unused credits after an edge dies?", "They remain unavailable until safe expiry or verified reclamation."],
        ["Can a lease cross a strict quota window?", "Only under a protocol that preserves that window's bound."]
      ],
      [
        "How do you handle a hot counter key in the limiter?",
        "Start by measuring its owner and reduce cross-node calls if needed.",
        "I would first measure whether one identity dominates and whether its cap can be enforced with reserved local credits. An exact shared ceiling requires a coordination point, so I avoid sharding one counter unless the allowed semantics support an allocation protocol.",
        "Rehash the same key across a dozen independent owners.",
        ["What do different tenants gain from sharding?", "They can use different authorities and parallel capacity."],
        ["When do local credits make little sense?", "When caps change often or immediate revocation is required."]
      ],
      [
        "What is the latency trade-off?",
        "A shared atomic decision costs a network hop and owner capacity.",
        "I compare the added remote hop at the tail with the correctness and outage costs of local decisions. I would use local leases for suitable traffic and leave strict low-volume admissions on the authority.",
        "Strict global decisions have no cross-node cost.",
        ["What does the performance test need?", "Realistic edge-to-authority RTTs, hot-key skew and saturation behavior."],
        ["What is a useful separate latency metric?", "Time spent waiting for admission versus time executing the admitted request."]
      ],
      [
        "The authority is partitioned. What happens?",
        "Use the policy-specific fail-closed or capped degraded route.",
        "I would deny or honor only already-issued credits for strict operations, according to their contract. For low-risk reads I could admit a bounded local share, since unconstrained fail-open across every edge can overwhelm the backend.",
        "Fail open indefinitely for all traffic.",
        ["What status should an unavailable authority return?", "An explicit temporary failure or throttling response according to the API contract."],
        ["Who can continue issuing fresh strict credits?", "Only the currently fenced authority able to meet its durability and coordination requirements."]
      ],
      [
        "You lower a cap while six edges each hold five tokens. What can still pass?",
        "Up to thirty already issued tokens if leases remain valid.",
        "I would surface that the existing leases total up to 30 remaining admissions under that assumption. Lowering the central cap cannot instantly recall issued credits, so I either accept the bound or use short, fenced leases with refresh or revocation.",
        "A config update instantly revokes every outstanding token.",
        ["When would the residual be below 30?", "When some tokens were already spent or leases expired."],
        ["What test validates the cap change?", "Change the quota while leases are active, then count accepted traffic until old credits expire."]
      ],
      [
        "A fleet-wide retry flood starts after 429s. What do you change?",
        "Honor Retry-After where available and add bounded randomized backoff.",
        "I would make clients obey Retry-After with jitter and cap both attempts and retries at ingress. A retry storm can consume the whole allowance before legitimate calls arrive, so I also preserve idempotency for ambiguous writes.",
        "Automatically issue a new budget per retry.",
        ["Why avoid the same retry instant for every client?", "It synchronizes the next load spike."],
        ["How do you confirm improvement?", "Watch retry attempt rate, admitted work and downstream saturation rather than 429 count alone."]
      ]
    ],
    mistakes: ['Calling independent per-node allowances an exact global ceiling.', 'Adding shards before measuring the hottest key.'],
    failures: ['Old leases overshoot the new cap after a policy reduction.', 'Transient owner failure promotes an unfenced second issuer.'],
    tradeoffs: [['Central atomic decision','The quota must be precise across the fleet.','Network availability or per-key authority cost exceeds the product budget.','Use capped leases or regional allowances with a written overshoot bound.']],
    revision: ['Define identity and scope.', 'State exact or approximate policy.', 'Choose one counter authority.', 'Quantify outstanding leases.', 'Test the partition and hot-key cases.'],
    docs: [doc('Redis · Rate limiter patterns','https://redis.io/docs/latest/commands/incr/#pattern-rate-limiter'),doc('IETF RFC 6585 · 429 Too Many Requests','https://www.rfc-editor.org/rfc/rfc6585.html#section-4')]
  },
  'hld-ride-sharing': {
    diagram: componentDiagram(
      ['Driver app', 'Rider app', 'Location service', 'Geospatial index', 'Match and dispatch service', 'Assignment authority', 'Trip database', 'Trip events', 'Notification worker'],
      [
        'Driver app → Location service · reports versioned positions',
        'Location service → Geospatial index · writes fresh position hints',
        'Rider app → Match and dispatch service · requests a ride',
        'Match and dispatch service → Geospatial index · reads candidates from nearby cells',
        'Driver app → Match and dispatch service · accepts an offer by ID',
        'Match and dispatch service → Assignment authority · requests a fenced reservation',
        'Assignment authority → Trip database · commits one assignment and its event',
        'Trip database → Trip events · relays committed state changes',
        'Trip events → Notification worker · delivers assignment updates'
      ]),
    title: 'Ride sharing',
    why: 'A senior ride-sharing design must keep rapidly changing location advisory while committing one driver and rider assignment and operating through timeout and reconnect.',
    requirements: [
      'Receive driver location, request a trip, match nearby eligible drivers, dispatch offers and track the accepted trip. Clarify location recency, pickup ETA, regions and cancellation. Assume GPS candidate data may lag briefly and the trip and driver reservations need a single committed outcome. Limit exposure of precise location to authorized participants.',
      "Clarify whether acceptance creates a guarantee of assignment or a provisional reservation. Locations are approximate and expiring. A driver and trip cannot each be assigned to several live counterparts, even when candidate search spans neighboring cells."
    ],
    estimate: [
      'Assume 500,000 online drivers at a peak, each reporting every five seconds, yielding 100,000 location updates/s. At 100 bytes per update that is 10 MB/s raw ingress. If 200,000 trips are requested per day, that is about 2.3/s on average, so model a separate 20× burst around 46 requests/s and multiply by candidate/offer attempts.',
      "At the assumed 100,000 position updates/s, if payloads are 100 bytes each that is roughly 10 MB/s before protocol, index and replica costs. Use per-city skew and reporting cadence to size ingest, then estimate assignment traffic separately."
    ],
    contract: [
      'POST /driver-location accepts coordinates, sequence and timestamp under an authenticated driver identity. POST /trips takes pickup/drop-off and retry key. POST /offers/{id}/accept changes state only with a current reservation. GET /trips/{id} reads authoritative status. Store DriverPresence(driver, cell, timestamp, seq), Trip, DriverReservation, Offer and a notification outbox.',
      "Store position(driver ID, coordinates, source sequence, received time) separately from Trip and Offer. A reservation carries driver, trip, expiry and a fencing version. Persist a stable rider request identity for reconnect and dedupe."
    ],
    components: [
      'A location service maintains a bounded rolling geospatial index. Match service searches the pickup cell and neighbors, filters stale/ineligible drivers and ranks by pickup ETA. Dispatch creates short leases. A trip/availability authority serializes confirmed driver and rider assignment and emits events for notifications and tracking.',
      "Location cells narrow nearby candidates and can be copied as hints. Dispatch ranks candidates and sends offers without deciding ownership. The reservation authority verifies current eligibility and atomically elects the winner or uses fenced reservations with durable reconciliation when state spans owners."
    ],
    invariant: [
      'Two riders can shortlist the same driver. Atomically reserve the driver and claim the trip within a shared regional ownership boundary, or use a fenced workflow with one explicit commit and timeout recovery. Offers expire using trusted time and a sequence/lease ID. A late acceptance cannot reassign a driver to a second trip. Use the last known location as advisory and the trip state as authority.',
      'A moving driver can cross a cell during lookup. Query neighboring cells with a bounded radius, deduplicate by driver ID and reject stale or older sequence updates. Sorting by road travel ETA can choose a driver who is slightly farther by straight line.',
      "Rider U1 sees D1 and sends offer O1. O1 expires and a new offer is committed for rider U2. A late acceptance of O1 fails its current-version and expiry check and cannot replace U2's outcome. Replaying the notification with O1 should return expired rather than creating another offer."
    ],
    failure: [
      'If dispatch notification fails, retain the offer/lease and continue or time out through the workflow. On client reconnect read trip state before resending. Hot downtown cells need adaptive partitioning or separate ingestion/matching queues. Measure location age, match latency, acceptance rate and double-assignment attempts.',
      "Measure age of candidate positions, time to match and reservation conflicts separately. Split a hot cell and query neighbors if position load concentrates. Keep assignment fenced across the new boundary, test a lost notification, and let a reconnect read the original trip's authoritative status."
    ],
    steps: ['Driver → emits sequenced location to geospatial index','Rider → requests trip; matcher ranks nearby fresh candidates','Dispatch → leases driver and waits for accepted offer','Trip authority → guards assignment and publishes status'],
    questions: [
      [
        "What does the location service own?",
        "Recent driver positions used to find candidates.",
        "I let location ingestion own recent driver positions with sequence and freshness, while dispatch owns offers and trip assignment. A recent location is a candidate signal, so it cannot by itself reserve a driver or trip.",
        "It owns every driver’s trip assignment.",
        ["What data accompanies coordinates?", "Driver ID, recorded time, receive time or sequence, and relevant availability context."],
        ["Why expire location entries?", "To avoid selecting drivers who stopped reporting."]
      ],
      [
        "Why use a geospatial index?",
        "It narrows the search to nearby cells or bounds.",
        "I index driver positions by spatial cell to narrow candidate search before ranking approximate travel time. Cell edges can hide nearby drivers, so I include adjacent cells and apply a distance or routing calculation after lookup.",
        "Scan all drivers and sort by distance.",
        ["Why not compare against every driver?", "It makes work grow with the full active fleet on each match."],
        ["What is a weakness of straight-line ranking?", "Road topology and traffic can change pickup time materially."]
      ],
      [
        "How does a trip become assigned?",
        "An authoritative conditional transition commits rider and driver ownership.",
        "I apply a conditional transition requiring an open trip and a valid offer and reserve the driver under the appropriate authority. The notification is a projection of that durable decision, so a duplicate acceptance must recover the existing result.",
        "The first push notification establishes the trip.",
        ["Which records guard against assigning one driver twice?", "A driver reservation or uniqueness constraint plus authoritative trip state."],
        ["What if trip and driver have separate writers?", "Use a protocol with fenced reservations and durable outcome reconciliation."]
      ],
      [
        "How do you size location ingestion?",
        "Divide active drivers by update interval and multiply by payload size.",
        "I divide active drivers by reporting interval and multiply by bytes to estimate ingest throughput. Location rate and matching traffic scale differently, so I test city skew and reconnect bursts separately.",
        "Use completed trips per day to estimate GPS writes.",
        ["What is 60,000 drivers reporting every five seconds?", "12,000 position updates per second on average under that assumption."],
        ["Which inputs affect storage size?", "Payload, indexes, replication and how long historical positions are retained."]
      ],
      [
        "What if multiple offers are sent in parallel?",
        "Only a fenced authoritative transition can confirm an assignment.",
        "I permit parallel offers only if acceptance elects one winner and successful assignment reserves the driver consistently. The losing offers must become invalid even if their notifications arrive later, so I attach expiry and a durable version.",
        "All accepted offers can update their own status independently.",
        ["Why issue multiple offers?", "It can reduce time to first accepted ride when drivers may decline."],
        ["What cost does parallelism introduce?", "Extra notifications, rejected accepts and harder fairness or cancellation behavior."]
      ],
      [
        "How do you avoid assigning from stale positions?",
        "Apply sequence and recency filters and expire missing driver presence.",
        "I filter expired positions and then verify driver and offer eligibility at the reservation step. A driver can move after the read, so I bound freshness and recalculate when the decision depends on current pickup distance.",
        "A GPS dot proves a driver is available.",
        ["What if reports arrive out of order?", "Reject older sequence values for the current-location projection."],
        ["Can freshness alone guarantee the driver is available?", "No. Availability is checked by the reservation authority."]
      ],
      [
        "How do you grow a hot city region?",
        "Measure ingestion and matching hot cells separately.",
        "I split location ingestion by cell or region and split dense cells if needed, preserving nearby-cell queries. I would still keep one authoritative assignment decision because duplicating a trip across neighboring cells can overbook it.",
        "Move every trip and GPS update worldwide to one queue.",
        ["What metric points to a hot spatial cell?", "Updates or candidate query work disproportionately concentrated in one partition."],
        ["Which data can be duplicated across cells?", "Derived candidate hints, with freshness and deduplication."]
      ],
      [
        "A driver accepts after the reservation expired. What happens?",
        "Reject the expired lease and keep the current assignment intact.",
        "I would reject the old accept token after checking expiry and current trip version. If another driver now owns the trip, the stale response must leave that assignment unchanged and refresh the caller's status.",
        "Accept because the offer was originally legitimate.",
        ["What race should a test exercise?", "Expire the old reservation, create a new one, then deliver the delayed accept."],
        ["What time source decides validity?", "The authoritative reservation service's defined clock."]
      ],
      [
        "The dispatch notification is lost. What does retry do?",
        "Replay a stable offer until expiry or move to a new candidate through workflow rules.",
        "I would retry delivery using the same offer identity and read current state before sending again. If the offer expired or the trip already matched, I suppress the outdated message rather than create a new offer.",
        "Assume the driver rejected and overwrite all trip state.",
        ["What should a duplicate notification open?", "The current status for the same offer or trip."],
        ["Does lost delivery roll back matching?", "No. The durable assignment remains the authority."]
      ],
      [
        "A user reconnects without the matching response. How do they recover?",
        "Query trip status using the existing trip identity.",
        "I would let the client query trip status by its stable request or trip identity and resume updates from a cursor if available. Re-submitting as a new trip can create duplicates, so reconnect first reconciles the original command.",
        "Create a new trip each time the socket reconnects.",
        ["What if the event cursor is too old?", "Return a fresh authorized state snapshot."],
        ["Which owner can confirm an assignment?", "The service that committed the trip state transition."]
      ]
    ],
    mistakes: ['Assigning using only the location index.', 'Ignoring old or out-of-order location updates.'],
    failures: ['A late accept overwrites a previously confirmed assignment.', 'A dense city cell becomes a hotspot even with low global trip volume.'],
    tradeoffs: [['Short fenced offers','Drivers need time to respond while avoiding duplicate confirmed trips.','Long leases cause poor matching availability or product needs immediate matching.','Use staged search with shorter bounded candidate holds and revalidation.']],
    revision: ['Estimate GPS and trip writes separately.', 'Search neighboring cells and drop stale updates.', 'Rank by useful ETA.', 'Fence assignment and expiry.', 'Recover through authoritative trip state.'],
    docs: [doc('H3 · Geospatial indexing','https://h3geo.org/docs/'),doc('PostgreSQL · Explicit locking','https://www.postgresql.org/docs/current/explicit-locking.html')]
  }
};

export const topicPagesHldCases = Object.fromEntries(
  Object.entries({ ...cases, ...casesB, ...casesC }).map(([id, data]) => [id, designCase(id, data)])
);
