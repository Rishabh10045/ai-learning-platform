// Redis & Caching pages (P1, new Index subject approved by Deepak). Each page has a deterministic Java 21 model.
import { makePage, section, source } from './topic-pages-format-v2.js';
import { redisCode } from './topic-pages-redis-code.js';

const rd = (title, path) => source('Redis docs · ' + title, 'https://redis.io/docs/latest/' + path);

export const topicPagesRedis = {
  'redis-structures': makePage('redis-structures', {
    title: 'Data structures and the single-threaded model',
    why: 'Redis questions start with "what is Redis and why is it fast?" and quickly move to choosing the right data structure for a feature: counters, sessions, leaderboards, queues, rate limits. Knowing the single-threaded execution model explains atomicity, why one slow command hurts everyone, and why pipelining and Lua scripts matter.',
    visual: 'Redis is a very fast clerk at a single counter with labelled drawers. Each request is handled completely before the next one, so nobody sees a half-done change. The drawers hold different tools: a number (string counter), a form (hash), a queue (list), a set of unique tags (set) and a ranked list (sorted set).',
    sections: [
      section('redis-structures-model', 'Why Redis is fast and atomic',
        'Redis keeps the dataset in memory and executes commands on a single main thread with an event loop. Since Redis 6, I/O threads can handle socket reads and writes, but command execution is still sequential. Every individual command is therefore atomic: INCR, HSET, ZADD or LPUSH never interleave with another client\'s command.',
        'The flip side: one slow command blocks every client. KEYS *, SMEMBERS on a huge set, DEL of a multi-million-element key or a long Lua script stall the server. Use SCAN, SSCAN and HSCAN for iteration, UNLINK for asynchronous deletes, and keep values and collections bounded.',
        'Atomicity covers one command, not a sequence the client builds. The example shows two clients doing GET then SET on a counter and losing half the increments, while INCR keeps all 2,000. For multi-step logic use MULTI/EXEC transactions (optionally with WATCH for optimistic checks) or a Lua script, which runs atomically on the server.'),
      section('redis-structures-types', 'Choosing a data structure',
        'Strings hold text, numbers or bytes up to 512 MB, with INCR/INCRBY for counters and SET key value EX/PX NX for caches, sessions and locks. Hashes store field-value maps such as a user profile or cart, updated field by field with HSET and HINCRBY. Lists are ordered sequences used as simple queues or recent-items lists (LPUSH plus LTRIM).',
        'Sets store unique members with membership checks and set operations (SADD, SISMEMBER, SINTER), good for tags or "who liked this". Sorted sets attach a score to each member, kept ordered: leaderboards, priority queues, time-ordered indexes and sliding-window rate limiters (ZADD, ZRANGE with REV or BYSCORE, ZREMRANGEBYSCORE). The example updates a player\'s score and reads the top three.',
        'Streams are append-only logs with consumer groups and acknowledgements (XADD, XREADGROUP, XACK), a lightweight alternative to Kafka for modest volumes. HyperLogLog counts unique items approximately in 12 KB, bitmaps track daily activity per user id, and geospatial indexes find nearby items. Redis 8 also ships JSON, search and time-series capabilities in the core distribution.'),
      section('redis-structures-ops', 'Expiry, pipelining and keys',
        'Any key can expire (EXPIRE, PEXPIRE, or EX/PX on SET). Redis removes expired keys lazily on access and with a periodic sampler, so memory is reclaimed gradually. TTL returns the remaining time. Expiry applies to the whole key, not individual hash fields, except where newer per-field expiry commands are used.',
        'Each command is a network round trip. Pipelining sends many commands without waiting for each reply, cutting latency dramatically for bulk work, as the example\'s 100-command arithmetic shows. Pipelines are not atomic; use MULTI/EXEC or Lua when atomicity is needed.',
        'Name keys with a clear namespace (app:entity:id, for example views:show:7), keep them reasonably short, and avoid unbounded "big keys". Monitor with INFO, SLOWLOG and --bigkeys. Note the licensing landscape: Redis moved to source-available licences in 7.4 and added AGPL in Redis 8, and Valkey is a BSD-licensed fork that many cloud providers offer.')
    ],
    steps: ['Client sends a command (or a pipeline of commands)', 'Event loop reads it; main thread executes commands one at a time', 'Command mutates an in-memory structure atomically', 'Reply returned; expired keys removed lazily or by the sampler', 'Multi-step logic: MULTI/EXEC or a Lua script'],
    code: redisCode['redis-structures'],
    mistakes: [
      'Doing GET then SET in the client for counters instead of INCR.',
      'Running KEYS * or huge SMEMBERS in production.',
      'Storing unbounded lists or sets in one key.',
      'Assuming a pipeline is atomic.',
      'Using Redis as the only copy of important data without persistence.'
    ],
    failures: [
      'A debug endpoint ran KEYS * on a 40-million-key instance; Redis blocked for seconds and every API timed out.',
      'A "recent views" list grew without LTRIM to millions of entries; deleting it with DEL froze the server, while UNLINK would have freed it in the background.',
      'Like counts were updated with GET and SET from several pods; under load, about a third of likes were lost.'
    ],
    tradeoffs: [
      ['Sorted set leaderboard', 'Ranked data with frequent score updates.', 'Huge datasets needing complex queries.', 'Database with indexes and periodic snapshots.'],
      ['Redis Streams', 'Modest event volumes with consumer groups and simple ops.', 'Very high volume, long retention, replay across many teams.', 'Kafka.'],
      ['Lua script', 'Atomic multi-step logic close to the data.', 'Long-running logic that blocks the server.', 'Client logic with WATCH/MULTI or a database.']
    ],
    questions: [
      ['Why is Redis fast?', 'In-memory data, efficient structures and a single-threaded event loop without lock contention.', 'Commands run sequentially on the main thread, so there are no locks to fight over. Since Redis 6, I/O threads can help with network handling. Most operations are O(1) or O(log n).', 'Do not say Redis is multi-threaded for command execution.',
        ['What does single-threaded imply for slow commands?', 'They block every client until they finish.'],
        ['Is Redis durable by default?', 'It has RDB snapshots by default; AOF must be enabled for stronger durability.']],
      ['Which data structures does Redis offer?', 'Strings, hashes, lists, sets, sorted sets, streams, bitmaps, HyperLogLog and geospatial indexes.', 'Each fits specific patterns: counters, profiles, queues, tags, leaderboards and event logs. Redis 8 adds JSON, search and time series in the core distribution. Choosing well keeps operations cheap.', 'Do not store everything as JSON strings by habit.',
        ['What would you use for a leaderboard?', 'A sorted set with ZADD and ZRANGE ... REV.'],
        ['What counts unique visitors cheaply?', 'HyperLogLog with PFADD and PFCOUNT.']],
      ['Are Redis commands atomic?', 'Each single command is atomic; sequences need MULTI/EXEC or Lua.', 'The main thread runs one command at a time. A client-side read-modify-write can interleave with others and lose updates. Lua scripts run atomically on the server.', 'Do not assume GET then SET is safe.',
        ['What does WATCH do?', 'Aborts EXEC if a watched key changed, enabling optimistic checks.'],
        ['Does MULTI/EXEC roll back on errors?', 'No, commands that fail at runtime do not roll back the others.']],
      ['What is pipelining?', 'Sending many commands without waiting for each reply to save round trips.', 'Latency drops because the network round trip is paid once per batch. It does not make the batch atomic. Clients like Lettuce support pipelining and batching.', 'Do not confuse pipelining with transactions.',
        ['When is pipelining most useful?', 'Bulk loads and many small reads or writes.'],
        ['How do you make a batch atomic?', 'Wrap it in MULTI/EXEC or a Lua script.']],
      ['How does key expiry work?', 'Keys with a TTL are removed lazily on access and by a periodic sampler.', 'EXPIRE or SET ... EX sets the TTL. Expired keys may occupy memory briefly until sampled. TTL shows the remaining time.', 'Do not rely on expiry happening at an exact instant for memory planning.',
        ['Can a hash field expire?', 'Redis 7.4+ adds HEXPIRE for per-field expiry; otherwise expiry is per key.'],
        ['What does PERSIST do?', 'Removes the TTL from a key.']],
      ['What are big keys and why are they a problem?', 'Keys holding huge values or collections that make commands and deletes slow.', 'Operations on them block the single thread and cause latency spikes. They also unbalance memory across cluster nodes. Find them with --bigkeys or MEMORY USAGE and split them.', 'Do not DEL a huge key synchronously in production.',
        ['How do you delete a big key safely?', 'UNLINK, which frees memory in a background thread.'],
        ['How do you split a big hash?', 'Shard it into buckets like cart:42:0..15 by field hash.']],
      ['When would you use Redis Streams instead of Kafka?', 'For modest volumes when you already run Redis and need consumer groups with acks.', 'Streams provide append-only logs, consumer groups and pending entry lists. They are simpler to operate than Kafka. For high volume, long retention and many consumers, Kafka is better.', 'Do not use Redis Streams as a long-term event store without persistence planning.',
        ['How are unacknowledged messages tracked?', 'In the pending entries list, visible with XPENDING.'],
        ['How do you trim a stream?', 'XADD ... MAXLEN ~ n or XTRIM.']],
      ['Scenario: all APIs timed out for a few seconds every hour. Redis is suspected. How do you investigate?', 'Check SLOWLOG, latency monitoring and scheduled jobs for blocking commands like KEYS or big deletes.', 'A single slow command stalls everything. SLOWLOG GET shows the command and duration, and LATENCY DOCTOR explains spikes. Fix it with SCAN, UNLINK and bounded keys, and check persistence forks too.', 'Do not just add more app instances.',
        ['Can persistence cause spikes?', 'Yes, fork for RDB or AOF rewrite can pause on large datasets.'],
        ['How do you block dangerous commands?', 'Rename or disable them with ACL rules.']],
      ['Scenario: likes are undercounted under load. Fix it.', 'Replace client-side GET/SET with INCR or HINCRBY.', 'Concurrent read-modify-write loses updates. INCR is atomic on the server. For a per-post counter plus a unique-user check, use a Lua script or SADD followed by INCR when SADD returns 1.', 'Do not add a distributed lock for a simple counter.',
        ['How do you persist counts to the database?', 'Flush periodically from Redis in batches.'],
        ['How do you prevent double likes?', 'Keep a set of user ids per post and increment only on a new member.']],
      ['Scenario: design a "top 10 shows this week" feature.', 'Use a sorted set per week with ZINCRBY on each booking and ZRANGE 0 9 REV for reads.', 'Each booking increments the show\'s score in key top:week:2026-49. Reads are O(log n + 10). Old weeks expire with a TTL.', 'Do not run GROUP BY on the bookings table for every page view.',
        ['How do you combine days into a week?', 'ZUNIONSTORE over daily sorted sets.'],
        ['How do you avoid unbounded growth?', 'Set a TTL on each period key.']]
    ],
    revision: [
      'In-memory + single-threaded execution → atomic commands.',
      'Slow commands block everyone: SCAN, UNLINK, bounded keys.',
      'Strings/counters, hashes, lists, sets, sorted sets, streams.',
      'Multi-step atomicity: MULTI/EXEC (WATCH) or Lua.',
      'Pipelining saves round trips; not atomic.',
      'TTL expiry is lazy + sampled.'
    ],
    docs: [rd('Understand data types', 'develop/data-types/'), rd('Pipelining', 'develop/use/pipelining/'), rd('Transactions', 'develop/interact/transactions/')]
  }),

  'redis-cache-patterns': makePage('redis-cache-patterns', {
    title: 'Cache-aside, TTLs and stampedes',
    why: 'Caching is the most common performance answer in system design interviews, and the follow-ups are where candidates fail: how do you keep the cache consistent with the database, which TTL, what happens when a hot key expires, how do you handle hot keys and cache penetration? A senior answer names the pattern, the failure modes and the mitigations.',
    visual: 'A cache is a notice board outside a busy office. Most people read the board instead of queueing inside (cache hit). When a notice is missing, one person goes inside, asks, and pins the answer up (cache-aside). If the most popular notice falls off at rush hour and everyone rushes inside at once, the office is overwhelmed (stampede), so one person is sent while others wait.',
    sections: [
      section('redis-cache-patterns-patterns', 'Caching patterns',
        'Cache-aside (lazy loading) is the default: read the cache; on a miss, read the database, then write the value to the cache with a TTL. Writes go to the database, then delete (invalidate) the cache key. The application owns the logic, the cache holds only data that is actually read, and a cache outage degrades to database reads rather than failure.',
        'Read-through and write-through move that logic into a cache layer or library: the cache loads missing values itself, and writes go through the cache to the database synchronously. Write-behind (write-back) acknowledges writes in the cache and flushes to the database asynchronously, which is fast but risks data loss on cache failure, so it suits counters and analytics rather than money.',
        'On update, prefer deleting the key over setting the new value. Two concurrent writers that each SET can leave the older value in the cache if their cache writes land in the opposite order to their database writes; deleting forces the next read to load the committed value. A short TTL bounds any remaining inconsistency, and for strict cases a delayed second delete or change-data-capture driven invalidation closes the gap further.'),
      section('redis-cache-patterns-ttl', 'TTLs, jitter and consistency',
        'Every cached value should have a TTL, chosen from how stale the data may be: seat availability seconds, show details minutes, city lists hours. The TTL is also a safety net for invalidation bugs. Cache negative results (not found) briefly too, to stop cache penetration where requests for non-existent ids always hit the database.',
        'Keys written together expire together. Add random jitter to TTLs (for example 300 seconds plus 0 to 60) so a batch of keys does not expire in the same second, as the example prints. For keys that must never be cold, refresh them proactively before expiry or use stale-while-revalidate: serve the slightly stale value while one background task refreshes it.',
        'Be honest about consistency in interviews: cache-aside gives eventual consistency bounded by TTL and invalidation timing. Data that must be exact at the moment of a decision, such as the final seat check during booking, should be read from the database (or locked) even when it is cached for display.'),
      section('redis-cache-patterns-stampede', 'Stampedes, hot keys and penetration',
        'A cache stampede (thundering herd) happens when a popular key expires and many requests miss at once, all querying the database. In the example 200 concurrent requests cause many database calls with naive cache-aside and exactly one with a per-key single flight. Mitigations: request coalescing (single flight) inside each instance, a short Redis lock (SET NX PX) so only one instance rebuilds, early probabilistic refresh, and jittered TTLs.',
        'Hot keys concentrate traffic on one Redis node, which can saturate CPU or network. Mitigate with a small in-process cache (Caffeine) in front of Redis for the hottest keys, replicas for reads, or splitting a key into several copies (key:1..key:N) and picking one at random.',
        'Cache penetration is repeated lookups for keys that do not exist (often abuse); cache null results briefly and validate ids, or use a Bloom filter of valid ids. Cache avalanche is many keys or the whole cache failing at once; jitter, circuit breakers on the database path and rate limiting protect the database.')
    ],
    steps: ['Read: GET key → hit returns value', 'Miss: one request (single flight / lock) loads from the database', 'SET key value EX ttl+jitter; waiters get the same value', 'Write: update database, then DELETE key', 'Next read misses and loads the committed value'],
    code: redisCode['redis-cache-patterns'],
    mistakes: [
      'Caching without a TTL.',
      'Updating the cache with SET on writes instead of deleting the key.',
      'Same TTL for keys loaded together, so they expire together.',
      'No protection against stampedes on hot keys.',
      'Using cached data for decisions that must be exact.'
    ],
    failures: [
      'A homepage key expired during a sale; thousands of requests hit the database simultaneously, CPU went to 100 percent and the site went down for 10 minutes.',
      'Two concurrent price updates SET the cache in the wrong order; the cache showed the old price for an hour until the TTL expired.',
      'Bots requested random non-existent show ids; every request missed the cache and hit the database until null results were cached.'
    ],
    tradeoffs: [
      ['Cache-aside', 'Read-heavy data; tolerant of short staleness.', 'Data that must be exact at decision time.', 'Read from the database or lock.'],
      ['Write-behind', 'Counters and analytics where small loss is fine.', 'Money or bookings.', 'Write to the database first, invalidate cache.'],
      ['Local cache in front of Redis', 'Very hot keys and lowest latency.', 'Data needing fast cross-instance invalidation.', 'Redis only, with short TTLs.']
    ],
    questions: [
      ['How does cache-aside work with Redis and a TTL?', 'The application reads the cache, loads from the database on a miss, and fills the cache with a TTL.', 'Writes update the database and delete the cache key. The cache holds only data that is read. If Redis fails, reads fall back to the database.', 'Do not describe it as writing everything to the cache first.',
        ['Who owns the caching logic?', 'The application code. It reads the cache, on a miss loads from the database and writes the cache, and evicts or updates on writes.'],
        ['What happens on a cache outage?', 'Reads hit the database, so protect it with timeouts and limits.']],
      ['Why give every cache entry a TTL?', 'It bounds staleness and recovers from missed invalidations.', 'The TTL reflects how stale data may be. It cleans up keys nobody reads. It is a safety net for bugs.', 'Do not cache forever "because we invalidate".',
        ['How do you pick a TTL?', 'From the acceptable staleness of that data type.'],
        ['Why add jitter?', 'So keys loaded together do not expire together.']],
      ['On update, delete the key or set the new value?', 'Delete, so the next read loads the committed value.', 'Concurrent writers that SET can leave stale values if their cache writes reorder. Deleting avoids writing a possibly stale value. The TTL bounds remaining races.', 'Do not update the cache before the database commits.',
        ['What race can remain with delete?', 'A reader loads old data before the commit and writes it after the delete.'],
        ['How do you close it further?', 'A short TTL, a delayed second delete, or CDC-driven invalidation.']],
      ['What is a cache stampede and how do you prevent it?', 'Many requests miss a hot key at once and overload the database; prevent it with single flight, locks, early refresh and jitter.', 'A per-key in-process future lets one request load while others wait. A Redis SET NX lock coordinates instances. Probabilistic early refresh rebuilds before expiry.', 'Do not just raise the TTL.',
        ['What is stale-while-revalidate?', 'Serve the old value while one task refreshes it.'],
        ['How long should the rebuild lock live?', 'Slightly longer than the expected load time.']],
      ['What is cache penetration?', 'Requests for keys that do not exist always miss and hit the database.', 'Attackers or bugs can generate endless misses. Cache null results with a short TTL, validate ids, or use a Bloom filter. Rate limits help too.', 'Do not confuse it with a stampede.',
        ['How long should null results be cached?', 'Briefly, such as 30 to 60 seconds.'],
        ['What does a Bloom filter answer?', 'Definitely not present, or possibly present.']],
      ['How do you handle one hot key in Redis?', 'Add a local in-process cache, read replicas, or split the key into copies.', 'One Redis node can be saturated by a single key. A short-lived Caffeine cache absorbs most reads. Key copies spread load across slots and nodes.', 'Do not shard by adding nodes alone, since one key stays on one node.',
        ['How do you find hot keys?', 'redis-cli --hotkeys with an LFU policy, or client-side metrics.'],
        ['What is the cost of a local cache?', 'Slower invalidation across instances.']],
      ['Compare write-through and write-behind.', 'Write-through writes cache and database synchronously; write-behind acknowledges in cache and flushes later.', 'Write-through keeps them aligned but adds write latency. Write-behind is fast but can lose data if the cache fails. Use write-behind only for loss-tolerant data.', 'Do not use write-behind for payments.',
        ['What is read-through?', 'The cache layer loads missing values itself.'],
        ['Which is most common with Redis?', 'Cache-aside. Redis does not load from your database by itself, so the application usually manages the cache.']],
      ['Scenario: the homepage key expired during a sale and the database collapsed. Fix it.', 'Add single flight and a rebuild lock, refresh the key proactively, and jitter TTLs.', 'All instances missed at once. One instance should rebuild while others serve stale data or wait briefly. Proactive refresh keeps the key warm, and a database circuit breaker sheds load.', 'Do not only scale the database.',
        ['How do other requests behave while rebuilding?', 'Serve the stale value or wait briefly for the new one.'],
        ['What metric would warn you?', 'Cache hit ratio dropping together with database QPS rising.']],
      ['Scenario: users see an old price for an hour after an update. What went wrong?', 'The cache was set with a stale value due to racing writes, and the TTL was long.', 'Concurrent updates wrote the cache in the wrong order. I would switch to delete-on-write, shorten the TTL for prices, and consider CDC-based invalidation. The booking step reads the price from the database.', 'Do not tell users to refresh.',
        ['Why read price from the database at booking?', 'The charged amount must be exact.'],
        ['How does CDC invalidation work?', 'A consumer of database changes deletes affected cache keys.']],
      ['Scenario: design caching for a show details page with 50k reads per second.', 'Cache-aside in Redis with TTL and jitter, a local cache for the hottest shows, and stampede protection.', 'Show details change rarely, so a TTL of minutes works with delete-on-update. A Caffeine cache of a few seconds absorbs hot shows. Seat availability is cached separately with a very short TTL.', 'Do not cache seat availability for minutes.',
        ['How do you size Redis?', 'Number of keys times average value size, plus overhead and headroom.'],
        ['What is the fallback if Redis is down?', 'Local cache plus rate-limited database reads.']]
    ],
    revision: [
      'Cache-aside: read cache → miss → DB → SET with TTL.',
      'Writes: update DB, then DELETE the key.',
      'TTL + jitter; cache nulls briefly.',
      'Stampede: single flight, SET NX rebuild lock, early refresh.',
      'Hot keys: local cache, replicas, key copies.',
      'Exact decisions read from the database.'
    ],
    docs: [rd('Client-side caching', 'develop/clients/client-side-caching/'), rd('Key eviction', 'develop/reference/eviction/'), source('AWS whitepaper · Caching patterns', 'https://docs.aws.amazon.com/whitepapers/latest/database-caching-strategies-using-redis/caching-patterns.html')]
  }),

  'redis-spring': makePage('redis-spring', {
    title: 'Spring Cache and Spring Data Redis',
    why: 'Most Spring Boot services add Redis through the cache abstraction (@Cacheable) or Spring Data Redis templates. Interviewers ask how the annotations work, how keys are built, how to set TTLs per cache, what serialisation to use, and the classic pitfalls: self-invocation, caching nulls, stale data and huge keys.',
    visual: 'Spring Cache is a receptionist in front of an expert. When you ask a question, the receptionist first checks the answer binder (cache). If the answer is there, the expert is never disturbed. If you ask the expert directly from inside the office (self-invocation), the receptionist never sees it and the binder is not used.',
    sections: [
      section('redis-spring-abstraction', 'The cache abstraction',
        'Enable caching with @EnableCaching. @Cacheable("shows") on a method returns the cached value for the key if present, otherwise calls the method and stores the result. @CachePut always calls the method and updates the cache; @CacheEvict removes entries (allEntries for the whole cache), by default after the method returns successfully; @Caching groups several. The example models this with a dynamic proxy.',
        'Keys come from a KeyGenerator: the single argument, or a SimpleKey of all arguments by default, or a SpEL expression such as key = "#id" or key = "#city + \':\' + #date". Use condition and unless (for example unless = "#result == null") to control what is cached. Keep keys deterministic and small.',
        'The annotations are implemented with Spring AOP proxies, just like @Transactional. Calls from inside the same bean (this.show(id)) bypass the proxy, so caching silently does not happen, as the example\'s inner call shows. Private and final methods are not intercepted either. Move cached methods to a separate bean or call through the proxy.'),
      section('redis-spring-redis', 'Redis as the cache manager',
        'With spring-boot-starter-data-redis and spring.cache.type=redis, Boot configures a RedisCacheManager using the Lettuce client by default. Set a default TTL with spring.cache.redis.time-to-live, a key prefix, and whether null values are cached. Different caches need different TTLs, which you set with a RedisCacheManagerBuilderCustomizer and per-cache RedisCacheConfiguration.',
        'Choose serialisation deliberately. JDK serialisation is the default for values, which is fragile across class changes and unreadable. Prefer a JSON serializer (or a compact format) for values and StringRedisSerializer for keys, and cache DTOs rather than JPA entities, which bring lazy proxies and huge graphs.',
        'Spring Data Redis also gives RedisTemplate and StringRedisTemplate for direct commands (opsForValue, opsForHash, opsForZSet), repositories for simple hash-backed entities, Lua script execution with RedisScript, and pub/sub listeners. Use the template for counters, rate limits and leaderboards, and the cache abstraction for method results.'),
      section('redis-spring-pitfalls', 'Pitfalls and good practice',
        'Cache stampedes still apply: @Cacheable(sync = true) makes concurrent callers in the same JVM wait for one computation of a missing key, though it does not coordinate across instances. Combine it with jittered TTLs for hot keys.',
        'Evict on writes with @CacheEvict on the update method, or publish an event that evicts after the transaction commits, so a rollback does not leave the cache empty or wrong. Never cache inside a transaction data that might roll back.',
        'Handle Redis failures gracefully: configure a CacheErrorHandler that logs and falls back to calling the method, and set Lettuce command timeouts, so a Redis outage slows the service instead of failing every request. Expose cache hit and miss metrics (Micrometer cache metrics) to know whether the cache helps.')
    ],
    steps: ['Caller invokes the bean through the Spring proxy', 'Cache interceptor computes the key (default or SpEL)', 'Hit → return cached value; miss → call method', 'Store result in RedisCache with the cache\'s TTL (JSON value)', '@CacheEvict on update removes the key after success'],
    code: redisCode['redis-spring'],
    mistakes: [
      'Calling a @Cacheable method from the same class and expecting caching.',
      'Caching JPA entities with lazy associations.',
      'Leaving JDK serialisation as the value format.',
      'One global TTL for every cache.',
      'Letting a Redis outage fail requests instead of falling back.'
    ],
    failures: [
      'A refactor moved a call into the same service class; cache hits dropped to zero and database load tripled, with no error anywhere.',
      'A class field was renamed; cached JDK-serialised values failed to deserialise after deploy, causing errors until the cache was flushed.',
      'Redis became unreachable and every cached method threw an exception, taking the whole API down instead of falling back to the database.'
    ],
    tradeoffs: [
      ['@Cacheable', 'Method results with simple keys.', 'Complex Redis operations like counters or leaderboards.', 'RedisTemplate commands.'],
      ['sync = true', 'Hot keys within one instance.', 'Cross-instance coordination.', 'A Redis rebuild lock.'],
      ['JSON values', 'Readable, version-tolerant cached DTOs.', 'Very hot paths where size and CPU matter most.', 'A compact binary format.']
    ],
    questions: [
      ['How does @Cacheable work?', 'A proxy checks the cache for the computed key and calls the method only on a miss.', 'Spring\'s cache interceptor wraps the bean. The result is stored under the cache name and key. Subsequent calls through the proxy return the cached value.', 'Do not say the annotation itself stores data without a proxy.',
        ['What enables it?', '@EnableCaching plus a CacheManager.'],
        ['What is the default key?', 'The single argument, or a SimpleKey of all arguments.']],
      ['@Cacheable versus @CachePut versus @CacheEvict?', 'Cacheable may skip the method; CachePut always runs and stores; CacheEvict removes entries.', 'Use Cacheable for reads, CachePut when an update returns the new value, and CacheEvict on writes. Eviction happens after success by default. beforeInvocation changes that.', 'Do not put @CachePut on read methods.',
        ['How do you clear a whole cache?', '@CacheEvict(allEntries = true). It removes every entry in the named cache instead of a single key.'],
        ['Can you combine annotations?', 'Yes, with @Caching. It groups several @Cacheable, @CachePut or @CacheEvict annotations on one method.']],
      ['How do you set different TTLs per cache with Redis?', 'Customise the RedisCacheManager with a RedisCacheConfiguration per cache name.', 'A RedisCacheManagerBuilderCustomizer can register shows with 10 minutes and seats with 5 seconds. spring.cache.redis.time-to-live sets the default. Values should use a JSON serializer.', 'Do not use one TTL for everything.',
        ['Which client does Boot use by default?', 'Lettuce, unless you switch to Jedis.'],
        ['How do you add a key prefix?', 'spring.cache.redis.key-prefix or computePrefixWith in the configuration.']],
      ['Why does caching not work for some calls?', 'Self-invocation, private or final methods bypass the proxy.', 'Only calls through the Spring proxy are intercepted. Internal this-calls go straight to the method. Moving the method to another bean fixes it.', 'Do not add more annotations hoping it helps.',
        ['Is this the same problem as @Transactional?', 'Yes, both use AOP proxies.'],
        ['How can you confirm it?', 'Watch cache miss metrics or debug the call stack for the proxy.']],
      ['What should you cache: entities or DTOs?', 'DTOs, small and serialisable, not JPA entities.', 'Entities carry lazy proxies and large graphs and tie the cache to the persistence model. DTOs are stable and cheap to serialise. They also avoid LazyInitializationException on read.', 'Do not cache managed entities.',
        ['What about versioning DTOs?', 'Use tolerant JSON and change cache names on breaking changes.'],
        ['How small should values be?', 'Ideally kilobytes, not megabytes.']],
      ['How do you handle Redis being down?', 'Use a CacheErrorHandler that logs and falls back, with short client timeouts.', 'The method then runs without the cache. Timeouts stop threads hanging on Redis. A circuit breaker can skip Redis entirely while it is down.', 'Do not let cache errors fail requests.',
        ['What does CacheErrorHandler handle?', 'Exceptions during get, put, evict and clear.'],
        ['Which timeout matters most?', 'The Lettuce command timeout.']],
      ['What does @Cacheable(sync = true) do?', 'Concurrent callers for the same missing key wait for one computation in that JVM.', 'It prevents a stampede within one instance. It does not lock across instances. Some options like unless are not supported with sync.', 'Do not assume it prevents cross-instance stampedes.',
        ['What coordinates across instances?', 'A Redis SET NX lock or proactive refresh.'],
        ['Which caches support sync?', 'Those whose Cache implementation supports the value-loader get, like RedisCache.']],
      ['Scenario: database load tripled after a refactor with no errors. What do you check?', 'Whether a @Cacheable method is now called via self-invocation.', 'Cache hit ratio dropping to zero is the clue. The refactor likely moved the call inside the same bean. Moving the method to its own bean restores caching.', 'Do not immediately scale the database.',
        ['Which metric shows it?', 'cache.gets with result=hit versus miss.'],
        ['How do you prevent regressions?', 'A test that asserts the repository is called once for two reads.']],
      ['Scenario: errors after deploy say cached values cannot be deserialised. Fix it.', 'Switch to JSON serialisation and version cache names, then flush affected caches.', 'JDK-serialised values break when classes change. JSON tolerates added fields. A cache name like shows-v2 isolates incompatible formats.', 'Do not flush all of Redis in panic.',
        ['How do you flush one cache?', 'Delete keys with its prefix using SCAN and UNLINK, or allEntries eviction.'],
        ['How do you handle a breaking DTO change?', 'Change the cache name or key prefix.']],
      ['Scenario: a rolled-back update left the cache empty and the next read cached old data incorrectly. How do you evict safely?', 'Evict after the transaction commits, using a transaction-aware cache or an after-commit event.', 'Evicting inside the transaction can race with readers before commit. TransactionAwareCacheManagerProxy or @TransactionalEventListener(AFTER_COMMIT) evicts only after commit. The TTL limits damage.', 'Do not evict before the database write.',
        ['What is TransactionAwareCacheDecorator for?', 'It delays put and evict until after commit.'],
        ['What if eviction fails after commit?', 'The TTL eventually corrects it; alert on failures.']]
    ],
    revision: [
      '@EnableCaching; @Cacheable / @CachePut / @CacheEvict via proxies.',
      'Self-invocation and private methods bypass caching.',
      'Keys: default args or SpEL; unless = "#result == null".',
      'RedisCacheManager: per-cache TTL, JSON values, key prefix.',
      'sync = true only coordinates within one JVM.',
      'CacheErrorHandler + timeouts: Redis down ≠ API down.'
    ],
    docs: [source('Spring Framework reference · Cache abstraction', 'https://docs.spring.io/spring-framework/reference/integration/cache.html'), source('Spring Boot reference · Caching', 'https://docs.spring.io/spring-boot/reference/io/caching.html'), source('Spring Data Redis reference · Redis cache', 'https://docs.spring.io/spring-data/redis/reference/redis/redis-cache.html')]
  }),

  'redis-locks': makePage('redis-locks', {
    title: 'Distributed locks and counters',
    why: '"How would you prevent two users booking the same seat across many instances?" often leads to Redis locks, and interviewers then test whether you know their limits: TTL expiry during pauses, safe release, fencing tokens, the Redlock debate, and when a database constraint is the better answer. Rate limiting with Redis counters is the companion question.',
    visual: 'A Redis lock is a hotel room key card with an expiry time. If you fall asleep in the lobby past the expiry, reception issues a new card to someone else, and your old card should no longer open the door. A fencing token is the room number printed with a version: the door lock only accepts the newest version.',
    sections: [
      section('redis-locks-basic', 'A correct single-instance lock',
        'Acquire with one atomic command: SET lock:seat-A1 <random-token> NX PX 5000. NX means only if absent, PX sets the expiry so a crashed holder cannot block forever, and the random token identifies the owner. Never use SETNX followed by EXPIRE, because a crash between them leaves a lock with no expiry.',
        'Release only if you still own it, atomically, with a Lua script: if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) else return 0 end. A plain DEL can delete a lock that expired and was taken by someone else, as the example shows when api-1 wakes up after its TTL.',
        'Choose the TTL longer than the expected critical section, and extend it (a watchdog, as Redisson does) for long work. Libraries such as Redisson implement locks, fair locks, read-write locks and semaphores on Redis; use them rather than hand-rolled scripts in production.'),
      section('redis-locks-fencing', 'Why locks expire under you, and fencing tokens',
        'A lock with a lease can expire while the holder is still working: a long GC pause, a VM freeze, a slow network call. The holder then resumes and writes, believing it still owns the lock, while a second client holds it too. No lease-based lock can prevent this on its own because the paused process cannot know time has passed.',
        'Fencing tokens solve it at the resource: every acquisition returns a monotonically increasing number (for example INCR fence:seat-A1), and the storage rejects writes carrying a token lower than one it has already seen. In the example api-1\'s stale write with token 1 is rejected after api-2 wrote with token 2. In SQL this can be a version column or a conditional UPDATE ... WHERE fence < :token.',
        'Redlock acquires a lock on a majority of independent Redis primaries to survive a node failure. It is debated: critics point out it still depends on timing assumptions and offers no fencing, so for correctness-critical work use a system with consensus and fencing (a database row lock, ZooKeeper or etcd) or design with idempotency and constraints. Redis locks are excellent for efficiency (avoid duplicate work), less so for correctness.'),
      section('redis-locks-counters', 'Rate limiting and counters',
        'A fixed-window limiter uses INCR on a key per user per window and sets the expiry when the counter is first created: key rate:deepak:<minute>; if INCR returns 1, PEXPIRE it; reject when the count exceeds the limit. It is cheap and atomic but allows bursts at window boundaries, up to twice the limit across two adjacent windows.',
        'A sliding-window log keeps request timestamps in a sorted set: ZREMRANGEBYSCORE to drop old entries, ZCARD to count, ZADD the new one, all in a Lua script for atomicity. A token bucket stores tokens and the last refill time per user in a hash and refills on each request in Lua. These smooth bursts at a higher memory or CPU cost.',
        'Prefer the simplest correct tool. For seat booking, a database unique constraint on (show_id, seat_id) or a conditional update is the source of truth; a Redis lock or hold with TTL can reduce contention and implement temporary holds, but the database must still enforce the invariant.')
    ],
    steps: ['SET lock:key <token> NX PX ttl (atomic acquire)', 'INCR fence:key → fencing token', 'Do the work; write to storage with the token', 'Storage rejects tokens lower than the highest seen', 'Release with a compare-and-delete Lua script'],
    code: redisCode['redis-locks'],
    mistakes: [
      'SETNX then EXPIRE as two commands.',
      'Releasing with plain DEL without checking ownership.',
      'Assuming a lease lock guarantees mutual exclusion during long pauses.',
      'Using a Redis lock instead of a database constraint for correctness.',
      'Fixed-window rate limits where boundary bursts matter.'
    ],
    failures: [
      'A batch job held a Redis lock with a 30-second TTL but ran 45 seconds during a GC storm; a second instance ran the same batch and double-paid vendors.',
      'A service released locks with DEL; after a slow request its DEL removed another instance\'s lock and two workers processed the same order.',
      'A login rate limit allowed 2x the limit at minute boundaries, which an attacker used to double the speed of credential stuffing.'
    ],
    tradeoffs: [
      ['Redis lease lock', 'Avoiding duplicate work; short critical sections.', 'Correctness-critical invariants alone.', 'Database constraints, row locks or etcd with fencing.'],
      ['Fixed window counter', 'Simple quotas where bursts are acceptable.', 'Strict smoothing at boundaries.', 'Sliding window log or token bucket.'],
      ['Redlock', 'Lock availability across Redis node failures.', 'Strict correctness guarantees.', 'Consensus-based locks with fencing.']
    ],
    questions: [
      ['How do you acquire a lock in Redis correctly?', 'SET key <random-token> NX PX <ttl> in one command.', 'NX ensures exclusivity, PX prevents deadlock if the holder crashes, and the token identifies the owner. Separate SETNX and EXPIRE can leave a lock without expiry. Libraries like Redisson wrap this.', 'Do not use SETNX plus EXPIRE.',
        ['Why a random token?', 'So release can check that you still own the lock.'],
        ['What TTL do you choose?', 'Longer than the critical section, with renewal for long work.']],
      ['How do you release a Redis lock safely?', 'Compare the stored token with yours and delete atomically in a Lua script.', 'A plain DEL may remove a lock now owned by another client after yours expired. Lua runs atomically on the server. Redisson does this internally.', 'Do not release with DEL alone.',
        ['What if release fails?', 'The TTL frees the lock eventually.'],
        ['Is GET then DEL from the client safe?', 'No, the lock can change between the two commands.']],
      ['What is a fencing token?', 'A monotonically increasing number issued with each lock acquisition and checked by the resource.', 'The resource rejects writes with tokens lower than the highest seen. That stops a paused former holder from writing stale data. It moves the safety check to where it matters.', 'Do not rely on the lock alone for safety.',
        ['How do you generate tokens in Redis?', 'INCR a counter key on each acquisition.'],
        ['How does a database check it?', 'UPDATE ... WHERE last_token < :token.']],
      ['Why can a lease lock fail even if implemented correctly?', 'The holder can pause past the TTL and resume believing it still holds the lock.', 'GC pauses, VM freezes and slow IO make time pass unnoticed. Meanwhile another client acquires the lock. Only fencing or idempotent writes protect the resource.', 'Do not claim a longer TTL solves it completely.',
        ['What does a watchdog do?', 'Extends the TTL periodically while the holder is alive.'],
        ['Does a watchdog solve GC pauses?', 'No, a paused process cannot renew either.']],
      ['What is Redlock and why is it debated?', 'Acquiring locks on a majority of independent Redis nodes; debated because it relies on timing and lacks fencing.', 'It improves availability across node failures. Critics argue that clock jumps and pauses still break safety. For correctness, use consensus systems or database constraints.', 'Do not present Redlock as a guaranteed-safe lock.',
        ['How many nodes are typical?', 'Five independent primaries. A lock counts only if a majority, three of five, granted it within the validity time.'],
        ['When is a simple single-node lock fine?', 'When it only prevents duplicate work, not correctness bugs.']],
      ['How do you implement rate limiting with Redis?', 'INCR a per-user-per-window key with an expiry, or use a sorted set or token bucket in Lua.', 'Fixed windows are cheap but allow boundary bursts. Sliding window logs track timestamps precisely. Token buckets smooth traffic and allow controlled bursts.', 'Do not use client-side read-modify-write for counters.',
        ['How do you make the sliding window atomic?', 'Do ZREMRANGEBYSCORE, ZCARD and ZADD inside one Lua script.'],
        ['What do you return when limited?', '429 with a Retry-After header.']],
      ['When would you not use a Redis lock?', 'When a database constraint or conditional update can enforce the invariant directly.', 'A unique index on (show_id, seat_id) prevents double booking without any lock. Conditional updates handle state transitions. Locks add failure modes.', 'Do not add a distributed lock where SQL already solves it.',
        ['What does a conditional update look like?', 'UPDATE seat SET owner = ? WHERE id = ? AND owner IS NULL.'],
        ['Can Redis still help with seats?', 'Yes, for short-lived holds with TTLs before payment.']],
      ['Scenario: a nightly job ran twice and paid vendors twice despite a lock. Why and how do you fix it?', 'The lock expired during a long pause, so a second instance ran; add idempotency and fencing.', 'The job outlived its 30-second TTL. I would make payments idempotent per vendor and date with a unique key, renew the lock with a watchdog, and use a fencing token or a database job-run row. Scheduling with a leader-election tool also helps.', 'Do not only raise the TTL to an hour.',
        ['What is a job-run row?', 'A unique row per job and date inserted before running.'],
        ['Which tool schedules a single runner?', 'ShedLock with a database lock provider, or a Kubernetes CronJob with concurrencyPolicy Forbid.']],
      ['Scenario: two workers processed the same order. The code uses SET NX PX and DEL. Find the bug.', 'DEL released another worker\'s lock after the first worker\'s lease expired.', 'Worker A was slow, its lock expired, B acquired it, then A\'s DEL removed B\'s lock and C entered. A compare-and-delete script fixes release. Order processing should also be idempotent.', 'Do not add sleeps.',
        ['How do you test this?', 'Simulate a slow holder past the TTL and assert release returns 0.'],
        ['What second safety net helps?', 'An order status transition guarded by a conditional update.']],
      ['Scenario: design temporary seat holds of 10 minutes during checkout.', 'SET hold:show:seat <user> NX EX 600, with the final booking enforced by a database constraint.', 'The hold prevents others from starting checkout on the same seat. Payment confirmation writes the booking with a unique constraint and deletes the hold. Expired holds free seats automatically.', 'Do not trust the hold alone at confirmation.',
        ['How do you show held seats on the map?', 'Read hold keys for the show, or keep a set per show updated with holds.'],
        ['What if payment completes after the hold expired?', 'Try to book; if the seat is taken, refund or offer another seat.']]
    ],
    revision: [
      'Acquire: SET key token NX PX ttl (one command).',
      'Release: compare-and-delete in Lua.',
      'Leases can expire during pauses → fencing tokens at the resource.',
      'Redlock is debated; use consensus or DB constraints for correctness.',
      'Rate limits: fixed window INCR+PEXPIRE; sliding log; token bucket.',
      'Database constraints enforce invariants; Redis reduces contention.'
    ],
    docs: [rd('Distributed locks with Redis', 'develop/clients/patterns/distributed-locks/'), rd('SET command', 'commands/set/'), source('Martin Kleppmann · How to do distributed locking', 'https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html')]
  }),

  'redis-ha': makePage('redis-ha', {
    title: 'Persistence, eviction, replication and Cluster',
    why: 'Running Redis in production raises questions interviewers love: what happens to data on restart, what Redis does when memory is full, how replication and failover work, how Cluster shards keys, and what can be lost. These answers decide whether Redis is a safe cache, a session store, or an unsafe primary database.',
    visual: 'Redis is a busy notebook kept in someone\'s head. Persistence is writing it down: a full photo of the notebook every few minutes (RDB) or a diary of every change (AOF). Replication is a colleague copying the notebook a moment later. Cluster is splitting the notebook into 16,384 numbered sections shared among several people.',
    sections: [
      section('redis-ha-persistence', 'Persistence: RDB and AOF',
        'RDB snapshots write a compact point-in-time file periodically (save rules or BGSAVE) by forking the process; restarts are fast, but changes since the last snapshot are lost on a crash. AOF appends every write command to a log; with appendfsync everysec you lose at most about one second of writes, and the log is compacted by background rewrites.',
        'Many deployments enable both: AOF for durability and RDB for backups and fast restarts; modern Redis uses an RDB preamble inside the AOF for faster loading. Forking for snapshots or rewrites can cause latency spikes and memory pressure on large datasets because of copy-on-write, so leave memory headroom and watch fork times.',
        'Even with AOF, Redis is primarily an in-memory store with asynchronous replication. Keep the system of record for money and bookings in a database, and use Redis for caches, sessions, rate limits, queues and derived data that can be rebuilt.'),
      section('redis-ha-eviction', 'Memory limits and eviction',
        'maxmemory caps memory, and maxmemory-policy decides what happens when it is reached. noeviction (the default) rejects writes with an OOM error; allkeys-lru or allkeys-lfu evict any key by approximate recency or frequency; volatile-lru, volatile-lfu and volatile-ttl evict only keys with a TTL; allkeys-random and volatile-random evict randomly.',
        'For a pure cache, allkeys-lru or allkeys-lfu is the usual choice, as the example\'s LRU eviction shows. For an instance that mixes cache data with data that must not disappear (sessions, rate limits), either separate the instances or use a volatile policy and set TTLs only on cache keys. Redis approximates LRU by sampling keys, which is cheap and close enough in practice.',
        'Watch used_memory, evicted_keys, expired_keys and fragmentation in INFO. Sudden eviction spikes mean the working set no longer fits; scale memory or reduce what you cache.'),
      section('redis-ha-replication', 'Replication, Sentinel and Cluster',
        'Replicas copy a primary asynchronously and can serve reads (possibly stale). Because replication is asynchronous, a primary can acknowledge writes and fail before replicas receive them; after failover those writes are lost, as the example shows for w3 and w4. WAIT numreplicas timeout reduces the window for critical writes but does not make Redis strongly consistent.',
        'Redis Sentinel monitors primaries, agrees on failures by quorum, promotes a replica and tells clients the new primary; clients connect through Sentinel-aware drivers (Lettuce supports it). Managed services (ElastiCache, MemoryDB, Azure Cache, Memorystore) provide this for you.',
        'Redis Cluster shards data across primaries by hash slot: CRC16(key) mod 16384, each primary owning a slot range with its own replicas. Multi-key commands and transactions work only when all keys are in the same slot, which hash tags ({user:42}:cart and {user:42}:orders) guarantee, while unrelated keys raise CROSSSLOT errors, as the example prints. Cluster-aware clients follow MOVED and ASK redirects during resharding.')
    ],
    steps: ['Writes land on the primary in memory', 'AOF appends (fsync everysec); RDB snapshots by fork', 'Replicas receive the stream asynchronously', 'Sentinel/cluster detects primary failure and promotes a replica', 'Cluster routes keys by CRC16 slot; clients follow MOVED'],
    code: redisCode['redis-ha'],
    mistakes: [
      'Using Redis as the only store for money or bookings.',
      'Leaving maxmemory-policy at noeviction for a cache.',
      'Mixing cache keys and must-keep keys under allkeys eviction.',
      'Multi-key operations across slots in Cluster without hash tags.',
      'Ignoring fork latency and memory headroom for persistence.'
    ],
    failures: [
      'A cache instance hit maxmemory with noeviction; every write failed with OOM errors and the app treated it as an outage.',
      'Sessions were evicted under allkeys-lru during a traffic spike, logging out thousands of users, because sessions shared the cache instance.',
      'A primary failed seconds after accepting coupon redemptions; the promoted replica lacked them, and coupons were redeemed twice.'
    ],
    tradeoffs: [
      ['AOF everysec', 'Data you prefer to keep, at most about 1 s loss.', 'Pure caches where persistence adds cost.', 'No persistence or RDB only.'],
      ['Redis Cluster', 'Datasets or throughput beyond one node.', 'Workloads relying on multi-key operations across many keys.', 'Single primary with replicas and Sentinel.'],
      ['allkeys-lfu', 'Caches with stable popular keys.', 'Instances holding must-keep data.', 'volatile-* policy or separate instances.']
    ],
    questions: [
      ['RDB versus AOF?', 'RDB takes periodic snapshots; AOF logs every write.', 'RDB is compact and restarts fast but loses changes since the snapshot. AOF with everysec loses about a second at most. Many deployments use both.', 'Do not say Redis is never durable.',
        ['What does appendfsync always do?', 'Fsyncs every write, safest but slowest.'],
        ['What is an AOF rewrite?', 'A background compaction of the log into the minimal commands.']],
      ['What happens when Redis reaches maxmemory?', 'It applies maxmemory-policy: reject writes (noeviction) or evict keys by LRU, LFU, TTL or randomly.', 'noeviction is the default and returns OOM errors on writes. Caches usually use allkeys-lru or allkeys-lfu. Volatile policies evict only keys with TTLs.', 'Do not leave a cache on noeviction.',
        ['Is LRU exact in Redis?', 'No, it is approximated by sampling.'],
        ['Which metric shows eviction?', 'evicted_keys in INFO stats.']],
      ['How does Redis replication work?', 'Replicas copy the primary asynchronously and can serve reads.', 'The primary streams commands to replicas after an initial sync. Acknowledged writes can be lost if the primary fails before replicating. WAIT narrows the window.', 'Do not claim replicas are always up to date.',
        ['What does WAIT do?', 'Blocks until N replicas acknowledged previous writes or a timeout passes.'],
        ['Can replicas be written to?', 'No, they are read-only by default.']],
      ['What does Redis Sentinel do?', 'Monitors primaries, detects failure by quorum, promotes a replica and informs clients.', 'Sentinels agree on failure to avoid false failovers. Clients ask Sentinel for the current primary. It suits a single-shard deployment.', 'Do not confuse Sentinel with Cluster sharding.',
        ['How many Sentinels should run?', 'At least three, on separate machines.'],
        ['Which Java client supports Sentinel?', 'Lettuce, which Boot configures from spring.data.redis.sentinel.*.']],
      ['How does Redis Cluster distribute keys?', 'CRC16 of the key modulo 16384 picks a hash slot, and each primary owns slot ranges.', 'Clients compute the slot and talk to the right node, following MOVED redirects. Each primary has replicas for failover. Resharding moves slots between nodes.', 'Do not say Cluster uses consistent hashing on a ring.',
        ['What is a hash tag?', 'A {part} of the key that alone is hashed, to co-locate related keys.'],
        ['What is an ASK redirect?', 'A temporary redirect while a slot is migrating.']],
      ['Why do multi-key commands fail in Cluster?', 'Keys in different slots raise CROSSSLOT errors.', 'MGET, transactions and Lua scripts need all keys in one slot. Hash tags put related keys together. Spreading too much under one tag creates hot slots.', 'Do not put every key under one hash tag.',
        ['Do different slots on the same node work?', 'No, the rule is per slot, not per node.'],
        ['How do you do cross-slot reads?', 'Issue separate commands, possibly pipelined per node.']],
      ['Can Redis be your primary database?', 'Only for data you can afford to lose a little of or rebuild.', 'Asynchronous replication and fsync settings allow small losses on failure. For money, bookings and anything with strong consistency needs, use a database. Redis fits caches, sessions and derived data.', 'Do not store payments only in Redis.',
        ['What about Redis with AOF always?', 'Better durability, but replication is still asynchronous.'],
        ['What alternative offers durable Redis APIs?', 'Managed services like Amazon MemoryDB use a durable multi-AZ log.']],
      ['Scenario: the cache started returning OOM errors and writes failed. Fix it.', 'Set an eviction policy like allkeys-lru and right-size memory.', 'noeviction rejected writes at maxmemory. A cache should evict instead. I would also check for big keys and missing TTLs that caused growth.', 'Do not just restart Redis.',
        ['How do you find what grew?', 'redis-cli --bigkeys and MEMORY USAGE on samples.'],
        ['What alert should exist?', 'used_memory near maxmemory and rising evictions.']],
      ['Scenario: users were logged out during a traffic spike. Redis holds both cache and sessions. Why?', 'allkeys eviction removed sessions along with cache keys.', 'Under memory pressure, sessions were treated like cache entries. Separate instances, or a volatile policy with TTLs only on cache keys, protect sessions. Capacity planning prevents pressure.', 'Do not give sessions no TTL to "protect" them under allkeys.',
        ['Which policy protects keys without TTL?', 'volatile-lru or volatile-lfu. These evict only keys that have a TTL, so session keys without a TTL are kept, as long as cache keys always have a TTL.'],
        ['Why are separate instances cleaner?', 'Each gets its own memory limits and policy.']],
      ['Scenario: coupons were redeemed twice after a Redis failover. What happened and what do you change?', 'Async replication lost the last redemptions; move the redemption record to the database.', 'The new primary lacked recent writes, so the coupon looked unused. Coupon redemption needs a durable store with a unique constraint. Redis can still cache coupon metadata.', 'Do not rely on WAIT as a full fix.',
        ['How does a unique constraint help?', 'A second redemption insert for the same coupon and user fails.'],
        ['Where else could this bite?', 'Inventory counters and rate limits after failover.']]
    ],
    revision: [
      'RDB snapshots (fork) vs AOF log (everysec ≈ 1 s loss).',
      'maxmemory-policy: noeviction default; allkeys-lru/lfu for caches.',
      'Replication is async: failover can lose acked writes.',
      'Sentinel = failover for one shard; Cluster = 16384 slots.',
      'Hash tags {..} co-locate keys; else CROSSSLOT.',
      'Source of truth for money stays in the database.'
    ],
    docs: [rd('Persistence', 'operate/oss_and_stack/management/persistence/'), rd('Key eviction', 'develop/reference/eviction/'), rd('Scale with Redis Cluster', 'operate/oss_and_stack/management/scaling/'), rd('Replication', 'operate/oss_and_stack/management/replication/')]
  })
};
