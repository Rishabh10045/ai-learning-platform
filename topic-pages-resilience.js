// Resilience & Observability pages (P1, new Index subject approved by Deepak). Each page has a deterministic Java 21 model.
import { makePage, section, source } from './topic-pages-format-v2.js';
import { resilienceCode } from './topic-pages-resilience-code.js';

const r4j = (title, path) => source('Resilience4j documentation · ' + title, 'https://resilience4j.readme.io/docs/' + path);
const boot = (title, path) => source('Spring Boot reference · ' + title, 'https://docs.spring.io/spring-boot/reference/' + path);

export const topicPagesResilience = {
  'res-timeouts': makePage('res-timeouts', {
    title: 'Timeouts and retries with backoff',
    why: 'Most cascading outages start with a missing timeout or an aggressive retry. Interviewers ask how you choose timeouts, which failures are safe to retry, why backoff needs jitter, how retries at several layers multiply load, and how deadlines propagate. These are the first defences in any resilient service.',
    visual: 'Calling a busy friend. A timeout is deciding to hang up after 10 rings instead of holding the phone all day. Retrying is calling again, but waiting a bit longer each time and at a slightly random moment, so a whole group of callers does not redial at the same second and jam the line.',
    sections: [
      section('res-timeouts-why', 'Why every remote call needs a timeout',
        'A remote call without a timeout can wait forever. When a dependency hangs, each request holds a thread (or connection) until the pool is exhausted, and then every endpoint stalls, including ones that never touch the slow dependency. The example shows a 200-thread pool exhausted in 2 seconds at 100 requests per second without a timeout, while a 500 ms timeout keeps most threads free.',
        'Set both a connect timeout (short, for example 1 to 2 seconds) and a read or response timeout chosen from the dependency\'s latency SLO, usually a little above its p99. Configure them on every client: RestClient or WebClient request factories, JDBC (socket and query timeouts, connection pool acquisition timeout), Redis (command timeout) and Kafka producers (delivery.timeout.ms).',
        'Think in deadlines, not only per-call timeouts. If the user request has a 2-second budget, downstream calls should get what is left, not a fresh 2 seconds each. Propagating the remaining budget (a deadline header or context) avoids doing work whose result nobody will wait for.'),
      section('res-timeouts-retries', 'Retry only what is safe, with backoff and jitter',
        'Retry transient failures: connect timeouts, connection resets, 502/503/504 and 429 with Retry-After. Do not retry client errors like 400 or 422, and do not retry non-idempotent operations (POST /payments) unless they carry an idempotency key, because the first attempt may have succeeded. The example classifies five failures this way.',
        'Wait between attempts with exponential backoff (base times 2^attempt, capped) plus jitter. Full jitter, a random wait between zero and the capped value, spreads clients so they do not retry in synchronised waves that hit a recovering service at the same instant. Limit attempts (2 to 3) and keep the total inside the request deadline.',
        'In Java, Resilience4j Retry, Spring Retry and Spring Framework 7\'s built-in @Retryable (enabled with @EnableResilientMethods) provide configurable attempts, backoff, jitter and exception filters. Prefer one well-configured retry layer over ad-hoc loops.'),
      section('res-timeouts-storms', 'Retry storms and retry budgets',
        'Retries multiply load exactly when a system is weakest. If the gateway, the service and its client library each retry 3 times, one user request can become 27 calls to the database, as the example computes. Retry at one layer, usually closest to the failing call, and make other layers fail fast.',
        'Retry budgets cap retries to a fraction of normal traffic (for example retries may add at most 10 percent), and circuit breakers stop retries entirely while a dependency is clearly down. Load shedding on the server side rejects excess work early with 429 or 503 instead of queueing it.',
        'Make timeouts and retries visible: metrics for timeouts, retry attempts and exhausted retries per dependency. A sudden rise in retries is an early warning of a degrading dependency.')
    ],
    steps: ['Call starts with a deadline from the user request', 'Connect and read timeouts bound the wait', 'Failure classified: transient + idempotent → retry; else fail', 'Wait with exponential backoff + full jitter, within the deadline', 'Retries exhausted → fail fast or fallback; metrics recorded'],
    code: resilienceCode['res-timeouts'],
    mistakes: [
      'Calling remote services with no timeout (or default infinite ones).',
      'Retrying non-idempotent POSTs without an idempotency key.',
      'Fixed retry intervals without jitter.',
      'Retrying at every layer.',
      'Timeouts longer than the caller\'s own deadline.'
    ],
    failures: [
      'A reporting service hung; the booking API had no read timeout on that client, and within a minute all Tomcat threads were stuck, taking down checkout too.',
      'A payment POST timed out and was retried automatically; the first attempt had succeeded, and customers were charged twice.',
      'A brief database blip triggered synchronised retries from 300 pods every 1 second; the retry waves kept the database overloaded for 20 minutes.'
    ],
    tradeoffs: [
      ['Aggressive timeouts', 'Protecting threads and meeting user deadlines.', 'Dependencies with naturally long operations.', 'Async processing with callbacks or polling.'],
      ['Client-side retries', 'Transient network blips on idempotent calls.', 'Overloaded dependencies.', 'Circuit breaker and fail fast.'],
      ['Full jitter', 'Many clients retrying the same service.', 'Single client where predictability matters more.', 'Plain exponential backoff.']
    ],
    questions: [
      ['Why does every remote call need a timeout?', 'Without one, a hung dependency holds threads until the pool is exhausted.', 'Thread and connection pools are finite. A single slow dependency can then stall unrelated endpoints. Timeouts bound the damage.', 'Do not rely on default timeouts, which are often infinite.',
        ['Which two timeouts do HTTP clients need?', 'Connect timeout and read (response) timeout.'],
        ['What other pools need timeouts?', 'JDBC connection acquisition and Redis commands.']],
      ['Which failures are safe to retry?', 'Transient failures on idempotent operations: timeouts, resets, 502/503/504, 429.', 'Client errors like 400 will fail again. Non-idempotent writes may have succeeded already. Idempotency keys make POST retries safe.', 'Do not retry every exception.',
        ['How do you treat 429?', 'Retry after the Retry-After delay, if any.'],
        ['Is a read timeout on POST retryable?', 'Only with an idempotency key.']],
      ['What is exponential backoff with jitter?', 'Waiting base times 2^attempt, capped, with randomness added.', 'Backoff gives the dependency time to recover. Jitter spreads retries so clients do not synchronise. Full jitter picks a random wait up to the capped value.', 'Do not retry at fixed intervals from many clients.',
        ['What is full jitter?', 'A uniformly random wait between zero and the backoff ceiling.'],
        ['How many attempts are typical?', 'Two or three, within the request deadline.']],
      ['How do you choose a timeout value?', 'From the dependency\'s latency percentiles and the caller\'s deadline.', 'A read timeout slightly above the dependency\'s p99 cuts off pathological cases. It must fit inside the user request budget. Connect timeouts stay short.', 'Do not set 30-second timeouts on user-facing calls.',
        ['Where do you get p99 data?', 'From client-side Micrometer timers per dependency.'],
        ['What about long operations?', 'Make them asynchronous instead of raising timeouts.']],
      ['What is a retry storm?', 'Retries multiplying load on a struggling dependency, often across layers.', 'Three layers with three attempts each turn one request into 27 calls. Synchronised retries come in waves. The dependency cannot recover.', 'Do not add retries at every layer.',
        ['What is a retry budget?', 'A cap on retries as a fraction of normal requests.'],
        ['Which layer should retry?', 'Usually the one closest to the failing call.']],
      ['How do deadlines differ from timeouts?', 'A deadline is a total budget for the whole request that downstream calls share.', 'Each hop uses the remaining time instead of a fresh timeout. Work that cannot finish in time is skipped. gRPC propagates deadlines natively.', 'Do not give each hop the full user budget.',
        ['How do you propagate a deadline over HTTP?', 'A header with the remaining milliseconds or an absolute time.'],
        ['What happens when the deadline passes?', 'Cancel in-flight work and return quickly.']],
      ['Which Java libraries handle retries?', 'Resilience4j Retry, Spring Retry, and Spring Framework 7\'s @Retryable.', 'They support max attempts, backoff, jitter and exception filters. Spring Framework 7 adds @Retryable and @ConcurrencyLimit in core, enabled with @EnableResilientMethods. Choose one consistently.', 'Do not hand-write retry loops everywhere.',
        ['How do you exclude exceptions?', 'Configure ignore or include lists of exception types.'],
        ['Are proxy pitfalls relevant?', 'Yes, annotation-based retries do not apply to self-invocation.']],
      ['Scenario: a slow reporting service took down checkout. Explain and fix.', 'No read timeout on that client exhausted shared threads; add timeouts and a bulkhead.', 'Requests waiting on reports held Tomcat threads, so checkout had none left. A read timeout bounds the wait, and a bulkhead caps concurrent report calls. A circuit breaker fails fast while it is down.', 'Do not just add more threads.',
        ['How would you have seen it coming?', 'Rising p99 on the reporting client and thread pool saturation.'],
        ['Should checkout call reports synchronously at all?', 'Preferably not; make it asynchronous.']],
      ['Scenario: customers were charged twice after timeouts. What changes?', 'Stop blind POST retries; send an idempotency key and retry only with it.', 'The first attempt succeeded but its response timed out. With an idempotency key, the provider returns the original result on retry. Reconciliation catches past duplicates.', 'Do not remove timeouts to avoid retries.',
        ['How is the key chosen?', 'Once per payment attempt, stored with the order.'],
        ['How do you find past duplicates?', 'Reconcile provider charges against orders.']],
      ['Scenario: a database blip turned into a 20-minute outage. Why, and how do you prevent it?', 'Synchronised retries from many pods kept it overloaded; add jitter, retry budgets and circuit breakers.', 'Every pod retried at the same interval, creating waves. Full jitter, fewer attempts at one layer and a circuit breaker allow recovery. Load shedding protects the database.', 'Do not keep fixed 1-second retries.',
        ['How does a circuit breaker help here?', 'It stops calls entirely for a while, giving the database room.'],
        ['What dashboard would show the waves?', 'Database connections and QPS with a periodic sawtooth.']]
    ],
    revision: [
      'Every remote call: connect + read timeout; pools too.',
      'Deadline budget shared across hops.',
      'Retry only transient failures on idempotent operations.',
      'Exponential backoff + full jitter, 2–3 attempts.',
      'Retry at one layer; budgets and breakers stop storms.',
      'Spring Framework 7: @Retryable via @EnableResilientMethods.'
    ],
    docs: [r4j('Retry', 'retry'), source('AWS Architecture Blog · Exponential backoff and jitter', 'https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/'), source('Spring Framework reference · Resilience features', 'https://docs.spring.io/spring-framework/reference/core/resilience.html')]
  }),

  'res-circuit': makePage('res-circuit', {
    title: 'Circuit breakers, bulkheads and fallbacks',
    why: 'Circuit breakers and bulkheads are the standard answer to "a downstream service is failing, how do you protect yours?" Interviewers expect the three states, what opens and closes the breaker, how bulkheads isolate resources, what a safe fallback looks like, and how Resilience4j wires into Spring Boot. Misconfigured breakers either never open or flap constantly.',
    visual: 'A circuit breaker is the fuse box in your house. When a faulty appliance keeps drawing too much current, the fuse trips and stops all current to it, protecting the rest of the house. After a while you test it carefully. A bulkhead is the watertight compartments in a ship: a leak floods one compartment, not the whole ship.',
    sections: [
      section('res-circuit-states', 'How a circuit breaker works',
        'A circuit breaker wraps calls to a dependency and records outcomes in a sliding window, count-based (last N calls) or time-based (last N seconds). In CLOSED state calls pass through. When the failure rate (or the slow-call rate) in the window reaches a threshold, and at least minimumNumberOfCalls were recorded, it moves to OPEN.',
        'In OPEN state calls fail immediately with CallNotPermittedException, without touching the dependency, so threads are not wasted and the dependency gets room to recover. After waitDurationInOpenState it moves to HALF_OPEN and permits a few trial calls; if they succeed it CLOSES, otherwise it OPENs again. The example walks through all three states with a 10-call window and a 50 percent threshold.',
        'Configure which exceptions count as failures (recordExceptions, ignoreExceptions): a 404 or a validation error from the dependency is usually not a sign of failure, while timeouts and 5xx are. Slow calls matter too: slowCallDurationThreshold and slowCallRateThreshold open the breaker when the dependency is alive but too slow.'),
      section('res-circuit-bulkheads', 'Bulkheads, rate limiters and time limiters',
        'A bulkhead limits concurrent calls to one dependency. Resilience4j\'s semaphore bulkhead caps concurrent calls on the caller\'s threads; the thread-pool bulkhead runs calls on a dedicated bounded pool. When the limit is reached, extra calls are rejected immediately (or after a short wait), as the example shows with 30 of 50 calls rejected, so the remaining threads stay available for other work.',
        'A rate limiter caps how many calls per period you make to a dependency, protecting a partner API with a quota. A time limiter bounds asynchronous calls (CompletableFuture) with a timeout. Spring Framework 7\'s @ConcurrencyLimit offers a simple built-in concurrency cap for a method.',
        'Order matters when combining them. A common order from outside in is Retry, then CircuitBreaker, then RateLimiter, TimeLimiter and Bulkhead around the call, so retries are counted by the breaker and stop when it opens. Resilience4j\'s Spring Boot integration applies its annotations in a configurable aspect order.'),
      section('res-circuit-fallbacks', 'Fallbacks and Spring Boot wiring',
        'A fallback returns something useful when the call is rejected or fails: cached data, a default (empty recommendations), a degraded response ("prices updating") or a queued request ("we will confirm by email"). Fallbacks must be honest and safe; never fake success for payments or bookings. Sometimes the right fallback is a clear error.',
        'With resilience4j-spring-boot, annotate methods with @CircuitBreaker(name = "payments", fallbackMethod = "paymentsDown"), @Bulkhead, @Retry or @RateLimiter, and configure instances under resilience4j.circuitbreaker.instances.payments.* (slidingWindowSize, failureRateThreshold, waitDurationInOpenState and so on). Annotations are proxy-based, so self-invocation is not protected. Spring Cloud Circuit Breaker offers a vendor-neutral API over Resilience4j.',
        'Observe breakers: Resilience4j publishes Micrometer metrics for state, failure rate, slow-call rate and not-permitted calls, and an actuator endpoint shows states. Alert on breakers opening, and log state transitions. A breaker that flaps between OPEN and CLOSED usually has a window that is too small or a threshold that is too tight.')
    ],
    steps: ['CLOSED: calls pass; outcomes recorded in a sliding window', 'Failure or slow-call rate ≥ threshold (after minimum calls) → OPEN', 'OPEN: calls rejected fast → fallback; dependency recovers', 'After wait → HALF_OPEN: a few trial calls', 'Trials succeed → CLOSED; fail → OPEN again'],
    code: resilienceCode['res-circuit'],
    mistakes: [
      'Counting client errors such as 404 as failures.',
      'Tiny sliding windows that make the breaker flap.',
      'Fallbacks that fake success for payments or bookings.',
      'Sharing one thread pool across all dependencies with no bulkhead.',
      'Putting retries inside the breaker so they are invisible to it.'
    ],
    failures: [
      'A recommendations service slowed to 10-second responses; without a slow-call threshold the breaker never opened, and product pages timed out.',
      'A fallback for the payment client returned "success" with a placeholder id; orders were shipped without payment for an hour.',
      'A breaker with a 5-call window flapped open and closed every few seconds during minor errors, causing random user-facing failures.'
    ],
    tradeoffs: [
      ['Count-based window', 'Steady traffic; simple reasoning.', 'Very bursty or low traffic.', 'Time-based window.'],
      ['Semaphore bulkhead', 'Blocking code on request threads, including virtual threads.', 'Need to isolate thread pools entirely.', 'Thread-pool bulkhead.'],
      ['Cached fallback', 'Read paths where stale data is acceptable.', 'Writes or money.', 'Clear error or queued request.']
    ],
    questions: [
      ['What are the circuit breaker states?', 'CLOSED, OPEN and HALF_OPEN.', 'CLOSED passes calls and records results. OPEN rejects calls immediately after the failure threshold is reached. HALF_OPEN permits trial calls to decide whether to close.', 'Do not describe it as a retry mechanism.',
        ['What exception does Resilience4j throw when open?', 'CallNotPermittedException. Resilience4j throws it immediately when the breaker is open, without calling the remote service.'],
        ['What other states exist?', 'DISABLED, FORCED_OPEN and METRICS_ONLY.']],
      ['What is a bulkhead?', 'A limit on concurrent calls to one dependency so it cannot consume all resources.', 'Semaphore bulkheads cap concurrency on caller threads; thread-pool bulkheads use a dedicated pool. Excess calls are rejected fast. Other dependencies keep their capacity.', 'Do not confuse it with a rate limiter.',
        ['Rate limiter versus bulkhead?', 'A rate limiter caps calls per time; a bulkhead caps concurrent calls.'],
        ['What does maxWaitDuration do?', 'How long a call may wait for a bulkhead permit.']],
      ['What opens a circuit breaker?', 'A failure or slow-call rate above the threshold in the sliding window, after a minimum number of calls.', 'Failure rate counts recorded exceptions. Slow-call rate counts calls slower than a duration threshold. The minimum call count avoids opening on tiny samples.', 'Do not open on a single failure.',
        ['Count-based or time-based window?', 'Count-based for steady traffic; time-based for bursty traffic.'],
        ['Which exceptions should be ignored?', 'Business and client errors like validation failures or 404.']],
      ['What makes a good fallback?', 'A safe, honest degraded result: cache, default, or a clear error.', 'Read paths can serve cached or default data. Write paths may queue work or tell the user to retry later. Payments must never fake success.', 'Do not return fake success.',
        ['Can a fallback call another remote service?', 'Carefully, since it can fail too; prefer local data.'],
        ['Should fallbacks be tested?', 'Yes, by forcing the breaker open in tests.']],
      ['How do you use Resilience4j in Spring Boot?', 'Annotations like @CircuitBreaker with named instances configured in application properties.', 'The starter registers aspects and Micrometer metrics. Instances define window size, thresholds and wait durations. Fallback methods share the signature plus an exception parameter.', 'Do not forget annotations are proxy-based.',
        ['Where is configuration placed?', 'Under resilience4j.circuitbreaker.instances.<name>, for example slidingWindowSize and failureRateThreshold. The name matches the @CircuitBreaker name.'],
        ['How do you see breaker states?', 'Through actuator endpoints and Micrometer metrics.']],
      ['In what order do you combine retry, breaker and bulkhead?', 'Retry outermost, then circuit breaker, then rate limiter, time limiter and bulkhead closest to the call.', 'The breaker then sees each attempt and stops retries when open. The bulkhead limits actual concurrent calls. Resilience4j lets you configure aspect order.', 'Do not hide retries inside the breaker.',
        ['Why should the breaker see each attempt?', 'So repeated failures open it quickly.'],
        ['What happens to retries when the breaker opens?', 'They fail fast with CallNotPermittedException, which should not be retried.']],
      ['How do you detect a misconfigured breaker?', 'Watch state transitions and not-permitted metrics for flapping or never opening.', 'Flapping suggests a tiny window or tight threshold. Never opening during incidents suggests wrong recorded exceptions or no slow-call threshold. Tune with real latency data.', 'Do not set thresholds without data.',
        ['Which metric counts rejected calls?', 'resilience4j.circuitbreaker.not.permitted.calls. It counts calls rejected while the breaker was open; a high value means you are failing fast a lot.'],
        ['How do you test configuration?', 'Inject faults with a stub that fails or slows on demand.']],
      ['Scenario: a slow recommendations service made product pages time out, yet the breaker never opened. Fix it.', 'Add a slow-call threshold and a timeout so slow calls count, and a cached fallback.', 'The service was not failing, only slow, so the failure rate stayed low. slowCallDurationThreshold and slowCallRateThreshold open the breaker on slowness. The page then shows cached or empty recommendations.', 'Do not only raise the page timeout.',
        ['What duration threshold would you pick?', 'Around the dependency\'s normal p99, for example 500 ms.'],
        ['What should the page show?', 'Popular items from cache, or hide the section.']],
      ['Scenario: orders shipped without payment while the payment service was down. What went wrong?', 'The fallback faked a successful payment.', 'The fallback must not invent success for money. It should fail the order clearly or mark it payment-pending and stop fulfilment. Reconciliation finds affected orders.', 'Do not keep the "success" fallback with a warning log.',
        ['What would payment-pending mean for the user?', 'The order is held until payment is confirmed or cancelled.'],
        ['How do you find affected orders?', 'Orders with placeholder payment ids or no provider record.']],
      ['Scenario: one slow partner API exhausted threads and slowed the whole service. Isolate it.', 'Put a bulkhead and timeout around the partner client, plus a circuit breaker.', 'The bulkhead caps concurrent partner calls, so other endpoints keep threads. The timeout limits each wait, and the breaker fails fast when it degrades. Metrics show rejections.', 'Do not raise the global thread pool size.',
        ['Semaphore or thread-pool bulkhead here?', 'Semaphore for blocking calls on request threads; thread-pool for async isolation.'],
        ['What does the user see when rejected?', 'A fast error or degraded response instead of a hang.']]
    ],
    revision: [
      'CLOSED → (failure/slow rate ≥ threshold, min calls) → OPEN → wait → HALF_OPEN.',
      'OPEN rejects fast: CallNotPermittedException → fallback.',
      'Record timeouts and 5xx; ignore client errors.',
      'Bulkhead caps concurrency; rate limiter caps calls/time.',
      'Order: Retry → CircuitBreaker → RateLimiter/TimeLimiter/Bulkhead.',
      'Fallbacks are honest: never fake payment success.'
    ],
    docs: [r4j('CircuitBreaker', 'circuitbreaker'), r4j('Bulkhead', 'bulkhead'), r4j('Getting started with Spring Boot', 'getting-started-3')]
  }),

  'res-metrics': makePage('res-metrics', {
    title: 'Metrics and logs with Micrometer',
    why: 'When production breaks, metrics tell you that something is wrong and logs tell you what happened. Interviewers ask what you measure (RED and USE), why percentiles beat averages, how Micrometer and Actuator expose metrics, what cardinality is, and how structured, correlated logs speed up debugging. These are daily tools for a senior engineer.',
    visual: 'Metrics are the dashboard of a car: speed, fuel, engine temperature, read at a glance. Logs are the trip diary, detailed entries you read when something went wrong. A good dashboard has a few honest gauges; a good diary has dated, tagged entries you can search.',
    sections: [
      section('res-metrics-what', 'What to measure',
        'For request-driven services use RED: Rate (requests per second), Errors (failed requests per second or ratio) and Duration (latency distribution). For resources such as thread pools, connection pools, CPU and queues use USE: Utilisation, Saturation (queued work) and Errors. Add business metrics that matter to users: bookings per minute, payment success rate, seats held.',
        'Measure latency as a distribution, not an average. The example\'s mean of about 92 ms hides a p99 of nearly 500 ms and a tail above 2.5 seconds. Report p50, p95 and p99 (and max), and set alerts and SLOs on percentiles. Measure at both ends: server-side timers and client-side timers per dependency.',
        'Dependency health belongs on the same dashboard: HikariCP pool active, idle and pending connections and acquire time; JVM heap, GC pauses and threads; Kafka consumer lag; cache hit ratio. Saturation metrics usually move before errors do.'),
      section('res-metrics-micrometer', 'Micrometer and Spring Boot Actuator',
        'Micrometer is the metrics facade Spring Boot uses, like SLF4J for metrics. It provides Counter (monotonic counts), Timer (count, total time and distribution), Gauge (current value such as queue size) and DistributionSummary (sizes), each with a name and tags. Registries export to Prometheus, OTLP, Datadog and others.',
        'Actuator auto-instruments a lot: http.server.requests for Spring MVC and WebFlux, http.client.requests for RestClient and WebClient built from Boot\'s builders, JVM, system, HikariCP, caches, Kafka clients and more. Expose /actuator/prometheus or push via OTLP. Enable percentile histograms per meter (management.metrics.distribution.percentiles-histogram.http.server.requests=true) so the backend can compute accurate percentiles across instances.',
        'The Observation API (@Observed or Observation.createNotStarted) records a timer and a trace span from one instrumentation point, so custom business operations get metrics and traces together. Add common tags such as application and region with management.metrics.tags.*.'),
      section('res-metrics-logs', 'Cardinality and structured logs',
        'Every unique combination of tag values is a separate time series. Bounded tags (uri template, method, status, outcome, instance) are fine; unbounded ones (user id, order id, raw URL with ids, exception messages) explode cardinality, cost money and can take down the metrics backend. The example multiplies a modest 2,880 series into billions by adding a user id tag.',
        'Logs should be structured (JSON) with consistent fields: timestamp, level, logger, message, trace id, span id, and relevant business ids. Spring Boot supports structured logging formats (ECS, Logstash, GELF) via logging.structured.format.console, and Micrometer Tracing puts traceId and spanId in the MDC so every log line can be joined to its trace.',
        'Log at the right level: ERROR for failures needing attention (with stack traces), WARN for recoverable anomalies, INFO for business events, DEBUG off in production. Never log secrets, tokens or full card numbers, and sample very noisy logs. Use metrics for counting and alerting, logs for details.')
    ],
    steps: ['Code and libraries record Micrometer meters (timers, counters, gauges)', 'Actuator exposes /actuator/prometheus or pushes OTLP', 'Backend stores time series and computes percentiles from histograms', 'Dashboards show RED/USE; alerts fire on SLO burn', 'Structured logs with traceId explain individual failures'],
    code: resilienceCode['res-metrics'],
    mistakes: [
      'Alerting on average latency.',
      'Adding user ids or raw URLs as metric tags.',
      'Unstructured logs without trace ids.',
      'Logging tokens, passwords or personal data.',
      'Measuring only the server side, not each dependency client.'
    ],
    failures: [
      'A team tagged a timer with the raw request path; ids in URLs created millions of series and the Prometheus server ran out of memory during an incident.',
      'Average latency looked fine at 90 ms while 1 percent of checkouts took 3 seconds and were abandoned; nobody had a p99 panel.',
      'Logs had no trace ids, so finding the error for a customer complaint took two hours of grepping across services.'
    ],
    tradeoffs: [
      ['Percentile histograms', 'Accurate percentiles aggregated across instances.', 'Very high meter counts where buckets cost too much.', 'Client-side percentiles per instance.'],
      ['Detailed tags', 'Slicing by bounded dimensions (endpoint, status).', 'Unbounded values like user ids.', 'Logs or traces for per-entity detail.'],
      ['Structured JSON logs', 'Central log search and correlation.', 'Local development readability.', 'Plain text locally, JSON in production.']
    ],
    questions: [
      ['What are the RED and USE methods?', 'RED: rate, errors, duration for requests; USE: utilisation, saturation, errors for resources.', 'RED describes user-facing service health. USE describes pools, CPU, memory and queues. Together they cover symptoms and causes.', 'Do not monitor only CPU.',
        ['Which pool metric shows saturation?', 'HikariCP pending connections and acquire time.'],
        ['What business metric would you add?', 'Bookings per minute or payment success rate.']],
      ['Why use percentiles instead of averages?', 'Averages hide the slow tail that real users experience.', 'A few very slow requests barely move the mean. p95 and p99 show the tail. SLOs and alerts are set on percentiles.', 'Do not report only the average.',
        ['Can you average percentiles across instances?', 'No, use histograms and compute percentiles from merged buckets.'],
        ['What is max useful for?', 'Spotting extreme outliers like timeouts.']],
      ['What is Micrometer?', 'A vendor-neutral metrics facade used by Spring Boot.', 'It offers counters, timers, gauges and distribution summaries with tags. Registries export to Prometheus, OTLP and others. Actuator instruments common libraries automatically.', 'Do not tie code directly to one monitoring vendor\'s API.',
        ['Counter versus gauge?', 'A counter only increases; a gauge reports a current value.'],
        ['What does a Timer record?', 'Count, total time, max and optionally a histogram.']],
      ['Which metrics does Spring Boot Actuator provide out of the box?', 'HTTP server and client requests, JVM, system, connection pools, caches and messaging clients.', 'http.server.requests is tagged with uri template, method, status and outcome. HikariCP and JVM meters cover resources. Exposure is via /actuator/prometheus or OTLP.', 'Do not reinvent request timers manually.',
        ['Why must RestClient come from Boot\'s builder?', 'So the observation instrumentation is applied.'],
        ['How do you add common tags?', 'management.metrics.tags.application=booking. That adds the tag to every meter so dashboards can filter by service.']],
      ['What is metric cardinality and why does it matter?', 'The number of unique tag combinations; each is a separate time series.', 'Unbounded tags like user ids create millions of series. That raises cost and can crash the backend. Keep tags bounded and use traces or logs for per-entity detail.', 'Do not tag metrics with ids.',
        ['How does Boot keep uri bounded?', 'It uses the route template like /bookings/{id}.'],
        ['How can you cap damage?', 'Configure a MeterFilter to deny or limit tag values.']],
      ['What makes logs useful in production?', 'Structured fields, consistent levels, trace ids and no secrets.', 'JSON logs can be searched by field. Trace ids link logs across services. Levels separate actionable errors from noise.', 'Do not log every request body at INFO.',
        ['How do trace ids get into logs?', 'Micrometer Tracing puts traceId and spanId in the MDC.'],
        ['Which Boot property enables JSON logs?', 'logging.structured.format.console, for example ecs.']],
      ['What does the Observation API add?', 'One instrumentation point that produces metrics and traces together.', 'Observation.createNotStarted or @Observed records a timer and a span. Handlers decide what to produce. It keeps naming consistent.', 'Do not instrument metrics and traces separately for the same operation.',
        ['What enables @Observed?', 'An ObservedAspect bean with AOP on the classpath.'],
        ['What are low and high cardinality key values?', 'Low ones become metric tags; high ones go only to spans.']],
      ['Scenario: Prometheus ran out of memory during an incident. What do you check?', 'Cardinality: a tag with unbounded values such as raw paths or user ids.', 'Query the series count per metric name to find the offender. Replace raw paths with templates, remove id tags and add a MeterFilter guard. Move per-entity detail to logs or traces.', 'Do not only give Prometheus more memory.',
        ['How do you find series counts?', 'Use count by (__name__) queries or the TSDB status page.'],
        ['What guard prevents regressions?', 'A MeterFilter that limits distinct tag values.']],
      ['Scenario: dashboards are green but users complain checkout is slow. Why?', 'Averages hide the tail; add p95/p99 panels and client-side timers per dependency.', 'A 1 percent tail of 3-second requests barely changes the mean. Percentile histograms reveal it, and dependency timers show the cause. Alerts should use p99 or SLO burn rate.', 'Do not trust average latency panels.',
        ['Which dependency timers matter?', 'Database, payment gateway and cache client timers.'],
        ['How do you link slow requests to causes?', 'Exemplars or traces attached to histogram buckets.']],
      ['Scenario: finding the log line for a customer complaint takes hours. Improve it.', 'Use structured logs with trace ids and business ids, centralised and searchable.', 'Return the trace id to the client in error responses and support tickets. Logs carry traceId, userId and bookingId fields. One search finds every service\'s lines.', 'Do not grep across pods manually.',
        ['How does the user give you the trace id?', 'Show it in error messages or include it in problem details.'],
        ['Which business ids belong in logs?', 'Booking id and order id, but not personal data.']]
    ],
    revision: [
      'RED for requests; USE for resources; plus business metrics.',
      'Percentiles (p95/p99) from histograms, not averages.',
      'Micrometer: Counter, Timer, Gauge, DistributionSummary.',
      'Actuator: http.server.requests, http.client.requests, JVM, Hikari.',
      'Bounded tags only; cardinality kills backends.',
      'Structured JSON logs with traceId/spanId; no secrets.'
    ],
    docs: [boot('Metrics', 'actuator/metrics.html'), source('Micrometer documentation · Concepts', 'https://docs.micrometer.io/micrometer/reference/concepts.html'), boot('Logging (structured logging)', 'features/logging.html')]
  }),

  'res-tracing': makePage('res-tracing', {
    title: 'Distributed tracing',
    why: 'With requests crossing a gateway, several services, Kafka and databases, metrics and logs alone cannot show where time goes. Interviewers ask what traces and spans are, how context propagates (W3C traceparent), how Micrometer Tracing and OpenTelemetry fit into Spring Boot, how sampling works, and how traces help debug latency. It is a core observability skill.',
    visual: 'A trace is a parcel\'s tracking history. The parcel keeps one tracking number (trace id) from shop to doorstep, and every depot scan is a step (span) with arrival and departure times. Looking at the history shows which depot held it longest.',
    sections: [
      section('res-tracing-model', 'Traces, spans and context',
        'A trace represents one request end to end and has a trace id. It is made of spans, each a timed operation (an HTTP call, a database query, a Kafka publish) with a span id, a parent span id, a name, start and end times, attributes and status. The parent links form a tree, which tracing UIs show as a waterfall.',
        'Context propagation carries the trace id and current span id across process boundaries. The W3C Trace Context standard uses the traceparent header: version, 32-hex-digit trace id, 16-hex-digit parent span id and flags (01 means sampled), as the example prints at each hop. tracestate carries vendor data, and baggage carries user-defined key-values when needed.',
        'Messaging needs propagation too: the producer writes trace context into Kafka record headers and the consumer continues the trace (as a child or a linked span), so asynchronous flows like BookingConfirmed → notification appear in the same trace.'),
      section('res-tracing-spring', 'Micrometer Tracing and OpenTelemetry in Spring Boot',
        'Spring Boot uses Micrometer Tracing as the facade with a bridge to OpenTelemetry (or Brave). Add the OpenTelemetry bridge and an exporter (OTLP to a collector, Zipkin, or a vendor), and Boot auto-instruments incoming HTTP requests, RestClient and WebClient calls built from Boot\'s builders, JDBC (with an observation-enabled data source), Kafka and more through the Observation API.',
        'Sampling decides which traces are recorded. Boot\'s default management.tracing.sampling.probability is 0.1 (10 percent); set it to 1.0 in development. Head sampling decides at the start and propagates the decision in the flags, so every service agrees, as the example shows. Tail sampling in an OpenTelemetry Collector decides after the trace completes, keeping all errors and slow traces while dropping routine ones.',
        'Trace ids appear in log lines through the MDC, so you can jump from a log line to its trace and back. Exemplars attach trace ids to histogram buckets, linking a latency spike on a dashboard directly to a slow trace.'),
      section('res-tracing-use', 'Using traces to debug',
        'For a slow request, open the trace and find the critical path: the longest chain of sequential spans. In the example, the payment gateway call takes 340 of 412 ms. Look for sequential calls that could be parallel, N+1 query patterns (dozens of identical short database spans), retries, and gaps between spans that indicate queueing or CPU work.',
        'For errors, traces show where the failure started and how it propagated, including which retries and fallbacks ran. Span attributes such as http.response.status_code, db.system and messaging.destination.name follow OpenTelemetry semantic conventions so tools understand them.',
        'Keep span attributes bounded and free of personal data; high-cardinality values (order ids) are fine on spans but not as metric tags. Add custom spans with @Observed or the Observation API around important business steps, not around every method.')
    ],
    steps: ['Gateway receives traceparent (or starts a trace) and creates a span', 'Each service extracts context, creates child spans, injects traceparent downstream', 'Kafka producers write context to record headers; consumers continue it', 'Spans exported via OTLP to a collector; sampling decides what is kept', 'UI shows the waterfall; logs carry the same traceId'],
    code: resilienceCode['res-tracing'],
    mistakes: [
      'Breaking propagation with clients not built from Boot\'s instrumented builders.',
      'Sampling 100 percent in high-traffic production without a plan for cost.',
      'Losing traces at asynchronous boundaries (Kafka, executors).',
      'Putting personal data in span attributes.',
      'Creating spans for every tiny method.'
    ],
    failures: [
      'A service created RestClient with new instead of the Boot builder; traces stopped at that service and the slow downstream call was invisible.',
      'Head sampling at 1 percent dropped almost all traces of a rare error; tail sampling to keep error traces would have captured them.',
      'Async work submitted to a plain executor lost the trace context, so notification spans appeared as separate traces nobody could link.'
    ],
    tradeoffs: [
      ['Head sampling', 'Simple, cheap, consistent decisions.', 'Need to keep all errors and slow requests.', 'Tail sampling in a collector.'],
      ['OTLP to a collector', 'Vendor-neutral pipelines with processing and routing.', 'Very small setups.', 'Direct export to Zipkin or a vendor.'],
      ['Custom spans', 'Key business steps worth timing.', 'Every method call.', 'Auto-instrumentation only.']
    ],
    questions: [
      ['What are a trace and a span?', 'A trace is one end-to-end request; spans are its timed operations linked by parent ids.', 'Each span has ids, a name, timing, attributes and status. The tree shows where time was spent. Trace ids join everything together.', 'Do not confuse a trace with a log line.',
        ['What links a child span to its parent?', 'The parent span id.'],
        ['What is a root span?', 'The first span of a trace, with no parent.']],
      ['What is the W3C traceparent header?', 'version-traceId-parentSpanId-flags, used to propagate trace context.', 'The trace id is 32 hex digits and the span id 16. The flags carry the sampled bit. Each hop forwards a new span id with the same trace id.', 'Do not invent custom correlation headers when traceparent exists.',
        ['What is tracestate for?', 'Vendor-specific trace data alongside traceparent.'],
        ['What is baggage?', 'User-defined key-values propagated with the context.']],
      ['How does tracing work in Spring Boot?', 'Micrometer Tracing with an OpenTelemetry bridge and an exporter, auto-instrumented via observations.', 'Incoming requests and clients from Boot\'s builders get spans automatically. Spans are exported via OTLP or Zipkin. Trace ids appear in logs.', 'Do not hand-roll tracing filters.',
        ['What is the default sampling probability?', '0.1, configured by management.tracing.sampling.probability.'],
        ['Which Boot dependencies are needed?', 'Actuator, the Micrometer Tracing OpenTelemetry bridge and an exporter.']],
      ['Head versus tail sampling?', 'Head decides at the start and propagates; tail decides after seeing the full trace.', 'Head sampling is cheap and consistent but may drop rare errors. Tail sampling in a collector keeps errors and slow traces. Many teams combine both.', 'Do not assume 10 percent sampling captures every error.',
        ['Where does tail sampling run?', 'In an OpenTelemetry Collector with a tail sampling processor.'],
        ['What does tail sampling cost?', 'The collector must buffer spans until traces complete.']],
      ['How is trace context propagated through Kafka?', 'Producers write it into record headers and consumers extract it.', 'Spring Kafka observation does this when enabled. The consumer span becomes a child or link of the producer span. Async flows appear in one trace.', 'Do not lose context at messaging boundaries.',
        ['Child or link for consumers?', 'Often a link for batch consumers; child spans for single records.'],
        ['Which properties enable it in Spring Kafka?', 'template and listener observation-enabled properties.']],
      ['How do you find the cause of a slow request with a trace?', 'Follow the critical path and look for long spans, sequential calls, N+1 patterns and gaps.', 'The waterfall shows which child span dominates. Many identical short database spans indicate N+1. Gaps suggest queueing or CPU time.', 'Do not only look at the root span duration.',
        ['What do gaps between spans mean?', 'Uninstrumented work, queueing or CPU time.'],
        ['How do exemplars help?', 'They link a slow histogram bucket to a sample trace.']],
      ['What should not go into span attributes?', 'Personal data, secrets and huge payloads.', 'Spans are stored and shared widely. High-cardinality ids are acceptable on spans but not on metrics. Follow semantic conventions for names.', 'Do not attach request bodies.',
        ['Are order ids fine on spans?', 'Yes, they help search and are not metric tags.'],
        ['What are semantic conventions?', 'Standard attribute names like http.response.status_code.']],
      ['Scenario: traces stop at one service. Why?', 'The outgoing client is not instrumented, often created with new instead of Boot\'s builder.', 'Without the observation interceptor, no traceparent header is sent. Using RestClient.Builder injected from Boot restores propagation. Check async executors too.', 'Do not add manual header copying everywhere.',
        ['How do you verify propagation?', 'Inspect outgoing requests for a traceparent header.'],
        ['What about executors?', 'Wrap them with context propagation, for example ContextExecutorService.']],
      ['Scenario: a rare checkout error never appears in traces. Fix sampling.', 'Add tail sampling that keeps all error traces, or raise sampling for checkout.', 'Head sampling at 1 percent drops most rare events. A collector policy keeping status=ERROR and slow traces captures them. Cost stays controlled.', 'Do not jump to 100 percent everywhere.',
        ['Can you sample by route?', 'Yes, with custom samplers or collector policies.'],
        ['How do logs help meanwhile?', 'Error logs still carry trace ids even for unsampled traces.']],
      ['Scenario: notification spans show up as separate traces. Connect them.', 'Propagate context through Kafka headers and through executors.', 'Enable Spring Kafka observation so headers carry traceparent. Wrap thread pools with context propagation so async work continues the trace. Verify in the UI.', 'Do not correlate by timestamps.',
        ['What library helps with executors?', 'Micrometer Context Propagation. It copies trace context and MDC to tasks on other threads, for example by wrapping the executor.'],
        ['How do you test it?', 'Integration test asserting the consumer span shares the trace id.']]
    ],
    revision: [
      'Trace = request; spans = timed operations with parent ids.',
      'W3C traceparent: 00-traceId(32)-spanId(16)-flags.',
      'Boot: Micrometer Tracing + OTel bridge + OTLP exporter.',
      'Sampling default 0.1; head vs tail sampling.',
      'Propagate through Kafka headers and executors.',
      'Trace ids in logs (MDC); exemplars link metrics to traces.'
    ],
    docs: [source('W3C Trace Context', 'https://www.w3.org/TR/trace-context/'), boot('Tracing', 'actuator/tracing.html'), source('OpenTelemetry · Traces concepts', 'https://opentelemetry.io/docs/concepts/signals/traces/')]
  }),

  'res-slo': makePage('res-slo', {
    title: 'SLOs, alerting and incident response',
    why: 'Senior engineers are expected to define what "reliable enough" means and to run incidents calmly. Interviewers ask about SLIs, SLOs and error budgets, how to alert without noise (burn-rate alerts), what belongs on a dashboard, and how you handle and learn from an incident. This is also where your production-incident story gets tested.',
    visual: 'An SLO is a monthly allowance for mistakes. A 99.9 percent target gives you about 43 minutes of downtime to spend each month. Burn rate is how fast you are spending the allowance: spending a month\'s budget in two days is an emergency; spending a little more than planned is a ticket for next week.',
    sections: [
      section('res-slo-define', 'SLIs, SLOs and error budgets',
        'A service level indicator (SLI) is a measured ratio of good events to valid events: the share of booking requests that succeed, or that complete within 500 ms. A service level objective (SLO) is the target for that SLI over a window, for example 99.9 percent of booking requests succeed over 30 days. An SLA is a contract with consequences, usually looser than the internal SLO.',
        'The error budget is 1 minus the SLO: 0.1 percent of requests, or about 43 minutes of full outage in 30 days, as the example computes, or 50,000 failed requests out of 50 million. The budget turns reliability into a shared decision: while budget remains, ship features; when it is spent, prioritise reliability work and slow risky releases.',
        'Choose SLIs from the user\'s point of view, measured as close to the user as practical (load balancer or gateway), for the journeys that matter: search, seat selection, payment, ticket delivery. Few SLOs well chosen beat dozens nobody reads. Do not set 100 percent; it is impossible and blocks all change.'),
      section('res-slo-alerting', 'Alerting on symptoms with burn rates',
        'Alert on symptoms users feel (SLO burn), not on every cause (CPU at 80 percent). Burn rate is the observed error rate divided by the budgeted error rate: a burn rate of 1 spends the budget exactly over the window; 14.4 spends 2 percent of a 30-day budget in one hour. The example classifies four windows into page, page and tickets.',
        'Multi-window, multi-burn-rate alerts reduce noise: page when both a long window (1 hour) and a short window (5 minutes) exceed a high burn rate like 14.4, so alerts fire quickly and stop quickly after recovery; open a ticket for slow burns over 1 to 3 days. Every page must be actionable and link to a runbook and dashboard.',
        'Keep cause-based signals (pool saturation, consumer lag, disk filling) for dashboards and lower-severity alerts that predict problems, not for waking people up. Review alerts regularly and delete ones that never lead to action.'),
      section('res-slo-incidents', 'Running and learning from incidents',
        'During an incident, assign an incident commander who coordinates, a communications owner who updates stakeholders, and responders who investigate. Mitigate first, then diagnose: roll back the last deploy, fail over, disable a feature flag, shed load or scale. Record a timeline as you go.',
        'Dashboards should answer in seconds: is it us or a dependency, which endpoints, since when, and what changed (deploys and config changes annotated on graphs). The RED panels per service, dependency client timers, saturation metrics and links to traces and logs make this possible.',
        'Afterwards write a blameless postmortem: impact (users, duration, budget spent), timeline, root causes and contributing factors, what went well, and concrete action items with owners and dates. Track the actions to completion. This is also the material for a strong STAR production-incident story in interviews.')
    ],
    steps: ['Define SLI from the user journey (good / valid events)', 'Set SLO over a window → error budget', 'Measure burn rate over long and short windows', 'High burn → page with runbook; slow burn → ticket', 'Incident: mitigate, communicate, then blameless postmortem'],
    code: resilienceCode['res-slo'],
    mistakes: [
      'Setting 100 percent targets.',
      'Paging on causes like CPU instead of user-facing symptoms.',
      'Alerts without runbooks or clear actions.',
      'Diagnosing for an hour before trying a rollback.',
      'Postmortems that blame people and have no tracked actions.'
    ],
    failures: [
      'An on-call engineer received 200 CPU and memory alerts a week; real payment failures were missed among the noise.',
      'A bad deploy degraded checkout for 90 minutes while the team debugged instead of rolling back first.',
      'Postmortem actions were never assigned; the same connection pool exhaustion caused another outage three months later.'
    ],
    tradeoffs: [
      ['Tight SLO (99.99%)', 'Payments and critical paths with investment to match.', 'Internal tools and low-impact features.', 'Looser SLO (99.5–99.9%).'],
      ['Burn-rate alerts', 'Paging on real user impact with low noise.', 'Very low traffic where ratios jump wildly.', 'Synthetic checks and absolute thresholds.'],
      ['Immediate rollback', 'Recent deploys with likely causation.', 'Data migrations that cannot be reversed.', 'Feature flags or forward fixes.']
    ],
    questions: [
      ['SLI versus SLO versus SLA?', 'SLI is the measurement, SLO the internal target, SLA the external contract.', 'An SLI is a ratio of good to valid events. The SLO sets a target over a window. The SLA has penalties and is usually looser.', 'Do not use the terms interchangeably.',
        ['Give an example SLI.', 'Share of booking requests returning non-5xx within 500 ms.'],
        ['Why is the SLA looser?', 'To leave margin before contractual penalties apply.']],
      ['What is an error budget?', 'The allowed unreliability: 1 minus the SLO over the window.', '99.9 percent over 30 days allows about 43 minutes of full outage. Teams spend it on releases and experiments. When it runs out, reliability work takes priority.', 'Do not treat the budget as a target to exhaust.',
        ['How many minutes is 99.99 percent per month?', 'About 4.3 minutes. 0.01 percent of a 30-day month (43,200 minutes) is about 4.32 minutes.'],
        ['What happens when the budget is spent?', 'Freeze risky changes and fix reliability issues.']],
      ['What is burn rate?', 'Observed error rate divided by the budgeted error rate.', 'A burn rate of 1 spends the budget exactly over the window. 14.4 spends 2 percent of a 30-day budget per hour. It drives alert urgency.', 'Do not alert on raw error counts alone.',
        ['What burn rate pages in the classic scheme?', '14.4 over 1 hour and 6 over 6 hours.'],
        ['Why a short window too?', 'So the alert resets quickly after recovery.']],
      ['Why alert on symptoms instead of causes?', 'Users feel symptoms; causes are many and noisy.', 'High CPU may be harmless, while low CPU can coexist with failures. SLO burn reflects real impact. Causes go on dashboards.', 'Do not page on every resource threshold.',
        ['Where do cause metrics belong?', 'Dashboards and low-severity warnings.'],
        ['What must every page include?', 'A runbook link and the affected SLO.']],
      ['How do you choose good SLIs?', 'From critical user journeys, measured near the user.', 'Booking success and latency at the gateway reflect user experience. Each journey gets one or two SLIs. Fewer, meaningful SLOs work better.', 'Do not create SLOs for every internal metric.',
        ['Where should you measure?', 'At the load balancer or gateway, plus synthetic checks.'],
        ['Should latency be an SLO?', 'Yes, as a percentage of requests under a threshold.']],
      ['What are the roles in an incident?', 'Incident commander, communications lead and responders.', 'The commander coordinates and makes decisions. Communications keeps stakeholders informed. Responders investigate and mitigate.', 'Do not have everyone debug with nobody coordinating.',
        ['What does the commander avoid?', 'Getting lost in debugging details.'],
        ['How often should updates go out?', 'At a fixed cadence, such as every 30 minutes.']],
      ['What goes into a blameless postmortem?', 'Impact, timeline, causes, what went well, and owned action items.', 'It focuses on systems and processes, not individuals. Contributing factors matter as much as the trigger. Actions are tracked to completion.', 'Do not write "human error" as the root cause.',
        ['Why blameless?', 'People share details honestly when they are not punished.'],
        ['How do you ensure actions happen?', 'Assign owners and dates and review them weekly.']],
      ['Scenario: on-call gets hundreds of alerts and missed a payment outage. Fix alerting.', 'Replace cause alerts with SLO burn-rate pages for key journeys and demote the rest.', 'Noise hid the real signal. Define SLOs for payment success and latency, page on multi-window burn rates, and move CPU and memory alerts to dashboards. Review alert usefulness monthly.', 'Do not add more alerts.',
        ['How do you measure alert quality?', 'Track pages per week and the share that needed action.'],
        ['What about rare but critical failures?', 'Add synthetic checks on the payment journey.']],
      ['Scenario: checkout errors spike right after a deploy. What do you do first?', 'Mitigate: roll back or disable the feature flag, then investigate.', 'Recent change correlation makes rollback the fastest safe action. Communicate status while doing it. Diagnose from logs and traces once users are safe.', 'Do not debug in production while users fail.',
        ['What if the deploy included a migration?', 'Use backward-compatible migrations so rollback stays possible.'],
        ['How do dashboards help?', 'Deploy annotations show what changed when errors began.']],
      ['Scenario: define SLOs for a movie booking platform.', 'Search availability, seat hold success, payment success and ticket delivery, each with success and latency targets.', 'For example 99.9 percent of booking requests succeed and 99 percent finish under 800 ms over 30 days. Payment success excludes user card declines. Ticket emails arrive within 5 minutes for 99 percent.', 'Do not define a single site-wide uptime number only.',
        ['How do you exclude user errors?', 'Count card declines and validation errors as valid but not bad events.'],
        ['Which SLO is most critical?', 'Payment and booking confirmation.']]
    ],
    revision: [
      'SLI = good/valid; SLO = target over window; SLA = contract.',
      'Error budget = 1 − SLO (99.9% ≈ 43 min/30 days).',
      'Burn rate = error rate / budget rate; 14.4 = 2% per hour.',
      'Page on symptoms with multi-window burn rates + runbooks.',
      'Incidents: commander, comms, responders; mitigate first.',
      'Blameless postmortems with owned actions.'
    ],
    docs: [source('Google SRE book · Service level objectives', 'https://sre.google/sre-book/service-level-objectives/'), source('Google SRE workbook · Alerting on SLOs', 'https://sre.google/workbook/alerting-on-slos/'), source('Google SRE book · Postmortem culture', 'https://sre.google/sre-book/postmortem-culture/')]
  })
};
