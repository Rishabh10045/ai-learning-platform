// Java + Spring Boot, data and testing pages (P1): dirty checking, lazy loading, unit tests, slice tests, Testcontainers.
import { makePage, section, source } from './topic-pages-format-v2.js';
import { javaCode } from './topic-pages-java-code.js';

const hibernate = source('Hibernate ORM user guide', 'https://docs.jboss.org/hibernate/orm/6.4/userguide/html_single/Hibernate_User_Guide.html');
const bootTesting = path => source('Spring Boot reference · ' + path[0], 'https://docs.spring.io/spring-boot/reference/testing/' + path[1]);

export const javaPagesF = {
  'java-dirty': makePage('java-dirty', {
    title: 'Dirty checking',
    why: 'Dirty checking is why JPA code often has no save() call, and also why surprise UPDATE statements and slow flushes appear. Interviewers use it to test whether you understand the persistence context, entity states, flush timing and read-only transactions, which separates people who use JPA from people who can debug it.',
    visual: 'The persistence context is a photocopier at the start of a meeting. When you load an entity, Hibernate keeps a copy of how it looked. At the end of the transaction it compares every loaded entity with its copy, and for each one that changed it writes an UPDATE. No change, no UPDATE.',
    sections: [
      section('java-dirty-states', 'Entity states and the persistence context',
        'A JPA entity is transient (new, not known to Hibernate), managed (attached to the current persistence context), detached (was managed, context closed) or removed. Inside a @Transactional method, entities returned by find, queries or repository methods are managed, and the persistence context guarantees one Java object per database row (the first-level cache).',
        'When an entity becomes managed, Hibernate stores a snapshot of its loaded state. At flush time it compares each managed entity with its snapshot and issues UPDATE statements for changed ones. That is dirty checking: setting show.setPrice(300) inside a transaction is enough, and calling repository.save() on an already managed entity is unnecessary.',
        'Detached entities are not tracked. Changing a detached object does nothing until you merge it, and merge copies its state onto a managed instance, which can overwrite concurrent changes if you are careless. The example loads three shows, changes one and gets exactly one UPDATE.'),
      section('java-dirty-flush', 'When flush happens',
        'Flush writes pending changes to the database without committing. With the default FlushMode AUTO, Hibernate flushes before commit and before running a query whose results could be affected by pending changes. You can call flush() explicitly to surface constraint violations early, for example inside a try block.',
        'Dirty checking costs CPU proportional to the number of managed entities: loading 50,000 entities and changing one still compares all 50,000 at flush time, and keeps them all in memory. For large batch jobs, process in chunks, flush and clear the persistence context periodically, or use bulk UPDATE queries or JDBC batch updates.',
        'Bulk JPQL updates (update Show s set s.price = ...) bypass the persistence context, so managed entities become stale. Use @Modifying(clearAutomatically = true) or clear the context afterwards.'),
      section('java-dirty-readonly', 'Read-only work and dynamic updates',
        'Mark read paths with @Transactional(readOnly = true). Spring then sets Hibernate\'s session to read-only mode, so entities are loaded without snapshots and dirty checking is skipped, saving memory and CPU; the JDBC driver may also route to replicas. In the example, the read-only transaction issues only a SELECT and the accidental change is not written.',
        'By default Hibernate updates all columns of a dirty entity, which allows statement caching. @DynamicUpdate makes it update only changed columns, useful for wide tables or to reduce lock contention, at the cost of generating SQL per change pattern.',
        'Projections and DTO queries return non-managed objects, so they skip snapshots entirely. For read-heavy endpoints, returning DTOs directly is often the biggest win, combined with readOnly transactions.')
    ],
    steps: ['Transaction starts; persistence context opens', 'find/query loads entities and stores snapshots', 'Code changes a field on a managed entity (no save call)', 'Flush (before commit or affected query) compares entity vs snapshot', 'UPDATE issued only for changed entities; commit'],
    code: javaCode['java-dirty'],
    mistakes: [
      'Calling save() on managed entities and believing it is required.',
      'Changing detached entities and expecting the database to update.',
      'Loading huge result sets into one persistence context in batch jobs.',
      'Forgetting that bulk JPQL updates leave managed entities stale.',
      'Not using readOnly = true on read paths.'
    ],
    failures: [
      'A reporting method modified an entity field for display formatting, and dirty checking silently wrote the formatted value back to the database.',
      'A nightly batch loaded 2 million rows into one transaction; flush time and memory exploded until the job was chunked with flush and clear.',
      'A merge of a stale detached object overwrote another user\'s change because no @Version column existed.'
    ],
    tradeoffs: [
      ['Dirty checking', 'Typical transactional updates of a few entities.', 'Large batch updates.', 'Bulk JPQL or JDBC batch updates.'],
      ['@DynamicUpdate', 'Wide tables or contention on unrelated columns.', 'Narrow tables where statement caching matters more.', 'Default full-column updates.'],
      ['readOnly = true', 'All read paths.', 'Methods that must write.', 'DTO projections without managed entities.']
    ],
    questions: [
      ['What is dirty checking?', 'Hibernate compares managed entities with their loaded snapshot at flush and updates changed ones.', 'Inside a transaction, setting a field on a loaded entity is enough. At flush, Hibernate detects the change and issues an UPDATE. No save() call is needed.', 'Do not say save() is required for updates.',
        ['Where is the snapshot kept?', 'In the persistence context alongside the managed entity.'],
        ['Does it work for detached entities?', 'No, they must be merged first.']],
      ['What are the JPA entity states?', 'Transient, managed, detached and removed.', 'persist makes a transient entity managed. Closing the context detaches entities. remove marks a managed entity for deletion at flush.', 'Do not confuse detached with removed.',
        ['What does merge return?', 'The managed copy; the argument stays detached.'],
        ['What is the first-level cache?', 'The persistence context, one object per row per transaction.']],
      ['When does Hibernate flush?', 'Before commit, before affected queries in AUTO mode, and on explicit flush().', 'Flush sends SQL but does not commit. AUTO mode flushes before queries that might read pending changes. COMMIT mode delays it to commit time.', 'Do not equate flush with commit.',
        ['Why call flush explicitly?', 'To surface constraint violations at a known point.'],
        ['Does flush release locks?', 'No, locks are held until commit or rollback.']],
      ['What does @Transactional(readOnly = true) do with Hibernate?', 'It puts the session in read-only mode, skipping snapshots and dirty checking.', 'Spring sets the flush mode to manual and Hibernate loads entities read-only. This saves memory and CPU on read paths. It also lets routing data sources send queries to replicas.', 'Do not think it only documents intent.',
        ['Will changes in a readOnly transaction be written?', 'Not by dirty checking, since the session never flushes them.'],
        ['Does it prevent explicit SQL writes?', 'Only if the driver or database enforces read-only connections.']],
      ['How do you handle large batch updates in JPA?', 'Chunk the work, flush and clear periodically, or use bulk and JDBC batch updates.', 'One persistence context holding millions of entities makes flush slow and memory heavy. Chunking with flush() and clear() keeps it small. Set hibernate.jdbc.batch_size for batched statements.', 'Do not load everything into one transaction.',
        ['What does clear() do?', 'It detaches all managed entities, freeing their snapshots.'],
        ['Why does IDENTITY generation hurt batching?', 'Hibernate must insert immediately to get the id, disabling insert batching.']],
      ['What is the risk of bulk JPQL updates?', 'They bypass the persistence context, leaving managed entities stale.', 'An update query changes rows directly. Managed entities still hold old values and may even overwrite the change on flush. Clear the context or use clearAutomatically.', 'Do not mix bulk updates with managed edits blindly.',
        ['Which annotation is needed for update queries in Spring Data?', '@Modifying on the @Query method.'],
        ['What does flushAutomatically do?', 'Flushes pending changes before running the bulk query.']],
      ['What does @DynamicUpdate change?', 'Hibernate updates only changed columns instead of all columns.', 'This reduces write volume on wide tables and avoids touching unrelated columns. The trade-off is less SQL statement caching. It does not replace optimistic locking.', 'Do not enable it everywhere without reason.',
        ['Does it help concurrency?', 'It can reduce conflicts on unrelated columns, but @Version is still needed.'],
        ['Is it JPA standard?', 'No, it is Hibernate-specific.']],
      ['Scenario: a read endpoint is writing formatted values back to the database. Why?', 'The entity was modified inside a read-write transaction, and dirty checking flushed it.', 'Formatting code changed a managed entity field. I would mark the method readOnly, map to a DTO before formatting, and never mutate entities for display. A test checks that no UPDATE runs on that path.', 'Do not fix it by detaching entities randomly.',
        ['How do you assert no UPDATE in tests?', 'Count statements with a datasource proxy or Hibernate statistics.'],
        ['Why are DTOs safer here?', 'They are not managed, so changes never flush.']],
      ['Scenario: a nightly job updating 2 million rows runs out of memory. Fix it.', 'Process in chunks with flush and clear, or use a bulk UPDATE or JDBC batch.', 'The persistence context kept every entity and snapshot. I would page by keyset, flush and clear every 500 entities, and enable JDBC batching. If the logic is simple, a single set-based UPDATE is fastest.', 'Do not just raise the heap.',
        ['Which Spring tool fits chunked jobs?', 'Spring Batch with chunk-oriented steps.'],
        ['Why keyset instead of offset paging?', 'Offset gets slower and can skip rows while updating.']],
      ['Scenario: one user\'s change disappears after another user saves. What happened?', 'A stale detached entity was merged over the newer row without optimistic locking.', 'merge copied old values over the managed instance and dirty checking wrote them. I would add @Version so the stale update fails with an optimistic lock exception, mapped to 409. The UI reloads and reapplies.', 'Do not serialise all edits with pessimistic locks.',
        ['What happens on version mismatch?', 'The UPDATE affects zero rows and Hibernate throws OptimisticLockException.'],
        ['How is the version sent to clients?', 'As an ETag or a version field in the DTO.']]
    ],
    revision: [
      'Managed entity + changed field → UPDATE at flush; no save() needed.',
      'States: transient, managed, detached, removed.',
      'Flush ≠ commit; AUTO flushes before affected queries.',
      'readOnly = true skips snapshots and dirty checks.',
      'Batch: chunk + flush/clear, or bulk/JDBC batch.',
      '@Version protects against stale merges.'
    ],
    docs: [hibernate, source('Jakarta Persistence 3.2 specification', 'https://jakarta.ee/specifications/persistence/3.2/'), source('Spring Framework reference · Using @Transactional', 'https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/annotations.html')]
  }),

  'java-lazy': makePage('java-lazy', {
    title: 'Lazy loading',
    why: 'LazyInitializationException is one of the most common Spring Boot errors, and lazy loading is also the root of N+1 queries. Interviewers ask how proxies load associations, why the exception happens outside transactions, why open-session-in-view is a trap, and how to fetch exactly what an endpoint needs.',
    visual: 'A lazy association is a parcel slip instead of the parcel. The entity carries a slip saying "seats are at the warehouse". While the warehouse is open (the transaction and session), touching the slip fetches the parcel. After closing time, the slip is useless and you get an exception.',
    sections: [
      section('java-lazy-proxies', 'How lazy loading works',
        'JPA defaults: @OneToMany and @ManyToMany are LAZY; @ManyToOne and @OneToOne are EAGER. Hibernate implements lazy collections with a PersistentCollection wrapper and lazy to-one associations with a generated proxy subclass. The first access to the collection or a non-id field of the proxy runs a SELECT through the open session.',
        'In the example, find loads the show with one query and the seats are not initialised; reading seats.size() inside the transaction runs a second query; reading again is served from the already-loaded collection. Hibernate.isInitialized(collection) tells you whether it has loaded.',
        'Set to-one associations to LAZY explicitly (@ManyToOne(fetch = FetchType.LAZY)) in almost every case. EAGER is a global decision applied to every query, cannot be undone per query, and often causes extra joins or N+1 selects you did not ask for.'),
      section('java-lazy-exception', 'LazyInitializationException and open-session-in-view',
        'When the transaction ends, the session closes and entities become detached. Touching an uninitialised lazy association then throws LazyInitializationException: could not initialize proxy - no Session. It usually happens in controllers or JSON serialisation, after the service method returned an entity.',
        'Spring Boot enables open-session-in-view (spring.jpa.open-in-view=true) by default and logs a warning. It keeps the session open until the view or JSON is rendered, hiding the exception but issuing lazy queries during serialisation, outside any transaction, often as N+1, while holding a database connection for the whole request. Most teams disable it.',
        'Workarounds that hide the problem are traps: switching to EAGER, calling Hibernate.initialize everywhere, or enable_lazy_load_no_trans, which opens a new session per lazy access.'),
      section('java-lazy-fetch', 'Fetching what the use case needs',
        'Decide per use case and fetch inside the transaction. Options: JOIN FETCH in JPQL (select s from Show s join fetch s.seats where s.id = :id), @EntityGraph(attributePaths = "seats") on repository methods, @BatchSize or hibernate.default_batch_fetch_size to load lazy collections for many parents in batches, or DTO projections that select exactly the columns needed.',
        'Map to DTOs inside the transactional service method and return DTOs to the controller, as the example\'s fix does. The web layer then never touches entities, serialisation cannot trigger queries, and the API contract is decoupled from the entity model.',
        'Avoid JOIN FETCH of multiple collections in one query (a Cartesian product, and MultipleBagFetchException for lists), and be careful paginating with collection fetch joins, which Hibernate may do in memory. Fetch one collection per query, or batch-fetch the rest.')
    ],
    steps: ['Service loads Show; seats is an uninitialised collection', 'Access inside the transaction runs a SELECT (lazy load)', 'Transaction ends; entity becomes detached', 'Controller touches seats → LazyInitializationException', 'Fix: fetch with JOIN FETCH/@EntityGraph and map to DTO inside the transaction'],
    code: javaCode['java-lazy'],
    mistakes: [
      'Leaving @ManyToOne at its default EAGER fetch.',
      'Returning entities from controllers and letting Jackson trigger lazy loads.',
      'Relying on open-session-in-view to hide LazyInitializationException.',
      'Fixing the exception by switching associations to EAGER.',
      'Fetch-joining several collections at once.'
    ],
    failures: [
      'With open-in-view on, serialising a list of 200 shows triggered 200 lazy seat queries during JSON rendering and held connections until the pool was exhausted.',
      'A developer switched seats to EAGER to fix an exception; every query that loaded shows, including the search page, started loading thousands of seats.',
      'A paginated query with a collection fetch join loaded all rows and paginated in memory, with Hibernate warning about it in logs that nobody read.'
    ],
    tradeoffs: [
      ['JOIN FETCH / @EntityGraph', 'One parent or a small list with one collection.', 'Multiple collections or paginated lists.', 'Batch fetching or separate queries.'],
      ['DTO projections', 'Read endpoints needing specific fields.', 'Use cases that modify the entity.', 'Managed entities in a write transaction.'],
      ['open-in-view', 'Quick prototypes.', 'Production APIs.', 'spring.jpa.open-in-view=false + explicit fetching.']
    ],
    questions: [
      ['What is lazy loading in JPA?', 'Associations are loaded on first access through proxies instead of with the parent.', 'Hibernate wraps collections and generates proxies for to-one associations. The first access runs a query through the open session. It avoids loading data you do not use.', 'Do not say lazy means never loaded.',
        ['Which associations are lazy by default?', '@OneToMany and @ManyToMany. Collections are lazy by default, while @ManyToOne and @OneToOne are eager by default in JPA.'],
        ['How do you check if it is loaded?', 'Hibernate.isInitialized(entity.getSeats()). It returns true if the collection or proxy is already loaded, without triggering a query.']],
      ['Why should @ManyToOne usually be LAZY?', 'Because EAGER applies to every query and cannot be turned off per query.', 'EAGER to-one associations add joins or extra selects everywhere, often causing N+1. LAZY lets each use case fetch what it needs. It is the safe default.', 'Do not keep JPA\'s EAGER default for to-one.',
        ['Can you override EAGER in a query?', 'Not reliably. A JPA fetch graph is meant to treat unlisted attributes as lazy, but providers may still load EAGER mappings, so declare LAZY in the mapping.'],
        ['Is lazy @OneToOne always possible?', 'Not on the inverse side without bytecode enhancement.']],
      ['What causes LazyInitializationException?', 'Accessing an uninitialised lazy association after the session closed.', 'The entity is detached when the transaction ends. A controller or serializer then touches the association. Hibernate has no session to run the query.', 'Do not blame the database.',
        ['Where does it usually appear?', 'In controllers or Jackson serialisation.'],
        ['Does @Transactional on the controller fix it?', 'It hides it but widens transactions; fetch properly instead.']],
      ['What is open-session-in-view and why disable it?', 'It keeps the session open during rendering; disable it to avoid hidden queries and long-held connections.', 'Boot enables it by default with a warning. Lazy loads during serialisation run outside transactions and often cause N+1. Each request holds a connection until the response is written.', 'Do not leave it on in production APIs.',
        ['Which property disables it?', 'spring.jpa.open-in-view=false. Spring Boot enables open-session-in-view by default and logs a warning about it.'],
        ['What breaks when you disable it?', 'Any code that relied on lazy loads in the web layer.']],
      ['How do you fetch an association for a specific use case?', 'Use JOIN FETCH, @EntityGraph, batch fetching or a DTO projection.', 'JOIN FETCH and entity graphs load the association in the same query. Batch fetching loads many parents\' collections with IN queries. DTO projections select only needed columns.', 'Do not switch the mapping to EAGER.',
        ['What does @BatchSize do?', 'Loads lazy collections for up to N parents in one IN query.'],
        ['How do you define an entity graph on a repository?', '@EntityGraph(attributePaths = "seats") on the method.']],
      ['Why not JOIN FETCH several collections at once?', 'It creates a Cartesian product and MultipleBagFetchException for lists.', 'Two collections of 50 rows each return 2,500 rows per parent. Hibernate refuses two bags in one fetch. Fetch one collection per query or batch fetch the others.', 'Do not change lists to sets just to silence the error.',
        ['What is a bag?', 'An unordered list mapping that allows duplicates.'],
        ['How do you load two collections efficiently?', 'Two queries for the same parent ids, using the persistence context to merge.']],
      ['What happens when you paginate with a collection fetch join?', 'Hibernate may fetch all rows and paginate in memory.', 'SQL LIMIT on joined rows would cut collections, so Hibernate warns and pages in memory. Instead page the parent ids first, then fetch those parents with their collections. Or use batch fetching.', 'Do not ignore the in-memory pagination warning.',
        ['Which setting turns that warning into an error?', 'hibernate.query.fail_on_pagination_over_collection_fetch. When true, Hibernate throws instead of silently paginating in memory.'],
        ['What is the two-query approach?', 'Page ids, then fetch entities WHERE id IN (:ids) with JOIN FETCH.']],
      ['Scenario: a controller throws "could not initialize proxy - no Session". Fix it properly.', 'Fetch the needed association in the service and return a DTO.', 'The entity was returned detached and serialised later. I would add a repository method with @EntityGraph or JOIN FETCH, map to a DTO inside the @Transactional service, and return the DTO. A test checks the endpoint\'s query count.', 'Do not enable lazy_load_no_trans.',
        ['Why avoid enable_lazy_load_no_trans?', 'It opens a new session per lazy access, causing N+1 outside transactions.'],
        ['Why DTOs at the boundary?', 'They decouple the API from entities and prevent hidden queries.']],
      ['Scenario: after switching seats to EAGER the search page became slow. What do you do?', 'Revert to LAZY and fetch seats only where needed.', 'EAGER made every show query load seats, including search results. I would make it LAZY, add an entity graph for the detail endpoint, and use a projection for search. Query counts are measured before and after.', 'Do not add caching to hide it.',
        ['How do you measure query counts?', 'Hibernate statistics or a datasource proxy in tests.'],
        ['What would search need?', 'A DTO projection with only title, time and price.']],
      ['Scenario: the connection pool is exhausted during JSON rendering. What is happening?', 'Open-session-in-view keeps connections while lazy loads run during serialisation.', 'Each request holds a connection until rendering finishes, and lazy loads add N+1 queries. I would disable open-in-view, fix the resulting exceptions with explicit fetching and DTOs, and monitor pool usage. Pool wait time should drop sharply.', 'Do not just raise the pool size.',
        ['Which metric shows pool pressure?', 'hikaricp.connections.pending and acquire time.'],
        ['How do you find lazy loads in rendering?', 'Enable SQL logging and look for queries after the controller returns.']]
    ],
    revision: [
      'ToMany LAZY by default; set ToOne LAZY explicitly.',
      'LazyInitializationException = lazy access after session closed.',
      'open-in-view: disable in production.',
      'Fetch per use case: JOIN FETCH, @EntityGraph, @BatchSize, DTOs.',
      'One collection fetch per query; no in-memory pagination.',
      'Map to DTO inside the transaction.'
    ],
    docs: [hibernate, source('Spring Data JPA reference · Entity graphs and query methods', 'https://docs.spring.io/spring-data/jpa/reference/jpa/query-methods.html'), source('Spring Boot reference · SQL databases (open-in-view)', 'https://docs.spring.io/spring-boot/reference/data/sql.html')]
  }),

  'java-unit': makePage('java-unit', {
    title: 'Unit testing',
    why: 'Interviewers ask how you test, not just whether you do. A 5-year developer should explain what a good unit test looks like, JUnit 5 features, Mockito mocks versus fakes, how to test time and randomness, and what to avoid (over-mocking, testing implementation details, flaky tests). Clean tests are also a signal of clean design.',
    visual: 'A unit test is a lab experiment on one component. You set up the conditions (arrange), do exactly one thing (act), and measure the result (assert). Anything outside the lab, such as the clock, the payment gateway and the database, is replaced by a controlled stand-in so the experiment always gives the same answer.',
    sections: [
      section('java-unit-shape', 'What a good unit test looks like',
        'A unit test checks one behaviour of one unit (a class or a small group of classes) quickly and deterministically. Use the Arrange-Act-Assert shape, one reason to fail per test, and a name that reads like a requirement: "hold expires at exactly 10 minutes and payment is not attempted". The example has five such tests, one of which fails on purpose to show a clear failure message.',
        'Test behaviour through the public API, not private methods or internal call sequences. Tests coupled to implementation break on every refactor without catching bugs. Assert on outcomes: return values, state changes and important interactions with collaborators (for example "payment charged exactly once").',
        'JUnit 5 (Jupiter) provides @Test, @BeforeEach, @DisplayName, @Nested for grouping, @ParameterizedTest with @ValueSource, @CsvSource or @MethodSource for tables of cases, and assertThrows and assertAll. AssertJ (bundled with spring-boot-starter-test) gives fluent, readable assertions with good messages.'),
      section('java-unit-doubles', 'Test doubles and Mockito',
        'Replace slow or non-deterministic collaborators with test doubles. A stub returns canned answers; a mock also verifies interactions; a fake is a working lightweight implementation, such as an in-memory repository. Mockito creates mocks with @Mock and @InjectMocks under @ExtendWith(MockitoExtension.class); when(...).thenReturn(...) stubs and verify(...) checks calls.',
        'Mock at boundaries you own (ports such as PaymentGateway or Clock-like interfaces), not value objects or the class under test. Over-mocking produces tests that only restate the implementation. Prefer fakes for repositories and simple collaborators when behaviour matters more than exact calls.',
        'Use ArgumentCaptor to assert on what was sent, and Mockito\'s strict stubs (the default with MockitoExtension) to catch unused stubbing. Avoid mocking static methods and final classes unless you must; they usually signal a design that needs an injected dependency.'),
      section('java-unit-determinism', 'Time, randomness and flakiness',
        'Inject java.time.Clock instead of calling Instant.now() directly, then use Clock.fixed or a mutable test clock to move time, as the example does to test the 10-minute hold boundary exactly. Inject random sources and id generators the same way. Tests that sleep or depend on wall-clock time are slow and flaky.',
        'Flaky tests destroy trust in CI. Common causes: shared mutable state between tests, test order dependence, real time, concurrency without proper synchronisation, and reliance on external services. Each test should set up its own state; JUnit creates a new instance per test method by default.',
        'Measure coverage as a guide, not a goal: high line coverage with weak assertions proves little. Mutation testing (PIT) shows whether tests catch changes. Keep the testing pyramid: many fast unit tests, fewer slice and integration tests, very few end-to-end tests.')
    ],
    steps: ['Arrange: build the unit with fakes/mocks and a fixed Clock', 'Act: call one public method', 'Assert: check result, state and key interactions', 'Run in milliseconds, in any order, every time', 'Failure message names the requirement and the actual value'],
    code: javaCode['java-unit'],
    mistakes: [
      'Testing private methods or exact internal call order.',
      'Mocking everything, including value objects.',
      'Using Instant.now() or Thread.sleep in tests.',
      'Writing tests without assertions to raise coverage.',
      'Sharing mutable static state between tests.'
    ],
    failures: [
      'A booking-hold test passed locally but failed at midnight in CI because it used the real clock around a date boundary.',
      'A refactor that kept behaviour identical broke 120 tests that verified exact mock call sequences, so the team started skipping tests.',
      'Coverage was 90 percent, but a pricing bug shipped because tests asserted only that no exception was thrown.'
    ],
    tradeoffs: [
      ['Mocks', 'Verifying important interactions at boundaries (payment charged once).', 'Simple collaborators where state matters.', 'Fakes such as in-memory repositories.'],
      ['Parameterized tests', 'Many input/output cases of the same rule.', 'Cases needing different setup or assertions.', 'Separate named tests or @Nested groups.'],
      ['Line coverage targets', 'Spotting untested areas.', 'As a hard goal that rewards weak tests.', 'Mutation testing and review of assertions.']
    ],
    questions: [
      ['What makes a good unit test?', 'Fast, deterministic, isolated, testing one behaviour through the public API with clear assertions.', 'It follows Arrange-Act-Assert and has a name that states the requirement. It fails for one reason with a readable message. It does not touch the network, disk or real time.', 'Do not test implementation details.',
        ['How fast should unit tests be?', 'Milliseconds each, so thousands run in seconds.'],
        ['Should one test assert many things?', 'Several assertions about one behaviour are fine; use assertAll.']],
      ['Mock versus stub versus fake?', 'A stub returns canned data, a mock verifies interactions, a fake is a working lightweight implementation.', 'Mockito objects can act as stubs or mocks. Fakes such as in-memory repositories model behaviour more realistically. Choose based on what the test needs to prove.', 'Do not call every double a mock.',
        ['What is a spy?', 'A partial mock wrapping a real object.'],
        ['When is a fake better than a mock?', 'When state and behaviour matter more than exact calls.']],
      ['Which JUnit 5 features do you use often?', '@Test, @BeforeEach, @Nested, @ParameterizedTest, @DisplayName, assertThrows and assertAll.', 'Parameterized tests cover tables of inputs with @CsvSource or @MethodSource. @Nested groups related scenarios. Extensions like MockitoExtension and SpringExtension plug in via @ExtendWith.', 'Do not still use JUnit 4 runners in new code.',
        ['How do you test an exception?', 'assertThrows(Expected.class, () -> call()), then assert on its message.'],
        ['What does @TempDir do?', 'It injects a temporary directory cleaned up after the test.']],
      ['How do you test code that depends on time?', 'Inject a java.time.Clock and use a fixed or adjustable clock in tests.', 'Production uses Clock.systemUTC(), and tests pass Clock.fixed or a mutable clock. Boundaries like "expires at exactly 10 minutes" become exact. No sleeping is needed.', 'Do not use Thread.sleep in unit tests.',
        ['How do you move time forward?', 'Use a small mutable Clock subclass or re-create Clock.offset.'],
        ['How do you test timezone logic?', 'Use a fixed clock with explicit ZoneIds such as Asia/Kolkata.']],
      ['What is over-mocking?', 'Mocking so much that tests only restate the implementation.', 'Such tests break on refactors and miss real bugs. Mock only external boundaries and use real objects or fakes for the rest. Verify only interactions that are part of the behaviour.', 'Do not mock the class under test or simple value objects.',
        ['What does strict stubbing catch?', 'Stubs that are never used, which often signal wrong tests.'],
        ['When is verify() appropriate?', 'For side effects like charging a payment or sending an email.']],
      ['How do you find and fix flaky tests?', 'Rerun to confirm, then remove shared state, real time, ordering and external dependencies.', 'Flakiness usually comes from static state, test order, clocks, concurrency or networks. I quarantine the test, fix the cause and restore it. CI tracks flake rates.', 'Do not just add retries.',
        ['How do you detect order dependence?', 'Run tests in random order with JUnit\'s MethodOrderer.Random.'],
        ['How do you test concurrent code reliably?', 'Use latches and controlled executors instead of sleeps.']],
      ['Is high code coverage enough?', 'No, coverage shows what ran, not what was checked.', 'Tests without meaningful assertions can reach 90 percent coverage. Mutation testing with PIT shows whether tests catch injected bugs. Review assertions for important rules.', 'Do not set coverage targets that reward empty tests.',
        ['What does PIT do?', 'Mutates code and checks whether tests fail.'],
        ['What coverage do you aim for?', 'High on domain logic, without forcing it on trivial code.']],
      ['Scenario: a hold-expiry test fails only in CI around midnight. Fix it.', 'Inject a Clock and use a fixed clock in the test.', 'The test used real time and crossed a date or timezone boundary. With an injected Clock, the test controls time exactly, including the 10-minute edge. It becomes deterministic and fast.', 'Do not mark it @Disabled.',
        ['How do you set the CI timezone safely?', 'Use explicit ZoneIds in code instead of relying on the default zone.'],
        ['Which boundary cases do you add?', 'Exactly 10 minutes, one second before, and one second after.']],
      ['Scenario: a refactor broke 120 tests without changing behaviour. What do you change?', 'Rewrite tests to assert outcomes through public APIs, using fakes instead of verifying call sequences.', 'The tests were coupled to implementation details through mocks. I would keep verify only for true side effects, replace repository mocks with in-memory fakes, and test behaviour. Refactors then stop breaking tests.', 'Do not delete the tests without replacing coverage.',
        ['How do you prioritise the rewrite?', 'Start with the most frequently broken and most valuable areas.'],
        ['What review rule helps?', 'Question every verify() that is not a side effect.']],
      ['Scenario: a pricing bug shipped despite 90 percent coverage. How do you improve the tests?', 'Add parameterized tests with exact expected prices and run mutation testing.', 'The tests executed pricing code but asserted only "no exception". I would add a table of inputs and expected outputs, including edge cases like discounts and rounding. PIT would flag surviving mutants.', 'Do not raise the coverage target.',
        ['Which JUnit feature fits price tables?', '@ParameterizedTest with @CsvSource. Each row is one price case, so adding an edge case is one line.'],
        ['How should money be represented?', 'As long paise or BigDecimal, never double.']]
    ],
    revision: [
      'Arrange-Act-Assert; one behaviour; name = requirement.',
      'Test public behaviour, not internals.',
      'Stub, mock, fake: mock only boundaries.',
      'Inject Clock; no sleeps; no shared state.',
      'JUnit 5: @ParameterizedTest, @Nested, assertThrows, assertAll.',
      'Coverage is a guide; mutation testing checks assertions.'
    ],
    docs: [source('JUnit 5 user guide', 'https://junit.org/junit5/docs/current/user-guide/'), source('Mockito documentation', 'https://javadoc.io/doc/org.mockito/mockito-core/latest/org/mockito/Mockito.html'), source('Java 21 API · Clock', 'https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/time/Clock.html')]
  }),

  'java-slice': makePage('java-slice', {
    title: 'Slice tests',
    why: 'Spring Boot test slices let you test one layer with a real but partial Spring context, much faster than @SpringBootTest. Interviewers ask which slice to use for controllers, repositories and JSON, how @MockitoBean works, what each slice loads, and how to keep a large test suite fast through context caching.',
    visual: 'A slice test is a stage rehearsal for one scene. Instead of building the whole theatre (full application context), you set up only the props for that scene: the controller and its JSON tools for a web scene, or the repositories and database for a data scene. Actors from other scenes are played by stand-ins (mocks).',
    sections: [
      section('java-slice-kinds', 'The main slices',
        '@WebMvcTest(BookingController.class) starts only the MVC infrastructure: the controller, @ControllerAdvice, converters, filters and Jackson, plus MockMvc. Services are not loaded, so you provide them with @MockitoBean. It is ideal for testing request mapping, validation, status codes, error bodies and security rules.',
        '@DataJpaTest starts JPA repositories, the EntityManager, a DataSource and Flyway or Liquibase, wraps each test in a rolled-back transaction, and by default replaces the DataSource with an embedded database. Use @AutoConfigureTestDatabase(replace = NONE) with Testcontainers to test against the real database engine. @JsonTest loads only JSON mapping to check serialisation contracts.',
        'Other slices include @WebFluxTest, @RestClientTest, @JdbcTest, @DataMongoTest and @DataRedisTest. In Spring Boot 4 the slice annotations live in the per-technology test modules, so you add the matching test starter. The example prints what each slice loads and its rough startup cost versus @SpringBootTest.'),
      section('java-slice-mocks', 'Mocks in the context and context caching',
        '@MockitoBean (from Spring Framework 6.2, replacing Boot\'s @MockBean, which was removed in Boot 4) replaces or adds a bean in the test\'s application context with a Mockito mock, and resets it after each test. @MockitoSpyBean wraps a real bean. Inside a slice, mock the collaborators that the slice does not load.',
        'Spring\'s TestContext framework caches application contexts by configuration key and reuses them across test classes. Every distinct combination of @MockitoBean declarations, properties, profiles or slices creates a new context, which is why suites slow down as people add one-off mocks. Keep configurations consistent, put common mocks in shared base classes or meta-annotations, and avoid @DirtiesContext.',
        '@SpringBootTest loads the full context and is right for a few end-to-end wiring tests, often with webEnvironment = RANDOM_PORT and a real HTTP client. Use it sparingly.'),
      section('java-slice-strategy', 'A practical testing strategy',
        'Follow the pyramid the example prints: many fast unit tests for domain logic, a moderate number of slice tests per layer, and a few full-context tests that prove the wiring, security and configuration work together. Slice tests catch the bugs unit tests cannot: wrong mappings, JSON field names, validation annotations, query syntax and transaction behaviour.',
        'In @WebMvcTest, use MockMvc or the newer MockMvcTester (AssertJ-style) to send requests and assert status, headers and JSON paths. Include security in web slices so rules are tested; use @WithMockUser or the jwt() post-processor. In @DataJpaTest, test custom queries, constraints and fetch plans, ideally on the real database via Testcontainers.',
        'Watch test time in CI. If the suite slows, count how many contexts are created (enable debug logging for the context cache), unify configurations, and move logic tests down to plain unit tests.')
    ],
    steps: ['Pick the slice for the layer (@WebMvcTest, @DataJpaTest, @JsonTest)', 'Spring loads only that layer\'s beans', 'Collaborators outside the slice become @MockitoBean mocks', 'Test sends requests or runs queries against the partial context', 'Context cached and reused by tests with the same configuration'],
    code: javaCode['java-slice'],
    mistakes: [
      'Using @SpringBootTest for every test.',
      'Expecting services to exist in @WebMvcTest without mocking them.',
      'Testing JPA queries only on H2 when production is PostgreSQL.',
      'Declaring different @MockitoBean sets in every class, defeating context caching.',
      'Overusing @DirtiesContext.'
    ],
    failures: [
      'A suite of 900 tests took 25 minutes because nearly every class used @SpringBootTest with slightly different mocks, creating 140 contexts.',
      'A native PostgreSQL query passed @DataJpaTest on H2 but failed in production due to dialect differences.',
      'A controller returned 200 instead of 400 for invalid input; no web slice tests existed, and the service unit tests could not catch the missing @Valid.'
    ],
    tradeoffs: [
      ['@WebMvcTest', 'Mapping, validation, error bodies and security rules.', 'Testing business logic.', 'Plain unit tests of services.'],
      ['@DataJpaTest with Testcontainers', 'Custom queries and constraints on the real engine.', 'Pure logic.', 'Unit tests with fakes.'],
      ['@SpringBootTest', 'A few end-to-end wiring tests.', 'Every test.', 'Slice tests.']
    ],
    questions: [
      ['What is a test slice?', 'A Spring Boot test annotation that loads only the beans for one layer.', '@WebMvcTest loads MVC components, @DataJpaTest loads JPA components, and @JsonTest loads JSON mapping. Startup is much faster than a full context. Collaborators outside the slice are mocked.', 'Do not confuse slices with plain unit tests.',
        ['What does a slice exclude?', 'Beans outside its layer, such as services in @WebMvcTest.'],
        ['How do you include an extra bean?', 'Use @Import on the test class.']],
      ['What does @WebMvcTest load and how do you use it?', 'Controllers, advice, converters, filters and Jackson, with MockMvc.', 'You target a controller class, mock its services with @MockitoBean and call endpoints through MockMvc. Assertions check status, headers and JSON. Security filters are included by default.', 'Do not expect repositories to be present.',
        ['What is MockMvcTester?', 'An AssertJ-based MockMvc API added in Spring Framework 6.2.'],
        ['How do you test a secured endpoint?', 'Use @WithMockUser or the jwt() request post-processor.']],
      ['What does @DataJpaTest do?', 'Loads JPA repositories and a DataSource, running each test in a rolled-back transaction.', 'By default it swaps in an embedded database. With @AutoConfigureTestDatabase(replace = NONE) and Testcontainers, it uses real PostgreSQL. It is ideal for custom queries and constraints.', 'Do not trust H2 for PostgreSQL-specific SQL.',
        ['Why can rollback hide bugs?', 'Changes may never flush; call flush() to force SQL and constraint checks.'],
        ['What is TestEntityManager?', 'A helper for persisting and finding entities in JPA tests.']],
      ['@MockitoBean versus @Mock?', '@MockitoBean puts a mock into the Spring context; @Mock is a plain Mockito mock.', '@Mock with MockitoExtension suits unit tests without Spring. @MockitoBean replaces a bean in the application context, so injected components receive the mock. It replaced @MockBean, which Boot 4 removed.', 'Do not use @MockitoBean in plain unit tests.',
        ['Does @MockitoBean affect context caching?', 'Yes, different mock sets create different contexts.'],
        ['What is @MockitoSpyBean?', 'It wraps a real bean so specific methods can be stubbed or verified.']],
      ['How does Spring cache test contexts?', 'By a key built from the test configuration; identical configurations reuse one context.', 'Configuration includes classes, properties, profiles and mock beans. Reuse avoids restarting Spring for every class. @DirtiesContext forces a rebuild.', 'Do not add unique mocks per class casually.',
        ['How large is the cache?', 'Default 32 contexts, configurable with spring.test.context.cache.maxSize.'],
        ['How do you see cache misses?', 'Enable DEBUG logging for org.springframework.test.context.cache.']],
      ['When do you use @SpringBootTest?', 'For a few tests that verify the full wiring, configuration and security together.', 'It starts the full context, optionally on a random port with a real HTTP client. It catches wiring and configuration bugs slices miss. It is slow, so keep the count small.', 'Do not use it as the default.',
        ['What does RANDOM_PORT give you?', 'A real embedded server for HTTP tests.'],
        ['Which client do you use with it?', 'RestTestClient or TestRestTemplate, or WebTestClient for WebFlux.']],
      ['Which slice tests JSON contracts?', '@JsonTest, using JacksonTester to check serialised output.', 'It loads only Jackson and custom serializers. You assert field names, formats and null handling. It protects API contracts from accidental changes.', 'Do not test JSON only indirectly through full-context tests.',
        ['What does JacksonTester give you?', 'write() and parse() helpers with JSON assertions.'],
        ['How do you check a date format?', 'Assert the JSON path value, such as "2026-12-01".']],
      ['Scenario: the test suite takes 25 minutes. How do you speed it up?', 'Reduce distinct contexts, replace @SpringBootTest with slices or unit tests, and remove @DirtiesContext.', 'Context cache logs show how many contexts are built. I would standardise mocks into shared meta-annotations, move logic tests to plain unit tests, and parallelise where safe. Testcontainers are reused across classes.', 'Do not just buy bigger CI machines.',
        ['How do you share containers across classes?', 'Static containers in a base class or a @TestConfiguration with @ServiceConnection.'],
        ['Can JUnit run tests in parallel?', 'Yes, with junit.jupiter.execution.parallel.enabled, if tests are isolated.']],
      ['Scenario: a native query passed on H2 but failed on PostgreSQL. What do you change?', 'Run @DataJpaTest against PostgreSQL with Testcontainers.', 'H2 compatibility modes do not match PostgreSQL fully. I would set replace = NONE, add a PostgreSQL container with @ServiceConnection and run migrations. The same tests then catch dialect issues.', 'Do not keep two schemas for tests and production.',
        ['How does @ServiceConnection help?', 'It wires the container\'s connection details into Spring automatically.'],
        ['Do migrations run in the slice?', 'Yes, Flyway or Liquibase run when present.']],
      ['Scenario: invalid input returned 200 in production. Which test was missing?', 'A @WebMvcTest posting invalid JSON and expecting 400 with field errors.', 'Service unit tests cannot see a missing @Valid in the controller. A web slice exercises binding and validation. I would add one test per endpoint for invalid input.', 'Do not rely on manual testing for validation.',
        ['How do you assert the error body?', 'Check JSON paths such as $.errors[0].field.'],
        ['Should security be part of this test?', 'Yes, include it so the test reflects real requests.']]
    ],
    revision: [
      '@WebMvcTest: controllers + MVC + MockMvc; mock services.',
      '@DataJpaTest: repositories, rollback, embedded DB unless replace = NONE.',
      '@JsonTest: JSON contracts with JacksonTester.',
      '@MockitoBean replaces @MockBean (removed in Boot 4).',
      'Context cache: keep configurations identical; avoid @DirtiesContext.',
      'Pyramid: many unit, some slice, few @SpringBootTest.'
    ],
    docs: [bootTesting(['Testing Spring Boot applications', 'spring-boot-applications.html']), source('Spring Framework reference · Context caching', 'https://docs.spring.io/spring-framework/reference/testing/testcontext-framework/ctx-management/caching.html'), source('Spring Framework reference · Bean overriding in tests', 'https://docs.spring.io/spring-framework/reference/testing/testcontext-framework/bean-overriding.html')]
  }),

  'java-testcontainers': makePage('java-testcontainers', {
    title: 'Testcontainers',
    why: 'Integration tests against fakes or H2 pass while production breaks on real database behaviour, Kafka semantics or Redis commands. Testcontainers runs the real dependencies in throwaway Docker containers. Interviewers ask why you need it, how it integrates with Spring Boot (@ServiceConnection), how to keep it fast, and how it runs in CI.',
    visual: 'Testcontainers is a pop-up kitchen. For each test run you wheel in a real oven (PostgreSQL), a real fridge (Redis) and a real conveyor belt (Kafka), cook with them exactly as in the restaurant, and wheel them away afterwards. No shared kitchen means nobody else\'s mess affects your dish.',
    sections: [
      section('java-testcontainers-why', 'Why real dependencies matter',
        'Fakes and in-memory databases diverge from production in ways that matter: SQL dialects, JSON and array types, constraint and locking behaviour, transaction isolation, Kafka partitioning and offsets, Redis command semantics and TTLs. The example shows an in-memory fake accepting a duplicate email that the real PostgreSQL unique constraint rejects with 409.',
        'Testcontainers is a Java library that starts Docker containers from tests and exposes their host and mapped port. Modules exist for PostgreSQL, MySQL, Kafka, Redis, MongoDB, LocalStack, Elasticsearch and more, and GenericContainer runs any image. Containers are removed afterwards by the Ryuk sidecar even if the JVM crashes.',
        'Pin image versions to match production (postgres:17-alpine rather than latest) so tests catch version-specific behaviour and runs are reproducible.'),
      section('java-testcontainers-spring', 'Spring Boot integration',
        'With JUnit 5, @Testcontainers on the class and @Container on a static field start one container per test class. Spring Boot\'s @ServiceConnection on the container field tells Boot to derive connection details (JDBC URL, username, password, Kafka bootstrap servers, Redis host and port) automatically, replacing hand-written @DynamicPropertySource code.',
        'Combine it with slices: @DataJpaTest plus @AutoConfigureTestDatabase(replace = NONE) and a PostgreSQL container runs Flyway migrations and repository tests on the real engine. For full-context tests, @SpringBootTest with containers checks the whole flow, for example an HTTP request that writes to PostgreSQL and publishes to Kafka.',
        'Boot also supports Testcontainers at development time: a TestApplication main class using SpringApplication.from(App::main).with(ContainersConfig.class) starts the app locally with containers declared as @Bean @ServiceConnection, so developers need no locally installed databases.'),
      section('java-testcontainers-speed', 'Keeping it fast and reliable in CI',
        'Container startup costs seconds, so share containers. A static container in a base class or a shared @TestConfiguration starts once per JVM and, combined with Spring\'s context caching, serves many test classes. Clean data between tests by truncating tables or using transactional rollback rather than restarting containers.',
        'Reusable containers (withReuse(true) plus testcontainers.reuse.enable=true in ~/.testcontainers.properties) keep containers alive between local runs; do not rely on them in CI. Use wait strategies (log message, health check or port) so tests start only when the dependency is ready; the modules include sensible defaults.',
        'CI needs a Docker-compatible environment: Docker on the runner, Docker-in-Docker, or Testcontainers Cloud. Pull images from a mirror or cache to avoid rate limits, and run container-based tests in a separate stage if they are slower than unit tests.')
    ],
    steps: ['Test class declares a static PostgreSQL container with @ServiceConnection', 'Testcontainers starts the pinned image and waits until ready', 'Spring Boot wires the container URL and credentials', 'Flyway migrates; tests run against the real engine', 'Container is shared across classes, then removed by Ryuk'],
    code: javaCode['java-testcontainers'],
    mistakes: [
      'Using the latest image tag instead of the production version.',
      'Starting a new container per test method.',
      'Hand-writing connection properties instead of @ServiceConnection.',
      'Leaving data from one test to affect another.',
      'Not having Docker available in CI and silently skipping tests.'
    ],
    failures: [
      'A duplicate-email bug passed fake-repository tests and reached production, where the unique constraint returned 500 because the violation was never mapped.',
      'CI time doubled after each test class started its own Kafka container; sharing one static container cut it back.',
      'Tests used postgres:latest; a major version upgrade changed behaviour and broke CI unexpectedly on an unrelated pull request.'
    ],
    tradeoffs: [
      ['Testcontainers', 'Repository, messaging and cache integration tests.', 'Pure logic tests.', 'Unit tests with fakes.'],
      ['Shared static containers', 'Large suites with many classes.', 'Tests needing isolated, mutated container state.', 'Per-class containers.'],
      ['Embedded/in-memory substitutes', 'Very fast feedback for simple CRUD.', 'Dialect-specific SQL, locking, Kafka or Redis semantics.', 'Real engines in containers.']
    ],
    questions: [
      ['What is Testcontainers and why use it?', 'A library that runs real dependencies in throwaway Docker containers for tests.', 'Tests run against the same PostgreSQL, Kafka or Redis versions as production. They catch dialect, constraint and semantics bugs that fakes miss. Containers are cleaned up automatically.', 'Do not describe it as a mocking library.',
        ['What does Ryuk do?', 'It removes containers when the test JVM exits, even after crashes.'],
        ['What is GenericContainer?', 'A container for any Docker image.']],
      ['How do you use Testcontainers with Spring Boot?', 'Declare a static container with @Container and @ServiceConnection.', 'Boot reads the container\'s connection details and configures the DataSource or client. No @DynamicPropertySource is needed for supported services. It works with slices and @SpringBootTest.', 'Do not copy random ports into properties by hand.',
        ['Which services support @ServiceConnection?', 'PostgreSQL, MySQL, Kafka, Redis, MongoDB, RabbitMQ and others.'],
        ['When do you still use @DynamicPropertySource?', 'For custom properties or unsupported containers.']],
      ['Why not just use H2 for repository tests?', 'H2 differs from production databases in SQL, types, locking and constraints.', 'Native queries, JSONB, upserts and isolation behave differently. Bugs pass on H2 and fail in production. Testing on the real engine removes that gap.', 'Do not maintain separate test schemas.',
        ['Is H2 ever fine?', 'For very simple, portable JPQL in quick feedback loops.'],
        ['What about H2 compatibility mode?', 'It covers syntax partially, not behaviour.']],
      ['How do you keep Testcontainers tests fast?', 'Share static containers, rely on context caching, and clean data instead of restarting.', 'Starting PostgreSQL or Kafka takes seconds, so one container per JVM serves many classes. Truncate tables or roll back between tests. Locally, reusable containers skip startup.', 'Do not start containers per test method.',
        ['What does withReuse(true) need?', 'testcontainers.reuse.enable=true in ~/.testcontainers.properties. Reuse is opt-in on the developer machine, so CI still gets fresh containers.'],
        ['Why avoid reuse in CI?', 'CI runners should start clean for reproducibility.']],
      ['How do you isolate data between tests?', 'Truncate tables, use transactional rollback, or unique test data per test.', '@DataJpaTest rolls back by default. Full-context tests need explicit cleanup, such as truncating tables in @BeforeEach. Unique ids avoid collisions when tests run in parallel.', 'Do not depend on test execution order.',
        ['Why can rollback hide bugs?', 'Code that commits in a new transaction escapes the rollback.'],
        ['How do you reset Kafka between tests?', 'Use unique topics or consumer groups per test.']],
      ['How do wait strategies work?', 'They block until the container is ready, by log message, port or health check.', 'Modules come with defaults, such as waiting for PostgreSQL\'s ready log. Custom containers configure Wait.forHttp or Wait.forLogMessage. Without them tests fail randomly at startup.', 'Do not add Thread.sleep after start().',
        ['What is a health-check wait?', 'It waits for the image\'s Docker HEALTHCHECK to pass.'],
        ['How do you set a startup timeout?', 'withStartupTimeout(Duration.ofMinutes(2)). It sets how long the wait strategy waits before the container start fails.']],
      ['How do you run Testcontainers in CI?', 'Provide Docker on the runner, Docker-in-Docker, or Testcontainers Cloud, and cache images.', 'GitHub Actions Linux runners have Docker. Image pulls should use a mirror to avoid rate limits. Container tests can run as a separate stage.', 'Do not let tests silently skip when Docker is missing.',
        ['How do you fail fast without Docker?', 'Use @Testcontainers(disabledWithoutDocker = false), which is the default.'],
        ['How do you avoid Docker Hub limits?', 'Configure an image name substitutor or registry mirror.']],
      ['Scenario: a duplicate-email bug reached production despite tests. How do you prevent it?', 'Test the repository and API against real PostgreSQL with the unique constraint.', 'The fake accepted duplicates, so the 409 mapping was never exercised. A Testcontainers test inserts the same email twice and expects 409. The real constraint is the source of truth.', 'Do not add the uniqueness rule to the fake only.',
        ['Which exception do you map?', 'DataIntegrityViolationException, mapped to 409 Conflict. The unique constraint is the real guard, and the API reports it as a clear conflict.'],
        ['Which slice fits?', '@DataJpaTest for the repository and @SpringBootTest for the API path.']],
      ['Scenario: CI got slow after adding Kafka integration tests. Fix it.', 'Share one static Kafka container across classes and keep Spring contexts identical.', 'Each class started its own container and context. A shared base class with a static container and @ServiceConnection starts Kafka once. Unique topics per test keep isolation.', 'Do not drop the Kafka tests.',
        ['Which Kafka image class do you use?', 'org.testcontainers.kafka.KafkaContainer with an apache/kafka image.'],
        ['How do you test a consumer?', 'Produce a record and await the side effect with Awaitility.']],
      ['Scenario: a database upgrade is planned. How do tests help?', 'Run the suite against the new image version in a branch before upgrading production.', 'Pinned images make the change explicit. Changing the tag to the new version runs every repository test on it. Failures show behaviour changes early.', 'Do not test only after upgrading production.',
        ['Can you test both versions?', 'Yes, parameterise the image in CI for a while.'],
        ['What else should you check?', 'Migration scripts and query plans for slow queries.']]
    ],
    revision: [
      'Real dependencies in Docker; Ryuk cleans up.',
      'Pin image versions to production.',
      '@Container + @ServiceConnection; no hand-wired ports.',
      '@DataJpaTest + replace = NONE + PostgreSQL container.',
      'Share static containers; clean data, do not restart.',
      'Wait strategies, not sleeps; Docker in CI.'
    ],
    docs: [source('Testcontainers for Java', 'https://java.testcontainers.org/'), bootTesting(['Testcontainers', 'testcontainers.html']), source('Spring Boot reference · Development-time services (Testcontainers)', 'https://docs.spring.io/spring-boot/reference/features/dev-services.html')]
  })
};
