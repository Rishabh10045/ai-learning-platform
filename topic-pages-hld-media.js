const animated = ['Cracklab .', 'Animated System Design: Ace Your System Design Interview', 'https://www.udemy.com/course/animated-system-design-ace-your-system-design-interview/'];
const mastery = ['Hayk Simonyan', 'System Design: From Fundamentals to Interview Case Studies', 'https://www.udemy.com/course/system-design-mastery/'];
const cases = ['Van Nguyen', 'System Design for Junior Developers: High-Level Design (HLD)', 'https://www.udemy.com/course/system-design-for-junior-developers-high-level-design/'];

const recommendations = {
  'hld-requirements': [cases, 'Use the requirements and napkin-math lessons. The page adds a second worked workload with explicit bandwidth and storage arithmetic.'],
  'hld-scaling': [animated, 'Watch vertical and horizontal scaling and stateless architecture. The page tests the shared database ceiling and the two-JVM ownership rule.'],
  'hld-load-balancing': [animated, 'Watch L4 versus L7 and balancing algorithms. The page adds drain behavior, connection multiplexing and the auth boundary at TLS termination.'],
  'hld-caching': [animated, 'Watch caching patterns, CDN, eviction and stampedes. The page adds the booking commit/evict race and HTTP revalidation.'],
  'hld-databases': [animated, 'Watch replication, sharding, hotspots and virtual nodes. The page adds the show ownership boundary and an EXPLAIN example.'],
  'hld-cap': [animated, 'Watch the CAP partition lesson. The page applies it to the exact response and ownership promise of a booking claim.'],
  'hld-pacelc': [animated, 'Watch the PACELC lesson. The page works through an assumed 80 ms cross-region round trip and independent read and write contracts.'],
  'hld-consistency': [animated, 'Watch the consistency-model and follower-replication lessons. The page traces a concrete session watermark and distinguishes transaction order from real time.'],
  'hld-queues': [animated, 'Watch Kafka partitions, retries and dead-letter queues. The page adds one transactional dedupe boundary and a poison-event ordering decision.'],
  'hld-rate-limiting': [cases, 'Watch the rate-limiter fundamentals. The page compares four algorithms and adds a runnable local token bucket and a failover policy decision.'],
  'hld-idempotency': [animated, 'Watch REST idempotency and idempotent consumers. The page traces an in-flight same-key collision, mismatched payload and record expiry.'],
  'hld-saga': [animated, 'Watch transactional outbox and CDC. The page adds the workflow pivot, irreversible capture and a local dedupe trace.'],
  'hld-microservices': [cases, 'Watch monolith versus microservices and distributed transactions. The page adds prepared-transaction recovery and an explicit ownership migration.'],
  'hld-gateway': [animated, 'Watch reverse proxies and the BFF pattern. The page adds end-to-end deadlines, downstream authorization and stream budgets.'],
  'hld-discovery': [mastery, 'Use service discovery in the WhatsApp case. The page isolates stale registry snapshots, DNS TTL and lingering pooled connections.'],
  'hld-observability': [cases, 'Watch observability and SLOs. The page adds RED versus USE and a concrete four-times budget-burn example.'],
  'hld-url-shortener': [mastery, 'Watch Design TinyURL. The page adds the redirect-cache policy for editable destinations and a capacity calculation.'],
  'hld-bookmyshow': [cases, 'Watch ticket-booking payments. The page also designs the catalogue, show-scoped multi-seat holds, search and sale fan-out.'],
  'hld-whatsapp': [mastery, 'Watch the WhatsApp design. The page also traces an offline device cursor, per-conversation sequence and a large group.'],
  'hld-news-feed': [cases, 'Watch the news-feed case. The page adds a numerical fan-out comparison, a ranking cursor and a deletion/access-control check.'],
  'hld-payment': [mastery, 'Watch the Stripe integration payment case. The page adds a double-entry posting example and reconciliation with pending outcomes.'],
  'hld-notification': [cases, 'Watch the notification-system case. The page adds preference timing, provider quotas and a duplicate-delivery decision.'],
  'hld-distributed-cache': [cases, 'Use the distributed key-value store and caching sections together. The page adds a ring remap, hot-key limits and stale-fill fencing.'],
  'hld-autocomplete': [cases, 'Watch the typeahead case. The page compares trie and search projections and traces hot prefixes, ranking updates and deadlines.'],
  'hld-file-storage': [mastery, 'Watch the cloud-storage case. The page adds upload finalization, checksum validation and the metadata visibility transition.'],
  'hld-rate-limiter-case': [cases, 'Watch the distributed rate-limiter case. The page adds a quantified lease overshoot trade-off and tests region partition behavior.'],
  'hld-ride-sharing': [cases, 'Watch the ride-hailing location case. The page also designs dispatch arbitration, stale location filtering and trip recovery.']
};

function youtube(id, title, channel, focus) {
  return { kind: 'video', source: 'YouTube', channel, title,
    url: 'https://www.youtube.com/watch?v=' + id, focus, minutes: null };
}

const distributedCacheVideo = focus => youtube('U3RkDLtS7uY',
  'What are Distributed CACHES and how do they manage DATA CONSISTENCY?', 'Gaurav Sen', focus);
const rateLimiterVideo = focus => youtube('YXkOdWBwqaA',
  'Rate Limiter System Design: Token Bucket, Leaky Bucket, Scaling', 'ByteByteGo', focus);

const youtubeByTopic = {
  'hld-requirements': [
    youtube('CtmBGH8MkX4', '5 Tips for System Design Interviews', 'Gaurav Sen',
      'Watch how he clarifies scope and explains decisions. The page adds booking acceptance criteria and a worked QPS, storage and bandwidth estimate.')
  ],
  'hld-caching': [
    distributedCacheVideo('Watch how multiple caches handle stale copies. Day 22 is a single cache-aside lab. Use the distributed cache case to study cluster routing, replication and failover.')
  ],
  'hld-databases': [
    youtube('zaRkONvyGr8', 'What is CONSISTENT HASHING and Where is it used?', 'Gaurav Sen',
      'Watch key ownership and movement around the ring. The Consistent hashing section traces virtual nodes and adds a versioned data handoff.'),
    youtube('b53huOGcsZ8', '#15 - Database Query Optimizers Part 1 (CMU Intro to Database Systems)', 'CMU Database Group',
      'Watch how optimizers choose plans. The Indexes and EXPLAIN section applies the reasoning to a show query and distinguishes estimates from actual execution.')
  ],
  'hld-rate-limiting': [
    rateLimiterVideo('Watch the bucket algorithms and compare them with Day 42, a local sliding-window exercise. The rate-limiter case page covers the full fleet-wide design.')
  ],
  'hld-distributed-cache': [
    distributedCacheVideo('Watch the distributed cache and consistency overview. This case adds a stale-fill race, origin protection and a hot-key estimate beyond the single-cache Day 22 lab.')
  ],
  'hld-rate-limiter-case': [
    rateLimiterVideo('Watch the token and leaky buckets and scaling choices. This case adds a finite lease calculation and separate policies for strict writes and degraded reads.')
  ]
};

export function hldVideos(id) {
  // Dec 2026 cases have no verified course or video yet, so they show none rather than an invented link.
  if (!recommendations[id]) return youtubeByTopic[id] || [];
  const [[channel, title, url], focus] = recommendations[id];
  const videos = [{ kind: 'video', source: 'Udemy', channel, title: title + ' (paid course)', url, focus, minutes: null }];
  if (id === 'hld-queues') videos.push({
    kind: 'video', source: 'Confluent', channel: 'Confluent',
    title: 'What is a Kafka Consumer and How does it work?',
    url: 'https://developer.confluent.io/learn/streamables/what-is-a-kafka-consumer-and-how-does-it-work/',
    focus: 'Watch consumer groups and assignment. The page adds transactional external deduplication, lag and poison-event ordering.',
    minutes: null
  });
  return videos.concat(youtubeByTopic[id] || []);
}
