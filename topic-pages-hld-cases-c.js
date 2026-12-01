// Five HLD design cases added in Dec 2026 (gaps audit), part 2: collaborative editor and flash sale.
import { source as doc } from './topic-pages-hld-format.js';

const diagram = (names, relations) => ({ kind: 'class', title: 'System components', boxes: names.map(name => ({ name })), relations });

export const casesC = {
  'hld-google-docs': {
    title: 'Collaborative document editor (Google Docs style)',
    diagram: diagram(
      ['Editor client', 'WebSocket gateway', 'Document session server', 'Operation log', 'Snapshot store', 'Presence service'],
      [
        'Editor client → WebSocket gateway · sends operations with the base revision',
        'WebSocket gateway → Document session server · routes all editors of one document to one owner',
        'Document session server → Operation log · appends each accepted operation with the next revision',
        'Document session server → Snapshot store · writes periodic snapshots',
        'Editor client → Presence service · shares cursors and selections',
        'Document session server → Editor client · broadcasts transformed operations'
      ]),
    why: 'A collaborative editor tests how you order concurrent edits so that every user converges to the same document, while keeping typing latency near zero. The interviewer wants a clear choice between operational transformation and CRDTs, and a story for reconnects and history.',
    requirements: [
      'Several users edit the same document at once and see each other\u2019s changes within about a second; local typing appears instantly; nobody\u2019s edit is lost; and the document has version history. Clarify the maximum number of simultaneous editors (here up to 100), offline editing, rich text versus plain text, comments, and permissions.',
      'For this design: online editing with short disconnects, rich text represented as a sequence of characters with attributes, and history through snapshots plus an operation log. Offline editing for days is an extension that pushes the design toward CRDTs.'
    ],
    estimate: [
      'Assume 10 million documents edited per day, mostly by one person, and 100,000 documents with active collaboration at peak. A fast typist produces about 5 operations per second; with batching every 100 to 200 ms, a busy document sees tens of messages per second, which one server process handles easily.',
      'The scale challenge is the number of open connections and documents, not per-document throughput. One million concurrent editors need one million WebSocket connections spread over many gateways, and documents spread over many session servers.'
    ],
    contract: [
      'The client opens a WebSocket for a document and receives the latest snapshot plus the revision number. Each edit is sent as an operation, for example insert("x", position 42) or delete(position 10, length 3), tagged with the revision it was based on. The server replies with an acknowledgement and broadcasts the operation, transformed if needed, with its new revision.',
      'Storage: Snapshot(doc_id, revision, content) every few hundred operations and Operation(doc_id, revision, author, op, timestamp) for each accepted change. Opening an old version means loading the nearest earlier snapshot and replaying operations.'
    ],
    components: [
      'All editors of one document are routed to a single document session server, chosen by consistent hashing on the document id. That server is the single place where operations get a revision number, which gives every client the same total order.',
      'With operational transformation (OT), the server transforms an incoming operation against operations it already accepted after the client\u2019s base revision. For example, if Alice inserts at position 5 while Bob\u2019s accepted insert at position 2 added three characters, Alice\u2019s insert is shifted to position 8. Google described the server-ordered OT approach of Docs in its 2010 Drive blog post. CRDT libraries such as Yjs instead give each character a unique identity so replicas merge without a central transform.'
    ],
    invariant: [
      'Convergence: after all operations are delivered, every client shows the same document. With OT and a central server, this holds because the server defines one order and clients transform their pending local operations against incoming ones in the same way. Each client keeps at most one in-flight operation batch and buffers the rest until it is acknowledged.',
      'Intention preservation: an insert should land where the user meant it, relative to the surrounding text, not at a stale numeric position. Transformation rules achieve that, and they must be tested exhaustively for pairs of operation types.',
      'Durability: an operation is acknowledged only after it is appended to the operation log, so an acknowledged edit survives a server crash.'
    ],
    failure: [
      'If the session server crashes, clients reconnect and the document moves to another server, which loads the latest snapshot and replays the log. Clients resend unacknowledged operations with their base revision; the server de-duplicates by client id and sequence number.',
      'A client that was disconnected for a long time may be far behind; it fetches missing operations since its revision or reloads a snapshot. Monitor operation latency, transform errors and divergence reports, where a client checksum disagrees with the server. The next step for offline-first use is a CRDT, accepting larger metadata.'
    ],
    steps: ['Client → sends insert at position 5 based on revision 41', 'Session server → transforms it against revision 42 and assigns revision 43', 'Operation log → appends revision 43 before acknowledgement', 'Session server → broadcasts revision 43 to all editors'],
    questions: [
      ['Why route all editors of a document to one server?', 'So one place assigns revision numbers and defines a single order.', 'A total order per document makes OT simple and correct. The load per document is small, so one owner is not a bottleneck.', 'Do not let two servers accept edits for one document at the same time.',
        ['How is the owner chosen?', 'Consistent hashing on the document id.'], ['What if a document becomes very busy?', 'It still fits on one process; batch operations to reduce messages.']],
      ['Why does local typing appear instantly?', 'The client applies its own operation immediately and sends it in the background.', 'This is optimistic local application. When the server\u2019s acknowledgement or other users\u2019 operations arrive, the client transforms its pending operations so the views converge.', 'Do not wait for a server round trip before showing a keystroke.',
        ['What if the server rejects an operation?', 'The client rolls back by reloading state from the server.'], ['How many operations can be in flight?', 'Usually one batch, with the rest buffered.']],
      ['What does operational transformation do?', 'Adjusts an operation so it still makes sense after concurrent operations were applied.', 'If Bob inserted three characters at position 2 and Alice inserts at 5 based on the older revision, the server shifts Alice\u2019s insert to 8. Every pair of operation types needs a transform rule.', 'Do not apply stale positions directly.',
        ['What is a base revision?', 'The last server revision the client had seen.'], ['Which pair is trickiest?', 'Overlapping deletes and inserts inside deleted ranges.']],
      ['How do you store history?', 'An operation log plus periodic snapshots.', 'To open revision 1,000, load the snapshot at 900 and replay 100 operations. Snapshots bound replay time and the log gives fine-grained history.', 'Do not store a full copy on every keystroke.',
        ['How often do you snapshot?', 'Every few hundred operations or minutes.'], ['Can you compact the log?', 'Yes, by squashing old operations into coarser named versions.']],
      ['When would you choose a CRDT over OT?', 'When offline editing or peer-to-peer sync matters.', 'CRDTs merge concurrent changes without a central server because every element has a unique identity and merges are commutative. The cost is metadata per character and more memory.', 'Do not claim OT works offline for days without heavy conflict handling.',
        ['Which library is a common CRDT choice?', 'Yjs, among others.'], ['Do CRDTs still need a server?', 'Often for storage, permissions and relay, but not for ordering.']],
      ['How do you guarantee an acknowledged edit is not lost?', 'Append it to the durable operation log before sending the acknowledgement.', 'If the server crashes after the append, the new owner replays it; if it crashes before, the client never saw an acknowledgement and resends.', 'Do not acknowledge from memory alone.',
        ['How are resends de-duplicated?', 'By client id and client sequence number.'], ['What is durable enough?', 'A replicated log or database write.']],
      ['How do cursors and presence work?', 'Through a separate, lossy channel that does not touch the document log.', 'Cursor positions are transformed like operations so they stay in the right place, but they are not stored in history. Losing a cursor update is harmless.', 'Do not write every cursor move to the operation log.',
        ['How often are cursor updates sent?', 'Throttled to a few per second.'], ['Who sees presence?', 'Only users with access to the document.']],
      ['The session server crashes mid-edit. What happens?', 'Clients reconnect, a new owner loads the snapshot and log, and clients resend unacknowledged operations.', 'Because acknowledgements follow durable appends, nothing acknowledged is lost. Users may see a brief reconnect indicator.', 'Do not let two owners exist during failover.',
        ['How do you stop two owners?', 'A lease or fencing token per document.'], ['How long should failover take?', 'A few seconds.']],
      ['A user comes back after an hour offline with 200 local edits.', 'Fetch missing server operations and transform the local edits against them, or fall back to a merge view.', 'For short gaps OT handles it; for long gaps, conflicts become likely and a CRDT or explicit merge is better. Product must decide whether to auto-merge.', 'Do not silently overwrite the server document with the local copy.',
        ['What if the base revision was compacted?', 'Rebase against a snapshot and show conflicts.'], ['Who resolves conflicts?', 'Either automatic rules or the user.']],
      ['A customer reports that two users see different text.', 'Treat it as a divergence bug: compare client checksums with the server revision.', 'Clients can periodically send a hash of their document at a revision; a mismatch triggers a reload and a bug report with the operation history. Usually a missing transform case is the cause.', 'Do not dismiss it as a network glitch.',
        ['How do you recover the user quickly?', 'Force a reload from the server snapshot.'], ['How do you prevent it?', 'Property-based tests of transform pairs.']]
    ],
    mistakes: ['Letting several servers accept edits for one document.', 'Acknowledging operations before they are durable.', 'Writing cursor movements into document history.'],
    failures: ['Two owners during failover produce two different revision 43s.', 'A missing transform rule makes clients diverge silently.', 'A long offline session overwrites other users\u2019 work.'],
    tradeoffs: [['OT with a central server', 'Online collaboration with a reliable server.', 'Offline-first or peer-to-peer editing.', 'CRDT such as Yjs.'], ['Snapshot every N operations', 'Fast loading and bounded replay.', 'Storage is extremely tight.', 'Snapshot only on idle or named versions.'], ['One owner per document', 'Simple total order.', 'Global teams need low latency far from the owner region.', 'Regional owners with document migration.']],
    revision: ['One session owner per document assigns revisions.', 'Clients apply edits locally and send with a base revision.', 'OT shifts operations against concurrent ones.', 'Acknowledge only after durable append.', 'Snapshots plus an operation log give history.', 'CRDTs suit offline-first editing.'],
    docs: [doc('Google Drive blog · What\u2019s different about the new Google Docs: conflict resolution (2010)', 'https://drive.googleblog.com/2010/09/whats-different-about-new-google-docs_22.html'), doc('Yjs documentation', 'https://docs.yjs.dev/'), doc('RFC 6455 · The WebSocket Protocol', 'https://datatracker.ietf.org/doc/html/rfc6455')]
  },
  'hld-flash-sale': {
    title: 'Flash sale (limited stock, huge burst)',
    diagram: diagram(
      ['Shopper browser', 'CDN and waiting room', 'Order API', 'Inventory counter', 'Order DB', 'Payment service'],
      [
        'Shopper browser → CDN and waiting room · loads static pages and waits for admission',
        'CDN and waiting room → Order API · admits shoppers at a controlled rate',
        'Order API → Inventory counter · atomically reserves one unit',
        'Order API → Order DB · records the reservation with an idempotency key',
        'Order API → Payment service · charges within the hold window',
        'Payment service → Order DB · confirms or releases the reservation'
      ]),
    why: 'A flash sale combines a massive read burst with a tiny amount of contested stock. The interviewer checks that you never oversell, that the system degrades gracefully under ten to a hundred times normal traffic, and that unpaid reservations return to stock.',
    requirements: [
      'At 12:00 a limited batch, say 10,000 phones, goes on sale; millions of users may try at once. Each user may buy at most one. The system must never sell more than 10,000, should sell all of them if demand exists, and must stay up for the rest of the shop. Clarify per-user limits, the payment window, whether a waiting room is acceptable, and bot protection.',
      'For this design: one unit per user, a ten-minute payment window after reservation, a virtual waiting room in front of the order path, and orders that are idempotent so a refresh does not buy twice.'
    ],
    estimate: [
      'If 2 million users arrive in the first minute, that is over 33,000 requests per second, against only 10,000 units in total. Most requests are destined to fail, so the design should reject them cheaply and early rather than send them all to the database.',
      'The product page is static and served from the CDN. If admission lets 2,000 users per second into the order path, the sale would sell out in a few seconds, which the inventory counter and database handle comfortably.'
    ],
    contract: [
      'POST /sales/{saleId}/reservations with an Idempotency-Key returns a reservation id and expiry, or SOLD_OUT. POST /reservations/{id}/pay completes payment. Reservation(id, sale_id, user_id unique per sale, state HELD|PAID|EXPIRED, expires_at) is stored in the order database.',
      'Inventory is an atomic counter per sale, for example a Redis key initialised to 10,000 and decremented by a Lua script that checks for zero, or a database row updated with a condition stock > 0. The per-user limit is a unique constraint on (sale_id, user_id).'
    ],
    components: [
      'The CDN serves the product page and the countdown, so the burst of reads never reaches origin. A virtual waiting room issues signed admission tokens at a fixed rate; the order API accepts only valid tokens. A cheap sold-out flag, cached at the edge, lets late users stop retrying.',
      'The order API reserves stock atomically, then writes the reservation with the idempotency key. Payment runs within the hold window. A scheduler or delayed queue expires unpaid reservations and returns their units to the counter, so stock is not lost to abandoned carts.'
    ],
    invariant: [
      'No overselling: units reserved plus units sold never exceed the starting stock. The atomic decrement-if-positive is the only way to take a unit; no code path reads stock and then writes it in two steps. In Redis that is a Lua script or DECR with a check and compensating INCR; in SQL, UPDATE inventory SET stock = stock - 1 WHERE sale_id = ? AND stock > 0, checking the updated row count.',
      'Counter and database must agree. Reserve in the counter, then insert the reservation; if the insert fails, for example because the user already has one, give the unit back. A periodic reconciliation compares the counter with HELD plus PAID reservations and fixes drift, which matters if Redis loses recent writes on failover.',
      'Expired reservations return exactly once: the expiry job moves HELD to EXPIRED with a conditional update and only then increments the counter.'
    ],
    failure: [
      'If the counter store fails over and loses a few recent decrements, it could hand out more units than exist; protect against this by treating the database\u2019s count of reservations as the final check, or by using a store with synchronous replication for the counter. If payment is slow, reservations expire and units return, so set the hold window longer than normal payment latency.',
      'Bots are a real threat: require login, rate limit per account and device, and use the waiting room to randomise admission order at opening time. Monitor admission rate, reservation success, sold-out time, and expiry returns. Load test at the expected peak before the sale, because a flash sale is a scheduled incident.'
    ],
    steps: ['Shopper → waits in the virtual waiting room and gets an admission token', 'Order API → atomically decrements stock if positive', 'Order DB → inserts the reservation under (sale, user) uniqueness', 'Payment → confirms within ten minutes or the unit returns to stock'],
    questions: [
      ['What is the core invariant of a flash sale?', 'Never sell more units than the stock.', 'Every reservation goes through one atomic decrement-if-positive, so there is no read-then-write window. Paid plus held units can never exceed the starting count.', 'Do not read the stock in one request and write it in another.',
        ['Where is the stock counter?', 'An atomic counter in Redis or a conditional SQL update.'], ['What about the per-user limit?', 'A unique constraint on sale and user.']],
      ['Why serve the product page from a CDN?', 'The burst of page views must not reach origin servers.', 'Most traffic is people refreshing a static page and countdown. The CDN absorbs it and origin capacity is kept for reservations.', 'Do not render the sale page dynamically for every visitor.',
        ['What is dynamic on the page?', 'Only the sold-out status, which can be a small cached flag.'], ['How fresh must sold-out be?', 'A few seconds; the API is still authoritative.']],
      ['What does a virtual waiting room do?', 'Admits shoppers to the order path at a controlled rate.', 'It turns an uncontrolled spike into a steady stream the backend can handle, and can randomise order at opening to be fair. Admission tokens are signed so they cannot be forged.', 'Do not let millions of requests hit the order database directly.',
        ['Is it fair?', 'Randomising arrivals within the first seconds reduces the advantage of the fastest bots.'], ['What does a user see?', 'A position or estimated wait.']],
      ['How do you make reservation requests idempotent?', 'Require an Idempotency-Key and store it with the reservation.', 'A refresh or retry returns the same reservation instead of taking another unit. The unique (sale, user) constraint is a second guard.', 'Do not create a new reservation on every click.',
        ['What if the key is reused with a different body?', 'Reject with a conflict.'], ['How long are keys kept?', 'At least for the sale and payment window.']],
      ['How exactly do you decrement stock in Redis without overselling?', 'A Lua script that reads the counter, returns sold out at zero, and otherwise decrements.', 'Redis runs a script atomically, so no other command interleaves. Using DECR alone and checking for a negative result works too if you add the unit back when it goes below zero.', 'Do not GET then SET from the application.',
        ['Why is DECR alone not enough?', 'It goes negative; you must compensate.'], ['What is the SQL equivalent?', 'UPDATE with stock > 0 in the WHERE clause and a row count check.']],
      ['How do unpaid reservations return to stock?', 'An expiry job moves HELD to EXPIRED and then increments the counter.', 'The conditional update ensures a reservation expires once, even if two jobs run. A paid reservation cannot expire because its state is no longer HELD.', 'Do not increment the counter without changing the reservation state first.',
        ['What if payment arrives just after expiry?', 'Reject or refund; the unit may already be resold.'], ['How long is the hold?', 'Longer than normal payment time, here ten minutes.']],
      ['How do you keep the counter and the database consistent?', 'Compensate on failures and reconcile periodically.', 'If the reservation insert fails, add the unit back. A reconciliation job compares the counter with held and paid rows and fixes drift, which covers crashes between the two writes.', 'Do not assume two stores stay in sync without checks.',
        ['Which one is the source of truth?', 'The database of reservations.'], ['When does drift happen?', 'Crashes between steps or a cache failover losing writes.']],
      ['Redis fails over and loses the last second of decrements. What now?', 'The database check stops oversell, and reconciliation corrects the counter.', 'Insert reservations under a constraint that counts against stock, or verify the count in the database before confirming payment. For strict guarantees, keep the counter in a store with synchronous replication.', 'Do not rely on asynchronous replication for the final stock decision.',
        ['How do you detect it?', 'Counter plus reservations no longer equals starting stock.'], ['What do affected users see?', 'Possibly a cancelled reservation with an apology.']],
      ['Bots buy most of the stock in the first second.', 'Require login, limit per account and device, add challenges, and randomise admission at opening.', 'The per-user unique constraint stops one account buying many, so bots use many accounts; account age and payment checks help. Review after the sale to cancel abusive orders.', 'Do not rely on rate limits per IP alone.',
        ['Why not per IP?', 'Bots rotate IPs and real users share them.'], ['When do you cancel abusive orders?', 'Before shipping, according to policy.']],
      ['The rest of the shop slows down during the sale.', 'Isolate the sale path with separate capacity and limits.', 'Give the sale its own API instances, counter and connection pool, so a spike cannot exhaust shared resources. Use bulkheads and admission control at the edge.', 'Do not share one database pool between the sale and normal checkout.',
        ['What is a bulkhead here?', 'Separate thread and connection pools for the sale path.'], ['How do you rehearse it?', 'A load test at expected peak before the sale.']]
    ],
    mistakes: ['Reading stock and then writing it in two steps.', 'Sending every page view and click to the database.', 'Forgetting to return unpaid reservations to stock.'],
    failures: ['Oversell after a cache failover loses recent decrements.', 'A retry storm creates duplicate reservations without idempotency keys.', 'Bots take the stock and real users see sold out instantly.'],
    tradeoffs: [['Redis counter', 'Very high reservation rates.', 'Strict guarantees with asynchronous replication.', 'Conditional SQL update or synchronously replicated store.'], ['Virtual waiting room', 'Demand far exceeds capacity.', 'Normal traffic where waiting annoys users.', 'Plain rate limiting with fast rejection.'], ['Ten-minute hold', 'Payments need time and 3-D Secure steps.', 'Stock should churn quickly to waiting buyers.', 'Shorter holds with a waitlist.']],
    revision: ['Never oversell: one atomic decrement-if-positive.', 'Static page on the CDN; small cached sold-out flag.', 'Virtual waiting room admits at a controlled rate.', 'Idempotency key plus unique (sale, user).', 'Expire unpaid holds once and return the unit.', 'Reconcile counter with the reservation table.'],
    docs: [doc('Redis · DECR', 'https://redis.io/docs/latest/commands/decr/'), doc('Redis · Scripting with Lua', 'https://redis.io/docs/latest/develop/interact/programmability/eval-intro/')]
  }
};
