// Java + Spring Boot, Spring core pages (P1): IoC/DI, bean lifecycle, scopes, auto-configuration, AOP, profiles, Actuator.
import { makePage, section, source } from './topic-pages-format-v2.js';
import { javaCode } from './topic-pages-java-code.js';

const sf = path => 'https://docs.spring.io/spring-framework/reference/' + path;
const sb = path => 'https://docs.spring.io/spring-boot/' + path;

export const javaPagesD = {
  'java-di': makePage('java-di', {
    title: 'Inversion of Control and dependency injection',
    why: 'Spring is built on IoC, so every Spring interview starts here: what the container does, constructor versus field injection, how Spring picks among several beans, and what a circular dependency means. Senior answers explain why DI makes code testable and how the container actually builds the object graph.',
    visual: 'Without IoC, every class goes shopping for its own tools. With IoC, a stage manager (the container) reads the cast list, builds every actor with the props they need, and hands them over before the show starts.',
    sections: [
      section('java-di-what', 'What inversion of control means',
        'In plain code, a BookingService would create its own collaborators with new RazorpayGateway(). That hard-codes the choice, makes testing hard and spreads configuration everywhere. Inversion of Control moves that responsibility to a container: the class declares what it needs, and the container decides which implementation to provide and when to create it.',
        'Dependency injection is the main IoC technique. Spring\'s ApplicationContext reads bean definitions (from @Component scanning, @Bean methods or auto-configuration), works out the dependency graph and creates beans in the right order, as the example container does: SeatRepository and RazorpayGateway first, then BookingService. Singleton beans are created once at startup and shared.',
        'The payoff is testability and flexibility. In a unit test you call new BookingService(fakeRepo, fakeGateway) without any container. In production, switching gateway is a configuration change, not a code change. The class depends on an interface, which is the dependency inversion principle in practice.'),
      section('java-di-styles', 'Constructor injection and choosing among beans',
        'Prefer constructor injection: dependencies are final, the object is never half-built, required dependencies are obvious, and tests need no reflection. With a single constructor, Spring uses it without @Autowired. Field injection hides dependencies, needs reflection in tests and allows mutable fields; setter injection is only for optional dependencies that may change.',
        'When several beans implement the same interface, Spring fails with NoUniqueBeanDefinitionException unless you disambiguate. Use @Primary for the default, @Qualifier("razorpay") at the injection point for a specific one, or inject all of them as List<PaymentGateway> or Map<String, PaymentGateway> (keyed by bean name) and choose at runtime. The Map style is a clean way to implement a strategy registry.',
        'Optional dependencies can be injected as ObjectProvider<T> or Optional<T>. ObjectProvider also gives lazy access and is how a singleton gets a fresh prototype on each call. @Lazy on an injection point injects a proxy that resolves the bean on first use.'),
      section('java-di-cycles', 'Circular dependencies and startup failures',
        'A circular dependency means A needs B and B needs A. With constructor injection, the container cannot create either, and since Spring Boot 2.6 circular references are forbidden by default, so startup fails with a clear message (the example detects the same cycle). This is a design signal: usually one class has two responsibilities, or both should depend on a third class or an event.',
        'Fixes, from best to worst: extract the shared logic into a new bean both can use; publish an application event instead of calling back; inject ObjectProvider or @Lazy to break the cycle at runtime; only as a last resort set spring.main.allow-circular-references=true. Field injection used to hide cycles, which is another reason to avoid it.',
        'Other common startup failures: NoSuchBeanDefinitionException (the bean is not scanned, its auto-configuration condition failed, or its package is outside the main application package), and BeanCreationException wrapping an exception from a constructor or @PostConstruct. Read the bottom "Caused by" first; the failure analyzer report usually names the fix.')
    ],
    steps: ['Spring scans @Component classes and reads @Bean methods', 'Bean definitions form a dependency graph', 'Container creates leaf beans first (repository, gateway)', 'Constructors receive their dependencies (BookingService)', 'Singletons are cached and shared; tests just call constructors'],
    code: javaCode['java-di'],
    mistakes: [
      'Using field injection everywhere, hiding dependencies and complicating tests.',
      'Creating collaborators with new inside a Spring bean, bypassing the container.',
      'Fixing circular dependencies by enabling allow-circular-references instead of redesigning.',
      'Placing components outside the main application package so they are not scanned.',
      'Injecting one implementation by concrete class instead of the interface.'
    ],
    failures: [
      'After adding a second PaymentGateway bean, startup failed with NoUniqueBeanDefinitionException in production because tests used a single mock.',
      'A service used new EmailClient() internally, so its retry and metrics configuration from Spring never applied and failures went unnoticed.',
      'A cycle between OrderService and InventoryService was hidden by field injection until an upgrade disallowed circular references and the app failed to start.'
    ],
    tradeoffs: [
      ['Constructor injection', 'Required dependencies; immutable, testable beans.', 'A class needs ten dependencies; that is a design smell to fix first.', 'Split the class.'],
      ['List/Map of beans', 'Strategy registries such as payment providers.', 'Exactly one implementation should ever be used.', '@Primary or @Qualifier.'],
      ['ObjectProvider / @Lazy', 'Optional or lazily needed beans, fresh prototypes.', 'Hiding a circular design problem.', 'Refactor or use events.']
    ],
    questions: [
      ['What is Inversion of Control?', 'The container, not the class, creates and wires dependencies.', 'A class declares what it needs, usually through its constructor, and Spring decides which implementation to provide and when. This removes hard-coded new calls and centralises configuration. It makes code testable because tests can pass fakes directly.', 'Do not define IoC as "Spring creates objects" without explaining why it matters.',
        ['What is the difference between IoC and DI?', 'IoC is the principle; DI is the technique Spring uses to apply it.'],
        ['What is the ApplicationContext?', 'Spring\'s container that holds bean definitions and created beans, plus events and resources.']],
      ['Why prefer constructor injection?', 'Dependencies are explicit, final, always present and easy to supply in tests.', 'The object cannot exist half-initialised, and fields can be final. Unit tests just call the constructor. A long constructor also makes "too many responsibilities" visible.', 'Do not say field injection is fine because it is shorter.',
        ['Do you need @Autowired on a single constructor?', 'No, Spring uses a single constructor automatically.'],
        ['When is setter injection appropriate?', 'For optional dependencies that may be reconfigured.']],
      ['How does Spring choose when two beans implement the same interface?', 'It fails unless you use @Primary, @Qualifier, or inject a List or Map.', 'With two candidates, injection by type is ambiguous and Spring throws NoUniqueBeanDefinitionException. @Primary marks the default, @Qualifier picks one at the injection point. Injecting Map<String, PaymentGateway> lets code choose at runtime by name.', 'Do not rely on the parameter name matching a bean name as your main strategy.',
        ['Which wins, @Primary or @Qualifier?', '@Qualifier at the injection point wins.'],
        ['How are List injections ordered?', 'By @Order or the Ordered interface, otherwise registration order.']],
      ['What happens with a circular dependency in Spring Boot 3?', 'Startup fails by default, because circular references are disallowed since Boot 2.6.', 'With constructor injection, neither bean can be created first, so the container reports the cycle. I fix the design by extracting shared logic or using events. Setting allow-circular-references is only a temporary escape hatch.', 'Do not recommend switching to field injection to hide the cycle.',
        ['How can @Lazy break a cycle?', 'It injects a proxy that resolves the real bean on first use.'],
        ['Why are cycles a design smell?', 'They usually mean responsibilities are mixed between the two classes.']],
      ['What are the ways to define a bean?', 'Component scanning with stereotypes, @Bean methods in @Configuration classes, and auto-configuration.', '@Component, @Service, @Repository and @Controller are found by scanning the main package and below. @Bean methods give full control, for example for third-party classes. Auto-configuration adds beans conditionally from starters.', 'Do not say @Service has special runtime behaviour beyond being a component; @Repository adds exception translation.',
        ['What does proxyBeanMethods=false do?', 'Avoids CGLIB proxying of @Configuration, so @Bean methods calling each other create new instances.'],
        ['Why might a component not be found?', 'Its package is outside the @SpringBootApplication package.']],
      ['How do you inject a prototype bean into a singleton correctly?', 'Inject ObjectProvider<T> and call getObject() each time.', 'A plain injection happens once, so the singleton keeps one prototype forever. ObjectProvider asks the container every time, creating a new instance. Lookup methods or scoped proxies are alternatives.', 'Do not expect a prototype field in a singleton to be new per call.',
        ['What is @Lookup?', 'A method Spring overrides to return a new bean instance on each call.'],
        ['What does ObjectProvider.getIfAvailable do?', 'Returns the bean or null if none exists.']],
      ['How does DI make unit testing easier?', 'Tests construct the class with fakes or mocks, without a Spring context.', 'Because dependencies arrive through the constructor, a test passes a fake gateway and an in-memory repository. Tests run in milliseconds and fail for clear reasons. Only integration tests need the container.', 'Do not start a full Spring context for every unit test.',
        ['When do you use Mockito versus a fake?', 'Mockito for interactions; hand-written fakes for stateful collaborators.'],
        ['What is @MockitoBean?', 'Spring Framework 6.2+ annotation that replaces a bean with a Mockito mock in a test context.']],
      ['Scenario: production startup fails with NoUniqueBeanDefinitionException after adding a Stripe gateway. How do you fix it?', 'Decide the selection rule: @Primary default, @Qualifier at injection points, or a Map registry chosen by config.', 'The new bean made injection by type ambiguous. If one gateway is the default, mark it @Primary; if the choice depends on region or merchant, inject Map<String, PaymentGateway> and select by configuration. I would add a context test that loads both beans.', 'Do not delete the new bean or rename parameters to match bean names.',
        ['How do you test bean wiring?', 'An ApplicationContextRunner or @SpringBootTest that asserts the right bean is chosen.'],
        ['How do you choose by config at runtime?', 'Read a property like payments.provider and look it up in the Map.']],
      ['Scenario: OrderService and InventoryService call each other and the app no longer starts after an upgrade. What is your plan?', 'Break the cycle by extracting shared logic or using events.', 'I would look at which methods each calls on the other and move that logic to a third bean, such as ReservationService. If one call is a notification, an ApplicationEvent removes the direct dependency. allow-circular-references would only be a short-lived bridge.', 'Do not add @Lazy everywhere without understanding the cycle.',
        ['How do events help?', 'The publisher does not depend on the listener bean at all.'],
        ['How do you find cycles early?', 'Keep constructor injection; startup fails fast in CI.']],
      ['Scenario: a bean creates its HTTP client with new instead of injecting it. What problems does that cause?', 'It bypasses Spring configuration: timeouts, metrics, tracing and test fakes do not apply.', 'Spring Boot configures RestClient.Builder with observation and message converters; a hand-made client gets none of that. Tests cannot replace it with a fake easily. I would inject a configured client bean or builder.', 'Do not create infrastructure clients inside business beans.',
        ['Which builder should you inject in Boot 3?', 'RestClient.Builder, which Boot auto-configures.'],
        ['Why does tracing break with new?', 'The observation registry is not attached to the hand-made client.']]
    ],
    revision: [
      'IoC: container creates and wires; DI: dependencies come in through constructors.',
      'Constructor injection: final, explicit, testable; no @Autowired needed for one constructor.',
      'Ambiguity: @Primary, @Qualifier, or inject List/Map.',
      'Cycles fail by default since Boot 2.6: redesign or use events.',
      'ObjectProvider for optional, lazy or prototype dependencies.',
      'Unit tests call constructors; no Spring context needed.'
    ],
    docs: [source('Spring Framework reference · Dependency injection', sf('core/beans/dependencies/factory-collaborators.html')), source('Spring Framework reference · The IoC container', sf('core/beans.html')), source('Spring Boot reference · Spring beans and dependency injection', sb('reference/using/spring-beans-and-dependency-injection.html'))]
  }),

  'java-lifecycle': makePage('java-lifecycle', {
    title: 'Bean lifecycle',
    why: 'Lifecycle questions check whether you know when your code runs during startup and shutdown: why a dependency is null in a constructor, where to warm a cache, why @Transactional does not work in @PostConstruct, and how to shut down cleanly. These details explain many real startup and shutdown bugs.',
    visual: 'A bean\'s life is like a new employee: hired (constructor), given a desk and tools (injection), introduced by name (Aware callbacks), trained (init callbacks), given a uniform by HR (post-processors wrap it in proxies), then works, and finally hands back the laptop on the last day (destroy callbacks).',
    sections: [
      section('java-lifecycle-order', 'The order of callbacks',
        'For a singleton bean, Spring: instantiates it through the constructor (constructor dependencies are already resolved); injects field and setter dependencies; calls Aware interfaces such as BeanNameAware and ApplicationContextAware; runs BeanPostProcessor.postProcessBeforeInitialization; runs initialization callbacks in this order: @PostConstruct, InitializingBean.afterPropertiesSet, then a custom init-method; and finally runs postProcessAfterInitialization.',
        'postProcessAfterInitialization is where Spring wraps beans in proxies for @Transactional, @Async, @Cacheable and other AOP features, as the example shows. That is why the object you receive by injection may be a proxy, and why calling a @Transactional method from @PostConstruct on this does not go through the proxy: the proxy may not even exist yet when init callbacks run.',
        'On context shutdown, singleton beans are destroyed in reverse dependency order: @PreDestroy, DisposableBean.destroy, then a custom destroy-method. Prototype beans are not tracked after creation, so Spring never calls their destroy callbacks; the caller must clean them up.'),
      section('java-lifecycle-startup', 'Doing work at startup the right way',
        'Use @PostConstruct for quick, local initialization that needs injected dependencies: validating configuration, building lookup tables. Avoid slow remote calls there, because they block startup and failures stop the whole context. If initialization needs transactions or proxies, run it after the context is ready.',
        'For "run once the application is ready" work, use ApplicationRunner or CommandLineRunner beans, or listen for ApplicationReadyEvent. At that point all beans and proxies exist. SmartLifecycle gives start and stop phases for components such as message listeners that must start last and stop first.',
        'Spring Boot also supports lazy initialization (spring.main.lazy-initialization=true) to speed up startup by creating beans on first use. The trade-off is that configuration errors appear on the first request instead of at startup, so it fits development better than production.'),
      section('java-lifecycle-shutdown', 'Graceful shutdown',
        'Spring Boot enables graceful shutdown by default since 3.4 (server.shutdown=graceful): on SIGTERM the web server stops accepting new requests and waits for in-flight requests, up to spring.lifecycle.timeout-per-shutdown-phase (30 seconds by default). Then the context closes and @PreDestroy methods run, which is where you flush buffers or close clients.',
        'In Kubernetes, pods receive SIGTERM and are removed from service endpoints at about the same time, so a few requests may still arrive. A short preStop sleep gives the load balancer time to stop routing before shutdown begins. Readiness probes should go DOWN when shutdown starts; Boot handles this with its availability state.',
        'Executors you create yourself must be shut down, or their non-daemon threads keep the JVM alive or work is lost. Define them as beans (Spring calls shutdown on ThreadPoolTaskExecutor) and configure awaitTermination so queued tasks can finish.')
    ],
    steps: ['Constructor (constructor dependencies resolved)', 'Field/setter injection, then Aware callbacks', 'BeanPostProcessor before-init', '@PostConstruct → afterPropertiesSet → init-method', 'BeanPostProcessor after-init wraps proxies; on shutdown @PreDestroy → destroy'],
    code: javaCode['java-lifecycle'],
    mistakes: [
      'Using a field-injected dependency inside the constructor, where it is still null.',
      'Calling @Transactional methods on this from @PostConstruct and expecting a transaction.',
      'Doing slow remote calls in @PostConstruct, blocking startup.',
      'Expecting @PreDestroy to run for prototype beans.',
      'Creating thread pools manually and never shutting them down.'
    ],
    failures: [
      'A cache warmer in @PostConstruct called a remote catalog API; when the API was down, every pod failed to start and the deployment rolled back.',
      'A Kafka listener kept consuming during shutdown while the DB pool had already closed, so messages failed and were retried in a storm.',
      'Without graceful shutdown, rolling deploys cut off in-flight payment confirmations, and users saw errors although payments succeeded.'
    ],
    tradeoffs: [
      ['@PostConstruct', 'Fast local initialization that needs injected dependencies.', 'Work needing transactions, proxies or remote calls.', 'ApplicationRunner or ApplicationReadyEvent.'],
      ['Lazy initialization', 'Faster local startup in development.', 'Production, where errors should fail at startup.', 'Eager singletons.'],
      ['SmartLifecycle', 'Components that must start last and stop first (listeners, schedulers).', 'Simple beans with no ordering needs.', '@PostConstruct / @PreDestroy.']
    ],
    questions: [
      ['Describe the Spring bean lifecycle.', 'Instantiate, inject, Aware callbacks, post-process before init, init callbacks, post-process after init (proxies), use, destroy.', 'Constructor dependencies are resolved first, then field and setter injection and Aware callbacks. Init callbacks run as @PostConstruct, afterPropertiesSet, then init-method, between the two BeanPostProcessor phases. Proxies are created in postProcessAfterInitialization, and @PreDestroy runs on context close.', 'Do not skip where proxies are created.',
        ['What is BeanPostProcessor used for?', 'Modifying or wrapping beans, for example creating AOP proxies.'],
        ['What is BeanFactoryPostProcessor?', 'A hook that changes bean definitions before any bean is created, like property placeholder resolution.']],
      ['Why is a dependency null in my constructor?', 'Because it is field-injected, which happens after construction.', 'Field and setter injection run after the constructor finishes. Use constructor injection so dependencies are available immediately, or move the logic to @PostConstruct. Constructor injection removes the problem entirely.', 'Do not add null checks to work around it.',
        ['Is @PostConstruct from Spring?', 'It is Jakarta Annotations (jakarta.annotation.PostConstruct), supported by Spring.'],
        ['What runs first, @PostConstruct or afterPropertiesSet?', '@PostConstruct runs first. Spring calls @PostConstruct methods before afterPropertiesSet from InitializingBean, and then any custom init method.']],
      ['Why does @Transactional not work when called from @PostConstruct?', 'The call goes to this, not the proxy, and the proxy may not exist yet.', 'Proxies are created after init callbacks, and self-invocation bypasses them anyway. So the method runs without a transaction. Use an ApplicationRunner or ApplicationReadyEvent listener that calls the bean through its proxy.', 'Do not assume annotations work on any call path.',
        ['How does TransactionTemplate help?', 'It starts a transaction programmatically, even inside the same bean.'],
        ['When is ApplicationReadyEvent published?', 'After the context is refreshed and runners have been called, when the app is ready to serve.']],
      ['Where should you warm a cache at startup?', 'In an ApplicationRunner or ApplicationReadyEvent listener, with timeouts and fallbacks.', 'At that point all proxies exist and the app is otherwise ready. I bound the time, handle failures without crashing, and keep the readiness probe DOWN until warm-up completes if the data is required. Optional caches can warm in the background.', 'Do not block startup on an unreliable remote call without a timeout.',
        ['How do you delay readiness?', 'Publish AvailabilityChangeEvent with ReadinessState.REFUSING_TRAFFIC, then ACCEPTING_TRAFFIC.'],
        ['What if warm-up fails?', 'Log, emit a metric and serve with a cold cache or fall back.']],
      ['Are destroy callbacks called for prototype beans?', 'No, Spring does not manage prototype beans after creating them.', 'The container hands the prototype over and forgets it. Any cleanup is the caller\'s job. Singletons get @PreDestroy in reverse dependency order.', 'Do not rely on @PreDestroy for prototype resources.',
        ['How can you clean up prototypes?', 'Implement AutoCloseable and use try-with-resources, or track them yourself.'],
        ['When does @PreDestroy run for singletons?', 'When the context closes, for example on SIGTERM.']],
      ['How does graceful shutdown work in Spring Boot?', 'The server stops taking new requests and waits for in-flight ones before closing the context.', 'server.shutdown=graceful is the default from Boot 3.4. The wait is bounded by spring.lifecycle.timeout-per-shutdown-phase, 30 seconds by default. Then @PreDestroy and executor shutdowns run.', 'Do not kill pods with SIGKILL as the normal stop.',
        ['Why add a preStop sleep in Kubernetes?', 'So endpoints update before the app stops accepting connections.'],
        ['What happens to scheduled tasks?', 'The scheduler is shut down; tasks may finish if configured to wait.']],
      ['What is SmartLifecycle for?', 'Components that need explicit start and stop phases, like listeners and schedulers.', 'It defines start(), stop() and a phase number, so higher phases start later and stop earlier. Message listener containers use it to start after everything else and stop first on shutdown. That avoids processing messages when dependencies are gone.', 'Do not start consumers in @PostConstruct.',
        ['What does isAutoStartup control?', 'Whether start() is called automatically on context refresh.'],
        ['What does stop(Runnable callback) allow?', 'Asynchronous stop, calling the callback when done.']],
      ['Scenario: all pods fail to start because a cache warm-up API is down. How do you redesign startup?', 'Move warm-up to ApplicationReadyEvent with timeout and fallback, and make it optional or tied to readiness.', 'Startup should not depend on an optional external system. I would warm in the background with a timeout, keep serving with a cold cache, and alert on failure. If the data is mandatory, readiness stays down but the pod does not crash-loop.', 'Do not keep blocking calls in @PostConstruct.',
        ['How do you avoid a thundering herd on the API when pods start?', 'Add jitter and rate limit warm-up calls.'],
        ['How do you test this?', 'Start the context with a fake API that times out and assert the app still starts.']],
      ['Scenario: during deploys, Kafka messages fail because the DB pool is closed while the listener is still running. Fix?', 'Stop consumers first using lifecycle phases, then close other resources.', 'Listener containers are SmartLifecycle beans and should stop before the DataSource is closed. I would check custom listeners started in @PostConstruct, move them to SmartLifecycle, and enable graceful shutdown with an adequate timeout. Uncommitted offsets then get redelivered safely.', 'Do not just ignore the errors because retries will handle them.',
        ['Why are redelivered messages safe?', 'Only if consumers are idempotent.'],
        ['Which Spring Kafka setting controls stop timing?', 'The container\'s shutdownTimeout. It sets how long Spring Kafka waits for the listener container to stop, so in-flight records finish before beans such as the DB pool are closed.']],
      ['Scenario: a background executor keeps the JVM running after shutdown. What is wrong?', 'It was created manually with non-daemon threads and never shut down.', 'Spring does not know about executors created with Executors.newFixedThreadPool inside a bean. I would define a ThreadPoolTaskExecutor bean so Spring shuts it down, or add @PreDestroy calling shutdown and awaitTermination. Naming the threads helps find such leaks in dumps.', 'Do not call System.exit as a workaround.',
        ['How do you let queued tasks finish?', 'setWaitForTasksToCompleteOnShutdown(true) with an awaitTermination period.'],
        ['What about virtual thread executors?', 'Use try-with-resources or close() so the executor waits for tasks.']]
    ],
    revision: [
      'Constructor → injection → Aware → BPP before → @PostConstruct/afterPropertiesSet/init → BPP after (proxies).',
      'Proxies created after init: no @Transactional via this in @PostConstruct.',
      'Startup work needing proxies: ApplicationRunner / ApplicationReadyEvent.',
      'Destroy: @PreDestroy → destroy() → destroy-method; not for prototypes.',
      'Graceful shutdown default since Boot 3.4; 30 s phase timeout.',
      'SmartLifecycle: consumers start last, stop first.'
    ],
    docs: [source('Spring Framework reference · Customizing the nature of a bean (lifecycle callbacks)', sf('core/beans/factory-nature.html')), source('Spring Boot reference · Graceful shutdown', sb('reference/web/graceful-shutdown.html')), source('Spring Framework reference · Container extension points', sf('core/beans/factory-extension.html'))]
  }),

  'java-scopes': makePage('java-scopes', {
    title: 'Bean scopes',
    why: 'Scope bugs leak data between users: a singleton holding per-user state, or a prototype that is only created once. Interviewers ask the scopes, their defaults, thread safety of singletons and how to use a request-scoped bean inside a singleton. These are practical, high-signal questions for backend roles.',
    visual: 'A singleton is the office printer: one for everyone, so it must not remember whose document it printed last. A prototype is a paper cup: a new one each time you ask. A request-scoped bean is a visitor badge: one per visit, thrown away at the exit.',
    sections: [
      section('java-scopes-list', 'The scopes',
        'singleton (the default) means one instance per Spring container, created at startup and shared by all threads. prototype means a new instance every time the bean is requested from the container. Web-aware scopes exist in web applications: request (one per HTTP request), session (one per HTTP session) and application (one per ServletContext). websocket scope is available for STOMP sessions.',
        'Spring singletons are not the GoF Singleton pattern: you can have several beans of the same class with different names, and tests can create the class with new. The container simply caches one instance per bean definition.',
        'Choose scope by state. Stateless services, repositories and clients are singletons. Objects that carry per-use state, such as a builder or a parser with internal buffers, can be prototypes or plain objects created with new. Per-request context, like the current tenant, fits request scope or, better, explicit parameters.'),
      section('java-scopes-threads', 'Singletons and thread safety',
        'A singleton is shared by every request thread at once. Instance fields that change per request (current user, a counter, a SimpleDateFormat) are race conditions that leak data between users. The rule: singletons should be stateless or hold only immutable or thread-safe state such as a ConcurrentHashMap or AtomicLong.',
        'Spring does not make beans thread-safe for you. Making methods synchronized serialises all requests through one lock and kills throughput. Instead remove the mutable field: pass data through method parameters, use local variables, or use thread-safe types.',
        'ThreadLocal-based context (Spring Security\'s SecurityContextHolder, MDC for logging) is per thread, which works for thread-per-request but must be cleared and propagated carefully across @Async and executors. Context propagation libraries and TaskDecorator handle copying it.'),
      section('java-scopes-injection', 'Injecting shorter-lived beans into longer-lived ones',
        'Injecting a prototype into a singleton creates the prototype once, at the singleton\'s creation, so every caller shares it, as the buggy example shows. To get a fresh instance per call, inject ObjectProvider<T> and call getObject(), use a @Lookup method, or a javax.inject Provider<T>.',
        'For request or session scope inside a singleton, Spring uses scoped proxies: @RequestScope is meta-annotated with proxyMode TARGET_CLASS, so the singleton receives a proxy that looks up the current request\'s instance on every method call. Using that bean outside a request (in a scheduled job or @Async thread) throws "Scope \'request\' is not active".',
        'Session scope stores state in the HTTP session, which complicates horizontal scaling (sticky sessions or Spring Session with Redis) and memory. Most REST APIs are stateless and carry context in tokens instead, so request scope is used sparingly and session scope rarely.')
    ],
    steps: ['Container reads the bean\'s scope', 'singleton: create once, cache, share across threads', 'prototype: create on every getBean/ObjectProvider call', 'request: scoped proxy resolves the instance for the current request', 'End of request: request-scoped instance is discarded'],
    code: javaCode['java-scopes'],
    mistakes: [
      'Storing per-request data in a singleton\'s instance field.',
      'Injecting a prototype into a singleton and expecting a new one each call.',
      'Using a request-scoped bean from @Async or scheduled threads.',
      'Making singleton methods synchronized to "fix" thread safety.',
      'Expecting Spring to call destroy methods on prototypes.'
    ],
    failures: [
      'A singleton service kept the current user in a field; under load, users occasionally saw each other\'s booking history.',
      'A shared SimpleDateFormat in a singleton produced corrupted dates in reports when requests ran concurrently.',
      'A request-scoped tenant bean was used from an @Async method, which threw "Scope \'request\' is not active" only in production traffic.'
    ],
    tradeoffs: [
      ['Singleton', 'Stateless services, repositories, clients.', 'Objects carrying per-use mutable state.', 'Prototype or plain new objects.'],
      ['Request scope via proxy', 'Per-request context needed deep in the call graph.', 'Async or batch code paths.', 'Explicit parameters or ScopedValue-style context.'],
      ['Session scope', 'Server-side web flows that truly need session state.', 'Stateless REST APIs and horizontally scaled services.', 'Tokens or Redis-backed state.']
    ],
    questions: [
      ['What bean scopes does Spring support?', 'singleton (default), prototype, and in web apps request, session, application and websocket.', 'Singleton gives one instance per container, prototype a new one per request to the container. Web scopes tie instances to an HTTP request, session or servlet context. You can also register custom scopes.', 'Do not say prototype means one instance per thread.',
        ['What is the default scope?', 'Singleton, one shared instance per container.'],
        ['How do you declare a scope?', 'With @Scope("prototype") or shortcuts like @RequestScope.']],
      ['Are Spring singleton beans thread-safe?', 'Only if you make them stateless or use thread-safe state; Spring does not do it for you.', 'All requests share the instance concurrently. Mutable instance fields cause races and data leaks between users. Keep data in parameters and locals, or use immutable or concurrent types.', 'Do not say singletons are thread-safe because Spring manages them.',
        ['Is a final field enough for thread safety?', 'Only if the object it refers to is immutable or thread-safe.'],
        ['Why not synchronize every method?', 'It serialises all requests and destroys throughput.']],
      ['How is a Spring singleton different from the GoF Singleton pattern?', 'Spring caches one instance per bean definition per container; GoF enforces one instance per class loader.', 'You can define two beans of the same class with different names and configuration. Tests can create the class with new. Spring singletons are a container policy, not a class-level restriction.', 'Do not implement GoF singletons inside Spring apps.',
        ['What about multiple contexts?', 'Each context has its own singleton instances.'],
        ['Why is GoF singleton harder to test?', 'Global state cannot easily be replaced with a fake.']],
      ['What happens if you inject a prototype into a singleton?', 'The prototype is created once and shared, defeating its purpose.', 'Injection happens when the singleton is created, so it holds one prototype forever. Use ObjectProvider.getObject(), @Lookup or Provider<T> to get a fresh instance per call. Scoped proxies are another option.', 'Do not assume prototype means new instance on every method call.',
        ['What does @Lookup do?', 'Spring overrides the method to return a new bean from the container on each call.'],
        ['Does a prototype get @PreDestroy?', 'No, Spring does not manage its destruction.']],
      ['How can a singleton use a request-scoped bean?', 'Through a scoped proxy that resolves the current request\'s instance on each call.', '@RequestScope uses proxyMode TARGET_CLASS, so the singleton holds a proxy. Each method call looks up the instance bound to the current request. Outside a request, the proxy throws because the scope is not active.', 'Do not use request scope from background threads.',
        ['Which proxy mode does @RequestScope use?', 'ScopedProxyMode.TARGET_CLASS, a CGLIB proxy.'],
        ['How do you pass request context to @Async methods?', 'Pass values explicitly or use a TaskDecorator to copy context.']],
      ['Why is session scope rare in REST APIs?', 'REST APIs aim to be stateless, and session state complicates scaling.', 'Session state needs sticky sessions or a shared store like Spring Session with Redis. It also grows memory per user. Tokens such as JWTs carry identity without server-side session state.', 'Do not use session scope for API authentication by default.',
        ['What does Spring Session do?', 'Stores HTTP sessions in Redis, JDBC or other stores so any instance can serve the user.'],
        ['When is session state still reasonable?', 'Server-rendered web flows like multi-step forms.']],
      ['How do ThreadLocals interact with scopes and async code?', 'ThreadLocal context is per thread, so it is lost or leaked when work moves to other threads.', 'SecurityContextHolder and MDC use ThreadLocals, which work for thread-per-request. With @Async or executors, context must be copied, for example by a TaskDecorator or context propagation. Pool threads must clear values to avoid leaking to the next task.', 'Do not assume security context follows into @Async automatically.',
        ['How does Spring Security propagate context to executors?', 'DelegatingSecurityContextExecutor or SecurityContextHolder strategies.'],
        ['What is MDC?', 'Mapped Diagnostic Context, per-thread key-values added to log lines.']],
      ['Scenario: users occasionally see another user\'s data. The service is a singleton with a currentUser field. Fix?', 'Remove the mutable field and pass the user through method parameters or the security context.', 'The field is shared by all threads, so concurrent requests overwrite each other. I would delete it, read the user from the security context per request or pass it explicitly, and add a concurrent test. Then I would scan other singletons for similar fields.', 'Do not fix it with synchronized.',
        ['How do you write a test that exposes it?', 'Run many concurrent requests with different users and assert each response matches its user.'],
        ['Which static analysis helps?', 'Rules flagging non-final mutable fields in @Service classes.']],
      ['Scenario: you need a fresh, stateful CSV builder per export in a singleton service. What do you do?', 'Create it with new inside the method, or use ObjectProvider for a prototype bean.', 'If the builder has no Spring dependencies, new in the method is simplest and safest. If it needs injected configuration, make it a prototype and fetch it via ObjectProvider each time. Never keep it as a field.', 'Do not store the builder as an instance field.',
        ['Why is new acceptable here?', 'It is a short-lived, local object, not a collaborator needing configuration.'],
        ['How do you test it?', 'Run two exports concurrently and compare outputs.']],
      ['Scenario: a scheduled job fails with "Scope \'request\' is not active". Why?', 'It uses a request-scoped bean, but no HTTP request exists on the scheduler thread.', 'The scoped proxy cannot find a current request. I would pass the needed data, such as the tenant id, explicitly into the job\'s service calls. Alternatively, separate the request-scoped holder from the business service.', 'Do not create fake requests to satisfy the scope.',
        ['What is RequestContextHolder?', 'Spring\'s ThreadLocal holder for the current request attributes.'],
        ['How do you design tenant context for both web and jobs?', 'Pass a TenantId value object explicitly into service methods.']]
    ],
    revision: [
      'singleton (default), prototype, request, session, application, websocket.',
      'Singletons are shared by all threads: keep them stateless.',
      'Prototype in singleton = created once; use ObjectProvider/@Lookup.',
      'Request scope in singleton works via a scoped proxy.',
      'No request scope in @Async or scheduled threads.',
      'Prototypes get no destroy callbacks.'
    ],
    docs: [source('Spring Framework reference · Bean scopes', sf('core/beans/factory-scopes.html')), source('Spring Framework reference · Method injection (@Lookup)', sf('core/beans/dependencies/factory-method-injection.html'))]
  }),

  'java-autoconfig': makePage('java-autoconfig', {
    title: 'Auto-configuration',
    why: '"How does Spring Boot auto-configuration work?" is one of the most common Spring Boot questions. A strong answer names the imports file, explains conditional annotations, shows why your own bean wins, and describes how you debug "why is this bean (not) created". Writing a custom starter is a good senior follow-up.',
    visual: 'Auto-configuration is a hotel room that is set up based on what you bring. If you bring a laptop (a class on the class path), a desk lamp is placed for you. If you already brought your own lamp (your own bean), housekeeping does not add another.',
    sections: [
      section('java-autoconfig-how', 'How Boot finds and applies auto-configurations',
        '@SpringBootApplication combines @SpringBootConfiguration, @ComponentScan and @EnableAutoConfiguration. The last one imports every class listed in META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports from all jars on the class path. (The old spring.factories mechanism for this was removed in Boot 3.)',
        'Each listed class is an @AutoConfiguration class full of @Bean methods guarded by conditions. Auto-configurations are processed after your own configuration, so your beans are already registered when their conditions are evaluated. Ordering between auto-configurations is controlled with before and after attributes on @AutoConfiguration.',
        'Starters such as spring-boot-starter-web or spring-boot-starter-data-jpa are just dependency bundles: they put libraries on the class path, which makes the matching auto-configurations\' conditions pass. The starter itself contains almost no code.'),
      section('java-autoconfig-conditions', 'Conditions and backing off',
        '@ConditionalOnClass activates configuration only if a class is on the class path, like DataSource or RedisOperations. @ConditionalOnMissingBean creates a bean only if you have not defined one of that type, which is how your own bean wins and the auto-configured one "backs off". @ConditionalOnProperty checks a property value, with matchIfMissing controlling the default.',
        'Other common conditions: @ConditionalOnBean (only if another bean exists), @ConditionalOnWebApplication, @ConditionalOnResource, @ConditionalOnSingleCandidate and @ConditionalOnCloudPlatform. Conditions are evaluated at startup, so changing the class path or properties changes which beans exist.',
        'Most customisation should happen through properties (spring.datasource.*, spring.jackson.*) or customizer beans (for example a Jackson builder customizer or RestClientCustomizer) rather than replacing whole beans, because replacing a bean also drops Boot\'s defaults for it.'),
      section('java-autoconfig-debug', 'Debugging and writing your own',
        'Run with --debug or debug=true to print the Conditions Evaluation Report: positive matches, negative matches with the failing condition, exclusions and unconditional classes, as the example models. With Actuator, /actuator/conditions shows the same report on a running app. This answers "why was my DataSource not created?" in seconds.',
        'Exclude an auto-configuration with @SpringBootApplication(exclude = X.class) or spring.autoconfigure.exclude. Do this when you genuinely do not want that feature, not to silence a configuration error you should fix.',
        'A custom starter has two modules: an autoconfigure module with @AutoConfiguration classes, conditions and @ConfigurationProperties, registered in the imports file, and a starter module that depends on it plus the library. Use @ConditionalOnMissingBean on every bean so applications can override it, and test with ApplicationContextRunner, which starts tiny contexts with chosen configurations and properties.')
    ],
    steps: ['@EnableAutoConfiguration reads AutoConfiguration.imports from every jar', 'User configuration and component scan are processed first', 'Each auto-configuration\'s conditions are evaluated', 'Matching ones register beans; @ConditionalOnMissingBean backs off for user beans', 'Report available with --debug or /actuator/conditions'],
    code: javaCode['java-autoconfig'],
    mistakes: [
      'Saying auto-configuration uses spring.factories in Boot 3.',
      'Replacing a whole auto-configured bean when a property or customizer would do.',
      'Excluding auto-configurations to hide a configuration error.',
      'Forgetting @ConditionalOnMissingBean in a custom starter, so users cannot override beans.',
      'Not checking the conditions report when a bean is unexpectedly missing.'
    ],
    failures: [
      'A team defined its own ObjectMapper bean to change one setting; Boot\'s Jackson defaults (modules, date handling) vanished and API dates changed format.',
      'Adding a library that pulled in spring-boot-starter-data-redis made Boot try to connect to Redis at startup in an environment without Redis.',
      'A custom starter created a RestClient bean unconditionally; every app using it lost its own configured client.'
    ],
    tradeoffs: [
      ['Properties and customizers', 'Adjusting Boot defaults.', 'You need a completely different implementation.', 'Define your own bean.'],
      ['Own bean (auto-config backs off)', 'Different implementation or full control.', 'Only one setting differs.', 'A customizer bean.'],
      ['Excluding an auto-configuration', 'A feature on the class path you truly do not want.', 'Fixing a misconfiguration.', 'Correct the properties.']
    ],
    questions: [
      ['How does Spring Boot auto-configuration work?', 'It imports conditional configuration classes listed in AutoConfiguration.imports and applies those whose conditions match.', '@EnableAutoConfiguration loads every class in META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports. Each has @Bean methods guarded by conditions such as @ConditionalOnClass and @ConditionalOnMissingBean. User configuration is processed first, so user beans win.', 'Do not describe it as "magic" or say it uses spring.factories in Boot 3.',
        ['What does a starter contain?', 'Mostly dependencies; the code is in the autoconfigure module.'],
        ['What does @SpringBootApplication combine?', '@SpringBootConfiguration, @EnableAutoConfiguration and @ComponentScan.']],
      ['Why does my own bean replace the auto-configured one?', 'Auto-configured beans use @ConditionalOnMissingBean and back off.', 'User configuration is registered before auto-configuration conditions are evaluated. When Boot sees a bean of that type already exists, it skips its own. This is the main extension mechanism.', 'Do not assume both beans will exist.',
        ['What do you lose when you replace a bean?', 'All of Boot\'s defaults and customizers applied to that bean.'],
        ['How do you only tweak Jackson?', 'Use spring.jackson.* properties or a Jackson builder customizer bean.']],
      ['How do you find out why a bean was not created?', 'Use the conditions evaluation report via --debug or /actuator/conditions.', 'The report lists positive and negative matches with the exact failing condition. Typical causes are a missing class, a property set to false or an existing user bean. It saves guessing.', 'Do not start by adding @ComponentScan everywhere.',
        ['How do you enable it in a test?', 'Set debug=true or use ApplicationContextRunner assertions.'],
        ['Which actuator endpoint shows it?', '/actuator/conditions. It shows the conditions evaluation report: which auto-configurations matched, which did not and why.']],
      ['Name common conditional annotations.', '@ConditionalOnClass, @ConditionalOnMissingBean, @ConditionalOnProperty, @ConditionalOnBean, @ConditionalOnWebApplication.', 'ConditionalOnClass checks the class path, ConditionalOnMissingBean allows overrides, and ConditionalOnProperty toggles features by configuration. ConditionalOnBean requires another bean and ConditionalOnWebApplication checks the app type. Together they make configuration adapt to context.', 'Do not confuse OnBean with OnMissingBean.',
        ['What does matchIfMissing do?', 'Makes a property condition match when the property is absent.'],
        ['Why is @ConditionalOnBean order-sensitive?', 'It only sees beans registered before the condition is evaluated.']],
      ['How do you disable a specific auto-configuration?', 'Exclude it with exclude on @SpringBootApplication or spring.autoconfigure.exclude.', 'For example exclude DataSourceAutoConfiguration in an app that has JDBC on the class path but no database. Prefer removing the dependency if it is not needed. Do not exclude to hide a fixable error.', 'Do not delete jars from the build output.',
        ['Which property excludes by name?', 'spring.autoconfigure.exclude with fully qualified class names.'],
        ['Is excluding risky?', 'It can remove beans other components depend on.']],
      ['How would you write a custom starter?', 'An autoconfigure module with conditional @AutoConfiguration classes and properties, plus a starter module bundling dependencies.', 'Register the configuration in the AutoConfiguration.imports file, bind settings with @ConfigurationProperties and guard every bean with @ConditionalOnMissingBean. Test with ApplicationContextRunner for each condition. Name it acme-spring-boot-starter, not spring-boot-starter-acme.', 'Do not create beans unconditionally in a starter.',
        ['What does ApplicationContextRunner do?', 'Starts small contexts with chosen configuration and properties for fast tests.'],
        ['Why separate autoconfigure and starter modules?', 'So users can depend on the configuration without forcing all optional libraries.']],
      ['Where do starters put configuration metadata?', 'spring-boot-configuration-processor generates META-INF/spring-configuration-metadata.json.', 'The annotation processor reads @ConfigurationProperties classes and produces metadata. IDEs use it for auto-completion and documentation of properties. It also helps catch typos in application.yml.', 'Do not skip property documentation in shared starters.',
        ['How do you deprecate a property?', 'Use @DeprecatedConfigurationProperty or additional metadata.'],
        ['What validates properties at startup?', '@Validated on the properties class with Jakarta constraints.']],
      ['Scenario: after adding a library, the app tries to connect to Redis at startup and fails. What do you do?', 'Check the conditions report; a transitive Redis starter activated auto-configuration.', 'The library brought spring-data-redis onto the class path, so RedisAutoConfiguration matched. I would exclude the transitive dependency if Redis is not needed, or configure it properly if it is. I would also check health indicators that ping Redis.', 'Do not disable all health checks to hide it.',
        ['How do you see transitive dependencies?', 'mvn dependency:tree or Gradle dependencies.'],
        ['How do you stop a health indicator?', 'management.health.redis.enabled=false, if Redis is truly optional.']],
      ['Scenario: a teammate defined a new ObjectMapper bean and API date formats changed. Why and how to fix?', 'The custom bean replaced Boot\'s mapper and its defaults; use a customizer or properties instead.', 'Boot\'s auto-configured mapper registers modules and applies spring.jackson.* settings. A user-defined mapper backs off all of that. I would remove the bean and use properties or a builder customizer for the one change needed.', 'Do not patch each DTO with annotations.',
        ['How do you test JSON format?', 'A @JsonTest slice asserting serialised output.'],
        ['What about Boot 4 and Jackson 3?', 'Boot 4 moves to Jackson 3 (JsonMapper); customise through the builder customizer for that version.']],
      ['Scenario: your company starter\'s RestClient overrides every team\'s client. How do you fix the starter?', 'Add @ConditionalOnMissingBean and expose customization through properties or a customizer.', 'An unconditional bean makes the starter impossible to override. I would make the bean conditional, move settings to @ConfigurationProperties, and provide a customizer interface. ApplicationContextRunner tests would cover "user bean present" and "absent".', 'Do not tell teams to exclude the whole starter.',
        ['How do you order starter config relative to Boot\'s?', 'Use before/after on @AutoConfiguration.'],
        ['How do you version a starter?', 'Align it with the Spring Boot version it supports and document compatibility.']]
    ],
    revision: [
      '@EnableAutoConfiguration reads META-INF/spring/...AutoConfiguration.imports (not spring.factories in Boot 3).',
      'Conditions: OnClass, OnMissingBean, OnProperty, OnBean, OnWebApplication.',
      'User beans first; auto-config backs off with OnMissingBean.',
      'Prefer properties/customizers over replacing beans.',
      'Debug with --debug or /actuator/conditions.',
      'Custom starter: autoconfigure + starter modules, ApplicationContextRunner tests.'
    ],
    docs: [source('Spring Boot reference · Auto-configuration', sb('reference/using/auto-configuration.html')), source('Spring Boot reference · Creating your own auto-configuration', sb('reference/features/developing-auto-configuration.html'))]
  }),

  'java-aop': makePage('java-aop', {
    title: 'AOP',
    why: 'AOP powers @Transactional, @Async, @Cacheable, @PreAuthorize and Micrometer\'s @Timed, so understanding proxies explains half of Spring\'s "why didn\'t my annotation work" bugs. Interviewers ask the vocabulary, JDK versus CGLIB proxies, the self-invocation problem and when to write your own aspect.',
    visual: 'A proxy is a receptionist in front of a manager\'s office. Every visitor from outside passes the receptionist, who logs the visit and checks the badge. But when the manager talks to themselves inside the office, the receptionist never hears it.',
    sections: [
      section('java-aop-terms', 'Concepts and vocabulary',
        'Aspect-oriented programming separates cross-cutting concerns (transactions, security, logging, metrics, retries) from business code. An aspect is a module of such behaviour. A join point is a point in execution where it can apply; in Spring AOP that is always a method execution on a bean. A pointcut is an expression that selects join points, and advice is the code that runs there: before, after returning, after throwing, after (finally) and around.',
        'Spring AOP uses AspectJ\'s annotation style (@Aspect, @Around, @Pointcut) and pointcut language, but it does not weave bytecode at compile time; it uses runtime proxies. Full AspectJ weaving can intercept field access, constructors and private methods, but it needs a compiler or load-time weaver and is rarely necessary in Spring apps.',
        'Around advice is the most powerful: it receives a ProceedingJoinPoint and decides whether and when to call proceed(), so it can time, retry, cache or block calls. Prefer the least powerful advice type that works; it is easier to reason about.'),
      section('java-aop-proxies', 'JDK dynamic proxies versus CGLIB',
        'A JDK dynamic proxy implements the bean\'s interfaces and forwards calls to an InvocationHandler, as the example builds with Proxy.newProxyInstance. It can only intercept interface methods. CGLIB creates a subclass of the bean class at runtime and overrides its methods, so it works without interfaces but cannot intercept final classes or final methods.',
        'Spring Boot defaults to CGLIB proxies (spring.aop.proxy-target-class=true), so injecting by concrete class works. Because the proxy is a subclass, final classes and final or private methods on proxied beans silently skip the advice. Kotlin classes are final by default, which is why the kotlin-spring plugin opens them.',
        'Proxies are created by a BeanPostProcessor in postProcessAfterInitialization. So the bean other beans receive is the proxy, while this inside the bean still points to the raw target object. That single fact explains the self-invocation problem.'),
      section('java-aop-pitfalls', 'Self-invocation and writing your own aspect',
        'When a method in the bean calls another method on this, the call does not go through the proxy, so no advice runs. In the example, bookTwo calls book twice, but only the outer bookTwo call is audited. The same happens with @Transactional, @Async and @Cacheable: an internal call to an annotated method gets no transaction, no async thread and no cache.',
        'Fixes: move the annotated method into a separate bean and call it through injection (cleanest); inject the bean into itself lazily (works but confusing); use TransactionTemplate or programmatic APIs for local cases; or switch to AspectJ weaving. Do not use AopContext.currentProxy() except as a last resort, since it needs exposeProxy and couples code to AOP.',
        'Write custom aspects for genuine cross-cutting needs: auditing annotated methods, adding MDC context, measuring latency. Match by custom annotation (@annotation(com.acme.Audited)) rather than broad package patterns, keep advice fast, never swallow exceptions, and order aspects with @Order when several apply (for example security before transactions).')
    ],
    steps: ['Caller invokes bookingService.book() on the injected proxy', 'Proxy matches pointcuts and runs before/around advice', 'proceed() calls the real target method', 'Inside the target, calls to this.other() bypass the proxy', 'After advice runs; result or exception returns to the caller'],
    code: javaCode['java-aop'],
    mistakes: [
      'Expecting annotations to work on self-invoked methods.',
      'Annotating private or final methods and expecting interception.',
      'Writing broad pointcuts like execution(* com..*(..)) that slow everything down.',
      'Swallowing exceptions inside around advice.',
      'Confusing Spring AOP proxies with full AspectJ weaving.'
    ],
    failures: [
      'A @Cacheable method was called from another method in the same service, so the cache never hit and the database was overloaded.',
      'An audit aspect caught and logged exceptions but returned null, so failed payments looked successful to callers.',
      'A Kotlin service class was final without the spring plugin; @Transactional silently did nothing.'
    ],
    tradeoffs: [
      ['Spring AOP proxies', 'Method-level concerns on Spring beans.', 'You need field, constructor or self-call interception.', 'AspectJ compile- or load-time weaving.'],
      ['Custom aspect', 'Cross-cutting behaviour applied to many methods.', 'Logic for one or two methods.', 'Call a helper explicitly.'],
      ['Separate bean for annotated method', 'Fixing self-invocation cleanly.', 'Tiny methods where programmatic APIs are simpler.', 'TransactionTemplate.']
    ],
    questions: [
      ['What is AOP and what problem does it solve?', 'It separates cross-cutting concerns like transactions and logging from business logic.', 'Without AOP, every service method would repeat transaction, security and metrics code. Aspects put that code in one place and apply it via pointcuts. Spring uses it for @Transactional, @Async, @Cacheable and method security.', 'Do not describe AOP only as logging.',
        ['What is a pointcut?', 'An expression selecting the join points where advice runs.'],
        ['What is a join point in Spring AOP?', 'Always a method execution on a Spring bean.']],
      ['Explain the advice types.', 'Before, after returning, after throwing, after (finally) and around.', 'Before runs before the method, after returning on success, after throwing on exceptions, and after in all cases. Around wraps the call and controls proceed(). Use the simplest type that works.', 'Do not use around advice for everything.',
        ['Can around advice change arguments?', 'Yes, by calling proceed with a new argument array.'],
        ['What happens if around advice never calls proceed?', 'The target method never runs.']],
      ['JDK dynamic proxy versus CGLIB proxy?', 'JDK proxies implement interfaces; CGLIB subclasses the class.', 'JDK proxies only intercept interface methods and you must inject by interface. CGLIB works without interfaces but cannot proxy final classes or methods. Spring Boot uses CGLIB by default.', 'Do not claim CGLIB can intercept private methods.',
        ['Which property controls the default?', 'spring.aop.proxy-target-class, true by default in Boot.'],
        ['Why does Kotlin need the spring plugin?', 'Kotlin classes are final by default; the plugin opens annotated classes.']],
      ['What is the self-invocation problem?', 'Calls through this bypass the proxy, so annotations on the called method do nothing.', 'Only calls coming from outside through the proxy are advised. An internal call to a @Transactional or @Cacheable method runs plain. Move the method to another bean or use programmatic APIs.', 'Do not say Spring forgot to apply the annotation.',
        ['How does AspectJ weaving solve it?', 'It modifies the bytecode, so even this-calls are advised.'],
        ['What does AopContext.currentProxy() need?', 'exposeProxy enabled, and it couples code to AOP.']],
      ['How does Spring create proxies?', 'A BeanPostProcessor wraps matching beans in postProcessAfterInitialization.', 'The auto-proxy creator checks each bean against all advisors. If any pointcut matches, it returns a proxy instead of the raw bean. Other beans receive the proxy through injection.', 'Do not say proxies are created at compile time in Spring AOP.',
        ['How can you tell if a bean is proxied?', 'AopUtils.isAopProxy(bean) or check the class name for $$SpringCGLIB$$.'],
        ['Does the proxy exist in @PostConstruct?', 'No, init callbacks run before the proxy is created.']],
      ['How do you write a custom aspect for auditing?', 'Create an @Aspect bean with @Around on @annotation(Audited), log before and after, and rethrow exceptions.', 'I would define an @Audited annotation, an aspect matching it, and around advice that records user, method and outcome with timing. Exceptions are recorded and rethrown unchanged. I would test it with a small context or AspectJProxyFactory.', 'Do not swallow exceptions in the aspect.',
        ['How do you order multiple aspects?', 'With @Order; lower values run first (outermost).'],
        ['Why match by annotation, not package?', 'It is explicit and avoids accidental slow interception.']],
      ['Why do private methods with @Transactional not work?', 'Proxies cannot intercept private methods, and calls to them are always internal.', 'CGLIB overrides only non-private, non-final methods, and private methods are called through this anyway. Spring 6 can proxy protected and package-private methods with CGLIB, but not private ones. Make the transactional method public on a separate bean.', 'Do not add @Transactional to private helpers.',
        ['Do static methods get advice?', 'No, proxies intercept instance methods only.'],
        ['What about final methods?', 'They cannot be overridden, so advice is skipped.']],
      ['Scenario: @Cacheable never hits in production. The method is called from another method in the same service. Fix?', 'Self-invocation bypasses the cache proxy; move the cached method to a separate bean.', 'The outer method calls this.getPrice(), which runs the real method every time. I would extract a PriceLookup bean with the @Cacheable method and inject it. A test counting repository calls confirms the cache hits.', 'Do not increase cache size or TTL.',
        ['How do you test the cache?', 'Call twice through the bean and verify the repository is called once.'],
        ['What else can stop caching?', 'A key that differs per call, or a missing @EnableCaching.']],
      ['Scenario: failed payments look successful to callers after an audit aspect was added. What went wrong?', 'The aspect caught the exception and returned null instead of rethrowing.', 'Around advice must call proceed and let exceptions propagate unless it deliberately handles them. I would fix the advice to record and rethrow, and add tests where the target throws. I would review other aspects for the same bug.', 'Do not handle business errors inside cross-cutting aspects.',
        ['How should the aspect record failures?', 'Log or emit an audit event with the error type, then rethrow.'],
        ['Which advice type fits only failure logging?', '@AfterThrowing. It runs only when the method throws, so it can log the failure without swallowing the exception.']],
      ['Scenario: you want method-level timing for all controllers without editing them. How?', 'Use Micrometer\'s HTTP server observations, or an aspect matching @RestController methods.', 'Spring Boot already records http.server.requests timers for every endpoint, so first I would use those. For finer service-level timing I would use @Timed or @Observed, or a small aspect. I would keep tag cardinality low.', 'Do not log timings with string concatenation in every method.',
        ['What is @Observed?', 'A Micrometer annotation that creates observations (metrics and traces) for a method.'],
        ['Why does tag cardinality matter?', 'Unbounded tag values like user ids explode metric storage.']]
    ],
    revision: [
      'Aspect, join point (method execution), pointcut, advice (before/after/around).',
      'Spring AOP = runtime proxies, not bytecode weaving.',
      'JDK proxy: interfaces; CGLIB (Boot default): subclass, no final/private.',
      'Self-invocation bypasses the proxy: move method to another bean.',
      'Proxies created in postProcessAfterInitialization.',
      'Custom aspects: match annotations, rethrow, @Order.'
    ],
    docs: [source('Spring Framework reference · Aspect Oriented Programming', sf('core/aop.html')), source('Spring Framework reference · Proxying mechanisms', sf('core/aop/proxying.html'))]
  }),

  'java-profiles': makePage('java-profiles', {
    title: 'Profiles',
    why: 'Configuration mistakes cause many production incidents: the wrong database URL, a test flag left on, a secret committed to Git. Interviewers ask how profiles work, property precedence, how to manage secrets and how to bind configuration safely. A clear, environment-by-environment answer shows real deployment experience.',
    visual: 'Configuration is a stack of transparent sheets. The base sheet (application.yml) is at the bottom; the profile sheet, environment variables and command-line arguments are laid on top. Where a top sheet writes a value, it hides the one below.',
    sections: [
      section('java-profiles-basics', 'Profiles and profile-specific files',
        'A profile is a named set of configuration and beans, activated with spring.profiles.active (property, environment variable SPRING_PROFILES_ACTIVE or command-line argument). Boot loads application.yml first and then application-{profile}.yml for each active profile, so profile files override the base. In a multi-document YAML, spring.config.activate.on-profile limits a document to a profile.',
        '@Profile("dev") on a @Component or @Bean registers it only when that profile is active; @Profile("!prod") means "any profile except prod". Use profile-specific beans sparingly, for example a fake payment gateway in local development, because every profile difference is code that runs untested in some environment.',
        'Profile groups (spring.profiles.group.prod=prod-db,prod-observability) activate several profiles together. Keep the number of profiles small: local, test and one per real environment is usually enough. Feature flags are a different concern and belong in properties or a flag service, not in profiles.'),
      section('java-profiles-precedence', 'Property precedence and binding',
        'Boot merges many property sources with a defined order. Roughly, from low to high: defaults, application.yml in the jar, profile-specific files in the jar, files outside the jar (config/ folder), OS environment variables, Java system properties, and command-line arguments, with test properties highest in tests. The example models a smaller version: the environment variable overrides the profile file, and the command line overrides both.',
        'Relaxed binding maps APP_POOL_SIZE, app.pool-size and app.poolSize to the same property, which is why environment variables work in containers. Bind groups of settings into typed @ConfigurationProperties classes (records work well) instead of scattering @Value annotations, and add @Validated with Jakarta constraints so bad configuration fails at startup.',
        'spring.config.import pulls in extra sources such as optional:file:./secrets.yml, configtree: for Kubernetes mounted secrets, or a config server. Use optional: for sources that may be absent, otherwise startup fails when they are missing.'),
      section('java-profiles-secrets', 'Secrets and environment parity',
        'Never commit secrets in application.yml. Provide them through environment variables, mounted files (Kubernetes Secrets with configtree:), or a secret manager such as Vault or AWS Secrets Manager via Spring Cloud integrations. Actuator\'s /env endpoint masks sensitive values by default; keep it private anyway.',
        'Keep environments as similar as possible (dev/prod parity, one of the twelve-factor principles). Use the same artifact in every environment and change only configuration. Differences like an H2 database in tests and PostgreSQL in production hide real bugs; Testcontainers lets tests use the real engine.',
        'Log the active profiles at startup (Boot does by default) and expose them in /actuator/info or a build info endpoint, so incidents can confirm which configuration a pod used. Configuration changes deserve review like code: a wrong pool size or timeout is as dangerous as a code bug.')
    ],
    steps: ['application.yml loaded (base values)', 'application-{profile}.yml overrides for active profiles', 'External files and environment variables override', 'Command-line arguments override everything above', 'Values bound to @ConfigurationProperties and validated at startup'],
    code: javaCode['java-profiles'],
    mistakes: [
      'Committing passwords or API keys in application.yml.',
      'Building a different artifact per environment instead of changing configuration.',
      'Using many @Value annotations instead of typed, validated properties.',
      'Putting feature flags into profiles.',
      'Not knowing which source won when a value is wrong.'
    ],
    failures: [
      'A pod started without SPRING_PROFILES_ACTIVE and used the default H2 configuration, silently accepting bookings into an in-memory database.',
      'A database password was committed in application-prod.yml and had to be rotated across all services after a repository leak.',
      'An environment variable APP_TIMEOUT_MS=50 overrode the reviewed YAML value of 5000, causing widespread timeouts that took hours to trace.'
    ],
    tradeoffs: [
      ['Profile-specific files', 'Environment differences like URLs, pool sizes and log levels.', 'Feature toggles or per-customer behaviour.', 'Properties or a feature flag service.'],
      ['@Profile beans', 'Local fakes for external systems.', 'Core business logic differing by environment.', 'One implementation configured by properties.'],
      ['Secret manager', 'Production secrets with rotation and audit.', 'Local development with throwaway values.', 'Environment variables or .env files outside Git.']
    ],
    questions: [
      ['What are Spring profiles and how do you activate one?', 'Named configuration and bean sets, activated with spring.profiles.active.', 'Set SPRING_PROFILES_ACTIVE=prod or --spring.profiles.active=prod. Boot then loads application-prod.yml on top of application.yml and registers beans annotated @Profile("prod"). Several profiles can be active at once.', 'Do not build separate jars per profile.',
        ['What is the default profile?', 'default, used when no profile is active.'],
        ['What does @Profile("!prod") mean?', 'Register the bean in every profile except prod.']],
      ['What is the order of property precedence?', 'Command line beats system properties beats environment variables beats external files beats packaged files.', 'Profile-specific files override base files at the same location, and external files override packaged ones. Environment variables and command-line arguments override files. Tests can override all with @TestPropertySource or @DynamicPropertySource.', 'Do not say application.yml always wins.',
        ['How do you see where a value came from?', 'The /actuator/env endpoint lists each property source.'],
        ['What is relaxed binding?', 'Matching APP_POOL_SIZE, app.pool-size and app.poolSize to one property.']],
      ['@Value or @ConfigurationProperties?', '@ConfigurationProperties for groups of settings; @Value for a rare single value.', 'Typed properties classes give one place for related settings, IDE metadata and validation with @Validated. Records make them immutable. @Value strings are scattered and harder to refactor.', 'Do not sprinkle dozens of @Value annotations across services.',
        ['How do you validate properties?', 'Add @Validated and constraints like @NotNull or @Min.'],
        ['Do records work for properties?', 'Yes, with constructor binding by default.']],
      ['How do you manage secrets in Spring Boot?', 'Keep them out of Git; inject via environment, mounted files or a secret manager.', 'In Kubernetes I mount Secrets and read them with spring.config.import=configtree:. For rotation and audit, Vault or a cloud secret manager is better. Actuator masks sensitive keys but must stay private.', 'Do not commit encrypted secrets without a clear key management story.',
        ['What does configtree: do?', 'Turns each mounted file into a property named after the file.'],
        ['How do you rotate a DB password safely?', 'Support two valid passwords during rotation and restart or refresh pools.']],
      ['What are profile groups?', 'A name that activates several profiles together.', 'spring.profiles.group.prod=prod-db,prod-metrics activates both when prod is active. It keeps environment setup small and consistent. Groups are defined in configuration.', 'Do not create a profile per tiny setting.',
        ['Where can groups be defined?', 'In application.yml or properties.'],
        ['Can a profile-specific file activate profiles?', 'No, spring.profiles.active is not allowed in profile-specific documents.']],
      ['What does spring.config.import do?', 'Pulls extra configuration sources into the environment.', 'It can import files, directories with configtree:, or a config server. optional: prevents startup failure if the source is missing. Imported sources override the file that imports them.', 'Do not forget optional: for sources missing in some environments.',
        ['What happens without optional: when the file is missing?', 'Startup fails with ConfigDataLocationNotFoundException.'],
        ['How does Spring Cloud Config fit?', 'Import configserver: to fetch properties at startup.']],
      ['Why is dev/prod parity important?', 'Differences between environments hide bugs that appear only in production.', 'An H2 test database accepts queries PostgreSQL rejects, and a fake broker skips real ordering issues. I keep the same artifact, similar backing services through Testcontainers, and only configuration differences. That makes tests meaningful.', 'Do not test against H2 and assume PostgreSQL behaves the same.',
        ['Which twelve-factor rule covers configuration?', 'Store config in the environment.'],
        ['How do you get parity for brokers?', 'Run Kafka or RabbitMQ in Testcontainers during integration tests.']],
      ['Scenario: a pod accepted bookings into an in-memory database because no profile was set. How do you prevent it?', 'Make production configuration explicit and fail fast when required properties are missing.', 'I would remove H2 from the runtime classpath, require the datasource URL through validated properties, and make the deployment set the profile. A startup check can refuse to run with the default profile in production. Readiness checks against the real DB catch the rest.', 'Do not rely on people remembering to set an environment variable.',
        ['How do you make H2 test-only?', 'Use test scope for the dependency.'],
        ['How do you fail fast on a missing URL?', '@Validated properties with @NotBlank on the URL.']],
      ['Scenario: timeouts spiked; the YAML says 5000 ms but the app uses 50 ms. How do you find out why?', 'Check /actuator/env to see which property source supplied the value.', 'A higher-precedence source, here an environment variable, overrode the YAML. The env endpoint lists sources in order with the winning value. I would remove the stray variable and add config review for deployment manifests.', 'Do not edit the YAML again without finding the overriding source.',
        ['How do you prevent stray overrides?', 'Keep environment variables in reviewed deployment manifests and log key effective settings at startup.'],
        ['Is logging all config at startup safe?', 'Only non-secret values; secrets must be masked.']],
      ['Scenario: a database password was found committed in Git. What do you do?', 'Rotate it immediately, remove it from configuration, move to a secret store and add scanning.', 'Removing the commit is not enough, because the history and clones keep it. I would rotate the password, check access logs, move secrets to environment or a secret manager, and add secret scanning to CI. Then document the process.', 'Do not just delete the line and push.',
        ['Which tools scan for secrets?', 'GitHub secret scanning, gitleaks or trufflehog.'],
        ['Should you rewrite Git history?', 'Optionally, but rotation is the real fix.']]
    ],
    revision: [
      'Activate with SPRING_PROFILES_ACTIVE; application-{profile}.yml overrides base.',
      'Precedence: command line > system props > env vars > external files > packaged files.',
      'Relaxed binding: APP_POOL_SIZE = app.pool-size.',
      '@ConfigurationProperties + @Validated (records) over scattered @Value.',
      'Secrets via env, configtree: or a secret manager; never in Git.',
      'Same artifact everywhere; /actuator/env shows the winning source.'
    ],
    docs: [source('Spring Boot reference · Externalized configuration', sb('reference/features/external-config.html')), source('Spring Boot reference · Profiles', sb('reference/features/profiles.html'))]
  }),

  'java-actuator': makePage('java-actuator', {
    title: 'Actuator',
    why: 'Actuator is how a Spring Boot service tells the platform it is alive, ready and healthy, and how it exposes metrics. Interviewers ask which endpoints to expose, the difference between liveness and readiness, custom health indicators and securing the management port. Wrong answers here cause real outages, such as restart loops when a database blips.',
    visual: 'Actuator is the dashboard of a car. Liveness is "is the engine running?", readiness is "is it safe to take passengers right now?", and metrics are the speedometer and fuel gauge. You show the dashboard to the driver, not to everyone on the street.',
    sections: [
      section('java-actuator-endpoints', 'Endpoints and exposure',
        'spring-boot-starter-actuator adds endpoints under /actuator: health, info, metrics, prometheus (with micrometer-registry-prometheus), env, configprops, beans, conditions, loggers, threaddump, heapdump and more. By default only health is exposed over HTTP. Expose others explicitly with management.endpoints.web.exposure.include, for example health,info,prometheus.',
        'Some endpoints are sensitive: env and configprops show configuration (values masked by default), heapdump contains all memory, loggers can change log levels at runtime, and shutdown (disabled by default) stops the app. Put the management endpoints on a separate port (management.server.port) that only the cluster can reach, and protect them with Spring Security.',
        'The loggers endpoint is very useful during incidents: a POST to /actuator/loggers/com.acme.payment with {"configuredLevel":"DEBUG"} raises logging for one package without a restart, and you can reset it afterwards.'),
      section('java-actuator-health', 'Health, liveness and readiness',
        '/actuator/health aggregates HealthIndicators (db, diskSpace, redis, mail and your own) and reports the worst status, UP, DOWN or OUT_OF_SERVICE, with HTTP 503 when not UP, as the example shows. show-details controls whether component details are visible; keep them hidden from anonymous users.',
        'In Kubernetes, Boot exposes /actuator/health/liveness and /actuator/health/readiness probe groups. Liveness should answer "is this process broken beyond repair?" and must not include external dependencies: if the database is down, restarting every pod will not fix it and causes restart storms. Readiness answers "should this pod receive traffic now?" and may include critical dependencies, so the pod is removed from the load balancer until they recover.',
        'Custom indicators implement HealthIndicator and return Health.up() or Health.down().withDetail(...). Keep them fast and bounded with timeouts, cache expensive checks, and add them to the readiness group only if the service truly cannot work without that dependency.'),
      section('java-actuator-metrics', 'Metrics with Micrometer',
        'Actuator uses Micrometer, a metrics facade with registries for Prometheus, Datadog, CloudWatch and others. Boot auto-instruments HTTP server requests (http.server.requests with uri, method, status), JVM memory and GC, thread counts, HikariCP pools, caches, Tomcat and HTTP clients built from Boot\'s builders.',
        'Add business metrics with MeterRegistry: counters for bookings created, timers for payment calls, gauges for queue depth. Keep tag values bounded: a tag per userId or raw URL path explodes the number of time series. Use percentiles or histograms (management.metrics.distribution.percentiles-histogram.http.server.requests=true) for latency SLOs rather than averages.',
        'The Observation API (Micrometer 1.10+) creates both metrics and traces from one instrumentation point, and Boot 3 uses it for web, data and messaging. Combined with tracing (Micrometer Tracing with OpenTelemetry), every log line can carry a traceId, linking metrics, logs and traces during incidents.')
    ],
    steps: ['Platform calls /actuator/health/liveness: process OK?', 'Platform calls /actuator/health/readiness: ready for traffic?', 'Health aggregates indicators and returns the worst status', 'Prometheus scrapes /actuator/prometheus for Micrometer metrics', 'Engineers use loggers, threaddump and heapdump on the private management port'],
    code: javaCode['java-actuator'],
    mistakes: [
      'Including the database in the liveness probe.',
      'Exposing env, heapdump or threaddump on the public port.',
      'Using high-cardinality tags such as userId in metrics.',
      'Writing slow health checks without timeouts.',
      'Using average latency instead of percentiles for alerts.'
    ],
    failures: [
      'A liveness probe included the database; a 2-minute DB failover made Kubernetes restart every pod, turning a blip into a 20-minute outage.',
      'The heapdump endpoint was publicly reachable; an attacker downloaded a dump containing session tokens.',
      'A metric tagged with the full request URI created millions of time series and overloaded Prometheus.'
    ],
    tradeoffs: [
      ['Dependency in readiness', 'The service cannot do anything useful without it.', 'The dependency is optional or has a fallback.', 'Keep it out of probes; alert on it separately.'],
      ['Separate management port', 'Production clusters where only internal traffic should reach actuator.', 'Simple local setups.', 'Same port secured by Spring Security.'],
      ['Percentile histograms', 'Latency SLOs and alerting.', 'Very high-cardinality endpoints where histograms cost too much.', 'Client-side percentiles for a few key timers.']
    ],
    questions: [
      ['What is Spring Boot Actuator?', 'Production endpoints for health, metrics, info and diagnostics.', 'It adds endpoints under /actuator such as health, metrics, prometheus, loggers and threaddump. Only health is exposed over HTTP by default. It uses Micrometer for metrics.', 'Do not expose all endpoints with include=*.',
        ['How do you expose prometheus?', 'Add micrometer-registry-prometheus and include prometheus in exposure.'],
        ['What does /actuator/info show?', 'Build, Git and custom info you configure.']],
      ['What is the difference between liveness and readiness?', 'Liveness: should the process be restarted? Readiness: should it receive traffic now?', 'Liveness must reflect only the process itself, so a database outage does not trigger restarts. Readiness can include critical dependencies and takes the pod out of the load balancer while they are down. Boot exposes both as health groups.', 'Do not put external dependencies in liveness.',
        ['What happens when readiness fails?', 'Kubernetes removes the pod from service endpoints but does not restart it.'],
        ['What happens when liveness fails?', 'Kubernetes restarts the container.']],
      ['How do you write a custom health indicator?', 'Implement HealthIndicator and return Health.up() or Health.down() with details.', 'The bean is picked up automatically and named after the class. I keep it fast with timeouts and cache expensive checks. I add it to the readiness group only if the service cannot work without it.', 'Do not make health checks call slow downstream APIs on every probe.',
        ['How do you add an indicator to readiness?', 'Add it to the readiness group: management.endpoint.health.group.readiness.include=readinessState,myIndicator. Then the readiness probe goes DOWN when your indicator does.'],
        ['What status code does DOWN return?', '503 Service Unavailable by default. Spring Boot maps DOWN and OUT_OF_SERVICE to 503 and UP to 200.']],
      ['How do you secure Actuator?', 'Expose only what is needed, use a separate management port and protect it with Spring Security.', 'Public traffic should not reach env, heapdump, threaddump or loggers. A separate port reachable only inside the cluster plus authentication covers it. Health details should be shown only to authorised users.', 'Do not rely on obscure paths as security.',
        ['Which property moves the endpoints to another port?', 'management.server.port. It moves actuator endpoints to a separate port that you can keep inside the cluster network.'],
        ['Are env values masked?', 'Sensitive keys are masked by default, controlled by show-values.']],
      ['How do you add a business metric?', 'Inject MeterRegistry and register counters, timers or gauges.', 'For example a counter bookings.created tagged by city and a timer around payment calls. Tag values must be bounded. The metric then appears in /actuator/prometheus.', 'Do not tag metrics with user ids or raw URLs.',
        ['What is a gauge?', 'A metric that samples a current value, like queue size.'],
        ['What is @Timed?', 'An annotation that records a timer for a method, needing an aspect or observation support.']],
      ['Why use percentiles instead of averages for latency?', 'Averages hide slow tails that users feel.', 'A 100 ms average can hide 1 percent of requests at 5 seconds. p95 and p99 show the tail. Histograms let Prometheus compute percentiles across instances.', 'Do not alert on average latency.',
        ['How do you enable histograms?', 'management.metrics.distribution.percentiles-histogram.<meter>=true. It publishes histogram buckets so the monitoring system can compute p95 and p99 across instances.'],
        ['Why not average client-side percentiles across pods?', 'Percentiles cannot be averaged correctly; aggregate histograms instead.']],
      ['How can Actuator help during an incident?', 'Change log levels, take thread dumps and read metrics without restarting.', 'POST to /actuator/loggers raises a package to DEBUG temporarily. Threaddump shows stuck threads, and metrics show pool exhaustion or error rates. All from the private management port.', 'Do not leave DEBUG on after the incident.',
        ['How do you reset a log level?', 'POST the logger with configuredLevel null.'],
        ['Which metric shows DB pool pressure?', 'hikaricp.connections.pending. It counts threads waiting for a connection; a rising value means the pool is exhausted.']],
      ['Scenario: during a DB failover, Kubernetes restarted all pods and the outage got worse. Fix?', 'Remove the DB from liveness; keep it only in readiness.', 'Liveness failed because it included the db indicator, so every pod restarted together. I would use the default liveness group (process state only) and put the DB in readiness. Then pods stop receiving traffic during failover but recover instantly afterwards.', 'Do not simply raise probe timeouts.',
        ['What else smooths failover?', 'Connection pool timeouts and retries with backoff.'],
        ['How do you test probe behaviour?', 'Stop the database in a staging environment and watch pod status.']],
      ['Scenario: a security scan found /actuator/heapdump publicly reachable. What do you do?', 'Remove it from public exposure, move management to an internal port, secure it and rotate secrets.', 'A heap dump can contain tokens and passwords, so I treat it as a possible leak and rotate credentials. Then I restrict exposure to health and prometheus, move management to a private port and add authentication. A test asserts sensitive endpoints return 401 or 404 publicly.', 'Do not only rename the base path.',
        ['Which test proves it is fixed?', 'An integration test calling the public port and expecting 404 or 401.'],
        ['How do you audit actuator access?', 'Log and monitor requests to management endpoints.']],
      ['Scenario: Prometheus is overloaded after a release. What would you check in the app?', 'New metrics with high-cardinality tags.', 'Each unique tag combination is a time series, so tags like userId or raw URIs explode storage. I would find the new meters in /actuator/metrics, remove or bound the tags and use URI templates. MeterFilters can cap tag values.', 'Do not just add more Prometheus memory.',
        ['Which MeterFilter helps?', 'maximumAllowableTags to cap the number of tag values for a meter.'],
        ['Why does Boot use URI templates?', 'So /bookings/{id} is one series instead of one per id.']]
    ],
    revision: [
      'Only health exposed by default; include health,info,prometheus explicitly.',
      'Liveness: process only. Readiness: critical dependencies.',
      'Worst indicator wins; DOWN → 503.',
      'Separate management port + Spring Security; never public heapdump/env.',
      'Micrometer: counters, timers, gauges; bounded tags; percentile histograms.',
      'Loggers endpoint changes levels at runtime during incidents.'
    ],
    docs: [source('Spring Boot reference · Actuator endpoints', sb('reference/actuator/endpoints.html')), source('Spring Boot reference · Metrics', sb('reference/actuator/metrics.html')), source('Spring Boot reference · Kubernetes probes', sb('reference/actuator/endpoints.html#actuator.endpoints.kubernetes-probes'))]
  })
};
