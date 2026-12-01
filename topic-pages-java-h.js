// Java + Spring Boot, part H (Dec 2026 gaps): Spring Boot startup, @Scheduled with ShedLock, Filter vs HandlerInterceptor vs AOP,
// WebFlux and backpressure, and HTTP clients (RestClient, WebClient, HTTP Service Clients, Feign) with Spring Cloud.
import { makePage, section, source } from './topic-pages-format-v2.js';
import { javaCode } from './topic-pages-java-code.js';

const boot = (title, path) => source('Spring Boot reference · ' + title, 'https://docs.spring.io/spring-boot/reference/' + path);
const fw = (title, path) => source('Spring Framework reference · ' + title, 'https://docs.spring.io/spring-framework/reference/' + path);

export const javaPagesH = {
  'java-boot-startup': makePage('java-boot-startup', {
    title: 'Spring Boot startup: what happens in SpringApplication.run',
    why: '"Walk me through what happens when a Spring Boot app starts" is a favourite senior question, because it connects auto-configuration, the bean lifecycle, the embedded server, runners and Kubernetes probes. In production the same knowledge explains slow startups, apps that receive traffic before caches are warm, and failures that only appear after the server port is already open.',
    visual: 'Picture opening a restaurant. First the staff arrive and read the day\u2019s settings (environment), then the kitchen is built from the menu (bean definitions and auto-configuration), the doors are unlocked (embedded server started), the chef preps signature dishes (runners), and only then the board flips to "Open" (ready, accepting traffic).',
    sections: [
      section('java-bs-phases', 'The phases of SpringApplication.run',
        'SpringApplication.run creates a SpringApplication, decides the application type (servlet, reactive or none) from the classpath, loads ApplicationContextInitializers and ApplicationListeners from META-INF/spring.factories, and publishes ApplicationStartingEvent. It then prepares the Environment from property sources such as application.properties, profile files, environment variables and command-line arguments, and publishes ApplicationEnvironmentPreparedEvent. The banner is printed after this.',
        'Next it creates the ApplicationContext, runs the initializers and publishes ApplicationContextInitializedEvent, loads bean definitions from the primary source and publishes ApplicationPreparedEvent. Then comes refresh, the heaviest step: component scanning results and auto-configuration are processed, conditions are evaluated, singleton beans are instantiated and wired, and for a web application the embedded server is created and started. The Spring Boot docs list the exact event order, which the Java model on this page prints.'),
      section('java-bs-autoconfig', 'Auto-configuration and conditions during refresh',
        '@SpringBootApplication combines @SpringBootConfiguration, @EnableAutoConfiguration and @ComponentScan. Auto-configuration classes are listed in META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports inside each starter jar. Each class is guarded by conditions such as @ConditionalOnClass, @ConditionalOnMissingBean and @ConditionalOnProperty, so a DataSource is configured only if a JDBC driver is on the classpath and you did not define your own.',
        'User configuration is processed before auto-configuration, which is why defining your own bean of a type usually makes the auto-configured one back off. Running the app with --debug, or debug=true, prints the condition evaluation report showing which auto-configurations matched and why others did not. The /actuator/conditions endpoint shows the same report at run time. This is the first tool to use when a bean you expected is missing or an unexpected one appears.'),
      section('java-bs-events', 'Events, runners and readiness',
        'After refresh the server is already listening, and ContextRefreshedEvent and WebServerInitializedEvent have been published. Then ApplicationStartedEvent is published, followed by an AvailabilityChangeEvent with LivenessState.CORRECT. Next, all ApplicationRunner and CommandLineRunner beans are called, ordered by @Order or Ordered. Only after the runners finish does Spring Boot publish ApplicationReadyEvent and then ReadinessState.ACCEPTING_TRAFFIC.',
        'This ordering matters in Kubernetes. With Actuator probes enabled, /actuator/health/readiness reports out of service until ACCEPTING_TRAFFIC, so work done in a runner, such as warming a cache, finishes before the pod receives traffic, even though the port is open earlier. The Spring Boot docs recommend runners over @PostConstruct for startup tasks. If a runner throws, ApplicationFailedEvent is published, the context is closed and the process exits with a failure, which the second scenario in the model shows.'),
      section('java-bs-speed', 'Diagnosing and speeding up startup',
        'Slow startup usually comes from a few heavy beans: connection pools that connect eagerly, Flyway or Liquibase migrations, Hibernate metadata building, or remote calls in constructors. Spring Boot can record startup steps with BufferingApplicationStartup and expose them through the /actuator/startup endpoint, or with FlightRecorderApplicationStartup into Java Flight Recorder, showing how long each bean took.',
        'Options to speed up include removing unused starters so fewer auto-configurations run, spring.main.lazy-initialization=true for development (it hides wiring errors until first use, so be careful in production), class data sharing (CDS) archives, and GraalVM native images or Spring AOT for very fast startup. Kubernetes startup probes give slow apps time to start without the liveness probe killing them.')
    ],
    steps: ['ApplicationStartingEvent; listeners and initializers loaded', 'Environment prepared from properties, env vars, args', 'Context created; bean definitions loaded (ApplicationPreparedEvent)', 'Refresh: auto-config conditions, beans created, server started', 'ApplicationStartedEvent → LivenessState.CORRECT', 'Runners run → ApplicationReadyEvent → ReadinessState.ACCEPTING_TRAFFIC'],
    code: javaCode['java-boot-startup'],
    mistakes: [
      'Doing slow startup work in @PostConstruct or constructors instead of a runner.',
      'Assuming the app is ready as soon as the port is open.',
      'Turning on lazy initialization in production and finding wiring errors on the first request.',
      'Defining a bean with the same type as an auto-configured one without realising it backs off.',
      'Making remote calls during bean creation, so startup fails when a dependency is down.'
    ],
    failures: [
      'A service warmed its seat cache in a @PostConstruct that called another service; when that service was slow, every pod restart took minutes and the liveness probe kept killing pods.',
      'Pods received traffic before a cache was loaded because readiness was based on a TCP port check instead of /actuator/health/readiness.',
      'A team added a custom ObjectMapper bean for one feature and silently turned off Spring Boot\u2019s auto-configured Jackson settings for the whole app, changing date formats in every API.'
    ],
    tradeoffs: [
      ['ApplicationRunner for warm-up', 'Work that must finish before the app is ready.', 'Long work that should not delay readiness.', 'An async task after ApplicationReadyEvent.'],
      ['Lazy initialization', 'Faster local development startup.', 'Production, where wiring errors should fail fast.', 'Trim starters, CDS, Spring AOT.'],
      ['Native image', 'Serverless or scale-to-zero needing very fast startup.', 'Apps relying heavily on reflection or long build times are a problem.', 'JVM with CDS and tuned beans.']
    ],
    questions: [
      ['What does @SpringBootApplication do?', 'It combines @SpringBootConfiguration, @EnableAutoConfiguration and @ComponentScan.', 'It marks the class as a configuration source, turns on auto-configuration and scans components from its package downwards. Auto-configuration then adds beans based on the classpath, properties and the beans you already defined. That is why the main class usually sits in the root package.', 'Do not say it starts the server by itself; SpringApplication.run does.',
        ['Why put the main class in the root package?', 'Component scanning starts from its package, so classes outside it are not found.'],
        ['How do you exclude one auto-configuration?', 'Use @SpringBootApplication(exclude = ...) or the spring.autoconfigure.exclude property.']],
      ['Where does Spring Boot find auto-configuration classes?', 'In META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports files inside the jars.', 'Each starter jar lists its auto-configuration classes in that file. Spring loads them during refresh and applies only those whose conditions match. Older Boot 2 versions used spring.factories for this.', 'Do not say auto-configuration is magic or classpath scanning of everything.',
        ['How do you see which ones matched?', 'Start with --debug to print the condition evaluation report, or call /actuator/conditions.'],
        ['What makes an auto-configured bean back off?', 'Usually @ConditionalOnMissingBean, so your own bean of that type wins.']],
      ['In which order are the main Spring Boot startup events published?', 'Starting, EnvironmentPrepared, ContextInitialized, Prepared, then ContextRefreshed, Started, runners, Ready.', 'ApplicationStartingEvent comes first, then the environment and context events, and ApplicationPreparedEvent just before refresh. During refresh the server starts and ContextRefreshedEvent is published, then ApplicationStartedEvent and LivenessState.CORRECT. Runners run next, and finally ApplicationReadyEvent and ReadinessState.ACCEPTING_TRAFFIC.', 'Do not put ApplicationReadyEvent before the runners.',
        ['Which event signals a failure?', 'ApplicationFailedEvent, published when startup throws an exception.'],
        ['Can a @Component listen to ApplicationStartingEvent?', 'No, it fires before the context exists; register such listeners with SpringApplication.addListeners or spring.factories.']],
      ['What is the difference between ApplicationRunner and CommandLineRunner?', 'Both run once after the context starts; ApplicationRunner receives parsed ApplicationArguments, CommandLineRunner receives raw String[] args.', 'They run after ApplicationStartedEvent and before ApplicationReadyEvent, so readiness waits for them. Several runners can be ordered with @Order or the Ordered interface. They are the recommended place for startup tasks rather than @PostConstruct.', 'Do not do long blocking work there unless readiness should wait for it.',
        ['What happens if a runner throws?', 'Startup fails, ApplicationFailedEvent is published and the context is closed.'],
        ['How does ApplicationArguments help?', 'It separates option arguments like --port=9090 from non-option arguments.']],
      ['When is the embedded web server started?', 'During context refresh, after singleton beans are created and before ApplicationStartedEvent.', 'For a servlet app the web server is created early in refresh and started near the end of it. So the port opens before runners execute and before the app is marked ready. That is why readiness probes must use the readiness state, not just an open port.', 'Do not say the server starts after ApplicationReadyEvent.',
        ['Which event tells you the actual port?', 'WebServerInitializedEvent, which carries the web server and its port.'],
        ['How do you choose a random port in tests?', 'Use server.port=0 or @SpringBootTest(webEnvironment = RANDOM_PORT) and inject @LocalServerPort.']],
      ['How do liveness and readiness work in Spring Boot?', 'Boot tracks LivenessState and ReadinessState and exposes them as Actuator health groups.', 'LivenessState.CORRECT is published after the context starts, and ReadinessState.ACCEPTING_TRAFFIC after the runners finish. With probes enabled, /actuator/health/liveness and /actuator/health/readiness reflect those states. The app can publish REFUSING_TRAFFIC itself, for example during maintenance.', 'Do not include external dependencies in liveness checks.',
        ['Why keep databases out of liveness?', 'A database outage would make Kubernetes restart every pod, which does not fix the database.'],
        ['Are probe endpoints enabled automatically on Kubernetes?', 'Yes, Spring Boot enables them when it detects it is running on Kubernetes; elsewhere set management.endpoint.health.probes.enabled.']],
      ['How do you find out why startup is slow?', 'Record startup steps with BufferingApplicationStartup and the /actuator/startup endpoint, or with Java Flight Recorder.', 'Startup tracking shows how long each bean and phase took. I look for eager connection pools, migrations, Hibernate metadata building and remote calls in constructors. Then I fix or defer the worst ones and remove unused starters.', 'Do not jump straight to native images.',
        ['How do you enable the startup endpoint?', 'Set app.setApplicationStartup(new BufferingApplicationStartup(2048)) and expose the startup endpoint.'],
        ['How can CDS help?', 'A class data sharing archive lets the JVM load and verify classes faster on later starts.']],
      ['Scenario: pods get traffic before the seat cache is warm, so the first requests time out. How do you fix it?', 'Warm the cache in an ApplicationRunner and use the readiness probe at /actuator/health/readiness.', 'Runners finish before ReadinessState.ACCEPTING_TRAFFIC is published, so the pod is not marked ready until the cache is warm. The Kubernetes readiness probe must point at the readiness endpoint, not a TCP check. I would also add a startup probe if warm-up takes long.', 'Do not add a sleep to the container start command.',
        ['What if warm-up can take minutes?', 'Use a startupProbe with a generous threshold so liveness does not restart the pod meanwhile.'],
        ['How do you test this behaviour?', 'In an integration test, assert readiness is OUT_OF_SERVICE until the runner completes.']],
      ['Scenario: after adding your own ObjectMapper bean, date formats change across all APIs. Why?', 'Your bean replaced the auto-configured ObjectMapper, so Boot\u2019s Jackson settings no longer apply.', 'JacksonAutoConfiguration backs off when it finds a user-defined ObjectMapper, so spring.jackson.* properties and modules stop applying. The fix is to customise rather than replace, using a Jackson2ObjectMapperBuilderCustomizer bean, or the matching customizer for the Jackson version in use. The condition evaluation report confirms the back-off.', 'Do not set date formats manually in every DTO.',
        ['How do you confirm it?', 'Check the conditions report for JacksonAutoConfiguration and see it did not match due to an existing bean.'],
        ['What is the general rule?', 'Prefer customizer beans over replacing auto-configured beans.']],
      ['Scenario: startup fails in staging with "Failed to configure a DataSource: url attribute is not specified". What happened and how do you fix it?', 'DataSource auto-configuration matched because a JDBC driver is on the classpath, but no spring.datasource.url was set for that profile.', 'The condition evaluation report shows DataSourceAutoConfiguration matched on the driver class, and Boot could not find an embedded database to fall back to. I set the URL for the staging profile through environment variables or config, or exclude the auto-configuration if the service does not need a database. Boot\u2019s failure analyzer message points to the missing property.', 'Do not add an in-memory database just to make startup pass.',
        ['Which profile file would hold the URL?', 'application-staging.properties, or an environment variable like SPRING_DATASOURCE_URL set for the staging deployment.'],
        ['How do you exclude it?', 'spring.autoconfigure.exclude with DataSourceAutoConfiguration\u2019s fully qualified name.']]
    ],
    revision: [
      'run(): Starting → EnvironmentPrepared → ContextInitialized → Prepared → refresh.',
      'Refresh: auto-config conditions, singletons created, embedded server started.',
      'Then Started → Liveness CORRECT → runners → Ready → Readiness ACCEPTING_TRAFFIC.',
      'Startup tasks belong in ApplicationRunner/CommandLineRunner, not @PostConstruct.',
      'Debug beans with --debug or /actuator/conditions; slow startup with /actuator/startup.',
      'Customise auto-configured beans with customizers instead of replacing them.'
    ],
    docs: [boot('SpringApplication (events, runners, availability)', 'features/spring-application.html'), boot('Creating your own auto-configuration', 'features/developing-auto-configuration.html'), boot('Actuator endpoints', 'actuator/endpoints.html'), fw('Standard and custom events', 'core/beans/context-introduction.html#context-functionality-events')]
  }),

  'java-scheduling': makePage('java-scheduling', {
    title: '@Scheduled jobs and ShedLock',
    why: 'Almost every backend has scheduled jobs: settlement, report generation, expiring holds, reconciliation. Interviewers ask about fixedRate versus fixedDelay versus cron, why jobs suddenly stop running, and the big one: "you run three pods, how do you make sure the job runs only once?" ShedLock is the common Spring answer, and knowing its lock semantics shows production experience.',
    visual: 'Picture three security guards in three buildings, each with an alarm set for 2 AM to lock the main gate. Without coordination, all three drive over. With ShedLock, the first guard writes "I have it until 2:10" on a shared whiteboard (the database); the others read it and go back to sleep.',
    sections: [
      section('java-sch-basics', '@EnableScheduling, fixedRate, fixedDelay and cron',
        '@EnableScheduling on a configuration class turns on processing of @Scheduled methods, which must take no arguments. fixedDelay measures the time between the end of one run and the start of the next. fixedRate measures between successive start times. initialDelay delays the first run, and timeUnit lets you write fixedDelay = 5, timeUnit = TimeUnit.SECONDS instead of milliseconds. cron uses Spring\u2019s six-field format: second, minute, hour, day of month, month, day of week, with an optional zone attribute.',
        'With a single scheduler thread, a fixedRate job that runs longer than its period does not run in parallel with itself; the next run starts as soon as the previous one ends, so runs pile up back to back. The Java model on this page shows a 3-second job with fixedRate = 2s starting at 0, 3, 6, 9, 12 seconds, while fixedDelay = 2s gives 0, 5, 10. Use fixedDelay when a job must rest between runs, and cron for wall-clock schedules like "every day at 02:00 IST" with zone = "Asia/Kolkata".'),
      section('java-sch-threads', 'The scheduler thread pool and why jobs stop',
        'Spring Boot auto-configures a ThreadPoolTaskScheduler that uses one thread by default; spring.task.scheduling.pool.size changes that. With one thread, every @Scheduled method in the application shares it, so a single slow or stuck job delays all the others. A job blocked on a remote call without a timeout can stop every scheduled task in the service, which looks like "the scheduler died".',
        'Fixes are to set timeouts on all I/O in jobs, increase the pool size, or give heavy jobs their own executor by making the method @Async. With spring.threads.virtual.enabled=true, Boot uses a SimpleAsyncTaskScheduler on virtual threads and ignores pool properties; virtual threads are daemon threads, so the docs recommend spring.main.keep-alive=true if scheduled beans are what keeps the JVM alive. Always catch and log exceptions: an exception thrown from a @Scheduled method is logged and the next run still happens, but silent failures are hard to notice without metrics.'),
      section('java-sch-cluster', 'Running once across many pods with ShedLock',
        '@Scheduled runs on every instance. With three pods, a nightly settlement runs three times unless you coordinate. ShedLock solves this with a lock row per job in a shared store such as a database table shedlock(name, lock_until, locked_at, locked_by), Redis, Mongo or ZooKeeper. You add @EnableSchedulerLock(defaultLockAtMostFor = "10m") and annotate the job with @SchedulerLock(name = "settlement"). The first pod to update the row runs the job, and the others skip it; they do not wait.',
        'lockAtMostFor is a safety net: if the pod holding the lock crashes, the lock expires after that time so another pod can run the job later. Set it well above the longest expected runtime, because if a job runs longer than lockAtMostFor, a second pod can start it concurrently. lockAtLeastFor keeps the lock for a minimum time even if the job finishes quickly, which prevents another pod with a slightly different clock from running the same short job again. The ShedLock README recommends usingDbTime() so lock times come from the database clock rather than app servers\u2019 clocks.'),
      section('java-sch-design', 'Designing reliable scheduled jobs',
        'ShedLock is not a distributed scheduler; its README states this. It only prevents concurrent runs, so a skipped run is not retried and a job that crashes halfway is not resumed. Make jobs idempotent and resumable: process records in batches, mark progress in the database, and select "unprocessed" rows so a rerun picks up where the last one stopped. For workflows with retries, history and many steps, a real job system such as Spring Batch, Quartz in clustered mode, or Kubernetes CronJobs is often a better fit.',
        'Observability matters more for jobs than for APIs because nobody is waiting on them. Record start, end, items processed and failures as metrics, alert when a job has not succeeded within its expected window, and log the lock holder. Avoid scheduling many heavy jobs at the same minute, especially at the top of the hour, because they compete for the database and the single scheduler thread.')
    ],
    steps: ['Every pod fires @Scheduled at 02:00', 'Each tries to take the "settlement" lock row', 'One pod wins; the others skip immediately', 'Winner runs the job in idempotent batches', 'Lock released at max(end, lockAtLeastFor)', 'Crashed holder: lock expires after lockAtMostFor'],
    code: javaCode['java-scheduling'],
    mistakes: [
      'Running @Scheduled jobs on every pod without a lock.',
      'Setting lockAtMostFor shorter than the job\u2019s real runtime.',
      'Leaving the scheduler with one thread while one job makes slow remote calls.',
      'Expecting ShedLock to retry or catch up a skipped run.',
      'Writing cron in server time without a zone and getting the wrong hour after deployment.'
    ],
    failures: [
      'A refund job ran on all four pods after scaling out, so customers got refunded four times until a ShedLock lock and an idempotency check were added.',
      'A report job blocked on an HTTP call with no timeout; with the default single scheduler thread, the hold-expiry job also stopped and seats stayed locked for hours.',
      'A job took 15 minutes after data growth while lockAtMostFor was 10 minutes; a second pod started it at minute 10 and both wrote duplicate ledger rows.'
    ],
    tradeoffs: [
      ['@Scheduled + ShedLock', 'Simple periodic jobs in an existing Spring service.', 'Complex workflows needing retries, history or exact-once triggers.', 'Spring Batch, clustered Quartz or a workflow engine.'],
      ['Kubernetes CronJob', 'Batch work that can run as its own short-lived container.', 'Very frequent jobs where container start time dominates.', '@Scheduled inside the service.'],
      ['fixedRate', 'Regular sampling or polling where start times matter.', 'Jobs that can run longer than the period.', 'fixedDelay or cron.']
    ],
    questions: [
      ['What is the difference between fixedRate and fixedDelay?', 'fixedRate measures between start times; fixedDelay measures from the end of one run to the start of the next.', 'With fixedDelay a job always rests for the delay between runs. With fixedRate the next run is due a fixed period after the last start, so if a run takes longer than the period, the next one starts right after it ends. On the default single scheduler thread a job does not overlap with itself.', 'Do not say fixedRate starts overlapping runs by default.',
        ['How do you delay the first run?', 'Use initialDelay, for example @Scheduled(initialDelay = 1000, fixedRate = 5000).'],
        ['What unit do the values use?', 'Milliseconds by default; the timeUnit attribute changes it.']],
      ['How do Spring cron expressions differ from Unix cron?', 'Spring cron has six fields, starting with seconds.', 'The fields are second, minute, hour, day of month, month and day of week, so "0 0 2 * * *" means 02:00:00 every day. The zone attribute sets the time zone used to resolve the expression. Spring also supports macros such as @daily and @hourly.', 'Do not paste a five-field Unix cron and expect it to work.',
        ['How do you run a job at 2 AM India time on a UTC server?', 'Use cron = "0 0 2 * * *" with zone = "Asia/Kolkata".'],
        ['How do you run only on weekdays?', 'Put MON-FRI in the day-of-week field, such as "0 0 9 * * MON-FRI".']],
      ['How many threads does the Spring Boot scheduler use by default?', 'One, unless virtual threads are enabled.', 'Boot auto-configures a ThreadPoolTaskScheduler with one thread, shared by every @Scheduled method. A slow or stuck job therefore delays every other job. spring.task.scheduling.pool.size raises the limit.', 'Do not assume each job gets its own thread.',
        ['What changes with spring.threads.virtual.enabled=true?', 'Boot uses a SimpleAsyncTaskScheduler on virtual threads and ignores the pool properties.'],
        ['Why might the JVM exit with virtual threads and only scheduled jobs?', 'Virtual threads are daemon threads, so set spring.main.keep-alive=true to keep the JVM running.']],
      ['How do you make a scheduled job run only once across multiple instances?', 'Use a distributed lock such as ShedLock with @SchedulerLock.', 'ShedLock stores a lock per job name in a shared store like a database table. The first instance to acquire it runs the job and the others skip that run. lockAtMostFor and lockAtLeastFor bound how long the lock is held.', 'Do not rely on only one pod being deployed.',
        ['Do the other instances wait for the lock?', 'No, they skip the execution immediately.'],
        ['Which stores can ShedLock use?', 'JDBC databases, Redis, MongoDB, ZooKeeper and several others through lock providers.']],
      ['What do lockAtMostFor and lockAtLeastFor mean?', 'lockAtMostFor is the maximum hold time if the node dies; lockAtLeastFor is the minimum hold time even if the job ends quickly.', 'lockAtMostFor guarantees the lock is eventually released after a crash, so it must be much longer than the normal runtime. lockAtLeastFor stops other nodes with slightly different clocks from re-running a short job in the same window. If the job outlives lockAtMostFor, another node may run it concurrently.', 'Do not set lockAtMostFor close to the average runtime.',
        ['What does usingDbTime() do?', 'It makes the JDBC lock provider use the database server clock, which avoids clock differences between app servers.'],
        ['Where is the default lockAtMostFor set?', 'In @EnableSchedulerLock(defaultLockAtMostFor = "...").']],
      ['What happens when a @Scheduled method throws an exception?', 'The error is logged and the job still runs at its next scheduled time.', 'The default error handler logs the exception and the schedule continues. That means failures can go unnoticed unless you add metrics and alerts. I catch, record a failure metric, and rethrow or log with context.', 'Do not assume an exception stops the schedule or alerts anyone.',
        ['How do you plug in custom error handling?', 'Configure the TaskScheduler with an ErrorHandler, or wrap job bodies in your own try-catch.'],
        ['What metric would you alert on?', 'Time since the last successful run, compared with the expected interval.']],
      ['Why is ShedLock "not a distributed scheduler"?', 'It only prevents concurrent executions; it does not retry, resume or guarantee a run.', 'If the lock holder crashes halfway, nothing restarts the job until the next trigger after lockAtMostFor. Skipped runs are simply skipped. For guaranteed execution and history you need Spring Batch, clustered Quartz or a workflow engine.', 'Do not promise exactly-once execution with ShedLock alone.',
        ['How do you make a crashed job safe to rerun?', 'Make it idempotent and track progress per record, so a rerun processes only what is left.'],
        ['What does clustered Quartz add?', 'Persistent triggers and misfire handling, so a missed run can be fired when a node comes back.']],
      ['Scenario: after scaling to four pods, customers receive four refund emails. Fix it.', 'Add ShedLock to the job and make the refund processing idempotent.', 'Every pod runs @Scheduled, so the job executed four times. @SchedulerLock(name = "refunds") with a JDBC lock provider ensures one pod runs it per trigger. I also mark each refund as processed in the same transaction, so even a double run cannot send twice.', 'Do not fix it by disabling scheduling on three pods through manual config.',
        ['Why add idempotency if the lock works?', 'Locks expire and pods crash, so the business operation must be safe to repeat.'],
        ['How would you pick lockAtMostFor here?', 'Measure the longest run, then set it a few times higher, for example 30 minutes for a job that takes 5.']],
      ['Scenario: the hold-expiry job silently stopped running at the same time a report job got stuck. Explain.', 'Both share the single default scheduler thread, and the stuck report job blocked it.', 'The report job waited on an HTTP call with no timeout, so the only scheduler thread never returned. I add timeouts to the client, raise spring.task.scheduling.pool.size or move heavy jobs to their own executor, and alert on time since last success for critical jobs.', 'Do not restart the pod as the fix.',
        ['How would a thread dump confirm it?', 'The scheduling-1 thread would show the report job blocked in a socket read.'],
        ['Would @Async alone fix it?', 'It frees the scheduler thread, but the stuck call still needs a timeout or the async pool fills up.']],
      ['Scenario: a nightly ledger job grew from 5 to 15 minutes, and duplicate ledger rows appeared. lockAtMostFor is 10 minutes. What happened?', 'The lock expired at 10 minutes while the job was still running, so another pod started it.', 'ShedLock releases the lock after lockAtMostFor no matter what, so a second pod acquired it and processed the same rows. I raise lockAtMostFor well above the new runtime, add a unique constraint so duplicates fail, and make the job process records in idempotent batches. ShedLock\u2019s KeepAliveLockProvider can extend locks for long jobs.', 'Do not only raise lockAtMostFor without adding idempotency.',
        ['Why a unique constraint?', 'It makes the database reject duplicate ledger rows even if two runs overlap.'],
        ['How do you notice runtime growth early?', 'Track job duration as a metric and alert when it approaches lockAtMostFor.']]
    ],
    revision: [
      'fixedDelay = end → start gap; fixedRate = start → start; cron = 6 fields (seconds first) + zone.',
      'Boot scheduler: 1 thread by default (spring.task.scheduling.pool.size).',
      'Every pod runs @Scheduled → use ShedLock @SchedulerLock(name = ...).',
      'Others skip, they do not wait; lock row in shedlock table.',
      'lockAtMostFor ≫ runtime (crash safety); lockAtLeastFor for short jobs and clock skew.',
      'ShedLock is not a scheduler: make jobs idempotent and alert on last success.'
    ],
    docs: [fw('Task execution and scheduling', 'integration/scheduling.html'), boot('Task execution and scheduling', 'features/task-execution-and-scheduling.html'), source('ShedLock README (GitHub)', 'https://github.com/lukas-krecan/ShedLock')]
  }),

  'java-filters': makePage('java-filters', {
    title: 'Filter vs HandlerInterceptor vs AOP',
    why: 'Cross-cutting concerns like request ids, authentication, logging, rate limits, auditing and timing can be implemented in three places in a Spring app, and interviewers ask which one you would pick and why. The answer depends on where each layer sits in the request path and what it can see. Choosing wrong leads to security checks that can be bypassed, headers that never get written, or aspects that silently do nothing.',
    visual: 'Picture airport security. The Servlet filter is the terminal entrance: every person passes, even those who never fly. The interceptor is the gate desk: it knows which flight (controller method) you are boarding. AOP is the cabin crew inside the plane: it acts around specific service methods, no matter whether the call came from a web request, a job or a Kafka listener.',
    sections: [
      section('java-fi-filter', 'Servlet filters: the outer layer',
        'A jakarta.servlet.Filter runs in the servlet container before the DispatcherServlet. It sees every request, including static resources and error dispatches, and works with raw HttpServletRequest and HttpServletResponse. It can wrap them, for example to cache the body, add headers, or short-circuit by writing a response and not calling chain.doFilter. In Spring Boot, a Filter bean is registered automatically; FilterRegistrationBean controls URL patterns and order, and OncePerRequestFilter guarantees one execution per request even across async or error dispatches.',
        'Filters know nothing about Spring MVC handlers: they cannot tell which controller method will run. That is exactly why security belongs here. Spring Security is a filter: DelegatingFilterProxy hands requests to FilterChainProxy and the SecurityFilterChain, so authentication and authorisation happen before any MVC mapping. Request id, MDC logging context, CORS, compression and body size limits are other typical filter jobs. The Java model shows an ApiKeyFilter writing 401 and never calling the chain, so the DispatcherServlet does not run at all.'),
      section('java-fi-interceptor', 'HandlerInterceptor: the MVC layer',
        'A HandlerInterceptor is registered through WebMvcConfigurer.addInterceptors and runs inside the DispatcherServlet after the handler is chosen. preHandle runs before the controller and returns a boolean; returning false stops the chain, so the interceptor must write the response itself. postHandle runs after the controller if it succeeded, and afterCompletion runs after the request completes, even on errors, which makes it the place for cleanup and timing.',
        'The handler argument is often a HandlerMethod, so an interceptor can read annotations on the controller method, such as a custom @RateLimited or @FeatureFlag. Two caveats come from the Spring docs. For @ResponseBody and ResponseEntity methods the response is already written and committed before postHandle, so it is too late to add headers there; use ResponseBodyAdvice instead. And interceptors are not ideally suited as a security layer because of possible mismatches with controller path matching; Spring recommends Spring Security or a filter-based approach.'),
      section('java-fi-aop', 'AOP: around beans, not requests',
        'Spring AOP wraps Spring beans in proxies, and advice such as @Around, @Before, @AfterReturning, @AfterThrowing and @After runs when a proxied method is called. It is not tied to HTTP at all: the same aspect applies whether BookingService.book is called from a controller, a scheduled job or a Kafka listener. @Transactional, @Cacheable, @Async and method security with @PreAuthorize are all built on this proxy mechanism.',
        'The proxy rules matter. Only calls that go through the proxy are advised, so a self-call from one method to another in the same class bypasses the aspect. Private methods are never advised, JDK interface proxies only intercept interface methods, and CGLIB class proxies cannot advise final methods or final classes. Advice ordering is controlled with @Order on the aspect. In the model, @AfterThrowing fires for the invalid booking, @After always runs, and then MVC\u2019s @ExceptionHandler turns the exception into a 400 problem response.'),
      section('java-fi-choose', 'Choosing the right layer, and exception flow',
        'Use a filter for concerns about the raw HTTP exchange that must apply to every request: security, request ids, MDC, CORS, compression, request logging. Use an interceptor when you need the chosen handler or its annotations and the concern is MVC-specific: locale changes, per-endpoint feature flags, rate limits keyed by handler, or timing per controller. Use AOP for business-level cross-cutting concerns on service methods, such as auditing, metrics per use case, retries or transactions.',
        'Exceptions flow differently through each layer. If a controller throws and an @ExceptionHandler or @RestControllerAdvice resolves it, the request completes normally from the interceptor\u2019s point of view, so afterCompletion receives ex = null, as the model prints. If preHandle returns false, the controller and postHandle do not run, but afterCompletion still runs for interceptors whose preHandle already returned true. Exceptions thrown from a filter happen outside MVC, so @ControllerAdvice cannot handle them; the filter must write the error response or let the container\u2019s error page handle it.')
    ],
    steps: ['Container: Filter chain (security, request id)', 'DispatcherServlet picks the handler', 'Interceptor preHandle (can stop with false)', 'Controller calls proxied service: AOP advice', '@ExceptionHandler resolves errors to problem+json', 'Interceptor afterCompletion, then filters unwind'],
    code: javaCode['java-filters'],
    mistakes: [
      'Implementing authentication in an interceptor instead of Spring Security filters.',
      'Adding response headers in postHandle for @ResponseBody methods.',
      'Expecting an aspect to run on a self-invocation inside the same class.',
      'Expecting @ControllerAdvice to handle exceptions thrown in a filter.',
      'Returning false from preHandle without writing a response status.'
    ],
    failures: [
      'An auth interceptor checked paths with a simple prefix match; a request with a trailing slash variant matched the controller but skipped the check, exposing an admin endpoint until security moved into Spring Security.',
      'A team added an X-Request-Id header in postHandle; it never appeared on JSON responses because the body was already committed, and tracing across services broke.',
      'An @Audited aspect never fired for refunds because RefundService.process called its own @Audited method through this, bypassing the proxy.'
    ],
    tradeoffs: [
      ['Servlet filter', 'Security, request id, MDC, CORS, raw request/response concerns for every request.', 'Logic that needs the controller method or its annotations.', 'HandlerInterceptor.'],
      ['HandlerInterceptor', 'MVC concerns needing the handler: per-endpoint flags, rate limits, timing.', 'Security, or non-HTTP entry points like jobs and listeners.', 'Spring Security filters, or AOP on services.'],
      ['AOP aspect', 'Business cross-cutting concerns on service methods across all entry points.', 'Raw HTTP concerns, or self-invoked and private methods.', 'Filter, or explicit calls / a decorator.']
    ],
    questions: [
      ['What is the difference between a Filter and a HandlerInterceptor?', 'A Filter runs in the servlet container before the DispatcherServlet; an interceptor runs inside Spring MVC after the handler is chosen.', 'Filters see every request, including static resources, and work with raw request and response objects. Interceptors know which controller method will handle the request and have preHandle, postHandle and afterCompletion hooks. Security and request-wide concerns go in filters, MVC-specific ones in interceptors.', 'Do not say they are interchangeable.',
        ['How do you register an interceptor?', 'Implement WebMvcConfigurer and add it in addInterceptors, optionally with path patterns.'],
        ['How do you control filter order in Spring Boot?', 'Use FilterRegistrationBean.setOrder or @Order on the filter bean.']],
      ['What are the three HandlerInterceptor methods?', 'preHandle before the handler, postHandle after it succeeds, afterCompletion after the request completes.', 'preHandle returns a boolean, and false stops processing, so the interceptor must write the response. postHandle runs only if the handler completed without an exception. afterCompletion always runs for interceptors whose preHandle returned true, which makes it right for cleanup and timing.', 'Do not put cleanup in postHandle.',
        ['Does postHandle run when the controller throws?', 'No, only afterCompletion runs in that case.'],
        ['What is the handler object usually?', 'A HandlerMethod, which gives access to the controller method and its annotations.']],
      ['How is AOP different from filters and interceptors?', 'AOP wraps Spring bean method calls through proxies and is not tied to HTTP.', 'An aspect on a service method runs whether the call came from a controller, a job or a message listener. Filters and interceptors only apply to web requests. @Transactional, @Cacheable and @Async use the same proxy mechanism.', 'Do not say AOP works on every method call in the JVM.',
        ['Which advice types exist?', '@Before, @AfterReturning, @AfterThrowing, @After and @Around.'],
        ['How do you order two aspects?', 'Put @Order on the aspect classes; lower values run first on the way in.']],
      ['Why should authentication not be done in an interceptor?', 'Interceptors can be bypassed by path-matching mismatches and run too late; Spring recommends Spring Security in the filter chain.', 'The Spring docs say interceptors are not ideally suited as a security layer due to possible mismatches with annotated controller path matching. Spring Security runs as filters before MVC and protects every request, including error dispatches and static resources. It also brings tested protection like CSRF, session handling and method security.', 'Do not build a custom security framework in interceptors.',
        ['How does Spring Security plug into the servlet container?', 'Through DelegatingFilterProxy, which delegates to FilterChainProxy and the configured SecurityFilterChain beans.'],
        ['Where do method-level checks fit?', '@PreAuthorize on service methods uses AOP, adding defence in depth behind the filter chain.']],
      ['Why can you not add a header in postHandle for a @ResponseBody method?', 'The response body was already written and committed before postHandle runs.', 'For @ResponseBody and ResponseEntity methods, the HandlerAdapter writes and commits the response first. Changing headers after commit has no effect. Use ResponseBodyAdvice, set the header in the controller, or use a filter that sets it before calling the chain.', 'Do not assume postHandle can modify any response.',
        ['What is ResponseBodyAdvice?', 'A hook called after the controller returns and before the body is written, registered in a @ControllerAdvice.'],
        ['Why does a filter work for headers?', 'It can set the header before calling chain.doFilter, while the response is still uncommitted.']],
      ['What does afterCompletion receive when an @ExceptionHandler handled the error?', 'ex = null, because the exception was resolved and the request completed normally.', 'Exception resolvers run before afterCompletion, so a resolved exception is not passed on. The status code is already set, for example 400 from a problem response. To log failures in an interceptor, check the response status or record the exception in a request attribute.', 'Do not rely on the ex argument to detect every failure.',
        ['When is ex non-null?', 'When the exception was not resolved by any HandlerExceptionResolver.'],
        ['Where do you record request timing?', 'Start a timer in preHandle and record it in afterCompletion, which always runs.']],
      ['Why does an aspect not run on self-invocation?', 'Spring AOP is proxy-based, and this.method() calls the target directly, not through the proxy.', 'Only calls that enter through the proxy are advised. A method calling another method of the same bean skips the proxy, so @Transactional, @Cacheable or custom aspects on the inner method do nothing. Fixes are moving the method to another bean, injecting the proxy, or AspectJ weaving.', 'Do not mark the inner method public and expect that alone to help.',
        ['Can Spring AOP advise final methods?', 'No, CGLIB proxies subclass the target and cannot override final methods.'],
        ['What does AspectJ weaving change?', 'It modifies bytecode, so advice applies even to self-calls and non-public methods.']],
      ['Scenario: you need a request id on every log line and every response, including 404s and security failures. Where do you implement it?', 'In a high-priority OncePerRequestFilter that sets MDC and the response header before the chain.', 'A filter runs before Spring Security and before MVC, so even rejected and unmapped requests get the id. It reads an incoming X-Request-Id or generates one, puts it in MDC and the response header, and clears MDC in finally. An interceptor would miss requests rejected by security filters.', 'Do not put it in a controller advice.',
        ['Why clear MDC in finally?', 'Threads are reused, so a stale id would leak into the next request\u2019s logs.'],
        ['How do you propagate it to downstream calls?', 'Add it as a header through a RestClient or WebClient interceptor, or rely on Micrometer Tracing.']],
      ['Scenario: you need per-endpoint rate limits declared as @RateLimited(perMinute = 60) on controller methods. Which layer?', 'A HandlerInterceptor that reads the annotation from the HandlerMethod.', 'Only the MVC layer knows which controller method was matched, so preHandle can read the annotation, check a token bucket keyed by user and endpoint, and return false with 429 when exceeded. A filter would have to duplicate the routing. For limits on non-HTTP entry points, an aspect on the service would be needed instead.', 'Do not forget to set the 429 status and Retry-After before returning false.',
        ['Where would the token bucket live in a cluster?', 'In Redis or another shared store, so limits apply across pods.'],
        ['Could an API gateway do this instead?', 'Yes, for coarse limits; the interceptor fits when limits depend on the specific handler or user context.']],
      ['Scenario: an @Audited aspect on RefundService works for API calls but not for the nightly refund job. Why?', 'The job calls the audited method from inside the same RefundService class, bypassing the proxy.', 'The API path calls the bean through its proxy, so the advice runs. The job method calls this.process(), which goes straight to the target. I move the audited logic into a separate bean or have the job call the bean through its proxy.', 'Do not blame the scheduler.',
        ['How would you confirm it in a test?', 'Call the job method and assert the audit record exists; it fails until the self-call is removed.'],
        ['Is AopContext.currentProxy() a good fix?', 'It works with exposeProxy enabled, but it couples code to Spring and is a last resort.']]
    ],
    revision: [
      'Filter: servlet container, before DispatcherServlet, every request, raw req/resp.',
      'Interceptor: inside MVC, knows the handler; preHandle / postHandle / afterCompletion.',
      'AOP: proxies around bean methods; any entry point; no self-invocation.',
      'Security belongs in the filter chain (Spring Security), not interceptors.',
      '@ResponseBody is committed before postHandle → use ResponseBodyAdvice or a filter.',
      'Resolved @ExceptionHandler → afterCompletion ex = null; filter exceptions bypass @ControllerAdvice.'
    ],
    docs: [fw('Handler interceptors', 'web/webmvc/mvc-servlet/handlermapping-interceptor.html'), fw('Aspect oriented programming with Spring', 'core/aop.html'), boot('Servlet filters and listeners', 'web/servlet.html'), source('Spring Security reference · Servlet architecture', 'https://docs.spring.io/spring-security/reference/servlet/architecture.html')]
  }),

  'java-webflux': makePage('java-webflux', {
    title: 'Spring WebFlux, Reactor and backpressure',
    why: 'Interviewers ask about WebFlux to see whether you understand non-blocking I/O, event loops and backpressure, and, more importantly, when not to use it. Many teams adopted WebFlux and then blocked the event loop with JDBC calls. With virtual threads in Java 21, the "MVC or WebFlux" question has a new, more nuanced answer that senior candidates are expected to give.',
    visual: 'Picture a restaurant with four waiters (event loop threads) for a hundred tables. Waiters take an order, hand it to the kitchen and immediately serve the next table; when food is ready, a bell rings and any free waiter delivers it. If one waiter stands in the kitchen waiting for a dish (a blocking call), a quarter of the restaurant stops being served.',
    sections: [
      section('java-wf-model', 'The reactive model: Publisher, Subscriber, backpressure',
        'Reactive Streams is a small specification, adopted in Java 9 as java.util.concurrent.Flow, with four interfaces: Publisher, Subscriber, Subscription and Processor. A subscriber receives onSubscribe, then onNext for each item, and finally onComplete or onError. The key idea is backpressure: the subscriber calls subscription.request(n) to say how many items it can handle, and the publisher must not send more than requested.',
        'Project Reactor implements this with two types: Mono for zero or one item and Flux for zero to many. Operators such as map, flatMap, filter, zip, timeout, retryWhen and onErrorResume build a pipeline, and nothing happens until someone subscribes; in WebFlux the framework subscribes to what your controller returns. The Java model on this page uses java.util.concurrent.Flow directly: the subscriber asks for two items at a time and the publisher sends exactly that many.'),
      section('java-wf-eventloop', 'Event loops and why blocking is fatal',
        'WebFlux runs on Reactor Netty by default, or on Servlet containers using non-blocking I/O. A non-blocking server uses a small, fixed pool of event loop threads, often one per CPU core, named like reactor-http-nio-1. Each thread handles many connections by reacting to I/O readiness events instead of waiting. The Spring docs say the key expected benefit is the ability to scale with a small, fixed number of threads and less memory.',
        'Because there are so few threads, a single blocking call on an event loop thread, such as JDBC, a synchronous REST call or Thread.sleep, stalls every connection that thread serves. In the model, four requests each needing a 200 ms downstream call finish at about 203 ms when the call is non-blocking, but at 800 ms when the call blocks the loop thread. If you must call a blocking API, move it off the loop with publishOn or subscribeOn and Schedulers.boundedElastic(), or better, use a non-blocking driver such as R2DBC or WebClient.'),
      section('java-wf-when', 'When to choose WebFlux, and the virtual threads question',
        'The Spring docs give clear guidance: if you have a Spring MVC application that works fine, there is no need to change, and if you use blocking persistence APIs like JPA or JDBC, Spring MVC is the best choice for common architectures. WebFlux fits gateways, streaming responses (server-sent events, WebSockets), high-concurrency fan-out to many remote services, and apps already built on a reactive stack end to end. Spring Cloud Gateway\u2019s main server variant is built on WebFlux.',
        'Java 21 virtual threads change the trade-off. With spring.threads.virtual.enabled=true, Spring MVC handles each request on a cheap virtual thread, so blocking JDBC and REST calls no longer tie up scarce platform threads. That gives much of the scalability of WebFlux with simple imperative code, stack traces and debugging. WebFlux still has the edge for real backpressure across streams, operator-based composition of many async sources, and streaming, but many teams that chose WebFlux only for "more concurrency" would choose MVC with virtual threads today.'),
      section('java-wf-practice', 'Writing and debugging reactive code',
        'Controllers return Mono<T> or Flux<T>, or you can use functional endpoints with RouterFunction and HandlerFunction. WebClient is the reactive HTTP client, and R2DBC, reactive MongoDB and reactive Redis drivers keep the whole chain non-blocking. Use flatMap for async steps and map for synchronous transforms; zip to combine independent calls in parallel; timeout and retryWhen with backoff for resilience; and onErrorResume or onErrorMap to translate failures.',
        'Debugging is the main cost. Stack traces show Reactor internals rather than your call path; Hooks.onOperatorDebug() or the checkpoint() operator add assembly information, and the reactor-tools agent does it with less overhead. ThreadLocal-based context such as MDC and security does not flow automatically across threads; Reactor\u2019s Context and Micrometer context propagation handle it. Tests use StepVerifier from reactor-test to assert emitted items, errors and completion, including with virtual time for delays.')
    ],
    steps: ['Request arrives on an event loop thread', 'Controller returns Mono/Flux; framework subscribes', 'Subscriber calls request(n) (backpressure)', 'Non-blocking I/O: thread serves other requests meanwhile', 'Result arrives as an event; pipeline continues', 'Blocking work must move to boundedElastic or a non-blocking driver'],
    code: javaCode['java-webflux'],
    mistakes: [
      'Calling JDBC, JPA or a blocking REST client on an event loop thread.',
      'Calling block() inside a reactive pipeline.',
      'Choosing WebFlux for a CRUD app on a relational database "for performance".',
      'Using map for an async call and ending up with Mono<Mono<T>>.',
      'Losing MDC and security context because ThreadLocals do not flow across operators.'
    ],
    failures: [
      'A WebFlux booking API called a JPA repository directly; under a sale spike the few event loop threads were all blocked on database calls and latency jumped from 50 ms to 10 seconds.',
      'A developer added .block() in a WebFlux filter to read a token; Reactor threw "block() is not supported in thread reactor-http-nio" in production for the first request after deploy.',
      'A Flux streaming 1 million rows to a client used an operator that buffered everything; the service ran out of memory because backpressure was lost.'
    ],
    tradeoffs: [
      ['WebFlux end to end', 'Gateways, streaming, high fan-out to non-blocking services.', 'Blocking JDBC/JPA stacks or teams new to reactive.', 'Spring MVC, with virtual threads for concurrency.'],
      ['MVC + virtual threads', 'Classic request-response apps with blocking I/O.', 'You need streaming with backpressure or reactive composition.', 'WebFlux with R2DBC and WebClient.'],
      ['boundedElastic for blocking calls', 'An unavoidable blocking library inside a reactive app.', 'Most calls are blocking; then the reactive model adds little.', 'Move that work to an MVC service.']
    ],
    questions: [
      ['What is the difference between Mono and Flux?', 'Mono emits zero or one item; Flux emits zero to many items.', 'Both are Reactor Publishers that end with onComplete or onError. A lookup by id returns Mono<T>, a list or stream returns Flux<T>. Nothing executes until something subscribes.', 'Do not say a Flux is just a List.',
        ['What happens if nobody subscribes?', 'Nothing runs, because the pipeline is lazy until subscription.'],
        ['How do you turn a Flux into a Mono of a list?', 'Use collectList(), keeping in mind it gathers everything in memory.']],
      ['What is backpressure?', 'A way for the subscriber to control how many items the publisher sends, through request(n).', 'In Reactive Streams the subscriber requests a number of items, and the publisher must not emit more than requested. This keeps a fast producer from overwhelming a slow consumer. Reactor operators propagate demand through the pipeline.', 'Do not describe backpressure as just a buffer.',
        ['Which Java API mirrors Reactive Streams?', 'java.util.concurrent.Flow, added in Java 9.'],
        ['What happens with an unbounded request?', 'request(Long.MAX_VALUE) means "send everything", which effectively turns off backpressure.']],
      ['What is an event loop and why does WebFlux use one?', 'A small set of threads that react to I/O events and handle many connections each.', 'Instead of one thread per request waiting on I/O, each event loop thread registers interest and processes whatever connection is ready. This lets WebFlux handle many concurrent connections with few threads and little memory. The Spring docs name this as the key expected benefit of non-blocking servers.', 'Do not say WebFlux makes each request faster.',
        ['What is the default server for WebFlux in Spring Boot?', 'Reactor Netty.'],
        ['What do event loop thread names look like?', 'reactor-http-nio-1 and similar, with Reactor Netty.']],
      ['What happens if you block inside a WebFlux handler?', 'You stall an event loop thread, and every connection it serves waits.', 'With only a few loop threads, a blocking JDBC or HTTP call quickly blocks a large share of capacity. Latency grows for unrelated requests. Blocking work must use a non-blocking driver or move to Schedulers.boundedElastic().', 'Do not hide blocking calls behind Mono.just(...).',
        ['Does Mono.fromCallable make a call non-blocking?', 'No, it only defers it; add subscribeOn(Schedulers.boundedElastic()) to move it off the loop.'],
        ['How can you detect blocking calls in tests?', 'BlockHound, an agent from the Reactor project, throws when a blocking call happens on a non-blocking thread.']],
      ['When would you choose WebFlux over Spring MVC?', 'For streaming, gateways and high fan-out to non-blocking services, with a reactive stack end to end.', 'The Spring docs say a working MVC app need not change and that MVC is the best choice with JPA or JDBC. WebFlux pays off when you compose many async calls, stream data with backpressure, or build a gateway. With Java 21 virtual threads, MVC covers many high-concurrency cases with simpler code.', 'Do not pick WebFlux by default for CRUD on a relational database.',
        ['Can WebFlux and MVC run in the same app?', 'If both starters are present Boot configures MVC; WebClient can still be used inside MVC.'],
        ['Is Spring Cloud Gateway reactive?', 'Its main server variant is built on WebFlux, and there is also a Server Web MVC variant.']],
      ['How do virtual threads change the WebFlux decision?', 'They make blocking code cheap, so MVC can scale to many concurrent requests without reactive code.', 'With spring.threads.virtual.enabled=true each request runs on a virtual thread, and blocking I/O unmounts it instead of holding a platform thread. That gives high concurrency with plain imperative code and readable stack traces. WebFlux keeps advantages in backpressure, streaming and operator composition.', 'Do not claim virtual threads make WebFlux obsolete in every case.',
        ['What limits virtual threads for JDBC?', 'The connection pool size still caps concurrent database work.'],
        ['What is pinning?', 'A virtual thread stuck to its carrier thread, for example in native code or, before JDK 24, inside synchronized blocks during blocking.']],
      ['What is the difference between map and flatMap in Reactor?', 'map applies a synchronous function; flatMap applies a function returning a Publisher and flattens the result.', 'Use map to transform values, such as DTO conversion. Use flatMap when each item triggers an async call, like a WebClient request, and you want the results merged. flatMap can run inner publishers concurrently, so order is not preserved unless you use concatMap.', 'Do not use map for an async call.',
        ['How do you keep order with async calls?', 'Use concatMap or flatMapSequential.'],
        ['How do you limit concurrency of flatMap?', 'Pass a concurrency argument, for example flatMap(fn, 8).']],
      ['Scenario: a WebFlux booking API slows to seconds per request during a sale. Thread dumps show reactor-http-nio threads in JDBC calls. Fix it.', 'Stop blocking the event loop: use R2DBC, or move the JDBC calls to boundedElastic, or move the service to MVC with virtual threads.', 'The few loop threads are stuck waiting on the database, so every request queues. Short term I wrap the repository calls with subscribeOn(Schedulers.boundedElastic()). Long term I either switch to R2DBC or, since the stack is JPA-heavy, move the service to Spring MVC with virtual threads.', 'Do not raise the event loop thread count as the fix.',
        ['Why not just add more loop threads?', 'It hides the problem, and each blocked thread still serves many connections.'],
        ['How would you prevent it from returning?', 'Run BlockHound in tests so blocking calls on loop threads fail the build.']],
      ['Scenario: you must aggregate prices from five partner APIs within 800 ms for a search page. How would you do it reactively?', 'Call all five with WebClient in parallel, apply a per-call timeout, and combine with Flux.merge or Mono.zip with fallbacks.', 'Each call gets timeout(Duration.ofMillis(700)) and onErrorResume returning an empty or cached result, so one slow partner cannot sink the page. Flux.merge collects whichever results arrive. The total latency is about the slowest successful call, not the sum.', 'Do not call partners sequentially.',
        ['Would MVC with virtual threads work too?', 'Yes, with structured concurrency or CompletableFuture per call, though the reactive version expresses timeouts and fallbacks very concisely.'],
        ['How do you protect a failing partner?', 'Add a circuit breaker, for example Resilience4j\u2019s Reactor operators, so calls fail fast while it recovers.']],
      ['Scenario: logs in a WebFlux service lose the request id after the first async call. Why, and how do you fix it?', 'MDC is ThreadLocal-based and the pipeline hops threads; propagate it through Reactor Context.', 'After a WebClient call, the continuation runs on another thread that does not have the MDC values. Reactor\u2019s Context carries data along the subscription instead of the thread. With Micrometer context propagation and Hooks.enableAutomaticContextPropagation(), Reactor restores ThreadLocals like MDC for each operator.', 'Do not set MDC manually in every operator.',
        ['Where would you put the request id into the Context?', 'In a WebFilter, using contextWrite on the chain.'],
        ['Does Micrometer Tracing help?', 'Yes, it propagates trace and span ids and can put them into MDC for logging.']]
    ],
    revision: [
      'Reactive Streams = Publisher / Subscriber / Subscription(request n) / Processor; Java 9 Flow.',
      'Mono 0..1, Flux 0..N; lazy until subscribed.',
      'Event loop: few threads, many connections; blocking one stalls many.',
      'Blocking needed → subscribeOn(boundedElastic) or R2DBC/WebClient.',
      'Docs: working MVC app → no need to change; JPA/JDBC → MVC.',
      'Java 21 virtual threads give MVC high concurrency; WebFlux for streaming/backpressure/composition.'
    ],
    docs: [fw('Spring WebFlux overview', 'web/webflux/new-framework.html'), fw('WebClient', 'web/webflux-webclient.html'), source('Project Reactor reference guide', 'https://projectreactor.io/docs/core/release/reference/'), source('Java 21 API · Flow', 'https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Flow.html')]
  }),

  'java-http-clients': makePage('java-http-clients', {
    title: 'RestClient, WebClient, HTTP Service Clients, Feign and Spring Cloud',
    why: 'Every microservice calls other services, and interviewers ask which HTTP client you use, why RestTemplate is no longer the default answer, how declarative clients work, and how you handle timeouts, retries and load balancing. The Spring client landscape changed recently: RestTemplate is deprecated as of Spring Framework 7.0 and Spring Cloud OpenFeign is feature-complete, so up-to-date answers stand out.',
    visual: 'Picture ordering from a supplier. RestClient is phoning them yourself and waiting on the line. WebClient is sending a message and getting a callback when they reply. An HTTP Service Client is a printed order form: you fill in fields on an interface and a clerk (the proxy) makes the call. Spring Cloud LoadBalancer is the switchboard that picks which of the supplier\u2019s branches answers.',
    sections: [
      section('java-hc-landscape', 'The four Spring options',
        'The Spring Framework reference lists four ways to call REST endpoints: RestClient, a synchronous client with a fluent API; WebClient, a non-blocking reactive client with a fluent API; RestTemplate, a synchronous client with a template-method API, deprecated as of Spring Framework 7.0 in favour of RestClient; and HTTP Service Clients, annotated Java interfaces backed by a generated proxy. RestClient and RestTemplate share the same message converters and request factories, so migration is mostly mechanical.',
        'RestClient is the default choice for blocking code, including Spring MVC apps on virtual threads. A call reads like restClient.get().uri("/seats/{id}", id).retrieve().body(Seats.class). By default it throws a RestClientException subclass for 4xx and 5xx responses, and onStatus lets you map specific statuses to domain exceptions. WebClient is the choice inside WebFlux or when you need streaming and reactive composition. Spring Boot auto-configures RestClient.Builder and WebClient.Builder beans with observability and message converters applied, so inject the builder rather than calling create().'),
      section('java-hc-declarative', 'Declarative clients: HTTP Service Clients and OpenFeign',
        'An HTTP Service Client is an interface with @HttpExchange methods such as @GetExchange("/seats/{id}") and @PostExchange("/holds"). HttpServiceProxyFactory creates a proxy from it over RestClient, WebClient or RestTemplate, so the interface can return plain objects or Mono and Flux. Since Spring Framework 7, @ImportHttpServices declares groups of such interfaces as beans that share client configuration, removing most of the boilerplate. The Java model on this page builds the same idea with java.lang.reflect.Proxy: an annotated interface whose calls become HTTP requests.',
        'Spring Cloud OpenFeign provides @FeignClient interfaces with Spring MVC annotations, and was the common declarative choice for years. Its documentation now says the project is treated as feature-complete, with only bug fixes and small community features, and suggests migrating to Spring HTTP Service Clients. Existing Feign clients keep working, but new code should prefer HTTP Service Clients, which are part of the core framework and support both blocking and reactive clients.'),
      section('java-hc-cloud', 'Service discovery and client-side load balancing',
        'In Spring Cloud, services register with a registry such as Eureka, Consul or the Kubernetes API, and clients address them by logical name, like http://inventory/seats. Spring Cloud LoadBalancer resolves the name to an instance per request. Annotating a RestClient.Builder, WebClient.Builder or RestTemplate bean with @LoadBalanced adds an interceptor that does this; the default algorithm is round-robin, and a random load balancer is also available. The model distributes six calls evenly across three instances.',
        'On Kubernetes, a Service already provides a stable DNS name and load balancing across pods, so many teams skip Spring Cloud discovery and call http://inventory directly. Client-side balancing still helps when you need per-request instance choice, zone preference, or health-aware selection beyond what kube-proxy offers. A service mesh such as Istio or Linkerd moves load balancing, retries, timeouts and mTLS out of the application into sidecars or the node.'),
      section('java-hc-resilience', 'Timeouts, retries and idempotency',
        'Every outbound call needs a connect timeout and a read or response timeout; without them one slow dependency exhausts threads or connections. Configure them on the request factory (for example JdkClientHttpRequestFactory or HttpComponentsClientHttpRequestFactory) for RestClient, or on Reactor Netty\u2019s HttpClient for WebClient. Spring Boot 4 also exposes HTTP client settings through properties. Pair timeouts with a circuit breaker so calls to a failing dependency fail fast.',
        'Retry only safe, idempotent operations such as GET, or POST requests that carry an idempotency key the server honours, and use exponential backoff with jitter. The model retries a GET after a timeout and a 503, landing on a healthy instance on the third attempt, but does not retry a failed POST /holds. Spring Framework 7 includes @Retryable and @ConcurrencyLimit in core, and Resilience4j provides retry, circuit breaker, bulkhead and rate limiter, integrated through Spring Cloud Circuit Breaker. Count total attempts across layers: if the client, the mesh and the gateway each retry three times, one request can become dozens.')
    ],
    steps: ['Service calls InventoryClient.seats(id) (declarative interface)', 'Proxy builds GET /seats/{id} via RestClient', 'LoadBalancer picks an instance (round-robin)', 'Timeout or 503: retry GET with backoff on another instance', 'POST without idempotency key: no automatic retry', 'Response mapped to a record; 4xx/5xx mapped to domain errors'],
    code: javaCode['java-http-clients'],
    mistakes: [
      'Calling services without connect and read timeouts.',
      'Retrying non-idempotent POSTs automatically.',
      'Starting new code on RestTemplate or adding new Feign features.',
      'Calling RestClient.create() everywhere instead of the auto-configured builder.',
      'Stacking retries in client, mesh and gateway and multiplying load during an outage.'
    ],
    failures: [
      'A payment service called a fraud API with no read timeout; when the fraud API hung, all Tomcat threads waited and the payment service went down too.',
      'A client retried POST /orders on a read timeout; the first request had actually succeeded, so customers were charged twice until an idempotency key was added.',
      'During a partial outage, client, mesh and gateway each retried three times; one user request became 27 calls and turned a small incident into a full outage.'
    ],
    tradeoffs: [
      ['RestClient', 'Blocking code, Spring MVC, virtual threads.', 'Streaming or reactive pipelines.', 'WebClient.'],
      ['HTTP Service Client', 'Many endpoints of one API with shared config.', 'One-off calls with unusual request handling.', 'RestClient fluent calls directly.'],
      ['Spring Cloud LoadBalancer', 'Discovery-based environments or custom instance selection.', 'Plain Kubernetes where Service DNS is enough.', 'Kubernetes Services or a service mesh.']
    ],
    questions: [
      ['Which HTTP clients does Spring offer today?', 'RestClient, WebClient, RestTemplate (deprecated in 7.0) and HTTP Service Clients.', 'RestClient is the synchronous fluent client and the replacement for RestTemplate. WebClient is the non-blocking reactive client. HTTP Service Clients are annotated interfaces turned into proxies over either of them.', 'Do not recommend RestTemplate for new code.',
        ['Is RestTemplate removed?', 'No, it is deprecated as of Spring Framework 7.0 and planned for removal in a future version.'],
        ['Can RestClient reuse RestTemplate configuration?', 'Yes, RestClient.create(restTemplate) or RestClient.builder(restTemplate) reuses its converters and interceptors.']],
      ['How does RestClient handle error responses?', 'It throws a RestClientException subclass for 4xx and 5xx responses by default.', 'retrieve().body(...) throws, for example, HttpClientErrorException for 4xx and HttpServerErrorException for 5xx. onStatus registers handlers to map statuses to domain exceptions. exchange() gives full access to the response when you want to handle statuses yourself.', 'Do not swallow errors by catching Exception around every call.',
        ['How do you get headers and status as well as the body?', 'Use retrieve().toEntity(Type.class), which returns a ResponseEntity.'],
        ['What does onStatus(HttpStatusCode::is4xxClientError, ...) do?', 'It runs your handler for all 4xx responses, typically throwing a custom exception.']],
      ['When would you use WebClient instead of RestClient?', 'In reactive WebFlux code or when you need streaming or reactive composition.', 'WebClient returns Mono and Flux, works on event loops and supports backpressure. In blocking code, RestClient is simpler and works well with virtual threads. Using WebClient with block() everywhere gains nothing over RestClient.', 'Do not choose WebClient in an MVC app just for parallel calls without reason.',
        ['Which HTTP library does WebClient use by default?', 'Reactor Netty, when it is on the classpath.'],
        ['How do you make parallel calls with RestClient?', 'Run them on virtual threads, for example with an executor per task or structured concurrency.']],
      ['What are HTTP Service Clients?', 'Interfaces with @HttpExchange methods that Spring turns into proxies backed by RestClient or WebClient.', 'You declare methods like @GetExchange("/seats/{id}") Seats seats(@PathVariable String id). HttpServiceProxyFactory or @ImportHttpServices groups create the proxy beans. Return types can be blocking values or Mono and Flux, depending on the backing client.', 'Do not confuse @HttpExchange with server-side @RequestMapping, even though they look similar.',
        ['What does @ImportHttpServices add?', 'It declares groups of HTTP service interfaces as beans that share one client configuration.'],
        ['Can a controller implement an @HttpExchange interface?', 'Yes, server-side support allows a controller to implement it, though sharing interfaces couples client and server.']],
      ['What is the status of Spring Cloud OpenFeign?', 'It is feature-complete: maintained with bug fixes, and its docs suggest migrating to Spring HTTP Service Clients.', 'Existing @FeignClient code keeps working, so there is no urgent rewrite. New clients should use HTTP Service Clients from the core framework. They cover the same declarative style and also support reactive return types.', 'Do not say Feign is deprecated or removed; the docs say feature-complete.',
        ['What did Feign provide that teams liked?', 'Declarative interfaces with Spring MVC annotations and easy integration with load balancing and circuit breakers.'],
        ['How would you migrate one Feign client?', 'Copy the interface, switch annotations to @GetExchange and friends, register it with @ImportHttpServices, and test against the same contract.']],
      ['How does client-side load balancing work in Spring Cloud?', 'A @LoadBalanced client builder resolves a logical service name to an instance per request using Spring Cloud LoadBalancer.', 'Services register in Eureka, Consul or Kubernetes, and the client calls http://inventory/... by name. The load balancer picks an instance, round-robin by default, and rewrites the URL. This works for RestClient, WebClient and RestTemplate builders.', 'Do not confuse it with a server-side load balancer like an ALB.',
        ['Which other algorithm is built in?', 'A random load balancer, configurable per client.'],
        ['Do you need it on Kubernetes?', 'Often not; Kubernetes Services already give a stable name and spread traffic across pods.']],
      ['Which HTTP calls are safe to retry?', 'Idempotent ones like GET, PUT and DELETE, and POST only with an idempotency key.', 'A timeout does not tell you whether the server processed the request, so retrying a POST can duplicate the action. GET has no side effects, and PUT and DELETE are idempotent by definition. For POST I send an Idempotency-Key the server stores with the result.', 'Do not retry every failure blindly.',
        ['Which errors are worth retrying?', 'Connection failures, timeouts, 503 and 429, ideally respecting Retry-After; not 400 or 404.'],
        ['Why add jitter to backoff?', 'It spreads retries from many clients so they do not hit the server at the same moment.']],
      ['Scenario: a payment service goes down whenever the fraud API is slow. Threads are all waiting on HTTP calls. Fix it.', 'Add connect and read timeouts, a circuit breaker and a bulkhead around the fraud call.', 'Without a read timeout every request thread waits until the fraud API answers, so the payment service exhausts its pool. I set tight timeouts on the request factory, wrap the call in a circuit breaker that fails fast when the error rate is high, and limit concurrent calls with a bulkhead. I also decide a business fallback, such as holding payments for review.', 'Do not only increase the thread pool size.',
        ['Where do you set timeouts for RestClient?', 'On the ClientHttpRequestFactory, such as JdkClientHttpRequestFactory with connect and read timeouts.'],
        ['How do virtual threads change the impact?', 'Threads become cheap, but connections and downstream capacity are still limited, so timeouts remain essential.']],
      ['Scenario: customers were charged twice after a network blip. The client retries POST /charges on timeout. What do you change?', 'Stop blind retries of POST and add an idempotency key that the payment service enforces.', 'The first request succeeded, but the response was lost, so the retry created a second charge. The client sends a unique Idempotency-Key per logical charge, and the server stores the key with the result and returns the same result on repeats. Only then can retries on timeout be allowed again.', 'Do not just remove all retries and accept failures.',
        ['Where is the key stored?', 'In the payment database with a unique constraint, often alongside the charge row.'],
        ['How long should keys be kept?', 'At least as long as clients may retry, commonly 24 hours or more.']],
      ['Scenario: you are starting a new service that calls six internal APIs. What client setup do you choose?', 'RestClient on virtual threads with HTTP Service Client interfaces, timeouts, observability and per-API configuration.', 'I declare one interface per API with @HttpExchange and register them with @ImportHttpServices groups, each with its own base URL and timeouts. Boot\u2019s auto-configured builder adds Micrometer observations for tracing and metrics. Resilience comes from @Retryable on idempotent methods or Resilience4j, and load balancing from Kubernetes Services unless we need Spring Cloud features.', 'Do not start with Feign or RestTemplate.',
        ['Why separate groups per API?', 'Each API can have its own base URL, timeouts, auth and interceptors.'],
        ['How do you test the clients?', 'Use MockRestServiceServer with RestClient, or WireMock for contract-level tests.']]
    ],
    revision: [
      'Spring clients: RestClient (sync), WebClient (reactive), RestTemplate (deprecated 7.0), HTTP Service Clients (@HttpExchange).',
      'Inject the auto-configured RestClient.Builder / WebClient.Builder.',
      'OpenFeign is feature-complete → new code uses HTTP Service Clients.',
      '@LoadBalanced builder + Spring Cloud LoadBalancer = name → instance, round-robin default.',
      'Always connect + read timeouts; circuit breaker for slow dependencies.',
      'Retry only idempotent calls or POST with an idempotency key; avoid stacked retries.'
    ],
    docs: [fw('REST clients', 'integration/rest-clients.html'), fw('Resilience features', 'core/resilience.html'), source('Spring Cloud OpenFeign reference', 'https://docs.spring.io/spring-cloud-openfeign/reference/'), source('Spring Cloud Commons · Common abstractions (@LoadBalanced)', 'https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/common-abstractions.html')]
  })
};
