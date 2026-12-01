// Kafka & Messaging pages (P1, new Index subject approved by Deepak). Each page has a deterministic Java 21 model.
import { makePage, section, source } from './topic-pages-format-v2.js';
import { kafkaCode } from './topic-pages-kafka-code.js';

const kdoc = (title, anchor) => source('Apache Kafka documentation · ' + title, 'https://kafka.apache.org/documentation/' + (anchor ? '#' + anchor : ''));
const sk = (title, path) => source('Spring for Apache Kafka reference · ' + title, 'https://docs.spring.io/spring-kafka/reference/' + path);

export const topicPagesKafka = {
  'kafka-core': makePage('kafka-core', {
    title: 'Topics, partitions and consumer groups',
    why: 'Kafka appears in most backend interviews for event-driven systems. Before delivery guarantees or Spring details, you must explain the core model precisely: a topic is a set of partitioned, replicated, append-only logs; keys choose partitions; offsets track progress; consumer groups share partitions; rebalances move them. Most production Kafka bugs trace back to misunderstanding one of these.',
    visual: 'A topic is a set of numbered conveyor belts (partitions). Producers drop parcels on a belt chosen by the parcel\'s label (key). Each belt keeps parcels in order and never removes them until the retention period ends. A team of workers (consumer group) splits the belts so each belt has exactly one worker, and each worker writes down the last parcel number it finished (committed offset).',
    sections: [
      section('kafka-core-log', 'Partitions, offsets and retention',
        'A topic is split into partitions. Each partition is an ordered, append-only log stored on brokers; every record gets a sequential offset within its partition. Order is guaranteed only inside one partition, never across partitions. The producer\'s default partitioner hashes the record key (murmur2) to pick a partition, so all records with the same key, for example booking-7, land in the same partition and stay in order, as the example prints.',
        'Records are not deleted when consumed. They stay until retention removes them (retention.ms or retention.bytes) or, for compacted topics (cleanup.policy=compact), until a newer record with the same key replaces them. That is why Kafka supports replay: a new consumer group or a reset offset reads history again. Compacted topics act like a changelog of the latest value per key.',
        'Each partition has one leader broker and follower replicas (replication.factor, typically 3). Producers and consumers talk to the leader; followers that keep up form the in-sync replica set (ISR). Kafka 4.x runs without ZooKeeper: metadata is managed by KRaft controllers, so cluster metadata and leader election are handled inside Kafka itself.'),
      section('kafka-core-groups', 'Consumer groups and rebalancing',
        'Consumers with the same group.id form a consumer group. Kafka assigns each partition to exactly one member of the group, so the group processes the topic in parallel while each partition is still processed in order. Different groups are independent: an email service and an analytics service each read every record at their own pace.',
        'The maximum useful parallelism of a group is the partition count. With 3 partitions and 4 members, one member is idle, as the example shows after the rebalance. Choose partition counts for future throughput, because increasing them later changes which partition a key maps to and breaks per-key ordering for in-flight data.',
        'A rebalance reassigns partitions when members join, leave, crash (missed heartbeats, session.timeout.ms) or take too long between polls (max.poll.interval.ms). Cooperative rebalancing and static membership (group.instance.id) reduce stop-the-world pauses, and the newer consumer group protocol from KIP-848, generally available in Kafka 4.0, moves assignment to the broker to make rebalances incremental. Long processing inside poll loops is the classic cause of rebalance storms.'),
      section('kafka-core-offsets', 'Committing offsets and choosing Kafka',
        'The committed offset is the next offset the group will read in each partition, stored in the internal __consumer_offsets topic. Commit after processing for at-least-once delivery (a crash replays some records), or before processing for at-most-once (a crash loses them). Exactly-once needs transactions, covered on the delivery page. Consumer lag, the latest offset minus the committed offset, is the key health metric.',
        'auto.offset.reset decides where a group with no committed offset starts: earliest replays history, latest reads only new records. Getting this wrong in a new deployment either floods downstream systems with old events or silently skips data.',
        'Kafka fits high-throughput event streams, replay, multiple independent consumers and event sourcing or CDC pipelines. A classic broker such as RabbitMQ fits per-message routing, priorities and work queues where messages are deleted after acknowledgement. Kafka\'s share groups (KIP-932) add queue-style consumption, but the core model above is still what interviewers expect you to explain.')
    ],
    steps: ['Producer hashes the key to choose a partition', 'Leader appends the record at the next offset; followers replicate', 'Group coordinator assigns each partition to one group member', 'Consumer polls, processes, then commits the next offset', 'Member joins or dies → rebalance moves partitions'],
    code: kafkaCode['kafka-core'],
    mistakes: [
      'Expecting global ordering across partitions.',
      'Running more consumers than partitions and expecting more throughput.',
      'Doing slow work inside the poll loop so max.poll.interval.ms is exceeded.',
      'Increasing partition count on a keyed topic without considering ordering.',
      'Leaving auto.offset.reset at a default nobody chose deliberately.'
    ],
    failures: [
      'A consumer called a slow payment API inside the poll loop; processing exceeded max.poll.interval.ms, the member was kicked out, and the group rebalanced every few minutes while lag grew.',
      'Partitions were increased from 6 to 12 on an orders topic; new events for existing orders went to different partitions and were processed before older events still waiting in the old partitions.',
      'A new consumer group deployed with auto.offset.reset=earliest replayed 7 days of events and sent thousands of duplicate notifications.'
    ],
    tradeoffs: [
      ['More partitions', 'Higher consumer parallelism and throughput.', 'Small topics; very many partitions add metadata and rebalance cost.', 'Fewer partitions with faster consumers.'],
      ['Compacted topic', 'Latest state per key, changelogs, rebuilding caches.', 'Audit logs that need every event.', 'Time-based retention.'],
      ['Kafka', 'Event streams, replay, many independent consumers.', 'Simple task queues with per-message routing and priorities.', 'RabbitMQ or a cloud queue.']
    ],
    questions: [
      ['What is a Kafka partition and why does it matter?', 'An ordered, append-only log that is the unit of ordering, parallelism and replication.', 'Records get sequential offsets inside one partition, and ordering holds only there. Consumer groups parallelise by partition. Replication and leadership are also per partition.', 'Do not claim Kafka orders a whole topic.',
        ['How is the partition chosen?', 'By hashing the key, or spreading keyless records with the sticky partitioner.'],
        ['What is an offset?', 'The sequential position of a record within its partition.']],
      ['What is a consumer group?', 'Consumers sharing a group.id that split a topic\'s partitions so each partition has one owner.', 'The group processes in parallel while keeping per-partition order. Separate groups each read all records independently. The committed offsets belong to the group.', 'Do not say each consumer in a group gets every message.',
        ['What limits group parallelism?', 'The number of partitions.'],
        ['Where are group offsets stored?', 'In the internal __consumer_offsets topic.']],
      ['How does Kafka keep events for one entity in order?', 'Use the entity id as the key so all its events go to one partition.', 'The partitioner maps equal keys to the same partition, and a single consumer processes it in order. Retries and parallel processing inside the consumer can still break order. Changing the partition count remaps keys.', 'Do not rely on timestamps to reorder later.',
        ['What breaks per-key order on the producer side?', 'Retries with several in-flight requests and idempotence off.'],
        ['What breaks it on the consumer side?', 'Processing records of one partition in parallel threads.']],
      ['What triggers a rebalance and how do you reduce its impact?', 'Members joining, leaving, crashing or exceeding max.poll.interval.ms.', 'During an eager rebalance, consumption pauses. Cooperative rebalancing, static membership and the KIP-848 protocol make it incremental. Keeping poll loops fast avoids accidental rebalances.', 'Do not raise timeouts blindly to hide slow processing.',
        ['What is static membership?', 'A stable group.instance.id so restarts within the session timeout do not trigger rebalances.'],
        ['What does max.poll.records control?', 'How many records one poll returns, which bounds work per loop.']],
      ['Explain at-most-once versus at-least-once consumption.', 'Commit before processing for at-most-once; commit after processing for at-least-once.', 'At-least-once replays records after a crash, so consumers must be idempotent. At-most-once can lose records. Most systems choose at-least-once with idempotent handlers.', 'Do not claim enable.auto.commit gives exactly-once.',
        ['When does auto-commit commit?', 'Periodically during poll, for offsets returned by earlier polls.'],
        ['What is consumer lag?', 'Latest offset minus committed offset per partition.']],
      ['What do replication factor, ISR and leader mean?', 'Each partition has a leader and followers; in-sync followers form the ISR.', 'Producers write to the leader, and followers replicate. With acks=all, a write is acknowledged once the ISR has it, subject to min.insync.replicas. If the leader fails, an ISR member becomes leader.', 'Do not say followers serve writes.',
        ['What is unclean leader election?', 'Electing an out-of-sync replica, which can lose data; it is off by default.'],
        ['What manages metadata in Kafka 4?', 'KRaft controllers, since ZooKeeper support was removed.']],
      ['When would you choose Kafka over RabbitMQ?', 'For high-throughput streams with replay and many independent consumers.', 'Kafka keeps records for a retention period and lets each group read at its own offset. RabbitMQ shines at routing, priorities and work queues where messages are removed on ack. The access pattern decides.', 'Do not pick Kafka just because it is popular.',
        ['What is log compaction?', 'Keeping only the latest record per key.'],
        ['Can Kafka act as a work queue?', 'Share groups (KIP-932) add queue-style consumption, but classic groups are partition-based.']],
      ['Scenario: lag keeps growing and the group rebalances every few minutes. Diagnose it.', 'Processing exceeds max.poll.interval.ms, so members are kicked out and the group rebalances.', 'I would check consumer logs for poll interval warnings and measure processing time per batch. Fixes are smaller max.poll.records, faster or async-offloaded work with careful commits, and more partitions plus consumers if throughput is the limit. Static membership reduces restarts causing rebalances.', 'Do not just set max.poll.interval.ms to an hour.',
        ['Which metric confirms it?', 'Rebalance rate and time between polls in consumer metrics.'],
        ['How do you offload work safely?', 'Pause partitions, process, then commit in order before resuming.']],
      ['Scenario: after adding partitions, some orders were processed out of order. Why?', 'Key-to-partition mapping changed, so new events for old keys went to new partitions.', 'Older events still waited in the old partition while newer ones were consumed elsewhere. Avoid this by sizing partitions upfront, or migrate to a new topic and drain the old one first. Consumers can also reject events older than the stored version.', 'Do not add partitions to keyed topics casually.',
        ['How do you size partitions?', 'From target throughput divided by per-consumer throughput, with headroom.'],
        ['How does a version check help?', 'The consumer ignores an event whose version is older than the stored state.']],
      ['Scenario: a new service floods users with old notifications on first deploy. What happened?', 'A new group with auto.offset.reset=earliest replayed the whole retention window.', 'A group with no committed offset starts at earliest or latest depending on config. For a new notification consumer, latest or an explicit offset by timestamp is usually right. I would also make notifications idempotent and time-bounded.', 'Do not delete the topic to fix it.',
        ['How do you start from a point in time?', 'Use kafka-consumer-groups --reset-offsets --to-datetime, or seek with offsetsForTimes.'],
        ['What guard prevents stale notifications?', 'Skip events older than a cutoff based on their timestamp.']]
    ],
    revision: [
      'Topic = partitions = ordered append-only logs; offsets per partition.',
      'Key → partition; order only within a partition.',
      'Group: one owner per partition; parallelism ≤ partitions.',
      'Commit after processing = at-least-once; idempotent consumers.',
      'Rebalances: keep poll loops fast; cooperative/static/KIP-848.',
      'Retention and compaction enable replay; KRaft replaces ZooKeeper.'
    ],
    docs: [kdoc('Introduction', 'introduction'), kdoc('Design', 'design'), kdoc('Consumer configs', 'consumerconfigs')]
  }),

  'kafka-delivery': makePage('kafka-delivery', {
    title: 'Delivery guarantees and idempotent producers',
    why: 'Interviewers ask "how do you avoid losing or duplicating messages?" because the honest answer has layers: producer acks and retries, idempotent producers, replication settings, consumer commits, transactions, and idempotent side effects. A 5-year engineer should know what exactly-once means in Kafka and, more importantly, where it stops.',
    visual: 'Sending a registered letter. acks=all is waiting until the post office and its two backup offices all stamp the receipt. The idempotent producer numbers every letter, so if you resend because the receipt got lost, the post office sees the same number and throws away the copy. Transactions are sealing several letters in one envelope that either all arrive or none do.',
    sections: [
      section('kafka-delivery-producer', 'Producer durability settings',
        'acks controls when the leader acknowledges a write: acks=0 does not wait (fast, may lose data), acks=1 waits for the leader only (lost if the leader dies before followers copy it), acks=all waits for every in-sync replica. Since Kafka 3.0 the producer defaults are acks=all and enable.idempotence=true. Pair acks=all with topic replication.factor=3 and min.insync.replicas=2, so a write needs at least two copies and the cluster survives one broker failure without data loss.',
        'If the ISR shrinks below min.insync.replicas, acks=all writes fail with NotEnoughReplicas instead of silently accepting a single copy, as the example prints. That is the correct trade: availability for writes drops so durability holds. Producers retry such errors automatically within delivery.timeout.ms.',
        'Retries plus several in-flight requests used to reorder or duplicate records. With idempotence enabled, the broker tracks a producer id and per-partition sequence numbers; a retried batch with an already-seen sequence is dropped, and ordering is preserved with up to 5 in-flight requests. The example shows the duplicate written without idempotence and ignored with it.'),
      section('kafka-delivery-eos', 'Transactions and exactly-once processing',
        'Idempotence removes duplicates from producer retries within one producer session. Transactions go further: a transactional producer (transactional.id) can write to several partitions and commit consumer offsets atomically with sendOffsetsToTransaction. Consumers with isolation.level=read_committed see only committed transactional records.',
        'Together these give exactly-once semantics for read-process-write pipelines inside Kafka: consume from topic A, produce to topic B, commit A\'s offsets, all in one transaction. Kafka Streams enables this with processing.guarantee=exactly_once_v2. A zombie instance with the same transactional.id is fenced by an epoch so it cannot commit.',
        'Exactly-once stops at Kafka\'s boundary. Sending an email, charging a card or writing to PostgreSQL from a consumer is not covered by Kafka transactions. For external side effects you still need idempotency: dedupe tables keyed by event id, idempotency keys at the payment provider, or upserts keyed by business id.'),
      section('kafka-delivery-endtoend', 'End-to-end reasoning',
        'Think about loss and duplication at each hop. Producer to broker: acks=all, idempotence, sensible delivery.timeout.ms, and handling the send callback failure instead of fire-and-forget. Broker storage: replication.factor=3, min.insync.replicas=2, unclean.leader.election.enable=false. Broker to consumer: commit after processing, and idempotent handlers.',
        'The application side is where most loss happens: calling send() without checking the result, catching and logging exceptions in the listener and committing anyway, or publishing after a database commit that could crash in between (see the outbox page). Treat a failed send as a failed business operation.',
        'In interviews, say "at-least-once delivery with idempotent processing" for most systems, and reserve "exactly-once" for Kafka-to-Kafka pipelines with transactions. That shows you know the guarantee and its limits.')
    ],
    steps: ['Producer assigns producer id + sequence number to each batch', 'Leader appends and waits for the in-sync replicas (acks=all)', 'Ack lost → producer retries; broker drops the duplicate sequence', 'Transactional pipeline commits output records + input offsets atomically', 'External side effects stay idempotent by event id'],
    code: kafkaCode['kafka-delivery'],
    mistakes: [
      'Using acks=1 or acks=0 for business events.',
      'Setting min.insync.replicas=1 with replication.factor=3.',
      'Calling send() without handling the returned future or callback.',
      'Claiming exactly-once covers emails or database writes from a consumer.',
      'Disabling idempotence to "improve throughput".'
    ],
    failures: [
      'A leader broker crashed seconds after acknowledging writes with acks=1; followers had not copied them, and 2,000 payment events were lost.',
      'A service fired send() and ignored failures during a broker outage; the API returned success to users whose events were never written.',
      'A team relied on Kafka transactions for "exactly-once emails"; a consumer crash after sending but before committing produced duplicate emails anyway.'
    ],
    tradeoffs: [
      ['acks=all + min.insync.replicas=2', 'Business events that must not be lost.', 'Metrics or logs where small loss is acceptable for lower latency.', 'acks=1.'],
      ['Kafka transactions', 'Kafka-to-Kafka read-process-write pipelines.', 'Side effects outside Kafka.', 'Idempotent consumers with dedupe keys.'],
      ['read_committed consumers', 'Topics written by transactional producers.', 'Non-transactional topics where it adds nothing.', 'Default read_uncommitted.']
    ],
    questions: [
      ['What do acks=0, 1 and all mean?', 'No wait, leader only, or all in-sync replicas before acknowledging.', 'acks=all with min.insync.replicas=2 and replication factor 3 survives one broker failure without loss. acks=1 can lose acknowledged writes if the leader dies. acks=0 is fire-and-forget.', 'Do not use acks=1 for payments.',
        ['What is the producer default today?', 'acks=all, since Kafka 3.0.'],
        ['What error appears when ISR is too small?', 'NotEnoughReplicas, and the write is not acknowledged.']],
      ['What does an idempotent producer guarantee?', 'Retries do not create duplicates or reorder records within a partition for that producer session.', 'The broker tracks producer id and sequence numbers and drops repeated batches. It allows up to 5 in-flight requests while preserving order. It is on by default since Kafka 3.0.', 'Do not say it prevents application-level duplicates.',
        ['Does it survive a producer restart?', 'Not without a transactional.id; a new session gets a new producer id.'],
        ['What does max.in.flight.requests.per.connection need to be?', 'At most 5 with idempotence enabled.']],
      ['What is min.insync.replicas?', 'The minimum number of in-sync replicas required for an acks=all write to succeed.', 'With replication factor 3 and min.insync.replicas 2, one broker can fail without losing writes or availability. If two fail, writes are rejected rather than stored as a single copy. It trades availability for durability.', 'Do not set it equal to replication factor without understanding the availability cost.',
        ['Where is it configured?', 'At the broker or per topic.'],
        ['Does it affect acks=1 producers?', 'No, only acks=all writes.']],
      ['What does exactly-once mean in Kafka?', 'Atomic read-process-write within Kafka using transactions and read_committed consumers.', 'A transactional producer writes outputs and commits input offsets in one transaction. Consumers see only committed data. Kafka Streams enables it with exactly_once_v2.', 'Do not claim it covers external systems.',
        ['What is sendOffsetsToTransaction for?', 'Committing consumer offsets inside the producer transaction.'],
        ['What is a zombie producer?', 'An old instance with the same transactional.id, fenced by epoch.']],
      ['How do you make consumer side effects safe?', 'Make them idempotent with a dedupe key, ideally in the same transaction as the side effect.', 'Store processed event ids or use upserts keyed by business id. For payments, pass an idempotency key to the provider. Then at-least-once delivery is harmless.', 'Do not rely on "Kafka never redelivers".',
        ['Where do you store processed ids?', 'In the consumer\'s own database, in the same transaction as the write.'],
        ['How long do you keep them?', 'Longer than the maximum redelivery window, such as retention plus margin.']],
      ['How can messages be lost even with acks=all?', 'Ignored send failures, committing offsets before processing, or unclean leader election.', 'Applications often log send failures and continue. Consumers that commit early lose records on crash. Unclean leader election can elect a stale replica.', 'Do not assume broker settings alone prevent loss.',
        ['How should a send failure be handled?', 'Fail the business operation or retry via an outbox.'],
        ['What is delivery.timeout.ms?', 'The upper bound for a send, including retries, before it is reported failed.']],
      ['What is read_committed isolation?', 'Consumers only see records from committed transactions.', 'Aborted transactional records are skipped, and consumers read up to the last stable offset. It is needed for exactly-once pipelines. It can add a little latency while transactions are open.', 'Do not enable it expecting it to dedupe non-transactional writes.',
        ['What is the last stable offset?', 'The offset below which all transactions are decided.'],
        ['Does it affect non-transactional records?', 'They are visible as usual, subject to the LSO.']],
      ['Scenario: payment events were lost after a broker crash. What do you change?', 'Use acks=all, replication factor 3, min.insync.replicas 2, idempotence, and handle send failures.', 'With acks=1 the leader acknowledged before replicating. I would change producer and topic settings, disable unclean leader election, and make the service fail or retry when send fails. An outbox removes the dual-write gap too.', 'Do not only add more brokers.',
        ['How do you find lost events?', 'Reconcile payments in the database against events consumed downstream.'],
        ['What alert helps?', 'Under-replicated partitions and ISR shrink alerts.']],
      ['Scenario: a consumer sends duplicate emails after restarts. Fix it.', 'Record processed event ids and skip duplicates, since delivery is at-least-once.', 'The consumer crashed after sending and before committing offsets, so records replayed. I would insert the event id into a processed table before sending, or use the email provider\'s idempotency key. Kafka transactions cannot cover the email.', 'Do not switch to at-most-once and lose emails.',
        ['What if the email sends but the insert fails?', 'Use the provider idempotency key so a retry is deduplicated there.'],
        ['How do you test it?', 'Replay the same record twice and assert one email.']],
      ['Scenario: design an exactly-once enrichment pipeline from orders to orders-enriched.', 'Use Kafka Streams with exactly_once_v2, or a transactional consumer-producer loop.', 'The app consumes orders, enriches them, writes to orders-enriched and commits input offsets in one transaction. Downstream consumers use read_committed. Any lookup data must be deterministic or versioned.', 'Do not add external writes inside the loop and call it exactly-once.',
        ['How does Streams fence zombies?', 'Through producer epochs tied to the transactional.id.'],
        ['What if enrichment calls an external API?', 'The call may repeat on retries, so it must be idempotent or cached.']]
    ],
    revision: [
      'acks=all + RF 3 + min.insync.replicas 2 = no loss on one broker failure.',
      'Idempotent producer: producer id + sequence; default since 3.0.',
      'Transactions: outputs + offsets atomic; read_committed consumers.',
      'Exactly-once stops at Kafka; external effects need idempotency.',
      'Handle send failures; commit after processing.',
      'Say: at-least-once + idempotent consumers.'
    ],
    docs: [kdoc('Message delivery semantics', 'semantics'), kdoc('Producer configs', 'producerconfigs'), sk('Transactions', 'kafka/transactions.html')]
  }),

  'kafka-ordering': makePage('kafka-ordering', {
    title: 'Ordering, retries and dead-letter topics',
    why: 'Real consumers fail: downstream services time out, data is malformed, bugs ship. Interviewers probe how you retry without blocking a partition, how you keep per-entity order, where poison messages go, and how you replay them. Getting this wrong either stalls a whole partition or silently drops events.',
    visual: 'A single checkout line at a shop. If one customer\'s card keeps failing, the whole line waits (blocking retry). A good cashier asks that customer to step aside to a side counter (retry topic) and keeps serving the line; if the side counter still cannot help after a few tries, the customer goes to the manager\'s desk (dead-letter topic) for a human to look at.',
    sections: [
      section('kafka-ordering-keys', 'Ordering guarantees and keys',
        'Kafka orders records only within a partition, so per-entity ordering comes from keying by the entity id (booking id, account id). One consumer thread per partition then sees each entity\'s events in order. Anything that processes one partition\'s records concurrently, such as async handoff to a thread pool, must re-establish per-key ordering, for example with per-key queues.',
        'Design consumers to tolerate occasional disorder anyway: include a version or sequence number in events and ignore events older than the stored version, or make transitions commutative. This protects against producer bugs, replays and partition changes.',
        'Not every topic needs strict ordering. Independent events (page views, metrics) can be processed in any order and benefit from parallelism, so decide per topic whether order matters and key accordingly.'),
      section('kafka-ordering-retries', 'Blocking versus non-blocking retries',
        'Transient failures (timeouts, 503s, lock conflicts) deserve retries; permanent failures (invalid payload, validation errors, deserialisation errors) do not. Classify exceptions: Spring Kafka\'s DefaultErrorHandler retries with a BackOff and lets you mark exceptions as not retryable so they go straight to the recoverer.',
        'Blocking retries keep the record at the head of the partition and retry in place. They preserve order but stall every record behind it, as the example shows, so keep them short (a few attempts, seconds). Non-blocking retries publish the failed record to retry topics with increasing delays (Spring Kafka @RetryableTopic) and commit past it, so the main partition keeps flowing.',
        'Non-blocking retries break ordering for the retried key: later events for the same entity may be processed before the retried one. Use them where order does not matter or where consumers check versions. For strictly ordered flows, prefer short blocking retries and then park the entity, or pause the partition until a dependency recovers.'),
      section('kafka-ordering-dlt', 'Dead-letter topics and replay',
        'After the last attempt, publish the record to a dead-letter topic (DLT) with headers describing the original topic, partition, offset, exception class and message. Spring\'s DeadLetterPublishingRecoverer adds these headers automatically and by default targets <topic>.DLT. Never just log and drop.',
        'A DLT needs an owner: alerts on DLT growth, a dashboard to inspect records, and a replay tool that republishes fixed records to the main topic after the bug is fixed. Keep DLT retention long enough for humans to act.',
        'Deserialisation failures are a classic poison pill: the consumer cannot even turn bytes into an object and loops forever. Use ErrorHandlingDeserializer so the failure reaches the error handler, which sends the raw record to the DLT.')
    ],
    steps: ['Listener throws: classify the exception', 'Transient: short blocking retry with backoff, or send to retry topic', 'Retry topics re-deliver after delays (retry-0, retry-1)', 'Exhausted or permanent → dead-letter topic with error headers', 'Fix the bug, then replay DLT records to the main topic'],
    code: kafkaCode['kafka-ordering'],
    mistakes: [
      'Retrying forever in place, stalling the partition.',
      'Retrying permanent errors such as validation failures.',
      'Logging and skipping failed records instead of using a DLT.',
      'Using non-blocking retries for flows that require strict per-key order.',
      'Having a DLT that nobody monitors or replays.'
    ],
    failures: [
      'One malformed record caused infinite deserialisation retries; the partition stopped for 6 hours until someone manually advanced the offset.',
      'A consumer retried a validation error 10 times with exponential backoff, blocking all bookings in that partition for minutes.',
      'Retry topics reordered account events: a "closed" event was applied before a retried "deposit", leaving a negative balance on a closed account.'
    ],
    tradeoffs: [
      ['Blocking retries', 'Strict ordering; short transient failures.', 'Long outages; they stall the partition.', 'Retry topics or pausing the container.'],
      ['Non-blocking retry topics', 'High throughput where per-key order is not critical.', 'Strictly ordered state machines.', 'Blocking retries with version checks.'],
      ['Dead-letter topic', 'Poison records needing human attention.', 'Transient errors that will pass soon.', 'Retries with backoff.']
    ],
    questions: [
      ['How do you guarantee order for one customer\'s events?', 'Key by customer id so the events share a partition, and process each partition sequentially.', 'The partitioner maps the key to one partition and one consumer thread. Concurrency inside the consumer must keep per-key order. Version checks guard against rare disorder.', 'Do not process one partition\'s records in an unordered thread pool.',
        ['What if one key is very hot?', 'It limits that partition\'s throughput; consider splitting the entity or batching.'],
        ['How do versions help?', 'The consumer ignores events older than the stored version.']],
      ['What is a dead-letter topic?', 'A topic where records that failed all retries are published with error details.', 'It keeps the main flow moving and preserves failed data for inspection and replay. Spring\'s DeadLetterPublishingRecoverer adds original topic, offset and exception headers. It needs monitoring and an owner.', 'Do not log and drop failed records.',
        ['What is the default DLT name in Spring Kafka?', '<topic>.DLT. DeadLetterPublishingRecoverer sends failed records to the same partition of the topic name plus .DLT by default.'],
        ['Which headers are added?', 'Original topic, partition, offset, timestamp and exception details.']],
      ['Blocking versus non-blocking retries?', 'Blocking retries in place and keep order; non-blocking moves the record to retry topics and keeps the partition flowing.', 'Blocking stalls everything behind the failure. Non-blocking breaks ordering for the retried key. Choose per topic based on ordering needs and failure duration.', 'Do not use long blocking retries.',
        ['Which Spring annotation creates retry topics?', '@RetryableTopic, with @DltHandler for the final step.'],
        ['How are delays implemented?', 'Retry consumers pause partitions until each record\'s due time.']],
      ['Which errors should not be retried?', 'Permanent ones: validation, deserialisation, business rule violations.', 'Retrying them only wastes time and blocks partitions. Configure them as not retryable so they go straight to the DLT. Transient errors like timeouts deserve backoff retries.', 'Do not retry every exception the same way.',
        ['How do you mark them in DefaultErrorHandler?', 'Call addNotRetryableExceptions with the exception classes.'],
        ['What about a NullPointerException from a bug?', 'Usually permanent until a fix ships, so DLT it and replay later.']],
      ['How do you handle deserialisation failures?', 'Wrap the deserializer with ErrorHandlingDeserializer so failures reach the error handler and the DLT.', 'Otherwise the consumer cannot deserialise the record and fails on every poll. The wrapper passes the exception and raw bytes to the error handler. The record is then dead-lettered and the partition moves on.', 'Do not manually skip offsets in production without recording the data.',
        ['What does the DLT record contain?', 'The original raw bytes plus exception headers.'],
        ['How do you prevent bad payloads?', 'Use schemas with a registry and compatibility checks.']],
      ['How do you replay dead-lettered records?', 'Fix the cause, then republish DLT records to the main topic with a controlled tool.', 'The tool reads the DLT, optionally filters, and produces to the original topic with the original key. Consumers must be idempotent because some records may have been partly processed. Track what was replayed.', 'Do not replay before fixing the bug.',
        ['Why keep the original key?', 'To land in the same partition and keep per-key order.'],
        ['How long should DLT retention be?', 'Long enough for humans to act, often weeks.']],
      ['How can you pause consumption when a dependency is down?', 'Pause the listener container or partitions and resume when health returns.', 'Spring Kafka containers support pause and resume, and a circuit breaker can trigger it. This avoids burning retries and filling the DLT during an outage. Lag grows temporarily and drains after recovery.', 'Do not let every record fail into the DLT during a known outage.',
        ['Which API pauses a listener?', 'KafkaListenerEndpointRegistry, then getListenerContainer(id).pause(). Call resume() when the dependency is healthy again; the consumer keeps polling so it stays in the group.'],
        ['What happens to heartbeats while paused?', 'Polling continues, so the member stays in the group.']],
      ['Scenario: one bad record stopped a partition for hours. Fix and prevent it.', 'Dead-letter the poison record and configure ErrorHandlingDeserializer plus a bounded error handler.', 'The consumer looped on a record it could not process. I would add the deserializer wrapper and DefaultErrorHandler with a DeadLetterPublishingRecoverer and a few retries. Alerts on lag and DLT growth catch it early.', 'Do not fix it only by manually moving offsets.',
        ['Which alert would have caught it?', 'Lag increasing on one partition while others drain.'],
        ['How do you investigate the record?', 'Read it from the DLT with its error headers.']],
      ['Scenario: retry topics caused account events to apply out of order. What do you do?', 'Use blocking retries for that topic, or add version checks so stale events are rejected.', 'Account state transitions need per-key order, which retry topics break. I would switch to short blocking retries plus pausing on outages, and store a version per account so out-of-order events are detected. Retry topics stay for independent events.', 'Do not keep non-blocking retries for ordered state machines.',
        ['What does the consumer do with a stale event?', 'Ignore it or park it for review.'],
        ['Could a per-key parking queue help?', 'Yes, hold later events for a key until its failed event succeeds.']],
      ['Scenario: the payment gateway is down for 20 minutes. How should the consumer behave?', 'Stop burning retries: open a circuit breaker and pause the container, then resume when healthy.', 'Retrying each record would fill the DLT with records that are fine. Pausing keeps them in Kafka and lag absorbs the outage. After recovery, consumers drain lag at full speed.', 'Do not dead-letter thousands of valid payments.',
        ['How do you detect recovery?', 'A half-open circuit breaker probe or a health check.'],
        ['What about user-facing latency?', 'Tell users the payment is pending and notify them when it completes.']]
    ],
    revision: [
      'Order = per partition; key by entity id.',
      'Transient → backoff retries; permanent → straight to DLT.',
      'Blocking retries keep order but stall; retry topics flow but reorder.',
      'DLT with error headers, monitoring and replay tooling.',
      'ErrorHandlingDeserializer for poison pills.',
      'Pause containers during dependency outages.'
    ],
    docs: [sk('Non-blocking retries', 'retrytopic.html'), sk('Handling exceptions', 'kafka/annotation-error-handling.html'), kdoc('Design', 'design')]
  }),

  'kafka-outbox': makePage('kafka-outbox', {
    title: 'Transactional outbox and idempotent consumers',
    why: '"Save to the database and publish an event" is in nearly every microservice, and doing it naively loses or invents events. Interviewers expect the dual-write problem, the transactional outbox, how the relay works (polling or change data capture), and why consumers must still deduplicate. It is a favourite senior question because it tests distributed-systems judgement.',
    visual: 'A shop writes every order in its ledger and also posts a slip to the warehouse. If the shop closes suddenly after writing the ledger but before posting the slip, the warehouse never ships. With an outbox, the slip is written in the same ledger page as the order. A courier later reads the ledger and delivers any slips not yet delivered, sometimes twice, so the warehouse checks slip numbers.',
    sections: [
      section('kafka-outbox-dual', 'The dual-write problem',
        'A service that commits a database transaction and then calls kafkaTemplate.send() performs two writes to two systems with no shared transaction. If the process crashes, the network fails or the broker rejects the send between the two, the database says the booking is confirmed while no event exists, as the example shows for b2. Reversing the order (publish, then commit) produces events for bookings that rolled back.',
        'Distributed transactions (XA/two-phase commit) across the database and Kafka are not supported by Kafka in a practical way and would couple availability anyway. Kafka transactions only cover Kafka. So the standard fix is to make the database the single source of truth for both the state change and the intent to publish.',
        'The same problem appears in reverse for consumers: process a record, write to the database, commit the offset. A crash between the database write and the offset commit replays the record. That is why consumers must be idempotent.'),
      section('kafka-outbox-pattern', 'Transactional outbox and relays',
        'In the outbox pattern, the service inserts the business row and an outbox row (event id, aggregate type and id, event type, payload, created time) in the same local database transaction. Either both commit or neither does. The event now exists exactly when the state change exists.',
        'A relay publishes outbox rows to Kafka. A polling publisher selects unpublished rows in order, sends them, waits for the acknowledgement and then marks them published (or deletes them); use SELECT ... FOR UPDATE SKIP LOCKED to run several relays safely. A change data capture relay such as Debezium reads the database write-ahead log and publishes outbox inserts with low latency and no polling load, using its outbox event router to route by aggregate type and key by aggregate id.',
        'Either relay can publish an event more than once (crash after send, before marking), as the example shows when the acknowledgement is lost. Outbox gives at-least-once publication with the right ordering per aggregate when events are keyed by aggregate id. Clean up published rows regularly so the table stays small.'),
      section('kafka-outbox-consumers', 'Idempotent consumers and the inbox',
        'Consumers deduplicate by event id. The simplest robust approach is an inbox or processed_events table with the event id as primary key, inserted in the same transaction as the consumer\'s side effect; a duplicate insert fails or is skipped, and the side effect is not repeated. The example sends exactly two emails for two bookings although four events arrived.',
        'Natural idempotency also works: upserts keyed by business id, "set status to PAID if currently PENDING" conditional updates, or version checks. For external side effects (emails, payments), pass an idempotency key derived from the event id to the provider.',
        'Together, outbox on the producer side and idempotent consumers give effectively-once business outcomes without distributed transactions. For multi-step business processes across services, the same events drive a saga with compensating actions instead of a global transaction.')
    ],
    steps: ['BEGIN; insert booking; insert outbox row; COMMIT', 'Relay (polling or CDC) reads unpublished outbox rows', 'Relay sends to Kafka keyed by aggregate id; marks rows published after ack', 'Consumer inserts event id into processed_events with its side effect', 'Duplicate event id → skip; outbox rows cleaned up later'],
    code: kafkaCode['kafka-outbox'],
    mistakes: [
      'Publishing to Kafka inside or after a database transaction without an outbox.',
      'Marking outbox rows published before the broker acknowledges.',
      'Assuming the outbox gives exactly-once delivery to consumers.',
      'Not keying outbox events by aggregate id, losing per-aggregate order.',
      'Letting the outbox table grow forever.'
    ],
    failures: [
      'A deployment restart killed pods between commit and send; 300 confirmed bookings never produced tickets because the event was never published.',
      'A service published "PaymentCaptured" before its transaction rolled back on a constraint error; downstream shipped orders that were never paid.',
      'A relay crashed after sending but before marking rows; consumers without dedupe charged loyalty points twice.'
    ],
    tradeoffs: [
      ['Polling publisher', 'Simple setup, moderate volume, no extra infrastructure.', 'Very high volume where polling adds load and latency.', 'CDC with Debezium.'],
      ['CDC (Debezium)', 'Low latency, high volume, no polling load.', 'Teams without the ops capacity for Kafka Connect.', 'Polling publisher.'],
      ['Inbox/processed table', 'Side effects in the consumer\'s own database.', 'External systems without transactions.', 'Provider idempotency keys.']
    ],
    questions: [
      ['Which dual-write problem does the Kafka outbox solve?', 'Writing to a database and publishing to Kafka separately can leave them inconsistent after a failure.', 'There is no shared transaction, so a crash between the two either loses the event or publishes an event for a rolled-back change. Ordering the calls differently only changes which failure you get. The outbox removes the second write from the request path.', 'Do not claim try-catch around send() fixes it.',
        ['Why not use XA transactions?', 'Kafka does not support them practically, and they couple availability.'],
        ['Does publishing first help?', 'No, the transaction may still roll back after the event is out.']],
      ['How does the transactional outbox work?', 'The business row and an outbox event row are committed in one local transaction, and a relay publishes outbox rows later.', 'Atomicity comes from the database. The relay sends rows to Kafka and marks them published after the acknowledgement. Delivery is at-least-once.', 'Do not mark rows before the broker acks.',
        ['What columns does an outbox row need?', 'Event id, aggregate type and id, event type, payload and created time.'],
        ['How do you key the Kafka record?', 'By aggregate id to keep per-aggregate order.']],
      ['Polling relay versus CDC?', 'Polling queries the outbox table; CDC reads the database log.', 'Polling is simple but adds load and latency. CDC with Debezium is low-latency and efficient but needs Kafka Connect operations. Both deliver at least once.', 'Do not run several polling relays without locking.',
        ['How do several pollers avoid double work?', 'SELECT ... FOR UPDATE SKIP LOCKED.'],
        ['Which Debezium feature fits outboxes?', 'The outbox event router transformation.']],
      ['Why must consumers still be idempotent?', 'Relays and consumers both retry, so duplicates happen.', 'A relay may resend after a crash, and a consumer may replay after failing to commit. Dedupe by event id in the same transaction as the side effect. Then duplicates are harmless.', 'Do not trust "exactly-once" claims across systems.',
        ['What is an inbox table?', 'A processed-events table keyed by event id.'],
        ['How do you make an UPDATE idempotent?', 'Make it conditional, such as WHERE status = \'PENDING\'.']],
      ['How do you keep the outbox table small?', 'Delete or archive published rows on a schedule, or delete on publish.', 'Large outbox tables slow polling queries and vacuuming. Partitioning by date makes cleanup cheap. With CDC, rows can be deleted right after insert, since the log carries them.', 'Do not let the table grow unbounded.',
        ['Why can CDC delete immediately?', 'Debezium reads the insert from the WAL, not the table.'],
        ['Which index helps polling?', 'An index on unpublished rows by created time.']],
      ['How does the outbox relate to sagas?', 'Outbox events reliably drive the steps and compensations of a saga.', 'Each service commits its local change plus an event. Other services react, and failures trigger compensating events. No global transaction is needed.', 'Do not implement sagas with fire-and-forget publishes.',
        ['Choreography or orchestration?', 'Choreography for few steps; an orchestrator for complex flows.'],
        ['What is a compensating action?', 'A business undo, such as releasing a held seat.']],
      ['What ordering does the outbox give?', 'Per-aggregate order when the relay publishes in commit order and keys by aggregate id.', 'Polling by id or created time within an aggregate preserves order, and the key keeps one partition. Concurrent transactions may commit out of id order, so consumers should still check versions. CDC follows the log order.', 'Do not assume global order across aggregates.',
        ['Why can ids commit out of order?', 'A transaction with a lower id may commit after a higher one.'],
        ['How do consumers check order?', 'By an aggregate version in each event.']],
      ['Scenario: confirmed bookings sometimes have no ticket. Diagnose and fix.', 'Dual write: the event was lost between commit and send; introduce an outbox.', 'Logs would show restarts or send failures after commits. I would add an outbox table written in the booking transaction and a relay, then backfill missing events from bookings without tickets. Consumers dedupe by event id.', 'Do not add retries around send() and call it fixed.',
        ['How do you backfill?', 'Query confirmed bookings without tickets and insert outbox rows for them.'],
        ['How do you monitor the relay?', 'Alert on the age of the oldest unpublished outbox row.']],
      ['Scenario: loyalty points were credited twice. What is missing?', 'Consumer idempotency: dedupe by event id in the same transaction as the credit.', 'The relay or consumer retried, which is expected. Inserting the event id into processed_events with a unique key, in the same transaction as the credit, prevents double credit. Existing duplicates are reversed with a script.', 'Do not blame Kafka and disable retries.',
        ['Why the same transaction?', 'So the credit and the dedupe record commit or roll back together.'],
        ['What if processing spans two databases?', 'Use the outbox again, or make each step idempotent.']],
      ['Scenario: the polling relay adds heavy load to the primary database. Options?', 'Move to CDC, poll less often with batching, or read from a dedicated index or partitioned table.', 'Frequent polling of a large table is expensive. Debezium reads the WAL without queries. Short of that, batch sends, index unpublished rows and clean up aggressively.', 'Do not poll a replica, since it can lag and reorder.',
        ['Why not a replica?', 'Replication lag delays events and complicates marking published rows.'],
        ['What is the main CDC risk?', 'WAL retention growing if the connector stops.']]
    ],
    revision: [
      'Dual write = DB commit + Kafka send without shared tx → loss or ghosts.',
      'Outbox row in the same local transaction as the business row.',
      'Relay: polling (SKIP LOCKED) or CDC (Debezium outbox router).',
      'Mark published only after ack; at-least-once.',
      'Consumers dedupe by event id in the same transaction.',
      'Key by aggregate id; clean up outbox rows.'
    ],
    docs: [source('Debezium documentation · Outbox event router', 'https://debezium.io/documentation/reference/stable/transformations/outbox-event-router.html'), source('microservices.io · Transactional outbox', 'https://microservices.io/patterns/data/transactional-outbox.html'), kdoc('Message delivery semantics', 'semantics')]
  }),

  'kafka-spring': makePage('kafka-spring', {
    title: 'Spring for Apache Kafka in production',
    why: 'Most Java teams use Kafka through Spring for Apache Kafka and Spring Boot auto-configuration. Interviewers ask how @KafkaListener containers work, what the default commit behaviour is, how to configure error handling, concurrency and serialisation, how to observe consumers, and how to test them. These details decide whether a service survives its first incident.',
    visual: 'Spring Kafka is a building manager for mail rooms. KafkaTemplate is the outgoing mail desk. Each @KafkaListener gets a mail room (listener container) with one or more clerks (consumer threads), a rulebook for bad letters (error handler) and a clock-in sheet (offset commits). Boot sets up the building from a few properties.',
    sections: [
      section('kafka-spring-produce', 'Producing with KafkaTemplate',
        'Spring Boot auto-configures a ProducerFactory and KafkaTemplate from spring.kafka.* properties (bootstrap-servers, producer key and value serializers, acks, properties.*). kafkaTemplate.send(topic, key, value) returns a CompletableFuture<SendResult>; handle its failure, because a send that fails asynchronously is otherwise invisible. For request flows, either wait with a timeout and fail the request, or write to an outbox instead of sending directly.',
        'Use the entity id as the key, JSON or Avro/Protobuf with a schema registry for values, and headers for metadata such as event type and correlation id. Spring maps headers to and from Message headers, and Micrometer observation (spring.kafka.template.observation-enabled) propagates trace context in record headers.',
        'Transactions are enabled by setting spring.kafka.producer.transaction-id-prefix; then kafkaTemplate.executeInTransaction or @Transactional with the Kafka transaction manager sends records atomically. Remember that a Kafka transaction does not include your database transaction.'),
      section('kafka-spring-consume', 'Listener containers, commits and concurrency',
        'A @KafkaListener(topics = "orders", groupId = "billing") method runs inside a ConcurrentMessageListenerContainer. spring.kafka.listener.concurrency=3 creates three consumers (threads) in the group, useful only up to the partition count across the instances. Each thread polls and invokes your method for each record or batch.',
        'By default, the container commits offsets itself after the records returned by a poll have been processed (AckMode BATCH), not the Kafka client\'s auto-commit. AckMode RECORD commits after each record; MANUAL modes let you acknowledge explicitly with an Acknowledgment parameter. Committing after processing gives at-least-once; your listener must be idempotent.',
        'Keep listener methods fast and synchronous. Handing work to another thread and returning lets the container commit offsets for unfinished work, which loses records on crash. If you need async processing, use the container\'s async acknowledgement support carefully or pause partitions while work completes.'),
      section('kafka-spring-errors', 'Error handling, observability and testing',
        'The DefaultErrorHandler is used by default: it retries a failed record with a BackOff (9 retries with no delay unless configured) and then logs and skips it. Configure it as a bean with a FixedBackOff or ExponentialBackOff, a DeadLetterPublishingRecoverer, and not-retryable exceptions, as the example models. Use ErrorHandlingDeserializer for bad payloads, and @RetryableTopic for non-blocking retries.',
        'Observe consumers: consumer lag per partition (from Kafka metrics or tools like Burrow), records consumed per second, processing time, error and DLT rates, and rebalance counts. Enable listener observation (spring.kafka.listener.observation-enabled) to get spans per record linked to the producer\'s trace.',
        'Test with real Kafka: Testcontainers KafkaContainer with @ServiceConnection in a @SpringBootTest, produce a record and await the side effect with Awaitility. spring-kafka-test also offers @EmbeddedKafka for lighter tests. Test failure paths too: a poison record reaches the DLT and the partition continues.')
    ],
    steps: ['Boot builds ProducerFactory, KafkaTemplate and listener container factory', 'send() returns CompletableFuture<SendResult>; failures handled', 'Container threads poll and invoke @KafkaListener methods', 'Errors → DefaultErrorHandler: backoff retries, then recoverer (DLT)', 'Container commits offsets after processing (AckMode BATCH by default)'],
    code: kafkaCode['kafka-spring'],
    mistakes: [
      'Ignoring the CompletableFuture returned by send().',
      'Leaving the DefaultErrorHandler default so failed records are logged and skipped.',
      'Setting concurrency higher than the partition count.',
      'Returning from a listener before async work finishes, so offsets commit early.',
      'Testing listeners only with mocks, never against a real broker.'
    ],
    failures: [
      'A listener submitted work to an executor and returned immediately; a pod crash lost 1,200 records whose offsets were already committed.',
      'With default error handling, a downstream outage caused records to be retried briefly and then skipped; nobody noticed missing invoices for a day.',
      'A team set concurrency to 20 on a 6-partition topic across 4 pods; most threads sat idle while the service looked scaled.'
    ],
    tradeoffs: [
      ['AckMode BATCH (default)', 'Good throughput with at-least-once semantics.', 'When each record must be committed immediately.', 'AckMode RECORD or MANUAL_IMMEDIATE.'],
      ['Batch listeners', 'High-volume processing with bulk database writes.', 'Per-record error handling complexity is unacceptable.', 'Record listeners.'],
      ['@EmbeddedKafka', 'Fast, lightweight listener tests.', 'Behaviour close to production versions.', 'Testcontainers KafkaContainer.']
    ],
    questions: [
      ['How does a @KafkaListener method get invoked?', 'A listener container polls Kafka on its own threads and calls the method per record or batch.', 'The container factory creates ConcurrentMessageListenerContainers based on concurrency. Each thread is a consumer in the group. Spring converts records to method arguments.', 'Do not call poll yourself in a Spring app.',
        ['What controls the number of threads?', 'The concurrency setting on the factory or annotation.'],
        ['Can one listener consume several topics?', 'Yes, with topics or topicPattern.']],
      ['When are offsets committed by default?', 'By the container after the poll\'s records are processed (AckMode BATCH).', 'Spring disables the client\'s auto-commit and commits itself. RECORD commits after each record, and MANUAL modes use Acknowledgment. All of these are at-least-once if commits follow processing.', 'Do not assume Kafka client auto-commit is used.',
        ['How do you acknowledge manually?', 'Add an Acknowledgment parameter and call acknowledge().'],
        ['What does MANUAL_IMMEDIATE do?', 'Commits synchronously when acknowledge() is called.']],
      ['How should KafkaTemplate send results be handled?', 'Handle the CompletableFuture: on failure, fail the operation or retry via an outbox.', 'Sends are asynchronous, so exceptions do not surface in the calling thread. whenComplete or join with a timeout makes failures visible. Critical events go through an outbox.', 'Do not fire and forget business events.',
        ['What does SendResult contain?', 'RecordMetadata with partition and offset.'],
        ['How do you add headers?', 'Send a ProducerRecord or a Message with headers.']],
      ['How do you configure error handling in Spring Kafka?', 'Define a DefaultErrorHandler bean with a BackOff, a DeadLetterPublishingRecoverer and not-retryable exceptions.', 'Boot wires it into the container factory. Retries happen in place, then the recoverer publishes to the DLT and the offset moves on. Non-blocking retries use @RetryableTopic.', 'Do not rely on the default log-and-skip behaviour.',
        ['What is the default backoff?', 'Nine retries with no delay, then log and skip.'],
        ['Where does the DLT record go?', 'To <topic>.DLT by default, same partition number.']],
      ['How do you scale consumers in Spring Kafka?', 'Increase concurrency and instances up to the partition count, and make processing faster.', 'Total consumers beyond partitions are idle. Batch listeners and bulk writes improve throughput per thread. Lag tells you whether you are keeping up.', 'Do not set concurrency above partitions.',
        ['How do you compute total consumers?', 'Instances times concurrency. Three pods with concurrency 4 give 12 consumers, and more consumers than partitions just sit idle.'],
        ['What if processing is IO-bound?', 'Use batch processing or more partitions; virtual threads can help inside processing.']],
      ['How do you trace messages across services?', 'Enable template and listener observation so trace context travels in record headers.', 'Micrometer Tracing injects traceparent into headers on send and extracts it on consume. Spans link producer and consumer in the trace view. Logs include trace ids through MDC.', 'Do not invent custom correlation headers if tracing does it.',
        ['Which properties enable it?', 'spring.kafka.template.observation-enabled and spring.kafka.listener.observation-enabled. With both set to true, trace context is carried in record headers.'],
        ['Which header format is used?', 'W3C traceparent by default with OpenTelemetry.']],
      ['How do you test a Kafka listener?', 'Run a real broker with Testcontainers, produce a record, and await the side effect.', '@ServiceConnection wires bootstrap servers. Awaitility polls for the database row or mock call. Failure-path tests check DLT behaviour.', 'Do not test only by calling the listener method directly.',
        ['When is @EmbeddedKafka enough?', 'For fast tests where exact broker versions matter less.'],
        ['How do you avoid flaky tests?', 'Use unique topics or group ids per test and await conditions rather than sleeping.']],
      ['Scenario: records were lost after a pod crash even though nothing errored. Why?', 'The listener returned before async work finished, so offsets were committed early.', 'The container commits after the listener returns. Work on another thread had not finished when the pod died. I would keep processing synchronous or acknowledge only after async work completes.', 'Do not blame Kafka retention.',
        ['How do you find this in code?', 'Look for executors, @Async or CompletableFuture inside listeners.'],
        ['How do you recover the lost records?', 'Reset the group offset to before the crash and replay with idempotent processing.']],
      ['Scenario: invoices went missing during a downstream outage. Fix the configuration.', 'Replace the default log-and-skip with backoff retries, a DLT and pausing on outages.', 'The default handler retried quickly and skipped. A DefaultErrorHandler with exponential backoff, DeadLetterPublishingRecoverer and alerts preserves records. A circuit breaker can pause the container.', 'Do not just increase retries to infinity.',
        ['How do you recover skipped records?', 'Replay from offsets using logs of skipped offsets, or reprocess from the source.'],
        ['Which alert is essential?', 'DLT publish rate and error log rate.']],
      ['Scenario: the service is "scaled to 20 threads" but lag still grows. What do you check?', 'Partition count, idle consumers, processing time and downstream bottlenecks.', 'With 6 partitions only 6 threads work. I would measure per-record processing time and database contention, then add partitions (planning for ordering) or batch writes. Lag per partition shows skew from hot keys.', 'Do not keep adding threads.',
        ['How do you spot hot keys?', 'One partition lagging while others are near zero.'],
        ['What if the database is the bottleneck?', 'Batch inserts or upserts and tune the connection pool.']]
    ],
    revision: [
      'Boot: spring.kafka.* → ProducerFactory, KafkaTemplate, container factory.',
      'send() → CompletableFuture<SendResult>: handle failures.',
      'Container commits after processing (AckMode BATCH default).',
      'DefaultErrorHandler: BackOff + DeadLetterPublishingRecoverer.',
      'Concurrency ≤ partitions; keep listeners synchronous.',
      'Observation for traces; Testcontainers for tests.'
    ],
    docs: [sk('Overview', 'index.html'), sk('Receiving messages', 'kafka/receiving-messages.html'), source('Spring Boot reference · Apache Kafka support', 'https://docs.spring.io/spring-boot/reference/messaging/kafka.html')]
  })
};
