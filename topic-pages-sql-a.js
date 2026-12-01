// SQL & Databases, part A: indexes, query plans, isolation and MVCC. PostgreSQL is the reference database.
import { makePage, section, source } from './topic-pages-format-v2.js';
import { sqlCode } from './topic-pages-sql-code.js';

const pg = path => 'https://www.postgresql.org/docs/current/' + path;
const luke = source('Use The Index, Luke · Concatenated (composite) keys', 'https://use-the-index-luke.com/sql/where-clause/the-equals-operator/concatenated-keys');

export const sqlPagesA = {
  'sql-indexes': makePage('sql-indexes', {
    title: 'B-tree, composite and covering indexes',
    why: 'Most slow endpoints in a Java backend are slow because of the database, and most database slowness is a missing or wrong index. For a 5-year engineer interviewers expect more than "add an index": they want to hear how a B-tree works, why column order in a composite index matters, when an index is not used, and what indexes cost on writes.',
    visual: 'Picture a phone book sorted by (city, surname). Finding everyone named Sharma in Pune is a quick seek and a short walk. Finding every Sharma in any city means reading the whole book, because the book is not sorted by surname first.',
    sections: [
      section('sql-indexes-btree', 'How a B-tree index finds a row',
        'A B-tree index is a balanced tree of pages kept in sorted key order. The database starts at the root page, follows pointers through a few internal pages and reaches a leaf page that holds the key and a pointer to the table row (in PostgreSQL, a tuple id; in MySQL InnoDB, the primary key). Because the tree is balanced and each page holds hundreds of keys, even a table with hundreds of millions of rows needs only three or four page reads to find one key.',
        'Leaf pages are linked in key order, so after the first seek the database can walk forward cheaply. That is why a B-tree supports equality, range conditions (BETWEEN, <, >), ORDER BY on the indexed columns and prefix LIKE such as \'abc%\'. It does not help with a leading wildcard (\'%abc\') or with a function applied to the column unless you build an expression index on that function.',
        'The cost is on writes. Every INSERT adds a key to every index on the table, every UPDATE of an indexed column moves a key, and every index uses disk and memory. Five unnecessary indexes on a hot write table can noticeably slow inserts and increase vacuum work, so each index must earn its place with a real query.'),
      section('sql-indexes-composite', 'Composite indexes and the leftmost-prefix rule',
        'A composite index on (show_id, seat_no) is sorted by show_id first and by seat_no within each show. It can serve WHERE show_id = ? and WHERE show_id = ? AND seat_no = ?, and a range on the last used column, because those are prefixes of the sort order. It cannot seek for WHERE seat_no = ? alone, because rows with the same seat number are scattered across all shows.',
        'Column order rule of thumb: put columns used with equality first, then the column used for a range or ORDER BY. For WHERE tenant_id = ? AND created_at > ? ORDER BY created_at, the index (tenant_id, created_at) lets the database seek to the tenant, start at the date and return rows already sorted. The reverse order (created_at, tenant_id) would scan all tenants in the date range.',
        'Selectivity matters, but less than people think for composite indexes: equality columns can be in any order among themselves for an equality-only query. What matters most is matching the queries you actually run. Design indexes from the slow query log or from the query patterns of an endpoint, not from the table definition.'),
      section('sql-indexes-covering', 'Covering indexes and index-only scans',
        'If an index contains every column a query needs, the database can answer from the index alone without visiting the table: an index-only scan. In PostgreSQL you can add non-key payload columns with INCLUDE, for example CREATE INDEX ON booking (user_id, created_at) INCLUDE (status, amount), so a "my recent bookings" list never touches the table heap.',
        'In PostgreSQL an index-only scan still checks the visibility map to know whether each row version is visible to all transactions; on a table that is updated heavily and not vacuumed recently, it falls back to heap visits. In MySQL InnoDB, secondary indexes always contain the primary key, so a covering index avoids the second lookup into the clustered index.',
        'Covering indexes trade write cost and size for read speed. Use them for a small number of very hot read queries, and measure with EXPLAIN (ANALYZE, BUFFERS) that heap fetches actually dropped.'),
      section('sql-indexes-when-not', 'When the database ignores your index',
        'The planner uses statistics to estimate how many rows match. If a condition matches a large fraction of the table, a sequential scan is cheaper than thousands of random index lookups, so the index is ignored on purpose. Stale statistics can also mislead the planner; ANALYZE refreshes them.',
        'Common self-inflicted causes: wrapping the column in a function (WHERE lower(email) = ?) without an expression index, comparing different types so an implicit cast is applied to the column, a leading wildcard LIKE, OR conditions across different columns, and a composite index whose first column is not in the WHERE clause. Each of these turns a seek into a scan.')
    ],
    steps: ['Query arrives: WHERE show_id = 42 AND status = FREE', 'Planner estimates rows from statistics', 'Seek the B-tree root → internal page → leaf for show_id 42', 'Walk linked leaf pages while show_id = 42', 'Fetch table rows (or answer from a covering index)', 'Filter status, return rows'],
    code: sqlCode['sql-indexes'],
    mistakes: [
      'Adding an index per column instead of one composite index that matches the query.',
      'Putting the range column before the equality column in a composite index.',
      'Applying a function to an indexed column and expecting the index to be used.',
      'Indexing low-selectivity boolean columns alone.',
      'Never removing unused indexes on hot write tables.'
    ],
    failures: [
      'A new endpoint filters by a column that is the second key of a composite index; it does a full scan and the database CPU hits 100 percent at peak.',
      'A migration adds three indexes to a 200-million-row table without CONCURRENTLY, blocking writes for minutes.',
      'An ORM query adds lower() around an email column, silently disabling the unique index lookup and slowing login.'
    ],
    tradeoffs: [
      ['Composite index (equality columns, then range)', 'Hot queries with a fixed filter and sort pattern.', 'When queries filter on many different column combinations.', 'Several smaller indexes, or a search engine for ad-hoc filters.'],
      ['Covering index with INCLUDE', 'A very hot read path where heap visits dominate.', 'Write-heavy tables or wide payload columns.', 'Accept heap fetches, or cache the read model.'],
      ['Partial index (WHERE status = \'ACTIVE\')', 'Queries always target a small subset of rows.', 'When the subset is most of the table.', 'A normal composite index with the status column.']
    ],
    questions: [
      ['What is a database index?', 'A separate sorted structure that lets the database find rows without scanning the whole table.', 'An index is usually a B-tree kept in key order, with leaf entries pointing to the table rows. The database seeks from the root to a leaf in a few page reads instead of reading every row. It speeds reads at the cost of extra work on every write.', 'Do not say an index makes every query faster.',
        ['What does an index cost?', 'Disk and memory, plus extra work on every insert, update of indexed columns and delete.'],
        ['Which queries can a B-tree serve?', 'Equality, ranges, ORDER BY on the indexed columns and prefix LIKE.']],
      ['What is the leftmost-prefix rule?', 'A composite index can only seek on a prefix of its columns, starting from the first.', 'An index on (a, b, c) is sorted by a, then b, then c. It helps conditions on a, on a and b, or on a, b and c, but not on b or c alone. That is why column order must follow the queries you run.', 'Do not claim the order of columns in a composite index does not matter.',
        ['Index (a, b): does WHERE b = ? use it?', 'Not for a seek; at best the planner scans the whole index, which is often no better than the table.'],
        ['Does WHERE a = ? ORDER BY b benefit?', 'Yes, rows come back already sorted by b within a, so no sort step is needed.']],
      ['How do you choose the column order of a composite index?', 'Equality columns first, then the range or sort column.', 'I look at the real query: columns compared with = go first, then the column used in a range or ORDER BY. For a filter on one tenant with a date range sorted by date, I build (tenant_id, created_at). The database can then seek to the tenant and read rows already in date order.', 'Do not order columns only by cardinality without looking at the queries.',
        ['What if two queries need different orders?', 'Check if one index can serve both; otherwise create two, and weigh the write cost.'],
        ['How does cardinality influence the order?', 'Among equality columns it matters little; it matters more for which index the planner prefers.']],
      ['What is a covering index?', 'An index that contains every column a query needs, so the table is not read.', 'If the index holds the filter columns and the selected columns, the database can do an index-only scan. In PostgreSQL I add payload columns with INCLUDE so they are stored without being part of the key. It is powerful for hot read paths but makes the index larger and writes slower.', 'Do not add every column of the table to an index.',
        ['Why can an index-only scan still read the heap in PostgreSQL?', 'It must check visibility; pages not marked all-visible by vacuum need a heap check.'],
        ['How is this different in MySQL InnoDB?', 'Secondary indexes store the primary key, and a covering index avoids the second lookup into the clustered index.']],
      ['Why might the database not use an index you created?', 'The planner thinks a scan is cheaper, statistics are stale, or the query cannot use the index.', 'If a condition matches a big fraction of rows, a sequential scan beats many random lookups, so the planner skips the index on purpose. Stale statistics can cause wrong estimates, so I run ANALYZE and compare estimated and actual rows in EXPLAIN ANALYZE. Functions on the column, type casts, leading wildcards and a missing leftmost column also prevent index use.', 'Do not force the index with hints before understanding the plan.',
        ['How do you fix WHERE lower(email) = ?', 'Create an expression index on lower(email) or store a normalised column.'],
        ['What does ANALYZE do?', 'It refreshes table statistics that the planner uses to estimate row counts.']],
      ['What does an index cost on writes, and how do you find unused indexes?', 'Every insert, delete and update of an indexed column changes each index; unused ones are visible in statistics views.', 'Each index adds a write per change, extra WAL and more vacuum work, so a hot table with many indexes inserts slower. In PostgreSQL I check pg_stat_user_indexes for indexes with zero or very low idx_scan over a representative period. I drop them after confirming no rare report or job depends on them.', 'Do not drop an index just because it was unused for one day.',
        ['What is a HOT update in PostgreSQL?', 'An update that touches no indexed column and can stay on the same page, avoiding index writes.'],
        ['How do you add an index on a big table safely?', 'CREATE INDEX CONCURRENTLY in PostgreSQL, during low traffic, watching replication lag.']],
      ['How do clustered and non-clustered indexes differ?', 'A clustered index stores the table rows in key order; a non-clustered index points to rows stored elsewhere.', 'In MySQL InnoDB the primary key is the clustered index, so rows live in primary key order and secondary indexes store the primary key. PostgreSQL stores rows in a heap and every index points to a tuple location, and CLUSTER reorders once without maintaining it. This affects range scans on the primary key and the cost of wide primary keys.', 'Do not say PostgreSQL keeps tables clustered automatically.',
        ['Why is a random UUID primary key costly in InnoDB?', 'Inserts land at random places in the clustered index, causing page splits and poor cache use.'],
        ['What is a good alternative?', 'A time-ordered id such as a UUID v7 or a sequence-based bigint.']],
      ['Scenario: the "my bookings" endpoint is slow. Query: WHERE user_id = ? ORDER BY created_at DESC LIMIT 20. What do you do?', 'Check the plan, then add a composite index on (user_id, created_at) and verify.', 'I run EXPLAIN (ANALYZE, BUFFERS) and probably see a scan or a sort of all the user’s bookings. An index on (user_id, created_at DESC) lets the database seek to the user and read the newest 20 rows in order without sorting. If it is very hot I add the selected columns with INCLUDE and confirm heap fetches drop.', 'Do not just add separate indexes on user_id and created_at.',
        ['Do you need DESC in the index definition?', 'Not for a single column order; a B-tree can be read backwards, but mixed directions need it.'],
        ['How do you prove the fix?', 'Compare EXPLAIN ANALYZE timing and buffers before and after, then watch p95 in production.']],
      ['Scenario: a login query uses WHERE lower(email) = lower(?) and is slow despite a unique index on email. Fix it.', 'The function on the column disables the index; add an expression index or store a normalised email.', 'A unique index on email cannot serve lower(email) because the index stores the original values. I would create a unique index on lower(email), or store email already lowercased with a check constraint, or use the citext type in PostgreSQL. Then I confirm with EXPLAIN that the plan is an index scan.', 'Do not remove the lower() call and break case-insensitive login.',
        ['What else does a unique index on lower(email) give you?', 'It prevents duplicate accounts that differ only in letter case.'],
        ['What is citext?', 'A PostgreSQL extension type that compares text case-insensitively.']],
      ['Scenario: a 300-million-row table needs a new index in production. How do you roll it out?', 'Build it concurrently in a quiet window, watch load and replication, and verify the plan.', 'I use CREATE INDEX CONCURRENTLY so writes are not blocked, scheduled outside peak hours. I watch CPU, I/O and replica lag during the build, and check afterwards that the index is valid because a failed concurrent build leaves an invalid index. Then I confirm the target query uses it before removing any older index.', 'Do not run a plain CREATE INDEX on a hot table during business hours.',
        ['What happens if a concurrent build fails?', 'It leaves an INVALID index that must be dropped and rebuilt.'],
        ['How do schema migration tools fit in?', 'Flyway or Liquibase run the statement; concurrent builds must run outside a transaction block.']]
    ],
    revision: [
      'B-tree: root → internal → leaf in a few page reads; leaves are linked in order.',
      'Composite index: equality columns first, then range or ORDER BY.',
      'Leftmost prefix: (a, b) cannot seek on b alone.',
      'Covering index with INCLUDE enables index-only scans.',
      'Functions on columns, casts and leading wildcards block index use.',
      'Every index costs writes; drop unused ones after checking statistics.'
    ],
    docs: [source('PostgreSQL docs · Index types', pg('indexes-types.html')), source('PostgreSQL docs · Multicolumn indexes', pg('indexes-multicolumn.html')), source('PostgreSQL docs · Index-only scans and covering indexes', pg('indexes-index-only-scans.html')), luke]
  }),

  'sql-isolation': makePage('sql-isolation', {
    title: 'Transaction isolation levels and MVCC',
    why: 'Isolation questions separate engineers who have debugged real concurrency bugs from those who memorised a table. Interviewers ask about dirty reads, non-repeatable reads, phantoms, lost updates and write skew, and how PostgreSQL or MySQL actually implement isolation with MVCC. In a booking or payments system the wrong level means double bookings or wrong balances.',
    visual: 'Picture each row as a stack of dated versions. Every transaction carries a snapshot photo taken at a moment; it reads the newest version that was committed before the photo. Writers add a new version on top instead of overwriting the old one.',
    sections: [
      section('sql-isolation-anomalies', 'The anomalies isolation protects against',
        'Dirty read: reading data another transaction has written but not committed. Non-repeatable read: reading the same row twice in one transaction and getting different values because someone committed in between. Phantom read: running the same range query twice and seeing new rows. Lost update: two transactions read a value, both compute a new value and write, and one update disappears. Write skew: two transactions read overlapping data, each makes a decision that is valid alone, and together they break a rule, such as two doctors both going off call.',
        'The SQL standard defines four levels: READ UNCOMMITTED, READ COMMITTED, REPEATABLE READ and SERIALIZABLE, by which anomalies they forbid. Real databases differ from the standard table. PostgreSQL never allows dirty reads, its REPEATABLE READ also prevents phantoms because it is snapshot isolation, and its SERIALIZABLE uses serializable snapshot isolation that aborts transactions which could produce a non-serializable result.',
        'Defaults matter in interviews: PostgreSQL and Oracle default to READ COMMITTED, MySQL InnoDB defaults to REPEATABLE READ. Spring’s @Transactional uses the database default unless you set isolation explicitly.'),
      section('sql-isolation-mvcc', 'How MVCC works',
        'Multi-version concurrency control keeps several versions of a row. In PostgreSQL each row version stores the id of the transaction that created it and the one that deleted or replaced it. A transaction’s snapshot records which transactions were committed when it was taken, and a row version is visible if its creator committed before the snapshot and it was not replaced by a transaction visible in the snapshot.',
        'The big win is that readers do not block writers and writers do not block readers: a SELECT reads an older visible version while an UPDATE creates a new one. Writers still block other writers on the same row, because only one transaction can replace a given version; the second waits for the first to commit or roll back.',
        'Old versions must be cleaned up. PostgreSQL’s VACUUM removes versions no snapshot can see any more; a long-running transaction holds back that cleanup and causes table bloat. MySQL InnoDB keeps old versions in undo logs, and long transactions there grow the history list in the same way.'),
      section('sql-isolation-levels', 'Snapshot per statement versus per transaction',
        'Under READ COMMITTED, PostgreSQL takes a new snapshot for each statement, so two SELECTs in one transaction can see different committed data. Under REPEATABLE READ it takes one snapshot at the first statement and keeps it, so repeated reads are stable; if the transaction then tries to update a row changed by someone else since the snapshot, it fails with a serialization error and must be retried.',
        'Lost updates are the classic bug in Java services: read the balance in Java, add 100, write it back. Under READ COMMITTED two requests can both read 500 and both write 600. Fixes are an atomic update (SET balance = balance + 100), a row lock with SELECT ... FOR UPDATE, an optimistic version column, or a higher isolation level with retries.',
        'Write skew needs SERIALIZABLE, explicit locks on the rows that represent the rule, or a constraint that encodes the rule. For seat booking, a unique constraint on (show_id, seat_no) in a bookings table is the simplest and strongest guard.')
    ],
    steps: ['T1 begins and takes snapshot S1', 'T1 reads price = 250 (version from tx 100)', 'T2 updates price to 300: new version, uncommitted', 'T1 still sees 250 (T2 not in S1)', 'T2 commits', 'READ COMMITTED: next statement sees 300; REPEATABLE READ: still 250'],
    code: sqlCode['sql-isolation'],
    mistakes: [
      'Believing READ COMMITTED prevents lost updates.',
      'Reading a value in Java and writing back a computed value without a lock, version or atomic SQL.',
      'Raising isolation to SERIALIZABLE without adding retry logic for serialization failures.',
      'Keeping transactions open while calling remote services, which blocks vacuum and holds locks.',
      'Assuming MySQL and PostgreSQL behave the same at REPEATABLE READ.'
    ],
    failures: [
      'Two concurrent wallet top-ups both read 500 and write 600; one top-up is lost and support tickets follow.',
      'A reporting transaction left open for hours prevents VACUUM, the bookings table bloats and queries slow down.',
      'After switching to SERIALIZABLE, error rates jump because the code never retries serialization failures.'
    ],
    tradeoffs: [
      ['READ COMMITTED + atomic updates or row locks', 'Most OLTP services; simple and fast.', 'Multi-step invariants spanning several rows.', 'SERIALIZABLE with retries, or a constraint.'],
      ['REPEATABLE READ (snapshot isolation)', 'Consistent reads across several queries, for example reports inside a transaction.', 'When write skew can break a business rule.', 'SERIALIZABLE or explicit locking on the rule rows.'],
      ['SERIALIZABLE', 'Complex invariants where correctness beats throughput.', 'Very hot rows with many conflicting writers.', 'Redesign so a single row or a constraint holds the invariant.']
    ],
    questions: [
      ['What are the four standard isolation levels?', 'READ UNCOMMITTED, READ COMMITTED, REPEATABLE READ and SERIALIZABLE.', 'They are defined by which anomalies they forbid: dirty reads, non-repeatable reads and phantoms. Real databases implement them differently, for example PostgreSQL never allows dirty reads. PostgreSQL defaults to READ COMMITTED and MySQL InnoDB to REPEATABLE READ.', 'Do not say the levels behave identically in every database.',
        ['Which level does Spring use by default?', 'The database default, unless @Transactional sets isolation explicitly.'],
        ['What is a dirty read?', 'Reading another transaction’s uncommitted change.']],
      ['What is MVCC?', 'Multi-version concurrency control: the database keeps row versions so readers see a consistent snapshot without blocking writers.', 'Each write creates a new row version tagged with its transaction, and each transaction reads the versions visible in its snapshot. Readers and writers therefore do not block each other, while two writers on the same row still serialise. Old versions are cleaned up later by VACUUM in PostgreSQL or purge in InnoDB.', 'Do not say MVCC means there are no locks at all.',
        ['Why does a long transaction hurt an MVCC database?', 'Old versions it might need cannot be removed, so tables and undo logs bloat.'],
        ['What does VACUUM do?', 'Removes dead row versions and updates the visibility map and free space.']],
      ['What is the difference between a non-repeatable read and a phantom read?', 'A non-repeatable read changes an existing row between reads; a phantom adds or removes rows in a range.', 'If I read seat A1 twice and its status changed, that is a non-repeatable read. If I count free seats twice and a new seat row appears, that is a phantom. In PostgreSQL, REPEATABLE READ prevents both because the whole transaction uses one snapshot.', 'Do not mix up the two.',
        ['Does MySQL REPEATABLE READ prevent phantoms?', 'For consistent reads yes via the snapshot, and locking reads use gap or next-key locks.'],
        ['Why do phantoms matter for business rules?', 'A rule like "at most 10 bookings" can be broken by rows inserted after the check.']],
      ['What is a lost update, and how do you prevent it?', 'Two transactions read, compute and write the same value, and one write disappears.', 'It happens when Java code reads a value, changes it in memory and writes it back. I prevent it with an atomic UPDATE such as balance = balance + ?, a row lock with SELECT ... FOR UPDATE, or an optimistic version column. READ COMMITTED alone does not prevent it.', 'Do not rely on synchronized in Java; several instances share one database.',
        ['Which fix do you prefer for a counter?', 'An atomic UPDATE in SQL, because it is one statement and needs no extra round trip.'],
        ['When is optimistic locking better than FOR UPDATE?', 'When conflicts are rare and you want no lock waits; conflicts return an error the caller handles.']],
      ['What is write skew, and which isolation level prevents it?', 'Two transactions read overlapping data and write different rows, together breaking a rule; SERIALIZABLE prevents it.', 'Classic example: two doctors each check that someone else is on call and both go off call. Snapshot isolation allows it because they update different rows. SERIALIZABLE in PostgreSQL detects the dangerous pattern and aborts one, or I lock the rows representing the rule or encode it as a constraint.', 'Do not claim REPEATABLE READ prevents write skew in PostgreSQL.',
        ['How would you prevent write skew without SERIALIZABLE?', 'SELECT ... FOR UPDATE on the rows the rule depends on, or a constraint.'],
        ['What must the application do under SERIALIZABLE?', 'Retry the whole transaction when it gets a serialization failure.']],
      ['How does PostgreSQL decide which row version a transaction sees?', 'By comparing each version’s creating and deleting transaction ids with the transaction’s snapshot.', 'Every row version records the transaction that created it and the one that deleted or replaced it. A version is visible if its creator committed before the snapshot and its deleter did not. Under READ COMMITTED a new snapshot is taken per statement, and under REPEATABLE READ one per transaction.', 'Do not say the latest committed version is always returned.',
        ['What are xmin and xmax?', 'The system columns holding the creating and deleting transaction ids of a row version.'],
        ['Why can an UPDATE under REPEATABLE READ fail?', 'If the row changed after the snapshot, PostgreSQL raises a serialization error instead of overwriting it.']],
      ['How do you set isolation in Spring, and what should the code do on failure?', 'Use @Transactional(isolation = ...) and retry the whole transaction on serialization failures.', 'I set @Transactional(isolation = Isolation.SERIALIZABLE) only on the methods that need it. Serialization failures come back as exceptions such as CannotAcquireLockException or a PessimisticLockingFailureException subtype, so I wrap the service call in a bounded retry with backoff, outside the transactional method. The retried method must be safe to run again, which usually means it is idempotent.', 'Do not put the retry inside the same transaction.',
        ['Why must the retry be outside the transactional method?', 'A failed transaction is rolled back and cannot continue; a fresh transaction must start.'],
        ['How many retries are reasonable?', 'A small number such as three, with jittered backoff, then fail clearly.']],
      ['Scenario: two users top up the same wallet at the same moment and one top-up is lost. Diagnose and fix.', 'It is a lost update from read-modify-write; use an atomic UPDATE, a row lock or a version column.', 'The code probably reads the balance through JPA, adds the amount in Java and saves, under READ COMMITTED. I would change it to UPDATE wallet SET balance = balance + ? WHERE id = ?, or use @Version for optimistic locking with a retry. I would also add a ledger table of top-ups with a unique idempotency key so the balance can be audited.', 'Do not fix it with a Java lock in one instance.',
        ['How do you reproduce it in a test?', 'Run two concurrent top-ups against a real database, for example with Testcontainers and a latch.'],
        ['Why add a ledger table?', 'It records every change and lets you recompute or audit the balance.']],
      ['Scenario: a nightly report runs inside one long REPEATABLE READ transaction and the database gets slower every night. Why?', 'The long snapshot blocks cleanup of old versions, so tables bloat.', 'While the report transaction is open, VACUUM cannot remove row versions newer than its snapshot, so dead tuples pile up on busy tables. Queries then read more pages and slow down. I would run the report on a read replica or in smaller transactions, and monitor long-running transactions.', 'Do not blame the report query plan alone.',
        ['How do you find long-running transactions in PostgreSQL?', 'Query pg_stat_activity for old xact_start values.'],
        ['What setting can protect against forgotten transactions?', 'idle_in_transaction_session_timeout, which ends sessions idle inside a transaction.']],
      ['Scenario: you must guarantee that a seat is never booked twice. Which isolation level do you choose?', 'Isolation level alone is not the best tool; a unique constraint guarantees it at any level.', 'I add a unique constraint on (show_id, seat_no) in the bookings table, so the second insert fails no matter the isolation level or number of instances. The service maps that violation to a clear "seat already taken" response. Isolation levels and locks then only matter for the user experience, such as holds.', 'Do not rely on a check-then-insert in Java under READ COMMITTED.',
        ['What exception does Spring raise for a unique violation?', 'A DataIntegrityViolationException, often wrapping a DuplicateKeyException.'],
        ['How do you test it?', 'Fire many concurrent bookings for one seat and assert exactly one succeeds.']]
    ],
    revision: [
      'Anomalies: dirty read, non-repeatable read, phantom, lost update, write skew.',
      'PostgreSQL default READ COMMITTED; MySQL InnoDB default REPEATABLE READ.',
      'MVCC: row versions plus snapshots; readers do not block writers.',
      'READ COMMITTED: snapshot per statement; REPEATABLE READ: per transaction.',
      'Lost update fixes: atomic UPDATE, FOR UPDATE, version column.',
      'SERIALIZABLE needs retries; constraints are the strongest guard.'
    ],
    docs: [source('PostgreSQL docs · Transaction isolation', pg('transaction-iso.html')), source('PostgreSQL docs · Introduction to MVCC', pg('mvcc-intro.html')), source('PostgreSQL docs · Routine vacuuming', pg('routine-vacuuming.html'))]
  })
};
