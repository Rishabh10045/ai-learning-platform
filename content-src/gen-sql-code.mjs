// Regenerates topic-pages-*-code.js (SQL, Java, Kafka, Redis, resilience, Spring AI, LLM, new LLD cases, HLD case demos, DSA) from notes/java-examples and their real JDK 21 output.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const java = process.env.JAVA || 'java';
const sets = {
  'topic-pages-sql-code.js': ['sqlCode', { 'sql-indexes': 'SqlCompositeIndex', 'sql-isolation': 'SqlMvccSnapshot', 'sql-locking': 'SqlOptimisticLock', 'sql-pagination': 'SqlKeysetPagination', 'sql-pool': 'SqlPoolExhaustion', 'sql-nosql': 'SqlNoSqlKeys' }],
  'topic-pages-java-code.js': ['javaCode', { 'java-collections': 'JavaHashMapInternals', 'java-equals': 'JavaEqualsHashCode', 'java-transactional': 'JavaTransactionalProxy', 'java-nplus1': 'JavaNPlusOne',
    'java-oop': 'JavaOopDispatch', 'java-generics': 'JavaGenericsBounds', 'java-streams': 'JavaStreamsPipeline', 'java-records': 'JavaRecordsValue',
    'java-sealed': 'JavaSealedPayments', 'java-exceptions': 'JavaExceptionsFlow', 'java-immutability': 'JavaImmutableSnapshot',
    'java-jvm-memory': 'JavaJvmMemory', 'java-gc': 'JavaGcGenerations', 'java-classloading': 'JavaClassLoading', 'java-heapdump': 'JavaHeapDumpAnalysis',
    'java-threaddump': 'JavaThreadDumpDeadlock', 'java-di': 'JavaDiContainer', 'java-lifecycle': 'JavaBeanLifecycle', 'java-scopes': 'JavaBeanScopes',
    'java-autoconfig': 'JavaAutoConfig', 'java-aop': 'JavaAopProxy', 'java-profiles': 'JavaProfilesConfig', 'java-actuator': 'JavaActuatorHealth',
    'java-rest': 'JavaRestSemantics', 'java-validation': 'JavaValidationRules', 'java-rfc9457': 'JavaProblemDetails', 'java-security': 'JavaSecurityFilterChain',
    'java-jwt': 'JavaJwtHs256', 'java-oauth': 'JavaOauthPkce', 'java-dirty': 'JavaDirtyChecking', 'java-lazy': 'JavaLazyLoading',
    'java-unit': 'JavaUnitTesting', 'java-slice': 'JavaSliceTests', 'java-testcontainers': 'JavaTestcontainersWhy',
    'java-string-pool': 'JavaStringPool', 'java-optional': 'JavaOptionalUse', 'java-iterators': 'JavaFailFastIterators', 'java-list-impl': 'JavaListCosts',
    'java-comparators': 'JavaComparators', 'java-functional': 'JavaFunctionalLambdas', 'java-boot-startup': 'JavaBootStartup', 'java-scheduling': 'JavaSchedulingLock',
    'java-filters': 'JavaFilterInterceptorAop', 'java-webflux': 'JavaReactiveBackpressure', 'java-http-clients': 'JavaHttpClientResilience' }],
  'topic-pages-kafka-code.js': ['kafkaCode', { 'kafka-core': 'KafkaPartitionLog', 'kafka-delivery': 'KafkaIdempotentProducer', 'kafka-ordering': 'KafkaRetryDlt',
    'kafka-outbox': 'KafkaOutbox', 'kafka-spring': 'KafkaListenerErrors' }],
  'topic-pages-redis-code.js': ['redisCode', { 'redis-structures': 'RedisStructures', 'redis-cache-patterns': 'RedisCacheAside', 'redis-spring': 'RedisSpringCache',
    'redis-locks': 'RedisLockFencing', 'redis-ha': 'RedisClusterSlots' }],
  'topic-pages-resilience-code.js': ['resilienceCode', { 'res-timeouts': 'ResilTimeoutRetry', 'res-circuit': 'ResilCircuitBreaker', 'res-metrics': 'ResilMetrics',
    'res-tracing': 'ResilTraceContext', 'res-slo': 'ResilSloBurnRate' }],
  'topic-pages-sai-code.js': ['saiCode', { 'llm-spring-ai': 'SaiAdvisorChain', 'llm-rag': 'SaiRagPipeline', 'llm-embeddings': 'SaiEmbeddings',
    'llm-vectordb': 'SaiVectorIndex', 'llm-tools': 'SaiToolLoop', 'llm-structured': 'SaiStructuredOutput', 'llm-eval': 'SaiEvalHarness',
    'llm-guardrails': 'SaiGuardrails' }],
  'topic-pages-llm-code.js': ['llmCode', { 'llm-tokens': 'LlmTokenBudget', 'llm-temperature': 'LlmSampling', 'llm-prompts': 'LlmPromptTemplate',
    'llm-agents': 'LlmAgentLoop', 'llm-cost': 'LlmCostLatency', 'llm-langchain4j': 'LlmAiServiceProxy', 'llm-rag-chatbot': 'LlmRagChatbot',
    'llm-support': 'LlmSupportRouter', 'llm-basics': 'LlmNextToken', 'llm-mcp': 'LlmMcpProtocol' }],
  'topic-pages-lld-code.js': ['lldCode', { 'lld-tictactoe': 'LldTicTacToe', 'lld-atm': 'LldAtm', 'lld-food-delivery': 'LldFoodDelivery',
    'lld-cab': 'LldCabBooking', 'lld-pubsub': 'LldPubSub', 'lld-kv-ttl': 'LldKvTtl' }],
  'topic-pages-hld-cases-code.js': ['hldCasesCode', { 'hld-url-shortener': 'HldShortCodes', 'hld-rate-limiter-case': 'HldSlidingLog' }],
  'topic-pages-dsa-code.js': ['dsaCode', { 'dsa-two-pointers': 'DsaTwoPointers', 'dsa-sliding-window': 'DsaSlidingWindow', 'dsa-prefix-hash': 'DsaPrefixHash',
    'dsa-binary-search': 'DsaBinarySearch', 'dsa-monotonic-stack': 'DsaMonotonicStack', 'dsa-heap': 'DsaHeap', 'dsa-intervals': 'DsaIntervals',
    'dsa-linked-list': 'DsaLinkedList', 'dsa-trees': 'DsaTrees', 'dsa-graphs': 'DsaGraphs', 'dsa-backtracking': 'DsaBacktracking',
    'dsa-dp-1d': 'DsaDp1d', 'dsa-dp-2d': 'DsaDp2d', 'dsa-greedy': 'DsaGreedy',
    'dsa-trie': 'DsaTrie', 'dsa-union-find': 'DsaUnionFind' }]
};
const only = process.argv.slice(2);
for (const [target, [name, files]] of Object.entries(sets)) {
  if (only.length && !only.includes(target)) continue;
  const out = {};
  for (const [id, cls] of Object.entries(files)) {
    const file = 'notes/java-examples/' + cls + '.java';
    out[id] = { file, run: 'java ' + file, text: readFileSync(file, 'utf8'), expected: execFileSync(java, [file], { encoding: 'utf8' }) };
  }
  writeFileSync(target, '// Generated by content-src/gen-sql-code.mjs from notes/java-examples. Do not edit by hand.\nexport const ' + name + ' = ' + JSON.stringify(out, null, 2) + ';\n');
  console.log(target, Object.keys(out).join(' '));
}
