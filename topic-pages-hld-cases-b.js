// Five HLD design cases added in Dec 2026 (gaps audit), part 1: video streaming, ID generator, web crawler.
// Same raw shape as the cases in topic-pages-hld-cases.js; designCase() there turns them into pages.
import { source as doc } from './topic-pages-hld-format.js';

const diagram = (names, relations) => ({ kind: 'class', title: 'System components', boxes: names.map(name => ({ name })), relations });

export const casesB = {
  'hld-video-streaming': {
    title: 'Video streaming (YouTube or Netflix style)',
    diagram: diagram(
      ['Uploader app', 'Upload service', 'Object storage', 'Transcoding workers', 'Metadata DB', 'CDN', 'Player'],
      [
        'Uploader app → Upload service · starts a resumable upload and gets part URLs',
        'Upload service → Object storage · stores the original file in parts',
        'Transcoding workers → Object storage · read the original and write segments and playlists',
        'Transcoding workers → Metadata DB · mark each rendition ready',
        'Player → CDN · fetches the playlist and media segments',
        'CDN → Object storage · fills cache misses from the origin'
      ]),
    why: 'Video streaming tests whether you can separate a slow, heavy write pipeline (upload and transcoding) from a huge, latency-sensitive read path (segment delivery through a CDN), and reason about bandwidth rather than requests per second.',
    requirements: [
      'Users upload videos, the system makes them playable on phones, laptops and TVs, and viewers watch with quick start and few stalls. Clarify maximum file size, whether live streaming is in scope, which devices matter, and how fast an upload must become watchable. For this design: video on demand only, uploads up to a few gigabytes, and playable within minutes for short videos.',
      'Non-functional targets: playback start under two seconds at p95 for popular regions, rebuffering kept rare, uploads that survive network drops, and storage that is durable. View counts and recommendations are separate systems; mention them, then keep them out of the critical path.'
    ],
    estimate: [
      'Assume 500,000 uploads per day averaging 300 MB, which is 150 TB of originals per day before renditions. If the bitrate ladder adds about the same again, plan about 300 TB per day of new storage. Assume 100 million views per day averaging 10 minutes at 3 Mbit/s: that is 100 million times 600 seconds times 3 Mbit, about 22.5 PB of egress per day, or roughly 2 Tbit/s on average.',
      'The egress number dominates everything else and is why a CDN is required rather than optional. Transcoding is the other big cost: each upload produces several renditions, so the worker fleet scales with upload minutes, not with views.'
    ],
    contract: [
      'POST /videos creates a video record and returns an upload id; the client uploads parts directly to object storage using a multipart, resumable protocol and then calls POST /videos/{id}/complete. GET /videos/{id} returns metadata and a playlist URL once at least one rendition is ready.',
      'Data model: Video(id, owner, title, state UPLOADING|PROCESSING|READY|FAILED, duration), Rendition(video_id, resolution, bitrate, playlist_path, state), and segments stored as objects under a predictable path. The playlist follows HLS (RFC 8216) or DASH, listing segments of a few seconds each.'
    ],
    components: [
      'The upload service issues part URLs and records progress, so a dropped connection resumes from the last completed part. Completing the upload writes an event to a queue. Transcoding workers pull jobs, split the video into chunks so several workers can encode in parallel, and produce a bitrate ladder such as 240p to 1080p with segments and playlists.',
      'Viewers never touch the upload path. The player fetches a master playlist, measures throughput and picks a rendition, switching up or down between segments; this is adaptive bitrate streaming. Segments are immutable files, so the CDN can cache them for a long time, and only the first viewers in a region fetch from the origin.'
    ],
    invariant: [
      'A video must never be shown as READY with a missing rendition. Workers write segments and playlists first, then mark the rendition ready in the metadata database, and the video becomes READY when the required renditions exist. Jobs are idempotent: a retried job overwrites the same object paths, so a worker crash only costs time.',
      'Immutability is the second key idea. A segment path includes the video id and rendition, and its content never changes, so caches never need invalidation for media. If a video is re-encoded, new paths are written and the playlist points at them; only the small playlist has a short cache lifetime.',
      'Deletion and takedown are the exception: they must remove the playlist from origin and purge it from the CDN, and authorisation tokens on segment URLs limit how long an old link keeps working.'
    ],
    failure: [
      'A popular new video in one region can overwhelm the origin when the CDN has not cached it yet; request coalescing at the CDN or an origin shield layer turns many misses into one fetch. A transcoding backlog shows up as videos stuck in PROCESSING; publish a lower resolution first so the video becomes watchable sooner.',
      'Monitor playback start time, rebuffering ratio and CDN hit ratio from the player, not only server metrics. The next scale steps are more CDN capacity close to viewers, per-title encoding that picks bitrates by content complexity, and separate pipelines for live streaming, which need low-latency segments.'
    ],
    steps: ['Uploader → uploads parts to object storage', 'Upload service → enqueues a transcoding job', 'Workers → write segments and playlists, then mark renditions ready', 'Player → fetches the playlist and segments from the CDN, switching bitrate as bandwidth changes'],
    questions: [
      ['What are the two main paths in this system?', 'The upload and processing path, and the playback path.', 'They have different scale drivers: uploads scale with minutes of video to transcode, while playback scales with egress bandwidth. Keeping them separate lets each grow and fail independently.', 'Do not serve video bytes from the same service that handles uploads.',
        ['Which path needs a CDN?', 'Playback, because egress bandwidth dominates.'], ['Which path needs a queue?', 'Processing, so uploads do not wait for transcoding.']],
      ['Why upload in parts?', 'So a dropped connection resumes from the last completed part.', 'Multipart upload to object storage also lets the client send parts in parallel and keeps large bytes off the API servers. The API only issues part URLs and records completion.', 'Do not proxy gigabyte uploads through the application servers.',
        ['What marks the upload complete?', 'A complete call that lists the parts, after which the object exists.'], ['What happens to abandoned uploads?', 'A lifecycle rule deletes incomplete parts after a few days.']],
      ['What is adaptive bitrate streaming?', 'The player switches between renditions segment by segment based on measured bandwidth.', 'The master playlist lists several bitrates; the player starts low for a fast start and moves up when throughput allows. Short segments make switching responsive but add request overhead.', 'Do not encode only one bitrate for every device.',
        ['Which protocols do this?', 'HLS and MPEG-DASH.'], ['How long is a typical segment?', 'A few seconds; it trades switching speed against request count.']],
      ['Estimate daily egress for 100 million views of 10 minutes at 3 Mbit/s.', 'About 22.5 PB per day, roughly 2 Tbit/s on average.', 'That number makes the CDN the core of the design. Peak traffic in the evening can be several times the average, which drives CDN capacity planning.', 'Do not size the system by requests per second alone.',
        ['How does bitrate choice change it?', 'Egress scales linearly with the average bitrate watched.'], ['What reduces it without hurting quality?', 'Better codecs and per-title encoding.']],
      ['How do you avoid marking a video READY too early?', 'Write segments and playlists first, then flip the rendition state in the metadata database.', 'The READY state is derived from rendition states, so readers never see a playlist that points to missing files. Jobs are idempotent, so a crash after writing files and before the state change just repeats.', 'Do not set READY when the job starts.',
        ['What if one rendition fails?', 'Mark it FAILED and decide whether the video can be READY with the others.'], ['How are retries made safe?', 'Deterministic object paths per rendition.']],
      ['Why can segments be cached for a long time?', 'They are immutable; a new encode writes new paths.', 'Immutable content removes the need for invalidation on the media path. Only the playlist changes, so it gets a short cache lifetime.', 'Do not overwrite a segment in place.',
        ['How do you handle takedowns?', 'Remove and purge the playlist, and rely on expiring signed URLs.'], ['What does the CDN key on?', 'The segment path.']],
      ['How do you speed up transcoding of long videos?', 'Split the video into chunks and encode them in parallel.', 'Workers encode chunks independently and a final step joins the segment lists. Publishing a low resolution first lets viewers start before the full ladder exists.', 'Do not encode a two-hour file on one worker serially.',
        ['What limits chunking?', 'Chunks should start at keyframes so segments decode independently.'], ['How do workers get jobs?', 'From a durable queue with retries.']],
      ['A new video goes viral and the origin overloads. What do you do?', 'Use origin shielding and request coalescing so many CDN misses become one origin fetch.', 'Pre-warming the CDN for expected launches also helps. Watch the CDN hit ratio and origin request rate to confirm the fix.', 'Do not scale the origin to absorb every viewer directly.',
        ['What is an origin shield?', 'A middle cache layer that edge caches fetch from.'], ['Which metric shows the problem first?', 'Origin requests and CDN miss rate.']],
      ['Viewers in one country report frequent stalls. How do you investigate?', 'Look at player metrics by region: start time, rebuffering ratio and chosen bitrate.', 'If CDN throughput is low there, add capacity or a better peering location; if the ladder lacks low bitrates, add them. Server CPU graphs will not show this problem.', 'Do not debug stalls only from origin logs.',
        ['Who reports rebuffering?', 'The player, through telemetry.'], ['What quick mitigation exists?', 'Make the player start at a lower bitrate in that region.']],
      ['The product adds live streaming. What changes?', 'Segments are produced continuously and the playlist updates every few seconds.', 'Latency becomes a requirement, so segments are shorter and the pipeline must keep up in real time. Live needs separate ingest servers and different failure handling, since a lost segment cannot be re-encoded later.', 'Do not reuse the batch transcoding queue for live.',
        ['What is the playlist cache lifetime for live?', 'About one segment duration.'], ['How do you handle ingest failures?', 'Redundant ingest paths and a backup encoder.']]
    ],
    mistakes: ['Sizing the system by API requests instead of egress bandwidth.', 'Serving media from application servers.', 'Overwriting segments in place and then fighting cache invalidation.'],
    failures: ['A viral video stampedes the origin before the CDN warms.', 'Videos stuck in PROCESSING because the transcoding queue is backed up.', 'A takedown that leaves cached playlists playable.'],
    tradeoffs: [['Short segments', 'Fast bitrate switching and live latency matter.', 'Request overhead and CDN cost dominate.', 'Longer segments for on-demand content.'], ['Full ladder before READY', 'Consistent quality on every device from the start.', 'Time to first view matters more.', 'Publish a low rendition first and add the rest later.'], ['Own CDN', 'Very large, predictable traffic.', 'Smaller scale or global reach needed quickly.', 'Commercial CDNs, possibly several.']],
    revision: ['Separate upload and processing from playback.', 'Multipart, resumable uploads straight to object storage.', 'Transcode to a bitrate ladder with short segments.', 'HLS or DASH playlists; the player adapts bitrate.', 'Segments are immutable and cached long by the CDN.', 'Egress bandwidth is the main capacity number.'],
    docs: [doc('RFC 8216 · HTTP Live Streaming', 'https://datatracker.ietf.org/doc/html/rfc8216'), doc('Amazon S3 · Uploading objects using multipart upload', 'https://docs.aws.amazon.com/AmazonS3/latest/userguide/mpuoverview.html')]
  },
  'hld-id-generator': {
    title: 'Distributed unique ID generator',
    diagram: diagram(
      ['Application service', 'ID library', 'Worker ID registry', 'System clock', 'Database'],
      [
        'Application service → ID library · asks for the next ID in process',
        'ID library → Worker ID registry · leases a unique worker number at startup',
        'ID library → System clock · reads milliseconds and detects backward jumps',
        'Application service → Database · stores rows keyed by the generated ID',
        'Worker ID registry → Database · keeps leases durable'
      ]),
    why: 'An ID generator question checks whether you can produce unique, roughly time-ordered IDs at high rate without a central bottleneck, and whether you know the failure that breaks most designs: the clock moving backwards.',
    requirements: [
      'Generate IDs that are unique across all services and data centres, fit in 64 bits so they work as database keys, and sort roughly by creation time. Clarify the rate (here 100,000 IDs per second overall), whether IDs may reveal creation time, whether they must be strictly increasing or only roughly ordered, and whether a 128-bit value is acceptable.',
      'Generation must not need a network call on the hot path, so a single sequence in one database is ruled out at this rate. IDs must stay unique even when a machine restarts or its clock is adjusted.'
    ],
    estimate: [
      '100,000 IDs per second across, say, 200 instances is 500 per second each, or less than one per millisecond. A layout with 12 sequence bits allows 4,096 IDs per millisecond per worker, about 4 million per second, which leaves large headroom.',
      'With 41 bits of milliseconds since a custom epoch, the timestamp lasts about 69 years (2 to the 41 milliseconds). With 10 worker bits there can be 1,024 concurrent workers. Storage cost per ID is 8 bytes, half of a UUID.'
    ],
    contract: [
      'In-process API: long nextId(). The library is initialised with a worker id and an epoch. A Snowflake-style layout packs a sign bit of zero, 41 bits of milliseconds since the epoch, 10 bits of worker id and 12 bits of sequence within the millisecond.',
      'The worker registry stores Lease(worker_id, owner, expires_at). An instance acquires a free worker id at startup with a conditional insert and renews the lease periodically. If renewal fails, the instance stops generating IDs rather than risk a duplicate.'
    ],
    components: [
      'Each application instance embeds the ID library, so generation is a local computation with no network hop. A small registry, backed by a database or a coordination service, hands out worker ids. The clock is the local system clock synchronised with NTP.',
      'Alternatives belong in the discussion. A database sequence or ticket server is simple but central; handing out blocks of 1,000 numbers per request reduces load. UUIDv7 (RFC 9562) gives 128-bit, time-ordered IDs with a 48-bit millisecond timestamp and random bits, requiring no worker coordination; note that Java 21\u2019s UUID.randomUUID() produces version 4, so v7 needs a library or your own code.'
    ],
    invariant: [
      'Uniqueness comes from the combination: within one worker, each millisecond has its own sequence; across workers, worker ids differ. Two IDs collide only if the same worker produces the same millisecond and sequence twice. That can happen in two ways: two processes share a worker id, or the clock goes backwards.',
      'The registry with leases prevents shared worker ids. For the clock, the generator remembers the last timestamp; if the current time is lower, it waits until the clock catches up for small jumps, or refuses and alerts for large ones. If the sequence overflows within one millisecond, it waits for the next millisecond.',
      'Ordering is only rough across machines, because clocks differ by milliseconds. If the product needs a strict global order, that is a different requirement that needs a single sequencer or a consensus log.'
    ],
    failure: [
      'An NTP correction that steps the clock back by two seconds would cause duplicates without the backward check. A container clone that copies the worker id would cause duplicates without leases. A registry outage blocks new instances from starting, but running instances keep generating while their leases are valid.',
      'Monitor clock offset, backward-jump events, sequence overflow waits and lease renewal failures. The next steps are more worker bits if the fleet grows beyond 1,024, or moving to UUIDv7 if 128 bits are acceptable and coordination becomes a burden.'
    ],
    steps: ['Instance → leases worker id 17 from the registry', 'Library → reads time and compares it with the last timestamp', 'Library → increments the sequence or waits for the next millisecond', 'Library → packs timestamp, worker and sequence into one long'],
    questions: [
      ['Why not use one database auto-increment column?', 'It is a central bottleneck and a single point of failure at this rate.', 'Every ID would need a network call to one database. Block allocation reduces calls but keeps the dependency and loses time ordering across blocks.', 'Do not put a network call on every ID.',
        ['When is a ticket server fine?', 'Low rates or a single region.'], ['What does block allocation lose?', 'Ordering between instances.']],
      ['What does a Snowflake-style ID contain?', 'A timestamp in milliseconds, a worker id and a sequence number.', 'With 41, 10 and 12 bits plus a zero sign bit, it fits in a signed 64-bit long that stays positive. Sorting by ID roughly sorts by creation time.', 'Do not put random bits first if you need time ordering.',
        ['Why keep the sign bit zero?', 'So IDs are positive in languages with signed longs.'], ['What is the custom epoch for?', 'It makes the 41 bits last longer from a recent start date.']],
      ['How many IDs per millisecond can one worker produce?', '4,096 with 12 sequence bits.', 'If a worker needs more in one millisecond, it waits for the next one. At 500 per second per instance that never happens in practice.', 'Do not let the sequence wrap within the same millisecond.',
        ['What happens at overflow?', 'Spin or sleep until the clock moves.'], ['How long do 41 bits of milliseconds last?', 'About 69 years.']],
      ['How do workers get unique ids?', 'They lease them from a registry with a conditional insert and renew the lease.', 'A worker that cannot renew stops generating, so two live processes never share an id. Hard-coding ids in configuration breaks when containers are cloned or autoscaled.', 'Do not derive worker id from a hash of the hostname without checking collisions.',
        ['What if the registry is down?', 'Existing leases keep working until expiry; new instances wait.'], ['How long should a lease be?', 'Long enough to ride out short outages, with renewal well before expiry.']],
      ['What happens when the clock goes backwards?', 'The generator detects a timestamp lower than the last one and waits or refuses.', 'For small jumps, waiting until the clock passes the last timestamp keeps uniqueness. For large jumps, refusing and alerting is safer than sleeping for minutes.', 'Do not ignore backward time and keep generating.',
        ['Why do clocks go backwards?', 'NTP corrections, virtual machine migration or manual changes.'], ['Can you avoid it entirely?', 'Configure NTP to slew rather than step, but still keep the check.']],
      ['Are these IDs strictly ordered across machines?', 'No, only roughly, because clocks differ slightly.', 'Two IDs created a few milliseconds apart on different machines may sort in the wrong order. If the product needs strict order, use a single sequencer or a log.', 'Do not promise global ordering from local clocks.',
        ['When does rough order suffice?', 'Index locality and approximate timelines.'], ['What gives a strict order?', 'A single partition log or a consensus-based sequencer.']],
      ['When would you choose UUIDv7 instead?', 'When 128 bits are acceptable and you want no worker coordination.', 'UUIDv7 has a 48-bit millisecond timestamp and random bits, so it is time-ordered and collision-resistant without a registry. It is twice the size of a long, which matters for indexes.', 'Do not use random UUIDv4 as a clustered primary key if insert locality matters.',
        ['Does Java 21 generate UUIDv7?', 'No, randomUUID is version 4; use a library.'], ['Which RFC defines v7?', 'RFC 9562.']],
      ['The fleet grows to 3,000 instances. What breaks?', 'Ten worker bits allow only 1,024 workers.', 'Change the layout before running out, for example by moving bits from the sequence to the worker field, or assign ids per data centre and instance. Changing layout must keep new IDs larger than old ones.', 'Do not reuse worker ids that are still live.',
        ['How do you keep ordering when changing layout?', 'Keep the timestamp in the high bits.'], ['Is 12 sequence bits still needed?', 'Usually not at 500 IDs per second per instance.']],
      ['Security asks why IDs reveal creation time and volume.', 'Timestamps and sequences leak information to anyone who sees IDs.', 'If that matters, expose a separate opaque public ID or encrypt the ID for external use while keeping the ordered one internally.', 'Do not expose internal IDs in URLs if counts are sensitive.',
        ['What does an attacker learn?', 'Creation times and rough generation rates.'], ['Which approach is simplest?', 'A random public ID column.']],
      ['Two rows end up with the same ID in production. How do you investigate?', 'Decode both IDs into timestamp, worker and sequence.', 'If the worker ids match and the timestamps match, check for a cloned process or missing lease; if timestamps went backwards, check clock events. The decoded fields point straight at the cause.', 'Do not just add a retry on unique-key violations.',
        ['What log helps most?', 'Lease acquisitions and clock backward-jump events.'], ['What guardrail catches it early?', 'A unique index on the ID column.']]
    ],
    mistakes: ['Putting a network call on every ID.', 'Hard-coding worker ids in config that gets cloned.', 'Ignoring backward clock jumps.'],
    failures: ['Duplicate IDs after an NTP step backwards.', 'Two containers started from one image share a worker id.', 'Sequence overflow handled by wrapping within the same millisecond.'],
    tradeoffs: [['Snowflake-style 64-bit', 'Compact keys and time ordering at high rate.', 'Worker coordination is unwelcome.', 'UUIDv7 with 128 bits.'], ['Database ticket server', 'Low rate and simple operations.', 'High rate or multi-region writes.', 'In-process generation with leased worker ids.'], ['Wait on backward clock', 'Small corrections are expected.', 'Large jumps would stall requests.', 'Refuse, alert and fail over.']],
    revision: ['Layout: sign 0, 41-bit ms, 10-bit worker, 12-bit sequence.', '4,096 IDs per ms per worker; about 69 years of timestamps.', 'Lease worker ids; stop if the lease is lost.', 'Detect backward time and wait or refuse.', 'Ordering is only rough across machines.', 'UUIDv7 (RFC 9562) trades size for no coordination.'],
    docs: [doc('RFC 9562 · Universally Unique IDentifiers (UUIDs), including UUIDv7', 'https://datatracker.ietf.org/doc/html/rfc9562'), doc('java.util.UUID (Java SE 21)', 'https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/UUID.html')]
  },
  'hld-web-crawler': {
    title: 'Web crawler',
    diagram: diagram(
      ['Seed list', 'URL frontier', 'Fetcher workers', 'Robots cache', 'Content store', 'Parser and deduper'],
      [
        'Seed list → URL frontier · inserts starting URLs',
        'URL frontier → Fetcher workers · hands out URLs per host, respecting politeness',
        'Fetcher workers → Robots cache · check robots.txt rules before fetching',
        'Fetcher workers → Content store · save fetched pages',
        'Parser and deduper → URL frontier · add new, unseen links',
        'Content store → Parser and deduper · supplies pages to parse'
      ]),
    why: 'A crawler question checks politeness, de-duplication and scheduling at a scale where the web itself is the hostile, unreliable dependency. The interviewer wants a frontier design that is fair to hosts, robust to traps and restartable.',
    requirements: [
      'Crawl a large set of web pages starting from seeds, store their content for indexing, and keep them reasonably fresh. Clarify the target (here 1 billion pages per month), whether only HTML is needed, how often pages should be revisited, and whether JavaScript rendering is in scope. For this design: HTML only, no rendering, and revisits prioritised by how often pages change.',
      'The crawler must obey robots.txt, limit the request rate per host, avoid crawler traps and duplicates, and resume after crashes without starting over.'
    ],
    estimate: [
      '1 billion pages per month is about 385 pages per second on average; plan for about 1,000 per second at peak. At 100 KB per page that is 100 TB per month of raw HTML, less after compression.',
      'If each fetch takes about one second including DNS and slow servers, 1,000 pages per second needs about 1,000 concurrent fetches, which is a few machines with asynchronous I/O. The URL seen-set holds billions of entries, so it needs a compact structure or a sharded store.'
    ],
    contract: [
      'Internal APIs: enqueue(url, priority), next(workerId) returning a URL whose host may be fetched now, and report(url, status, contentHash, links). Stored records: Page(url, fetched_at, status, content_hash, storage_path) and Host(name, next_allowed_at, crawl_delay, robots_rules, robots_fetched_at).',
      'URLs are normalised before any check: lowercase scheme and host, remove default ports and fragments, resolve relative links, and apply consistent rules for trailing slashes and tracking parameters. Without normalisation the seen-set fails and the same page is fetched many times.'
    ],
    components: [
      'The frontier has two layers. Front queues hold URLs by priority. Back queues are per host, and each host has a next-allowed time, so a worker only takes a URL from a host whose delay has passed. This keeps the crawler polite even when one site contributes millions of links.',
      'Fetchers resolve DNS through a local cache, check the host\u2019s robots rules (RFC 9309), fetch with timeouts and size limits, and store the page. Parsers extract links, normalise them, drop those already seen, and enqueue the rest. A content hash detects pages that are identical under different URLs.'
    ],
    invariant: [
      'Politeness: no host receives more than its allowed rate, which is enforced by the per-host back queue and its next-allowed time, not by hoping workers spread out. Robots rules are cached per host with an expiry, and a fetch that is disallowed never happens.',
      'Each URL is fetched at most once per crawl cycle. A seen-set keyed by normalised URL is checked before enqueueing; a Bloom filter can screen most duplicates in memory, with false positives meaning a few pages are skipped, never fetched twice. Frontier state is persisted so a crash resumes from the last checkpoint.',
      'Traps such as infinite calendars or session ids in URLs are bounded by per-host page budgets, maximum URL length and depth limits.'
    ],
    failure: [
      'Slow or hanging servers tie up fetchers, so every fetch has connect and read timeouts and a maximum body size. A host that returns many errors gets a growing back-off. DNS failures are cached briefly so one broken domain does not consume workers.',
      'Monitor pages per second, error rates by host, frontier size and the share of duplicates. Scale by sharding the frontier and seen-set by host hash, so all URLs of one host land on one shard and politeness stays local. Freshness is improved by revisiting pages that changed often more frequently.'
    ],
    steps: ['Frontier → hands a URL from a host whose delay has passed', 'Fetcher → checks cached robots rules and fetches with timeouts', 'Parser → extracts and normalises links', 'Deduper → drops seen URLs and enqueues new ones with priority'],
    questions: [
      ['What is the URL frontier?', 'The queue of URLs to crawl, organised by priority and by host.', 'It decides both what is important and what is allowed now. Per-host back queues with a next-allowed time enforce politeness.', 'Do not use one global FIFO queue.',
        ['Why per-host queues?', 'So one site with many links cannot be hammered.'], ['Where is priority applied?', 'In the front queues before URLs move to host queues.']],
      ['How do you respect robots.txt?', 'Fetch it per host, cache the rules with an expiry, and check every URL before fetching.', 'RFC 9309 standardises the format and how crawlers should treat errors. A crawl delay, if the site specifies one and you honour it, sets the host\u2019s minimum interval.', 'Do not fetch the page first and check robots afterwards.',
        ['How often do you refresh robots rules?', 'On an expiry, commonly about a day.'], ['What if robots.txt is unreachable?', 'Follow RFC 9309: a server error means treat the site as fully disallowed for a while.']],
      ['Why normalise URLs?', 'So the same page under slightly different URLs is recognised as one.', 'Lowercasing the host, removing fragments and default ports, and resolving relative paths make the seen-set effective. Tracking parameters need site-specific rules.', 'Do not compare raw URL strings.',
        ['Does a fragment change the page?', 'Not for the server; drop it.'], ['What about case in paths?', 'Paths can be case-sensitive, so keep them.']],
      ['How fast must the crawler run for 1 billion pages a month?', 'About 385 pages per second on average, planned for around 1,000 at peak.', 'With roughly one second per fetch, that is about 1,000 concurrent requests. Asynchronous I/O lets a few machines handle it.', 'Do not size by CPU when the work is waiting on the network.',
        ['What is the storage per month?', 'About 100 TB of raw HTML at 100 KB per page.'], ['What dominates fetch time?', 'Slow servers and DNS.']],
      ['How do you de-duplicate billions of URLs?', 'A sharded seen-set, often screened by a Bloom filter.', 'A Bloom filter answers "definitely new" or "maybe seen" in little memory. False positives skip a few new pages, which is acceptable, and it never causes a duplicate fetch.', 'Do not keep billions of strings in one process.',
        ['What is the cost of a false positive?', 'An unseen page is skipped.'], ['How do you shard it?', 'By host hash, matching the frontier.']],
      ['How do you detect identical content under different URLs?', 'Hash the content and compare with stored hashes.', 'Exact duplicates share a hash. Near-duplicates, such as pages that differ only in an ad, need similarity hashing like SimHash.', 'Do not store and index the same content many times.',
        ['Where do duplicates come from?', 'Mirrors, session parameters and print versions.'], ['What happens to a duplicate?', 'Record the URL as an alias and skip indexing.']],
      ['How do you avoid crawler traps?', 'Per-host page budgets, depth limits and maximum URL length.', 'Infinite calendars and generated links create endless unique URLs. Budgets cap the damage, and patterns of repeating path segments can be filtered.', 'Do not trust that every unique URL is a new page.',
        ['How do you spot a trap?', 'A host producing far more URLs than pages with distinct content.'], ['Does robots.txt solve it?', 'Only if the site disallows those paths.']],
      ['A site complains your crawler is overloading it.', 'Lower that host\u2019s rate and check that per-host politeness actually holds across all workers.', 'If several shards fetch the same host, politeness is broken; route each host to one shard. Honour crawl delay and back off on errors and slow responses.', 'Do not ignore the complaint because robots.txt allowed it.',
        ['What metric would have caught it?', 'Requests per host per minute.'], ['How do you give site owners control?', 'A contact address in the user agent and support for crawl delay.']],
      ['The crawler crashes. How do you avoid starting over?', 'Persist frontier and seen-set state and checkpoint progress.', 'Workers acknowledge URLs only after storing the result, so a crash re-fetches a few in-flight URLs at most. Replaying from a checkpoint restores the queues.', 'Do not keep the frontier only in memory.',
        ['What is lost on crash?', 'In-flight fetches, which are retried.'], ['Is a re-fetch harmful?', 'No, storage writes are keyed by URL and idempotent.']],
      ['How do you keep pages fresh?', 'Revisit pages based on how often they changed before.', 'Track content hash changes per page and schedule frequently changing pages more often. News front pages may need minutes, static pages weeks.', 'Do not recrawl everything on the same schedule.',
        ['How do you lower the cost of a revisit?', 'Conditional requests with ETag or Last-Modified.'], ['What signals priority besides change rate?', 'Page importance, such as link-based rank.']]
    ],
    mistakes: ['A single global queue that floods popular hosts.', 'Comparing raw URLs without normalisation.', 'Fetches without timeouts or size limits.'],
    failures: ['A crawler trap that fills the frontier with endless calendar pages.', 'Two shards fetching the same host and breaking politeness.', 'A crash that loses an in-memory frontier of millions of URLs.'],
    tradeoffs: [['Bloom filter seen-set', 'Billions of URLs and tight memory.', 'Every page must be crawled; no skips allowed.', 'Exact sharded key-value store.'], ['Shard by host', 'Politeness and robots caching stay local.', 'One giant host dominates a shard.', 'Split very large hosts by path with a shared rate limiter.'], ['HTML only', 'Most content is server-rendered.', 'Key sites render content only with JavaScript.', 'A separate rendering pool for selected hosts.']],
    revision: ['Frontier = priority front queues plus per-host back queues.', 'Robots rules (RFC 9309) cached per host; check before fetching.', 'Normalise URLs before de-duplication.', 'Bloom filter plus sharded seen-set; content hashes for duplicates.', 'Timeouts, size limits and budgets against traps.', 'Shard by host to keep politeness local.'],
    docs: [doc('RFC 9309 · Robots Exclusion Protocol', 'https://datatracker.ietf.org/doc/html/rfc9309'), doc('Google Search Central · How Google interprets robots.txt', 'https://developers.google.com/search/docs/crawling-indexing/robots/robots_txt')]
  }
};
