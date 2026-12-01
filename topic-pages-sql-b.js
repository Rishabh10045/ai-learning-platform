// SQL & Databases, part B: locking and deadlocks, pagination, connection pools and transaction scope.
import { makePage, section, source } from './topic-pages-format-v2.js';
import { sqlCode } from './topic-pages-sql-code.js';

const pg = path => 'https://www.postgresql.org/docs/current/' + path;

export const sqlPagesB = {
  'sql-locking': makePage('sql-locking', {
    title: 'Row locks, optimistic vs pessimistic locking, and deadlocks',
    why: 'Concurrency in a Java backend is mostly concurrency in the database, because several application instances share one database. Interviewers ask how you stop double booking or overselling, when you use SELECT ... FOR UPDATE versus a version column, what a deadlock is and how you prevent and handle it. These answers show whether you have run real systems under load.',
    visual: 'Picture two cashiers reaching for the same last ticket. Pessimistic: the first puts a hand on it and the second waits. Optimistic: both fill in a form that says "ticket version 7", and the counter accepts only the first form; the second is told the version changed.',
    sections: [
      section('sql-locking-row', 'Row locks and SELECT ... FOR UPDATE',
        'Every UPDATE or DELETE takes a row lock on the rows it changes, held until the transaction ends. A second transaction that wants to change the same row waits. SELECT ... FOR UPDATE takes the same lock while reading, so you can read a row, decide in Java and update it without anyone changing it in between.',
        'Variants matter. FOR UPDATE NOWAIT fails immediately instead of waiting, which is useful for user-facing requests. FOR UPDATE SKIP LOCKED skips rows locked by others, which is the standard way to build a job queue on a table where several workers pick different jobs. FOR SHARE allows other readers to lock for share but blocks writers.',
        'In Spring Data JPA, @Lock(LockModeType.PESSIMISTIC_WRITE) on a repository method generates FOR UPDATE. Keep such transactions very short: lock, check, update, commit. A pessimistic lock held while calling a payment provider turns one slow provider into a queue of blocked requests.'),
      section('sql-locking-optimistic', 'Optimistic locking with a version column',
        'Optimistic locking takes no lock while reading. The row has a version number; the update says UPDATE seat SET owner = ?, version = version + 1 WHERE id = ? AND version = ? with the version that was read. If another transaction changed the row first, zero rows match and the application knows it lost the race.',
        'JPA supports this with @Version: Hibernate adds the version check to every update and throws OptimisticLockException (Spring: ObjectOptimisticLockingFailureException) when zero rows are updated. The caller then decides: show "seat already taken", or reload and retry if the operation can be safely repeated.',
        'Choose optimistic locking when conflicts are rare and you do not want lock waits, such as editing a profile or a long form. Choose pessimistic locking when conflicts are frequent on hot rows and retries would be wasteful, such as decrementing stock during a flash sale. A unique constraint is often better than both for "only one can exist" rules.'),
      section('sql-locking-deadlock', 'Deadlocks: cause, detection and prevention',
        'A deadlock happens when transaction A holds a lock B needs, and B holds a lock A needs. Neither can continue. PostgreSQL checks for cycles after deadlock_timeout (one second by default) and aborts one transaction with a deadlock error; MySQL InnoDB detects them immediately by default and rolls back the smaller transaction.',
        'The most common cause in Java services is locking rows in different orders: a transfer from account 1 to 2 locks 1 then 2, while a transfer from 2 to 1 locks 2 then 1. The fix is to always lock in a consistent order, for example by ascending id, or to lock all needed rows in one statement ordered by id.',
        'Even with care, deadlocks can happen, so treat them as a retryable error: catch the deadlock exception outside the transaction and retry a few times with jitter. Log the two queries involved (PostgreSQL logs them with log_lock_waits and the deadlock message) and fix the ordering at the source.')
    ],
    steps: ['500 requests read seat A1 at version 0', 'Each sends UPDATE ... WHERE id = A1 AND version = 0', 'The first update matches 1 row and sets version 1', 'The other 499 match 0 rows', 'Service maps 0 rows to 409 Conflict', 'Unique constraint backs it up at the schema level'],
    code: sqlCode['sql-locking'],
    mistakes: [
      'Using synchronized or a Java lock to protect database rows across several instances.',
      'Holding FOR UPDATE locks while calling slow remote services.',
      'Retrying an optimistic lock failure blindly in a loop for a user action that should just fail.',
      'Locking rows in a different order in different code paths.',
      'Forgetting the version column in a DTO round trip, so the check compares against the latest version.'
    ],
    failures: [
      'Two money transfers in opposite directions deadlock every few minutes at peak, and users see random 500 errors.',
      'A flash sale with optimistic locking on one stock row produces thousands of retries per second and melts the database.',
      'A job queue without SKIP LOCKED makes all workers wait on the same first row, so throughput stays at one worker.'
    ],
    tradeoffs: [
      ['Pessimistic (FOR UPDATE)', 'Hot rows with frequent conflicts, short transactions.', 'Long user think time or remote calls inside the transaction.', 'Optimistic locking, or a queue that serialises updates.'],
      ['Optimistic (@Version)', 'Rare conflicts, long forms, no lock waits wanted.', 'Very hot rows where most attempts would conflict.', 'Atomic UPDATE with a condition, or pessimistic locking.'],
      ['Conditional atomic UPDATE (WHERE stock > 0)', 'Counters and stock decrements in one statement.', 'When the decision needs data from several tables.', 'FOR UPDATE on the rows involved.']
    ],
    questions: [
      ['What is the difference between optimistic and pessimistic locking?', 'Pessimistic locks the row before changing it; optimistic checks a version at update time and fails if it changed.', 'With pessimistic locking, SELECT ... FOR UPDATE makes other writers wait until I commit. With optimistic locking, I read without a lock and update with WHERE version = the version I read, so zero updated rows means I lost the race. Optimistic suits rare conflicts and pessimistic suits hot rows.', 'Do not say optimistic locking means there is no concurrency control.',
        ['How does JPA implement optimistic locking?', 'With a @Version field that Hibernate checks and increments on every update.'],
        ['What exception do you get on conflict in Spring?', 'ObjectOptimisticLockingFailureException, wrapping the JPA OptimisticLockException.']],
      ['What does SELECT ... FOR UPDATE do?', 'It reads rows and locks them for update until the transaction ends.', 'Other transactions that try to update or lock those rows wait until I commit or roll back. It lets me read, decide in Java and write without a lost update. NOWAIT and SKIP LOCKED change the waiting behaviour.', 'Do not say it locks the whole table.',
        ['What does SKIP LOCKED do?', 'It skips rows locked by others, which lets several workers take different jobs from a queue table.'],
        ['What does NOWAIT do?', 'It fails immediately instead of waiting for the lock.']],
      ['How do two database transactions deadlock on row locks?', 'Two transactions each hold a lock the other needs, so neither can continue.', 'For example transaction A locks account 1 and waits for account 2, while B locks account 2 and waits for account 1. The database detects the cycle and aborts one of them with a deadlock error. The application should retry that transaction.', 'Do not confuse a deadlock with a slow query or a long lock wait.',
        ['How does PostgreSQL detect deadlocks?', 'It checks for a wait cycle after deadlock_timeout and aborts one transaction.'],
        ['Is a deadlock a bug?', 'Usually a design smell such as inconsistent lock order, but it must still be handled.']],
      ['How do you prevent deadlocks?', 'Lock rows in a consistent order, keep transactions short and lock everything needed up front.', 'I always lock rows in the same order, for example ascending id, in every code path. I keep transactions short and avoid user or network waits inside them. When several rows are needed I lock them in one statement ordered by id.', 'Do not rely only on the database to resolve deadlocks.',
        ['How would you lock two accounts for a transfer?', 'SELECT ... WHERE id IN (a, b) ORDER BY id FOR UPDATE.'],
        ['Do indexes matter for locking?', 'Yes; without an index an update may scan and lock far more rows, especially in MySQL.']],
      ['How do you handle a deadlock or lock failure in a Spring application?', 'Catch the specific exception outside the transaction and retry a few times with jitter.', 'Spring translates them into exceptions such as DeadlockLoserDataAccessException or CannotAcquireLockException. I retry the whole transactional method a bounded number of times with jittered backoff, using Spring Retry or a small loop in the caller. The method must be idempotent so that a retry does not double-apply anything.', 'Do not retry forever or inside the same transaction.',
        ['How do you investigate recurring deadlocks?', 'Read the database log for the two statements involved and fix the lock order.'],
        ['Which PostgreSQL setting logs lock waits?', 'log_lock_waits, which logs waits longer than deadlock_timeout.']],
      ['When would you prefer a conditional atomic UPDATE over any locking?', 'When the whole decision fits in one statement, such as decrementing stock if it is positive.', 'UPDATE product SET stock = stock - 1 WHERE id = ? AND stock > 0 does the check and the change atomically. If it updates zero rows the item is sold out. There is no read round trip and no long lock.', 'Do not read the stock in Java and then write the new value.',
        ['How do you know whether it succeeded?', 'Check the update count returned by JDBC or the repository method.'],
        ['What if you need the new value?', 'Use UPDATE ... RETURNING stock in PostgreSQL.']],
      ['How does locking interact with isolation levels?', 'Write locks are taken at every level; isolation controls what reads see.', 'Under any level an UPDATE locks the rows it changes and a second writer waits. Isolation decides which snapshot plain reads see and whether conflicts raise serialization errors. Under REPEATABLE READ in PostgreSQL, updating a row changed after my snapshot fails instead of waiting and continuing.', 'Do not say READ COMMITTED takes no locks.',
        ['Does a plain SELECT take row locks in PostgreSQL?', 'No; it reads from its snapshot without row locks.'],
        ['What are gap locks?', 'InnoDB locks on ranges between index records, used to prevent phantoms for locking reads.']],
      ['Scenario: 500 users try to book seat A1 at the same moment. Design the database side.', 'Unique constraint on (show_id, seat_no) plus an optimistic or conditional update, mapping failure to 409.', 'I put a unique constraint on the booking’s show and seat so a duplicate can never commit. The claim is a single conditional UPDATE or INSERT, and zero rows or a unique violation becomes 409 Conflict with a clear message. I load test it with hundreds of concurrent claims and assert exactly one booking.', 'Do not use a Java synchronized block in one instance.',
        ['Why not just FOR UPDATE?', 'It works but makes 499 requests wait in line just to fail.'],
        ['How do you show this to the user?', 'An immediate "seat just taken" message with refreshed seat availability.']],
      ['Scenario: two transfers in opposite directions deadlock at peak. Fix it.', 'Lock both accounts in a consistent order and retry deadlock victims.', 'The two code paths lock accounts in different orders, creating a cycle. I change the transfer to lock both rows in one SELECT ... FOR UPDATE ordered by account id, then update both. I also add a bounded retry for deadlock errors and an alert if they continue.', 'Do not just increase the lock timeout.',
        ['How do you prove the fix?', 'A concurrent test that runs opposite transfers in a loop and asserts no deadlocks.'],
        ['Would a ledger design help?', 'Yes, append-only ledger entries reduce contention on balance rows.']],
      ['Scenario: you need a job table processed by five worker instances without double processing. How?', 'Each worker claims jobs with SELECT ... FOR UPDATE SKIP LOCKED and marks them in the same transaction.', 'A worker selects a few pending jobs ordered by id with FOR UPDATE SKIP LOCKED, so other workers skip those rows. It marks them as processing or processes them and commits. A timeout column lets another worker pick up jobs whose worker crashed.', 'Do not let every worker select the first pending row without SKIP LOCKED.',
        ['What if processing takes minutes?', 'Commit the claim first with a lease time, then process outside the lock.'],
        ['When would you use a real queue instead?', 'At high volume or when you need fan-out, ordering per key or replay.']]
    ],
    revision: [
      'UPDATE and FOR UPDATE take row locks until commit.',
      'Optimistic: WHERE version = read version; zero rows means conflict.',
      'Pessimistic for hot rows, optimistic for rare conflicts.',
      'SKIP LOCKED for job queues, NOWAIT for fast failure.',
      'Deadlocks: consistent lock order, short transactions, bounded retries.',
      'Unique constraints are the final guard for "only one" rules.'
    ],
    docs: [source('PostgreSQL docs · Explicit locking', pg('explicit-locking.html')), source('PostgreSQL docs · Transaction isolation', pg('transaction-iso.html'))]
  }),

  'sql-pagination': makePage('sql-pagination', {
    title: 'Pagination: OFFSET versus keyset (seek) pagination',
    why: 'Every list API needs pagination, and the naive LIMIT/OFFSET approach becomes slow and inconsistent as data grows. Interviewers use this to check whether you understand how the database executes queries and how APIs behave under concurrent inserts. It also appears in system design rounds as "design the feed or order history API".',
    visual: 'Picture a long queue of people. OFFSET 10000 means counting 10,000 people from the front every time you want the next 20. Keyset means remembering the last person you saw and starting right after them.',
    sections: [
      section('sql-pagination-offset', 'Why OFFSET gets slow',
        'LIMIT 20 OFFSET 10000 asks the database to produce 10,020 rows in order and throw away the first 10,000. Even with an index on the sort column, the database walks every skipped entry. Page 1 is fast, page 500 is slow, and deep pages that crawlers or exports hit can load the database heavily.',
        'OFFSET is also inconsistent when data changes. If a new row is inserted at the top between page 1 and page 2, every row shifts down by one, so the last row of page 1 appears again on page 2. If a row is deleted, one row is skipped and never shown.',
        'OFFSET is still fine for small, mostly static data such as admin tables with a few hundred rows, or when users really need to jump to page 7. Know when it is good enough instead of always over-engineering.'),
      section('sql-pagination-keyset', 'Keyset pagination',
        'Keyset or seek pagination remembers the sort key of the last row and asks for rows after it: WHERE (created_at, id) < (:lastCreatedAt, :lastId) ORDER BY created_at DESC, id DESC LIMIT 20. With an index on (created_at, id), the database seeks directly to the position and reads only 20 rows, so page 1,000 costs the same as page 1.',
        'The sort must be deterministic and unique, which is why id is added as a tie-breaker. PostgreSQL supports row-value comparison (a, b) < (x, y) directly and can use a composite index for it. In databases without that, expand it to created_at < x OR (created_at = x AND id < y).',
        'The API returns a cursor, usually an opaque base64 token encoding the last sort values, rather than page numbers. Clients call next with the cursor. You lose "jump to page N", which most infinite-scroll and mobile UIs do not need anyway.'),
      section('sql-pagination-api', 'API and Spring Data details',
        'Spring Data’s Pageable with page and size uses OFFSET and also runs a COUNT query for total pages, which can be expensive on large tables. Slice avoids the count by fetching one extra row to know whether there is a next page. Recent Spring Data versions also offer keyset-based scrolling through ScrollPosition and Window.',
        'Design the response with items, a nextCursor (null at the end), and optionally a hasMore flag. Validate the cursor and the page size, cap the size (for example 100), and make filters part of the cursor so a client cannot change filters mid-scroll. For exports of millions of rows, use streaming or batch jobs instead of thousands of API pages.'),
      section('sql-pagination-java', 'Keyset in Java 21 with JDBC or JPA',
        'With JDBC the query is a prepared statement with two parameters for the last created_at and id and a LIMIT, and the next cursor is built from the last row of the result. A Java record such as record Cursor(Instant createdAt, long id) keeps the cursor typed; encode it to a URL-safe base64 string for the API and decode and validate it on the way in.',
        'With JPA, write a JPQL query with a where clause comparing created_at and id to the cursor values, an order by on both columns, and setMaxResults(size + 1); the extra row tells you whether hasMore is true without a count query. Check with EXPLAIN that the plan is an index scan on the composite index and that no sort node appears.')
    ],
    steps: ['Client requests the first page: no cursor', 'Server: ORDER BY created_at DESC, id DESC LIMIT 20', 'Server encodes last (created_at, id) as nextCursor', 'Client sends nextCursor', 'Server: WHERE (created_at, id) < cursor values, index seek', 'Returns next 20 rows and a new cursor'],
    code: sqlCode['sql-pagination'],
    mistakes: [
      'Using OFFSET for infinite scroll over a large, growing table.',
      'Sorting by a non-unique column without a tie-breaker, causing duplicates or gaps.',
      'Running a COUNT(*) on every page request of a huge table.',
      'Exposing raw database ids and sort values in a cursor that clients can tamper with.',
      'No maximum page size, allowing size=100000.'
    ],
    failures: [
      'A crawler requests page 50,000 of the product list repeatedly and the database CPU saturates.',
      'Users see the same order twice and miss another in their history because new orders arrive while scrolling.',
      'The total-count query on a 100-million-row table takes seconds on every request.'
    ],
    tradeoffs: [
      ['OFFSET pagination', 'Small tables, admin screens, jump-to-page needs.', 'Large or fast-changing tables and infinite scroll.', 'Keyset pagination with a cursor.'],
      ['Keyset pagination', 'Feeds, histories, large lists, stable performance.', 'When users must jump to arbitrary page numbers.', 'OFFSET with a capped maximum page.'],
      ['Exact total count', 'Small result sets where users need it.', 'Huge tables on every request.', 'Approximate counts, "100+" labels, or hasMore only.']
    ],
    questions: [
      ['How does LIMIT/OFFSET pagination work?', 'The database sorts, skips OFFSET rows, and returns LIMIT rows.', 'For LIMIT 20 OFFSET 40 the database produces 60 rows in order and discards the first 40. It is simple and supports jumping to any page. Its cost grows with the offset, and results shift when rows are inserted or deleted.', 'Do not say OFFSET lets the database jump directly to the row.',
        ['Does an index make OFFSET fast for deep pages?', 'It avoids a sort, but the database still walks all skipped index entries.'],
        ['Where is OFFSET acceptable?', 'Small, mostly static datasets or admin screens.']],
      ['What is keyset pagination?', 'Paging by remembering the last row’s sort key and seeking past it.', 'Instead of skipping rows, the query asks for rows after the last seen key, for example WHERE (created_at, id) < (last values) ORDER BY created_at DESC, id DESC LIMIT 20. With a matching composite index each page is a seek plus 20 reads. It stays fast and consistent on large, changing tables.', 'Do not call it cursor pagination over a database cursor held open between requests.',
        ['Why add id to the sort?', 'To make the order unique so no rows are duplicated or skipped on ties.'],
        ['What index does it need?', 'A composite index matching the sort, such as (created_at, id).']],
      ['Why does OFFSET pagination show duplicates or skip rows?', 'Rows shift between requests when data is inserted or deleted before the current position.', 'If a new row is added at the top after page 1, every row moves down, so the last row of page 1 reappears on page 2. If a row is deleted, the first row of the next page is skipped. Keyset pagination avoids this because it continues from a fixed key.', 'Do not blame the client for duplicates.',
        ['Can keyset pagination still miss new rows?', 'New rows above the cursor are not shown in that scroll; the client refreshes from the top to see them.'],
        ['How do you test pagination consistency?', 'Insert rows between page requests in a test and assert no duplicates or gaps.']],
      ['How do you design a cursor for an API?', 'An opaque, validated token encoding the last sort values and filters.', 'I encode the last created_at and id, plus a filter hash, into a base64 token, optionally signed so it cannot be tampered with. The API returns items and nextCursor, which is null at the end. The server validates the token and the page size limit on each request.', 'Do not expose raw SQL fragments or let clients send arbitrary sort columns.',
        ['Why include the filters in the cursor?', 'So a client cannot change filters mid-scroll and get inconsistent pages.'],
        ['Should cursors expire?', 'They can; old cursors usually still work with keyset since they only hold key values.']],
      ['What does Spring Data offer for pagination?', 'Page with a count query, Slice without a count, and keyset scrolling with ScrollPosition and Window.', 'A Page result runs the data query with OFFSET plus a COUNT query for total pages. Slice fetches one extra row to know if there is a next page and skips the count. Newer Spring Data versions support keyset scrolling, which avoids deep offsets.', 'Do not return Page from a huge table without thinking about the count query.',
        ['When is Slice enough?', 'When the UI only needs "load more", not total pages.'],
        ['How do you write keyset with plain JPA?', 'A query with a where clause on the last sort values and setMaxResults for the limit.']],
      ['How do you handle sorting by a non-unique column such as price?', 'Add a unique tie-breaker such as id to the sort and to the cursor.', 'Many products share a price, so ORDER BY price alone has no stable order between equal prices. I sort by price and id and keep both in the cursor, with an index on (price, id). The seek condition then compares both columns.', 'Do not paginate on a non-unique sort without a tie-breaker.',
        ['What if users can choose the sort column?', 'Support a fixed list of sorts, each with its own index and tie-breaker.'],
        ['How do NULL values affect it?', 'Define NULLS FIRST or LAST explicitly and include it in the seek logic.']],
      ['How do you show total counts on very large tables?', 'Avoid exact counts per request; use approximate counts, caching or hasMore.', 'COUNT(*) on a huge filtered table can be as costly as the data query. I show "1,000+" or use the planner’s estimate or a cached count updated periodically. Most infinite-scroll UIs only need hasMore.', 'Do not run COUNT(*) on every page request of a big table.',
        ['Where can you get an approximate count in PostgreSQL?', 'From planner statistics such as reltuples, or from EXPLAIN estimates.'],
        ['When is an exact count required?', 'Small filtered sets, billing or compliance reports.']],
      ['Scenario: the order history API uses OFFSET and deep pages time out. Redesign it.', 'Switch to keyset pagination on (created_at, id) with a cursor and a matching index.', 'I add an index on (user_id, created_at, id) and change the query to seek past the last (created_at, id) for that user. The API returns nextCursor instead of page numbers and caps the page size. Deep pages then cost the same as the first.', 'Do not just raise the database timeout.',
        ['How do you migrate clients that use page numbers?', 'Support both for a while, with page numbers capped, then deprecate them.'],
        ['What if the UI needs page numbers?', 'Keep OFFSET for the first few pages only and offer search or filters instead of deep paging.']],
      ['Scenario: a nightly export must read 50 million rows. Do you use the paginated API?', 'No; use a batch or streaming job that reads with keyset chunks or a server-side cursor.', 'Paging 50 million rows through the API wastes resources and risks timeouts. I would run a batch job that reads in keyset chunks, or streams with a JDBC fetch size, ideally from a read replica. Results go to a file in object storage with progress tracking so it can resume.', 'Do not loop over OFFSET pages in a script.',
        ['What does JDBC fetch size do?', 'It tells the driver to fetch rows in batches instead of loading everything into memory.'],
        ['How do you make the export resumable?', 'Record the last key processed and restart from it.']],
      ['Scenario: users report that items jump around while they scroll a feed. What is happening and how do you fix it?', 'Offset paging over changing data, or a non-deterministic sort; fix with keyset on a unique sort.', 'New items shift offsets, and a sort on score alone gives unstable order for ties. I move to keyset pagination with a unique tie-breaker, and for ranked feeds I may freeze the ranking snapshot for the session. New items are shown through a "new posts" banner at the top.', 'Do not reshuffle the whole feed on every page request.',
        ['What is a ranking snapshot?', 'Storing the ranked ids for a session so later pages come from the same order.'],
        ['How do you show new items without breaking the scroll?', 'Poll for newer items and show a banner the user taps to refresh from the top.']]
    ],
    revision: [
      'OFFSET walks and discards skipped rows; cost grows with depth.',
      'OFFSET shifts when rows are inserted or deleted, causing duplicates or gaps.',
      'Keyset: WHERE (sort, id) < last values ORDER BY sort, id LIMIT n.',
      'Composite index must match the sort; id is the tie-breaker.',
      'Return an opaque nextCursor; cap page size.',
      'Avoid COUNT(*) per request on huge tables; use Slice or hasMore.'
    ],
    docs: [source('PostgreSQL docs · LIMIT and OFFSET', pg('queries-limit.html')), source('Use The Index, Luke · Paging through results without OFFSET', 'https://use-the-index-luke.com/no-offset'), source('PostgreSQL docs · Multicolumn indexes', pg('indexes-multicolumn.html'))]
  }),

  'sql-pool': makePage('sql-pool', {
    title: 'Connection pools and transaction scope in Spring Boot',
    why: 'Pool exhaustion is one of the most common real production incidents in Spring Boot services: the app is up, CPU is low, but every request times out waiting for a database connection. Interviewers ask how HikariCP works, how to size it, and why long transactions or remote calls inside @Transactional are dangerous. Good answers show production experience.',
    visual: 'Picture a parking lot with five spaces in front of the database. Each request must park to talk to the database. If drivers park and then go shopping for 200 ms, the queue at the gate grows; if they park, do their 5 ms of work and leave, the same five spaces serve everyone.',
    sections: [
      section('sql-pool-hikari', 'What a connection pool does',
        'Opening a database connection costs a TCP handshake, TLS, authentication and session setup, often several milliseconds. A pool such as HikariCP, the Spring Boot default, keeps a fixed set of open connections and lends one to each transaction. When the transaction ends, the connection returns to the pool instead of closing.',
        'Key settings: maximumPoolSize (the most connections the pool will open), minimumIdle, connectionTimeout (how long a thread waits to borrow a connection before failing, 30 seconds by default), maxLifetime (retire connections before the database or a proxy kills them) and leakDetectionThreshold (log a warning when a connection is held too long).',
        'Metrics matter more than settings. HikariCP exposes active, idle and pending connections and connection acquire time through Micrometer, visible on the Actuator metrics endpoint. Pending threads above zero for long periods, or acquire time climbing, is the earliest signal of pool trouble.'),
      section('sql-pool-sizing', 'Sizing the pool',
        'Bigger is not better. A database server can only run so many queries in parallel efficiently, roughly related to its CPU cores and disks. The HikariCP pool-sizing guide gives a starting formula of connections = (core count × 2) + effective spindle count for the database server, and the main lesson is that small pools often give higher throughput than huge ones.',
        'Remember that the database limit is shared: ten application instances with a pool of 50 each means up to 500 connections, which can exceed max_connections and use lots of database memory. Size per-instance pools so the total across instances, plus admin and migration connections, fits comfortably. A proxy such as PgBouncer can multiplex many client connections over fewer server connections.',
        'Then load test. Measure throughput and p95 at different pool sizes; the right size is where throughput stops improving while acquire time stays low.'),
      section('sql-pool-scope', 'Transaction scope: keep it short',
        'With Spring, a connection is held for the whole @Transactional method. If that method calls a payment provider, sends an email or calls another microservice, the connection stays checked out for the full network call. Under load, all connections end up waiting on the slow dependency, and requests that only need a 2 ms query time out at connectionTimeout.',
        'Structure the code as short transactions around database work: validate input, call remote services outside the transaction, then open a short transaction to write the result. When you need both, use patterns such as the outbox (write intent in the transaction, call the remote service afterwards) or a saga. spring.jpa.open-in-view, which is enabled by default, keeps a session open for the whole web request and can hold connections longer; many teams disable it.',
        'Other leaks: streams or result sets that are not closed, and @Transactional on a method called from the same class (self-invocation) so it silently has no transaction. Leak detection and pool metrics catch these early.')
    ],
    steps: ['Request arrives on a Tomcat or virtual thread', 'Service enters @Transactional and borrows a connection', 'Fast SQL runs in about 5 ms', 'Bad: slow remote call while still holding the connection', 'Pool empty: new requests wait up to connectionTimeout', 'Good: remote call outside, short transaction, connection returned'],
    code: sqlCode['sql-pool'],
    mistakes: [
      'Raising maximumPoolSize to 200 to fix timeouts caused by long transactions.',
      'Calling remote services inside @Transactional methods.',
      'Ignoring the total connection count across all instances.',
      'Leaving open-in-view enabled without understanding it.',
      'Setting connectionTimeout very high so requests hang instead of failing fast.'
    ],
    failures: [
      'A payment provider slows to 3 seconds; booking transactions that call it hold all connections, and even the health and seat-map endpoints time out.',
      'Autoscaling adds instances during a spike, each with a large pool, and the database hits max_connections.',
      'A batch job opens a stream over a big query and never closes it, leaking a connection per run until the pool is empty.'
    ],
    tradeoffs: [
      ['Small pool per instance', 'Most services; protects the database and keeps throughput high.', 'Workloads with many slow but necessary queries.', 'Separate pool or service for slow reporting queries.'],
      ['Connection proxy (PgBouncer)', 'Many instances or serverless functions with many short connections.', 'When session features such as prepared statements or session variables are needed in transaction mode.', 'Right-size application pools without a proxy.'],
      ['Virtual threads with a small pool', 'High concurrency I/O-bound services on Java 21.', 'Assuming virtual threads remove the database bottleneck.', 'Keep the pool as the limit and add a bulkhead or semaphore.']
    ],
    questions: [
      ['What is a database connection pool, and why use one?', 'A set of reusable open connections, because opening connections per request is slow.', 'Creating a connection costs a network handshake, authentication and session setup. A pool such as HikariCP keeps connections open and lends one to each transaction, returning it afterwards. It also caps how many connections the service can open against the database.', 'Do not say the pool makes queries themselves faster.',
        ['Which pool does Spring Boot use by default?', 'HikariCP, unless another pool is on the classpath and configured.'],
        ['What happens when the pool is empty?', 'The thread waits up to connectionTimeout, then gets an exception.']],
      ['What are the important HikariCP settings?', 'maximumPoolSize, minimumIdle, connectionTimeout, maxLifetime and leakDetectionThreshold.', 'maximumPoolSize caps open connections and connectionTimeout limits how long a thread waits to borrow one. maxLifetime retires connections before the database or a firewall kills them. leakDetectionThreshold logs a stack trace when a connection is held suspiciously long.', 'Do not tune settings without looking at pool metrics.',
        ['Why set maxLifetime below the database or proxy timeout?', 'So the pool retires connections before they are killed underneath it.'],
        ['Which metrics show pool health?', 'Active, idle and pending connections, and acquire time.']],
      ['How do you size a connection pool?', 'Start small, based on database capacity and total instances, then load test.', 'The database can only run a limited number of queries in parallel, so the HikariCP guide suggests starting near core count times two plus spindles for the database server. I make sure the total across all instances fits under max_connections with headroom. Then I load test and pick the size where throughput stops improving.', 'Do not set the pool to the number of request threads.',
        ['Why can a bigger pool reduce throughput?', 'Too many parallel queries cause context switching and lock and I/O contention on the database.'],
        ['How do autoscaling instances affect sizing?', 'Total connections grow with instances, so per-instance pools must account for the maximum instance count.']],
      ['Why is calling a remote service inside @Transactional dangerous?', 'The connection stays borrowed for the whole network call, so a slow dependency exhausts the pool.', 'A @Transactional method holds its connection from start to commit. If it waits 2 seconds on a payment provider, that connection is unavailable to everyone else for 2 seconds. Under load the pool empties and even fast queries time out.', 'Do not wrap a whole controller flow in one transaction.',
        ['How do you restructure it?', 'Do the remote call outside, then a short transaction for the database write, or use an outbox.'],
        ['How do you detect it in production?', 'Pending connections and acquire time rise while database CPU stays low.']],
      ['What is open-in-view, and should you disable it?', 'It keeps the JPA session open for the whole web request; many teams disable it.', 'Spring Boot enables spring.jpa.open-in-view by default so lazy loading works in controllers and views. It keeps a persistence context, and often a connection, alive longer than the service method needs. Disabling it forces explicit fetching in the service layer, which also makes N+1 queries easier to spot.', 'Do not disable it without fixing the lazy-loading exceptions it reveals.',
        ['What error appears after disabling it?', 'LazyInitializationException where code touched lazy associations outside a transaction.'],
        ['How do you fix those errors properly?', 'Fetch what the response needs in the service with join fetch, entity graphs or DTO projections.']],
      ['How do you find a connection leak?', 'Enable leak detection, watch active connections that never return, and check code paths that open streams or connections manually.', 'I set leakDetectionThreshold so HikariCP logs the stack trace of code holding a connection too long. Active connections that grow and never drop point to a leak. Common causes are unclosed result streams, manual DataSource use without try-with-resources, and long batch loops inside one transaction.', 'Do not just restart the service and move on.',
        ['How do you close JDBC resources safely in Java?', 'With try-with-resources on Connection, Statement and ResultSet.'],
        ['What about Spring Data streams?', 'Consume them inside a transaction and close the Stream with try-with-resources.']],
      ['Do virtual threads in Java 21 remove the need to tune the pool?', 'No; they make waiting cheap, but the database and pool are still the limit.', 'Virtual threads let thousands of requests wait without blocking platform threads. But they all still need a database connection, so the pool becomes the visible bottleneck faster. I keep the pool sized for the database and may add a semaphore or bulkhead to fail fast instead of queuing thousands of waiting requests.', 'Do not raise the pool to thousands because threads are now cheap.',
        ['What is pinning, and why does it matter here?', 'A virtual thread stuck to its carrier inside synchronized blocks; some older drivers pinned during I/O.'],
        ['How do you protect the database from a spike?', 'A small pool, a short connectionTimeout and load shedding at the edge.']],
      ['Scenario: CPU is low, the database looks fine, but requests time out with "Connection is not available, request timed out". Diagnose.', 'Pool exhaustion: connections are held too long, likely by a slow call inside a transaction or a leak.', 'I check HikariCP metrics for active connections at the max and pending threads, then take thread dumps to see where threads holding connections are waiting. Typically they sit in an HTTP call or a lock inside a @Transactional method. The fix is to move the slow call out of the transaction and add timeouts.', 'Do not just double maximumPoolSize.',
        ['What does a thread dump show here?', 'Many threads waiting in HikariPool.getConnection and a few holding connections while blocked elsewhere.'],
        ['What short-term mitigation helps?', 'Timeouts on the slow dependency and a circuit breaker, while you fix the transaction scope.']],
      ['Scenario: after autoscaling to 30 instances, the database rejects connections. What happened and what do you change?', 'Total connections exceeded max_connections; reduce per-instance pools or add a pooler like PgBouncer.', 'Each instance kept a pool of, say, 20, so 30 instances wanted 600 connections, above the database limit. I would reduce per-instance pool size to fit the maximum instance count, cap autoscaling, or put PgBouncer in front in transaction mode. I would also alert on total database connections.', 'Do not raise max_connections on the database without checking memory.',
        ['Why not just raise max_connections?', 'Each connection uses server memory and adds contention; throughput can drop.'],
        ['What changes with PgBouncer transaction mode?', 'Session state such as temporary tables and some prepared statement setups cannot be relied on.']],
      ['Scenario: a reporting query takes 20 seconds and shares the pool with the booking API. What do you do?', 'Isolate it: separate pool or read replica for reporting, and optimise the query.', 'A 20-second query holds a connection that booking requests need, so a few reports can starve the API. I would route reporting to a read replica with its own small pool, or a separate service, and set a statement timeout. Then I optimise the query with EXPLAIN and indexes or a precomputed table.', 'Do not let long analytical queries share the OLTP pool.',
        ['How do you set a statement timeout?', 'statement_timeout in PostgreSQL per role or session, or query timeout in JDBC or JPA.'],
        ['What is a bulkhead?', 'Separate resource pools so one workload cannot exhaust resources another needs.']]
    ],
    revision: [
      'HikariCP lends open connections; connectionTimeout limits the wait.',
      'Small pools often beat big ones; total across instances must fit the database.',
      'A @Transactional method holds its connection until commit.',
      'Never hold a connection across network calls; use short transactions or an outbox.',
      'Watch active, pending and acquire-time metrics.',
      'Virtual threads make waiting cheap, not the database bigger.'
    ],
    docs: [source('HikariCP wiki · About pool sizing', 'https://github.com/brettwooldridge/HikariCP/wiki/About-Pool-Sizing'), source('Java 21 API · java.sql.Connection', 'https://docs.oracle.com/en/java/javase/21/docs/api/java.sql/java/sql/Connection.html')]
  })
};
