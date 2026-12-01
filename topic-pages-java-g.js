// Java + Spring Boot, part G (Dec 2026 gaps): core Java topics asked in every round — String pool, Optional,
// fail-fast iterators, ArrayList vs LinkedList, Comparable vs Comparator, functional interfaces and lambdas.
import { makePage, section, source } from './topic-pages-format-v2.js';
import { javaCode } from './topic-pages-java-code.js';

const api = (cls, pkg = 'java/util/') => source('Java 21 API · ' + cls, 'https://docs.oracle.com/en/java/javase/21/docs/api/java.base/' + pkg + cls + '.html');
const jls = (title, ch) => source('Java Language Specification 21 · ' + title, 'https://docs.oracle.com/javase/specs/jls/se21/html/' + ch);

export const javaPagesG = {
  'java-string-pool': makePage('java-string-pool', {
    title: 'String pool and intern()',
    why: 'String questions are the warm-up of almost every Java round: "how many objects does new String(\\"a\\") create", "why does == work sometimes", "where is the string pool". They test whether you understand object identity versus equality, immutability and JVM memory. In production the same knowledge explains memory savings from deduplication and bugs where someone compared strings with ==.',
    visual: 'Picture a shared shelf of string literals inside the heap. Every literal "BOOK-42" in your code points to the same box on that shelf. new String("BOOK-42") builds a second box elsewhere with the same letters, and intern() walks back to the shelf and hands you the shared box.',
    sections: [
      section('java-sp-pool', 'What the string pool is and where it lives',
        'The string pool (string table) is a JVM-wide table of canonical String instances. Every string literal and every compile-time constant expression in a class file is interned when it is first resolved, so two literals with the same characters refer to the same object, even across classes. This is safe only because String is immutable: nobody can change the shared instance under you.',
        'Since Java 7 the pool lives in the normal heap, not in PermGen, so interned strings are garbage collected like other objects when nothing references them. Before that, heavy interning could cause "OutOfMemoryError: PermGen space". The table itself is a fixed-size hash table whose bucket count can be tuned with -XX:StringTableSize; -XX:+PrintStringTableStatistics prints its usage at exit.'),
      section('java-sp-identity', '== versus equals, new String and compile-time constants',
        '== compares references, equals compares characters. "BOOK-42" == "BOOK-42" is true because both are the same pooled literal; new String("BOOK-42") == "BOOK-42" is false because new always creates a fresh object. The classic question "how many objects does new String(\\"abc\\") create" has the answer: one new String on the heap at run time, plus the pooled literal if it was not already in the pool when the literal was resolved.',
        'The compiler folds constant expressions: final String P = "BOOK"; P + "-42" is computed at compile time into the literal "BOOK-42", so it is pooled. Concatenation that involves a non-constant variable is done at run time and creates a new object (since Java 9 through invokedynamic and StringConcatFactory rather than StringBuilder). That is why == sometimes "works" in a quick test and fails in production: the result depends on how the string was built, which is exactly why you always use equals, or Objects.equals when nulls are possible.'),
      section('java-sp-intern', 'intern(), deduplication and memory',
        'intern() returns the canonical pooled instance for the string\u2019s characters, adding it if absent. Interning can save memory when the same values repeat millions of times, such as country codes parsed from a file, but each intern() call costs a hash table lookup and the table grows. Most applications are better served by a simple Map-based cache for a bounded set of values, or by enums for fixed sets.',
        'G1 offers String deduplication (-XX:+UseStringDeduplication): during GC it finds String objects with equal contents and makes them share one backing byte array. It does not merge the String objects themselves, so == still differs, but heap usage drops for duplicate-heavy workloads; since JDK 18 it is also supported by the Serial, Parallel and ZGC collectors. Since Java 9, compact strings store Latin-1 text in one byte per character, which halves memory for typical English and numeric strings.'),
      section('java-sp-immutability', 'Why String is immutable and final',
        'String is final and its state never changes, which makes it safe to share in the pool, safe as a HashMap key (its hashCode is cached after the first call), safe to pass across threads without synchronization, and safe for security checks: a file path or class name cannot be changed after it was validated. Every "modifying" method such as toUpperCase or replace returns a new String.',
        'For building text in loops use StringBuilder, which is mutable and not thread-safe, or String.join and streams with Collectors.joining. Repeated s = s + x in a loop creates a new String and copies all characters every iteration, which is O(n\u00b2) for n appends. For sensitive data such as passwords, char[] is preferred in APIs like JPasswordField because it can be wiped, while a String stays in memory until collected.')
    ],
    steps: ['Class loads; literals resolve to pooled instances', '"BOOK-42" literals share one object', 'new String(...) creates a separate heap object', 'Constant expressions fold at compile time and are pooled', 'Runtime concatenation creates a new object', 'intern() returns the pooled instance; compare with equals'],
    code: javaCode['java-string-pool'],
    mistakes: [
      'Comparing strings with == because it passed in a quick test with literals.',
      'Calling intern() on every value from a large, unbounded input.',
      'Building strings with + inside a large loop.',
      'Saying the pool is in PermGen in a modern JVM.',
      'Assuming String deduplication makes == return true.'
    ],
    failures: [
      'A coupon check compared request.getParameter("code") == "DIWALI10"; it worked in a unit test with literals and failed for every real request.',
      'A parser interned every unique search term from user input; the string table grew to millions of entries and young GC pauses rose until the intern() call was removed.',
      'A CSV export built a 50 MB report with s += line in a loop and took minutes until it was rewritten with StringBuilder.'
    ],
    tradeoffs: [
      ['intern() for repeated values', 'A small, bounded set of values repeated millions of times.', 'Unbounded user input or high-throughput hot paths.', 'An enum, a bounded Map cache, or G1 string deduplication.'],
      ['StringBuilder', 'Building strings in loops on one thread.', 'Simple one-line concatenation, which the compiler already optimises.', 'String.join, Collectors.joining or text blocks.'],
      ['UseStringDeduplication', 'Heaps full of duplicate strings and you cannot change the code.', 'Low-latency services sensitive to extra GC work.', 'Fix the source of duplicates, or intern a bounded set.']
    ],
    questions: [
      ['What is the String pool?', 'A JVM-wide table of canonical String instances, used for literals and interned strings.', 'Every string literal is resolved to one shared instance from the pool, so equal literals refer to the same object. This saves memory and is safe because String is immutable. Since Java 7 the pool is in the regular heap and its entries can be garbage collected.', 'Do not say the pool is in PermGen for modern Java.',
        ['Can strings in the pool be garbage collected?', 'Yes, since the pool moved to the heap, entries no longer referenced are collected.'],
        ['How do you tune the pool size?', 'With -XX:StringTableSize, which sets the number of buckets in the string table.']],
      ['Why should you compare strings with equals and not ==?', '== compares references, equals compares the characters.', 'Two strings with the same text can be different objects, such as one from new String or from runtime concatenation. == only returns true when both references point to the same object, which happens for literals by accident. equals, or Objects.equals when null is possible, checks the content.', 'Do not rely on == even if a test with literals passes.',
        ['What does "abc" == "ab" + "c" return?', 'True, because the compiler folds the constant expression into the pooled literal "abc".'],
        ['And with String c = "c"; "abc" == "ab" + c?', 'False, because c is not a compile-time constant, so the concatenation creates a new object at run time.']],
      ['How many objects does new String("abc") create?', 'One new String object, plus the pooled literal "abc" if it was not already in the pool.', 'The literal "abc" is resolved to a pooled instance, created once if no earlier code used the same literal. new then always allocates a separate String object on the heap, which may share the literal\u2019s internal byte array. So the honest answer is one or two objects, depending on whether the literal was already pooled.', 'Do not answer "always two" without the condition.',
        ['When is new String(...) useful at all?', 'Almost never; old code used it to trim a substring\u2019s large backing array, which no longer applies since substring copies.'],
        ['What does intern() return here?', 'The pooled "abc" instance, so new String("abc").intern() == "abc" is true.']],
      ['What does intern() do and when would you use it?', 'It returns the canonical pooled instance for the string\u2019s value, adding it if missing.', 'intern() lets many equal strings share one instance, which can save memory for a small set of values repeated many times. Each call is a lookup in a global hash table, so interning unbounded input grows the table and costs CPU. In practice I prefer enums or a bounded cache, and G1 string deduplication when I cannot change the code.', 'Do not use intern() as a general performance trick.',
        ['Is intern() thread-safe?', 'Yes, the JVM string table handles concurrent interning.'],
        ['What did Java 6 interning risk?', 'OutOfMemoryError in PermGen, because the pool lived there and was small.']],
      ['Why does the string pool need String to be immutable?', 'For safe sharing in the pool, safe hash keys, thread safety and security.', 'Because no one can change a String, the JVM can share literals, HashMap can cache its hashCode safely, and threads can pass strings without locks. Security checks on file names, URLs or class names cannot be bypassed by changing the value after validation. Every apparent modification returns a new String.', 'Do not say immutability is only about performance.',
        ['Is String\u2019s hashCode cached?', 'Yes, it is computed on the first call and stored in a field, which makes repeated HashMap lookups cheap.'],
        ['Why might char[] be preferred for passwords?', 'A char[] can be overwritten after use, while a String stays in memory until garbage collected.']],
      ['How does string concatenation work in modern Java?', 'Constant expressions fold at compile time; other concatenations use invokedynamic with StringConcatFactory since Java 9.', 'Before Java 9 the compiler generated StringBuilder append chains. JEP 280 replaced that with an invokedynamic call so the JVM can choose an efficient strategy at run time. Inside loops, repeated + still creates a new String every iteration, so I use StringBuilder there.', 'Do not claim + is always slow; for one-line concatenation it is fine.',
        ['What does Collectors.joining use internally?', 'A StringJoiner, which builds the result with a StringBuilder.'],
        ['What are text blocks?', 'Multi-line string literals with triple quotes, added in Java 15; they are pooled like any literal.']],
      ['What are compact strings and String deduplication?', 'Compact strings store Latin-1 text in one byte per char; deduplication shares backing arrays of equal strings during GC.', 'Since Java 9, a String holds a byte[] plus a coder flag, so ASCII-heavy data uses about half the memory. -XX:+UseStringDeduplication makes the collector find equal strings and point them at one array, while the String objects stay distinct. Both reduce heap usage without code changes.', 'Do not say deduplication makes == return true.',
        ['Which collectors support deduplication?', 'G1 originally, and since JDK 18 also Serial, Parallel and ZGC.'],
        ['How do you measure the effect?', 'Compare heap histograms or GC logs before and after; deduplication statistics appear in -Xlog:stringdedup output.']],
      ['Scenario: a coupon code check works in tests but fails for every real request. What do you look for?', 'A string compared with == instead of equals.', 'The test used literals, which are the same pooled object, so == passed. Real values come from the request and are new objects, so == is false. I replace it with "DIWALI10".equals(code), which also avoids a NullPointerException when code is null.', 'Do not fix it by calling intern() on the input.',
        ['Why put the literal first?', 'Calling equals on the literal cannot throw when the input is null.'],
        ['How would a static analysis tool help?', 'Tools such as SpotBugs or IntelliJ inspections flag reference comparison of strings.']],
      ['Scenario: a heap dump shows 2 GB of duplicate strings from parsed CSV rows. What are your options?', 'Reduce duplicates at the source, cache a bounded set of values, or enable String deduplication.', 'First I find which fields repeat, such as city or status codes, and map them to enums or a bounded canonicalising cache. If the code cannot change quickly, -XX:+UseStringDeduplication can share the backing arrays during GC. I also check whether all rows really need to stay in memory or can be streamed.', 'Do not intern every field blindly.',
        ['How do you find duplicate strings in a heap dump?', 'Eclipse MAT has a "Duplicate Strings" query that groups strings by value.'],
        ['Why might streaming be the best fix?', 'If rows are processed and discarded, the duplicates never accumulate in the heap.']],
      ['Scenario: a report builder concatenates 100,000 lines with s += line and takes minutes. Fix it.', 'Use a StringBuilder or Collectors.joining.', 'Each += copies the whole existing string into a new one, so total work grows quadratically. I build with a pre-sized StringBuilder or collect the lines with Collectors.joining("\\n"). For very large output I stream directly to a Writer instead of building one giant string.', 'Do not blame the garbage collector.',
        ['Why pre-size the StringBuilder?', 'It avoids repeated internal array growth and copying when the final size is roughly known.'],
        ['Is StringBuffer better here?', 'No, it is synchronized and slower; StringBuilder is right on a single thread.']]
    ],
    revision: [
      'Pool = canonical String instances; literals and compile-time constants are pooled.',
      'Pool is in the heap since Java 7; entries can be collected.',
      '== compares references; always use equals (literal first) or Objects.equals.',
      'new String("x") = 1 heap object (+ pooled literal if new).',
      'intern() returns the pooled instance; use only for bounded value sets.',
      'Immutability enables sharing, cached hashCode, thread safety and security.'
    ],
    docs: [api('String', 'java/lang/'), jls('String literals', 'jls-3.html#jls-3.10.5'), jls('Constant expressions', 'jls-15.html#jls-15.29'), source('OpenJDK JEP 254 · Compact Strings', 'https://openjdk.org/jeps/254'), source('OpenJDK JEP 280 · Indify String Concatenation', 'https://openjdk.org/jeps/280')]
  }),

  'java-optional': makePage('java-optional', {
    title: 'Optional',
    why: 'Optional appears in every modern Spring codebase, starting with repository.findById. Interviewers ask what it is for, the difference between orElse and orElseGet, why not to use it for fields or parameters, and how map and flatMap work. Misusing it adds allocation and noise without removing NullPointerExceptions, so the answer shows design judgement, not just API knowledge.',
    visual: 'Picture a small box that is either empty or holds exactly one value. You never open it with your hands; you pass it through machines: map transforms what is inside, filter may empty it, and orElse decides what to use if it arrives empty.',
    sections: [
      section('java-opt-purpose', 'What Optional is for',
        'Optional<T> is a container that holds either one non-null value or nothing. It was added in Java 8 as a return type for methods where "no result" is a normal outcome, such as finding a user by id, so the caller is forced by the type to handle absence. It is not meant to replace every null in the codebase.',
        'The javadoc says Optional is primarily intended as a method return type where there is a clear need to represent "no result", and that a method returning Optional must never return null. Do not use it for fields, method parameters or collection elements. Optional is not Serializable, which makes it a poor field type for entities and DTOs, and an Optional parameter forces callers to wrap values for no benefit; overloads or a nullable parameter documented as such are clearer. For "no elements", return an empty collection, not Optional<List<T>>.'),
      section('java-opt-api', 'The API: create, transform, consume',
        'Create with Optional.of(value), which throws NullPointerException for null, Optional.ofNullable(value) for values that may be null, and Optional.empty(). Transform with map (apply a function to the value), flatMap (when the function itself returns an Optional, to avoid Optional<Optional<T>>), and filter (keep the value only if a predicate holds). Each returns an Optional, so chains read top to bottom without null checks.',
        'Consume with orElse(default), orElseGet(supplier), orElseThrow() (Java 10) or orElseThrow(exceptionSupplier), ifPresent(consumer) and ifPresentOrElse (Java 9), or(supplier) to provide an alternative Optional (Java 9), and stream() (Java 9) to turn it into a zero- or one-element stream. isEmpty() was added in Java 11. Calling get() without a check is the same bug as dereferencing null; orElseThrow() is the explicit, readable replacement.'),
      section('java-opt-orelse', 'orElse versus orElseGet and other traps',
        'orElse(x) evaluates x before the call, always, even when the Optional has a value. If x is a method call that hits the database or builds an expensive object, it runs every time. orElseGet(() -> x()) runs the supplier only when the Optional is empty. The Java model on this page counts how many defaults were built to show the difference.',
        'Other traps: wrapping a value just to call a method on it (Optional.ofNullable(x).ifPresent(...)) where a plain if is clearer; using isPresent() then get() which is just a verbose null check; returning null from an Optional-returning method; and Optional<Integer> in hot paths where OptionalInt, OptionalLong or OptionalDouble avoid boxing. In streams, findFirst, max and reduce return Optional, and flatMap(Optional::stream) is the idiomatic way to drop empty results.'),
      section('java-opt-spring', 'Optional in Spring and JPA',
        'Spring Data repositories return Optional<T> from findById and from custom derived queries declared that way. A typical service method is repository.findById(id).orElseThrow(() -> new BookingNotFoundException(id)), and a @RestControllerAdvice maps that exception to a 404 problem response. That keeps not-found handling in one place.',
        'Spring MVC also accepts Optional for some controller arguments, such as an optional request parameter, and Jackson serialises Optional as its value or null when the jdk8 datatype module is registered, which Spring Boot does by default. Still, keep Optional out of JPA entity fields; map nullable columns as normal fields and expose an Optional-returning getter only if it clarifies the domain.')
    ],
    steps: ['Method returns Optional when "no result" is normal', 'Caller chains map / flatMap / filter', 'No null checks in the chain', 'Absent value: orElseGet or orElseThrow decides', 'Present value: default supplier never runs', 'Service maps "not found" to a 404 in one place'],
    code: javaCode['java-optional'],
    mistakes: [
      'Calling get() without checking, which is just a hidden NullPointerException.',
      'Using orElse with an expensive method call instead of orElseGet.',
      'Optional fields in entities or DTOs, and Optional method parameters.',
      'Returning null from a method declared to return Optional.',
      'Optional<List<T>> instead of an empty list.'
    ],
    failures: [
      'A pricing service used orElse(loadDefaultPlanFromDb()) on a hot path; the database got an extra query per request even when the user had a plan, doubling load.',
      'A DTO with an Optional field failed to serialise in a message queue integration because Optional is not Serializable.',
      'A repository wrapper returned null instead of Optional.empty() for one branch; callers using map() got a NullPointerException in production.'
    ],
    tradeoffs: [
      ['Optional return type', 'A lookup where no result is a normal outcome.', 'Collections (return empty) or performance-critical primitive paths.', 'Empty collection, OptionalInt, or a documented nullable return.'],
      ['orElseThrow with a domain exception', '"Must exist" lookups in services.', 'Absence is expected and should be handled quietly.', 'orElse / orElseGet with a sensible default.'],
      ['Nullable parameter with clear docs', 'A parameter that may be absent.', 'Most cases; overloads are often clearer.', 'Method overloads or a parameter object with defaults.']
    ],
    questions: [
      ['What is Optional and why was it added?', 'A container holding one non-null value or nothing, added in Java 8 as a return type for "may be absent".', 'It makes absence explicit in the method signature, so callers must handle it instead of forgetting a null check. The intended use is a return type such as findById, where no result is a normal case. It is not a general replacement for null everywhere.', 'Do not say Optional eliminates NullPointerException completely.',
        ['What does Optional.of(null) do?', 'It throws NullPointerException immediately; use ofNullable for values that may be null.'],
        ['How do you check for an empty Optional?', 'Use isEmpty() (Java 11) or isPresent(); never compare Optionals with ==.']],
      ['What is the difference between orElse and orElseGet?', 'orElse always evaluates its argument; orElseGet calls the supplier only when empty.', 'orElse(loadDefault()) runs loadDefault() before the call even when a value is present. orElseGet(this::loadDefault) defers it, so expensive defaults run only when needed. For a constant like "unknown" orElse is fine.', 'Do not use orElse with database calls or object construction.',
        ['When is orElse correct?', 'When the default is a constant or already computed, so evaluating it is free.'],
        ['What does orElseThrow() without arguments do?', 'It returns the value or throws NoSuchElementException, the readable replacement for get().']],
      ['What is the difference between map and flatMap on Optional?', 'map wraps the function result in an Optional; flatMap expects the function to return an Optional and does not wrap again.', 'If user.addressOpt() returns Optional<Address>, map would give Optional<Optional<Address>>, so I use flatMap. For a plain getter such as Address::city, map is correct. If the mapping function returns null, map yields an empty Optional.', 'Do not nest Optionals and then unwrap twice.',
        ['What does filter do?', 'It keeps the value if the predicate is true, otherwise returns an empty Optional.'],
        ['How do you provide an alternative Optional?', 'Use or(() -> otherLookup()), added in Java 9.']],
      ['Where should you not use Optional?', 'Fields, method parameters, collection elements and serialised DTOs.', 'Optional is not Serializable and adds an object per field, which hurts entities and DTOs. As a parameter it forces callers to wrap values, so overloads or a documented nullable parameter are clearer. For collections, an empty list already means no elements.', 'Do not create Optional<List<T>>.',
        ['Why is Optional not Serializable?', 'It was designed only as a return type, and the designers chose not to commit to a serialised form.'],
        ['What about Optional in a Map value?', 'Avoid it; absence is already expressed by the key being missing.']],
      ['Why is isPresent() followed by get() considered a smell?', 'It is a verbose null check that loses the benefit of chaining.', 'if (opt.isPresent()) { use(opt.get()); } is the same as checking for null. ifPresent, map, orElseGet or orElseThrow express the intent directly and avoid a second access. Calling get() without the check is just a NullPointerException with a different name.', 'Do not mechanically replace every null check with isPresent/get.',
        ['What replaces if-present-else?', 'ifPresentOrElse(consumer, runnable), added in Java 9.'],
        ['Is get() deprecated?', 'No, but orElseThrow() was added in Java 10 as the preferred, self-describing alternative.']],
      ['How do Optional and streams work together?', 'Terminal operations like findFirst return Optional, and Optional.stream() turns it into a 0- or 1-element stream.', 'findFirst, findAny, min, max and reduce return Optional because the stream may be empty. To flatten a stream of Optionals I use flatMap(Optional::stream), which drops empty ones. This keeps pipelines free of null checks.', 'Do not call get() on findFirst without handling empty streams.',
        ['Why use OptionalInt?', 'To avoid boxing in primitive streams, such as IntStream.max().'],
        ['What does Collectors.maxBy return?', 'An Optional of the maximum element, empty when the stream is empty.']],
      ['How do you use Optional with Spring Data JPA?', 'findById returns Optional; services call orElseThrow with a domain exception mapped to 404.', 'repository.findById(id).orElseThrow(() -> new BookingNotFoundException(id)) keeps not-found handling explicit. A @RestControllerAdvice maps the exception to a 404 problem response in one place. Entities keep normal nullable fields; only query methods return Optional.', 'Do not put Optional fields in entities.',
        ['Can a derived query return Optional?', 'Yes, declare Optional<User> findByEmail(String email) and Spring Data wraps the single result.'],
        ['What happens if a derived Optional query finds two rows?', 'Spring throws IncorrectResultSizeDataAccessException, because a single result was expected.']],
      ['Scenario: CPU and database load doubled after adding a default plan lookup. The code uses Optional. What do you check?', 'An orElse argument that calls the database on every request.', 'orElse(loadDefaultPlan()) evaluates loadDefaultPlan even when the user has a plan. Switching to orElseGet(this::loadDefaultPlan) runs it only when needed. I would also cache the default plan, since it rarely changes.', 'Do not remove Optional to "fix performance".',
        ['How would you catch this in review?', 'Look for method calls inside orElse(...) and ask whether they are cheap and side-effect free.'],
        ['Is there a static analysis rule for it?', 'Yes, IDE inspections and tools like SonarQube flag expensive or side-effecting orElse arguments.']],
      ['Scenario: a teammate adds Optional<String> middleName to a JPA entity and a Kafka DTO. Review it.', 'Keep a nullable field and, if useful, an Optional-returning getter.', 'Optional fields are not Serializable and are not meant for JPA mapping, and they add an allocation per field. I would store middleName as a nullable String column and expose Optional<String> getMiddleName() returning Optional.ofNullable(middleName) if callers benefit. The DTO keeps a nullable String with documented semantics.', 'Do not block the change without suggesting an alternative.',
        ['How does Jackson handle Optional?', 'With the jdk8 module, which Spring Boot registers, it writes the value or null.'],
        ['What about records?', 'A record component can be Optional, but the same advice applies: prefer nullable components for data carriers.']],
      ['Scenario: production shows NoSuchElementException from Optional.get() in a payment flow. How do you fix it properly?', 'Find why the value is absent and handle absence explicitly with orElseThrow and a clear domain error, or a fallback.', 'get() was called on an empty Optional, so the code assumed the lookup always succeeds. I decide what absence means for the business, such as a missing payment method, and use orElseThrow(() -> new PaymentMethodMissingException(id)) mapped to a clear API error. I add a test for the empty case and check the data that caused it.', 'Do not wrap get() in a try-catch.',
        ['How do you prevent get() from coming back?', 'Enable an inspection that flags Optional.get() without isPresent, and prefer orElseThrow() in style guides.'],
        ['What if absence is normal?', 'Use a default with orElseGet or branch with ifPresentOrElse.']]
    ],
    revision: [
      'Optional = return type for "may be absent"; never return null from it.',
      'Not for fields, parameters, collections or serialised DTOs.',
      'map transforms; flatMap when the function returns Optional; filter may empty it.',
      'orElse always evaluates; orElseGet only when empty.',
      'Prefer orElseThrow() over get(); ifPresentOrElse, or, stream since Java 9.',
      'Spring Data: findById(id).orElseThrow(() -> new NotFound(id)) → 404 in advice.'
    ],
    docs: [api('Optional'), api('OptionalInt'), source('Spring Data JPA · Repository query return types', 'https://docs.spring.io/spring-data/jpa/reference/repositories/query-return-types-reference.html')]
  }),

  'java-iterators': makePage('java-iterators', {
    title: 'Fail-fast and fail-safe iterators, ConcurrentModificationException',
    why: '"Why do I get ConcurrentModificationException when I remove inside a for-each loop?" is one of the most asked collection questions, and it often leads into how HashMap and ArrayList detect changes, what CopyOnWriteArrayList and ConcurrentHashMap do differently, and why the exception is not a thread-safety guarantee. Getting it right shows you understand modCount and iterator contracts.',
    visual: 'Picture a guard holding a counter card. When the iterator starts, it copies the list\u2019s change counter. On every next() it compares its copy with the list\u2019s live counter; if someone added or removed an element behind its back, the numbers differ and the guard throws.',
    sections: [
      section('java-it-modcount', 'How fail-fast iterators detect changes',
        'ArrayList, HashMap, HashSet, LinkedList and most java.util collections keep a field called modCount that increases on every structural modification: add, remove, clear, or anything that changes the size or rehashes. When you create an iterator it stores expectedModCount = modCount. Every next() and remove() checks that the two still match and throws ConcurrentModificationException if they do not.',
        'The name is misleading: no second thread is needed. The usual cause is one thread modifying the collection inside its own loop, for example for (String s : list) if (cond) list.remove(s). The for-each loop is compiled into an iterator, the remove bumps modCount, and the next call to next() throws. The ArrayList javadoc says fail-fast behaviour is not guaranteed and is done on a best-effort basis, so it should be used only to detect bugs, never relied on for correctness.'),
      section('java-it-correct', 'Removing safely while iterating',
        'Use the iterator\u2019s own remove(): Iterator<String> it = list.iterator(); while (it.hasNext()) if (cond(it.next())) it.remove(). The iterator updates expectedModCount itself, so the check passes. Since Java 8, Collection.removeIf(predicate) does the same thing in one line and for ArrayList it is faster, because it shifts surviving elements once instead of once per removal.',
        'For maps use map.entrySet().removeIf(...), map.values().removeIf(...) or an explicit entry iterator. ListIterator also supports set and add during iteration. Collecting the keys to remove into a separate list and removing them after the loop also works, and is clearer when the decision needs the whole collection. Do not iterate by index and remove forward, because the following element shifts into the removed index and gets skipped.'),
      section('java-it-edge', 'The second-to-last element quirk',
        'Fail-fast checks happen in next(), not in hasNext(). ArrayList\u2019s hasNext() simply checks cursor != size. If you remove the second-to-last element inside a for-each loop, the size drops by one, the cursor now equals the new size, hasNext() returns false and the loop ends without throwing, and the last element is silently never visited. The Java model on this page prints exactly this case.',
        'This is why "my code did not throw, so it is fine" is a dangerous conclusion. The bug depends on which element you remove. Tests with small lists may pass while production data with a different order throws or skips elements. The only safe rule is: never structurally modify a collection while iterating it, except through the iterator itself.'),
      section('java-it-failsafe', 'Fail-safe (weakly consistent) iterators',
        'Concurrent collections never throw ConcurrentModificationException. CopyOnWriteArrayList iterators work on an immutable snapshot of the array taken when the iterator was created: changes made during the loop are not seen, and iterator.remove() is unsupported. Every write copies the whole array, so it suits small, read-mostly lists such as listener registries.',
        'ConcurrentHashMap, ConcurrentLinkedQueue and ConcurrentSkipListMap have weakly consistent iterators: they may or may not reflect changes made after the iterator was created, never throw, and never return the same element twice. They are safe to use while other threads modify the collection. "Fail-safe" is an informal name; the javadoc term is weakly consistent. Collections.synchronizedList still has a fail-fast iterator, so you must hold the list\u2019s lock while iterating.')
    ],
    steps: ['Iterator copies modCount into expectedModCount', 'Loop body calls list.remove(x)', 'modCount increases', 'next() compares counts and throws CME', 'Fix: iterator.remove() or removeIf', 'Concurrent: snapshot or weakly consistent iterator'],
    code: javaCode['java-iterators'],
    mistakes: [
      'Calling list.remove inside a for-each loop.',
      'Thinking ConcurrentModificationException needs two threads.',
      'Relying on the exception to detect real concurrent modification.',
      'Iterating a synchronizedList without holding its lock.',
      'Using CopyOnWriteArrayList for a large, write-heavy list.'
    ],
    failures: [
      'A cart cleanup removed expired items inside a for-each loop; it threw ConcurrentModificationException only for carts where the expired item was not second-to-last, so the bug looked random.',
      'An event bus kept listeners in an ArrayList; a listener unsubscribed itself while events were being dispatched and the dispatch loop crashed.',
      'A cache switched to CopyOnWriteArrayList to "fix" CME on a list of 200,000 entries updated every second; CPU and garbage spiked because every write copied the whole array.'
    ],
    tradeoffs: [
      ['removeIf / iterator.remove', 'Single-threaded removal during traversal.', 'Other threads also modify the collection.', 'A concurrent collection or external locking.'],
      ['CopyOnWriteArrayList', 'Small, read-mostly lists such as listeners.', 'Large lists or frequent writes.', 'ConcurrentLinkedQueue, or a lock with an ArrayList.'],
      ['ConcurrentHashMap iteration', 'Maps shared between threads that iterate while others write.', 'You need an exact point-in-time snapshot.', 'Copy under a lock, or use an immutable map swapped atomically.']
    ],
    questions: [
      ['What is ConcurrentModificationException?', 'An exception thrown by a fail-fast iterator when the collection was structurally modified outside the iterator.', 'Collections like ArrayList and HashMap count structural changes in modCount. An iterator remembers the value when it starts and checks it on next(); a mismatch throws the exception. It usually comes from removing inside your own loop, not from another thread.', 'Do not say it only happens with multiple threads.',
        ['Is the check guaranteed?', 'No, the javadoc calls it best effort; it exists to find bugs, not to provide thread safety.'],
        ['Does set() on an ArrayList increase modCount?', 'No, replacing an element is not a structural change, so it does not trigger the exception.']],
      ['How do you remove elements from a list while iterating?', 'Use iterator.remove() or Collection.removeIf.', 'The iterator\u2019s remove updates its expected count, so the next check passes. removeIf(predicate) is shorter and for ArrayList it compacts the array in one pass. For maps I use entrySet().removeIf or an entry iterator.', 'Do not remove by index while looping forward.',
        ['Why is removing by index in a forward loop wrong?', 'After a removal the next element shifts into the same index, so it is skipped.'],
        ['Can you add while iterating?', 'Only through ListIterator.add; adding through the list itself throws on the next call to next().']],
      ['What is the difference between fail-fast and fail-safe iterators?', 'Fail-fast throws when the collection changes underneath; fail-safe, more precisely weakly consistent, iterators never throw.', 'java.util collections like ArrayList and HashMap have fail-fast iterators. CopyOnWriteArrayList iterates a snapshot, and ConcurrentHashMap has weakly consistent iterators that may or may not show concurrent changes. Concurrent iterators trade exactness for safety under concurrent modification.', 'Do not call ConcurrentHashMap\u2019s iterator a snapshot.',
        ['Does a CopyOnWriteArrayList iterator support remove()?', 'No, it throws UnsupportedOperationException because it iterates an immutable snapshot.'],
        ['Can a weakly consistent iterator return an element twice?', 'No, the javadoc guarantees each element is returned at most once.']],
      ['Why does removing the second-to-last element in a for-each loop not throw?', 'hasNext() only compares the cursor with the size, so the loop ends before next() can check modCount.', 'After the removal the size drops by one and equals the cursor, so hasNext() returns false. The loop exits quietly and the last element is never visited. It is a silent bug that shows the check lives in next(), not hasNext().', 'Do not conclude the code is correct because it did not throw.',
        ['Which element is skipped?', 'The original last element, which shifted into the removed slot after the cursor had passed it.'],
        ['How would you catch this in tests?', 'Test removals of the first, middle, second-to-last and last elements, or ban structural changes in loops in review.']],
      ['How does HashMap detect modification during iteration of keySet()?', 'Its key, value and entry iterators all check the map\u2019s modCount.', 'keySet, values and entrySet are views backed by the map, and their iterators share the HashIterator base that compares expectedModCount on every step. A put of a new key or a remove changes modCount, while replacing the value of an existing key does not. The views support remove through the iterator and removeIf.', 'Do not copy the key set into a new list just to delete safely when removeIf exists.',
        ['Does map.put on an existing key throw during iteration?', 'No, replacing a value is not a structural change.'],
        ['What about calling computeIfAbsent with a new key inside map.forEach?', 'Adding a key is a structural change, and HashMap.forEach checks modCount and throws ConcurrentModificationException.']],
      ['How do you iterate a Collections.synchronizedList safely?', 'Hold the list\u2019s monitor for the whole iteration.', 'The wrapper synchronizes each method call, but iteration is many calls, so another thread can modify the list between them and the fail-fast iterator throws. The javadoc requires synchronized (list) { for (...) } around the loop. For read-heavy sharing, a concurrent collection is usually a better choice.', 'Do not assume a synchronized wrapper makes iteration safe.',
        ['What is the cost of locking during iteration?', 'Writers are blocked for the whole loop, which hurts if the loop is long or does I/O.'],
        ['What alternative avoids the lock?', 'Copy the list under the lock and iterate the copy, or use CopyOnWriteArrayList for small read-mostly lists.']],
      ['When would you choose CopyOnWriteArrayList?', 'For small, read-mostly lists iterated far more often than they change, such as listener lists.', 'Every write copies the entire array, so reads and iteration need no locks and never throw. That makes it ideal for observer lists where events are dispatched constantly and subscriptions change rarely. For large or write-heavy lists the copying destroys performance and creates garbage.', 'Do not use it as a general thread-safe ArrayList.',
        ['Do readers see a write immediately?', 'New iterators and gets see it after the write completes; existing iterators keep their old snapshot.'],
        ['What is the set equivalent?', 'CopyOnWriteArraySet, built on top of CopyOnWriteArrayList.']],
      ['Scenario: a cart cleanup job throws ConcurrentModificationException for some carts but not others. Explain and fix.', 'It removes inside a for-each loop; the exception depends on which item is removed.', 'Removing the second-to-last item ends the loop silently, while other positions throw on the next call to next(). That makes the bug look random. I replace the loop with cart.items().removeIf(Item::isExpired) and add tests for every position.', 'Do not catch and ignore the exception.',
        ['Why did the unit test pass?', 'Its expired item was probably second-to-last, which skips the check.'],
        ['What else was wrong in the silent case?', 'The last item was never checked, so an expired last item stayed in the cart.']],
      ['Scenario: an event bus crashes when a listener unsubscribes itself during dispatch. How do you fix it?', 'Store listeners in a CopyOnWriteArrayList, or dispatch over a copy.', 'The dispatch loop iterates an ArrayList while the listener\u2019s unsubscribe calls remove, which is a structural change. A CopyOnWriteArrayList iterates a snapshot, so the current dispatch finishes and the listener is gone for the next event. Listener lists are small and read-mostly, which suits copy-on-write.', 'Do not add synchronized around dispatch, because the same thread re-enters and still modifies the list.',
        ['Would ConcurrentLinkedQueue work too?', 'Yes, its iterator is weakly consistent, but CopyOnWriteArrayList keeps a clear snapshot per dispatch.'],
        ['What if a listener subscribes another listener during dispatch?', 'With copy-on-write, the new listener receives events starting from the next dispatch.']],
      ['Scenario: a background thread updates a HashMap while request threads iterate it, and you see random CME and wrong values. What do you do?', 'Replace it with ConcurrentHashMap, or publish immutable copies.', 'HashMap is not thread-safe at all; CME is the visible symptom, but lost updates and corrupt reads also happen. ConcurrentHashMap gives safe concurrent reads, writes and weakly consistent iteration. If readers need a consistent snapshot, the writer builds a new immutable map and swaps an AtomicReference or volatile field.', 'Do not treat CME as the only problem.',
        ['When is the immutable swap better?', 'When updates are rare and readers must see one consistent version of the whole map.'],
        ['Does ConcurrentHashMap size() give an exact count?', 'It is an estimate while concurrent updates happen; mappingCount() is preferred for large maps.']]
    ],
    revision: [
      'modCount++ on structural changes; iterator checks it in next() → CME.',
      'CME usually comes from removing inside your own for-each loop.',
      'Fix with iterator.remove() or removeIf; maps: entrySet().removeIf.',
      'Removing the 2nd-to-last element ends the loop silently (hasNext is cursor != size).',
      'CopyOnWriteArrayList = snapshot; ConcurrentHashMap = weakly consistent; neither throws.',
      'synchronizedList: hold its lock while iterating.'
    ],
    docs: [api('ConcurrentModificationException'), api('ArrayList'), api('Collection'), api('CopyOnWriteArrayList', 'java/util/concurrent/'), source('Java 21 API · java.util.concurrent package (weakly consistent iterators)', 'https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/package-summary.html')]
  }),

  'java-list-impl': makePage('java-list-impl', {
    title: 'ArrayList vs LinkedList (and ArrayDeque)',
    why: 'Interviewers ask "ArrayList or LinkedList?" to see if you reason from data structure internals and real hardware instead of textbook Big-O. The textbook answer, "LinkedList is faster for inserts", is wrong in most real code. A good answer covers growth, memory per element, cache locality, and why ArrayDeque is usually the right queue.',
    visual: 'Picture an ArrayList as a row of numbered lockers in one corridor: jump straight to locker 5,000, but inserting at the front means every item shifts one locker. A LinkedList is a treasure hunt of notes scattered around the building, each pointing to the next and previous: inserting is relinking two notes, but finding note 5,000 means walking the trail.',
    sections: [
      section('java-li-arraylist', 'How ArrayList works',
        'ArrayList stores references in an Object[] array. get(i) and set(i) are O(1): one bounds check and an array read. add(e) at the end is amortised O(1): when the array is full it grows to about 1.5 times its size and copies all elements once. The model on this page appends 100,000 elements and counts 23 grows and about 2.1 copies per add, which is the amortised constant in action.',
        'Inserting or removing at index i shifts all elements after i with System.arraycopy, so it is O(n - i). Inserting at the front is the worst case. If you know the final size, new ArrayList<>(expected) or ensureCapacity avoids all growth copies. trimToSize releases unused capacity after a bulk load. ArrayList allows nulls, is not thread-safe, and its iterators are fail-fast.'),
      section('java-li-linkedlist', 'How LinkedList works',
        'LinkedList is a doubly linked list of Node objects, each holding item, next and prev references. Adding or removing at either end is O(1). Inserting at a position you already hold through a ListIterator is O(1), but reaching index i is O(n): get(i) walks from whichever end is closer, so it is up to n/2 hops. Looping with get(i) over a LinkedList is therefore O(n\u00b2), as the model\u2019s node-hop counter shows.',
        'Each element costs a separate Node object: with compressed references that is roughly 24 bytes for the node versus 4 bytes for an ArrayList slot, before counting the element itself. Nodes are scattered in the heap, so traversal misses the CPU cache far more than scanning a contiguous array. LinkedList also implements Deque, which is the main reason it still appears in code.'),
      section('java-li-reality', 'Why ArrayList wins in practice',
        'Big-O hides constant factors. Shifting elements with System.arraycopy moves contiguous memory very fast, while LinkedList must first walk to the position, touching scattered nodes. For most list sizes, inserting in the middle of an ArrayList is faster than in a LinkedList, because the walk dominates. Iteration over an ArrayList is also much faster due to cache locality and prefetching.',
        'The practical rule: default to ArrayList; for a queue or stack use ArrayDeque; for frequent inserts and removals in the middle at a known iterator position, measure before choosing LinkedList. For thread-safe queues use ConcurrentLinkedQueue or a BlockingQueue implementation, not a synchronized LinkedList.'),
      section('java-li-deque', 'ArrayDeque, remove overloads and List.of',
        'ArrayDeque is a resizable circular array that supports O(1) add and remove at both ends without node allocation. Its javadoc says it is likely to be faster than Stack when used as a stack, and faster than LinkedList when used as a queue. It does not allow null elements, which removes ambiguity with poll() returning null for empty. Use push/pop for stack behaviour and offer/poll for queue behaviour.',
        'A classic trap is List<Integer>.remove(1): it calls remove(int index), not remove(Object), so it removes the element at index 1. To remove the value 1, write list.remove(Integer.valueOf(1)). Java 9\u2019s List.of(...) returns an unmodifiable list that rejects nulls and throws UnsupportedOperationException on add or remove. Java 21 adds SequencedCollection with getFirst, getLast, addFirst, addLast and reversed, implemented by both ArrayList and LinkedList and Deque.')
    ],
    steps: ['ArrayList: contiguous Object[]; O(1) index access', 'Append is amortised O(1); grows ~1.5x and copies', 'Insert at index shifts the tail with arraycopy', 'LinkedList: nodes with prev/next; O(1) at ends', 'get(i) walks up to n/2 nodes; poor cache locality', 'Default ArrayList; use ArrayDeque for queues and stacks'],
    code: javaCode['java-list-impl'],
    mistakes: [
      'Choosing LinkedList "because inserts are O(1)" without a held iterator position.',
      'Looping with get(i) over a LinkedList.',
      'Not pre-sizing an ArrayList when the final size is known.',
      'Using Stack or LinkedList as a queue instead of ArrayDeque.',
      'Calling remove(1) on a List<Integer> to remove the value 1.'
    ],
    failures: [
      'A report generator looped with get(i) over a LinkedList of 200,000 rows; the job went from seconds to over an hour because each get walked half the list.',
      'A batch job collected 5 million ids into a LinkedList; heap usage was several times that of an ArrayList and young GC pauses grew until it was switched.',
      'A retry list called retries.remove(attemptNo) on a List<Integer> and removed by index, deleting the wrong retry and causing an IndexOutOfBoundsException on the last attempt.'
    ],
    tradeoffs: [
      ['ArrayList', 'Almost all list use: index access, iteration, appends.', 'Frequent inserts at the front of very large lists.', 'ArrayDeque for both ends, or a different data structure.'],
      ['LinkedList', 'Many inserts/removals via a ListIterator at known positions, measured to help.', 'Index access, memory-sensitive or iteration-heavy code.', 'ArrayList, or ArrayDeque for queues.'],
      ['ArrayDeque', 'Single-threaded queues and stacks.', 'You need null elements or index access, or multiple threads.', 'ArrayList, or ConcurrentLinkedDeque / LinkedBlockingDeque.']
    ],
    questions: [
      ['What is the difference between ArrayList and LinkedList?', 'ArrayList is backed by a resizable array; LinkedList is a doubly linked list of nodes.', 'ArrayList gives O(1) index access and amortised O(1) appends, but inserting in the middle shifts elements. LinkedList gives O(1) add and remove at the ends, but reaching index i is O(n). LinkedList also uses much more memory per element and iterates slower.', 'Do not say LinkedList is faster for inserts without qualifying the position.',
        ['Which implements Deque?', 'LinkedList does; ArrayList does not, although both implement SequencedCollection in Java 21.'],
        ['Do both allow null?', 'Yes, both allow null elements, unlike ArrayDeque and List.of.']],
      ['How does ArrayList grow?', 'When full it allocates a new array about 1.5 times larger and copies the elements.', 'Growth happens on add when size equals capacity, and the copy is O(n) but rare enough that appends are amortised O(1). The default empty list allocates 10 slots on the first add. Pre-sizing with new ArrayList<>(n) avoids repeated copies.', 'Do not say ArrayList doubles like some other languages\u2019 vectors.',
        ['What does trimToSize do?', 'It shrinks the backing array to the current size to release unused capacity.'],
        ['Is the 1.5x factor in the specification?', 'No, the javadoc only says growth policy details are not specified beyond amortised constant time; 1.5x is the OpenJDK implementation.']],
      ['What is the time complexity of get(i) on a LinkedList?', 'O(n), it walks from the nearer end, so up to n/2 steps.', 'LinkedList checks whether i is in the first or second half and walks from head or tail. Looping with get(i) for every index is therefore O(n\u00b2). Iterate with an iterator or for-each instead.', 'Do not call it O(1) because LinkedList implements List.',
        ['Does LinkedList implement RandomAccess?', 'No; ArrayList does, which tells generic algorithms that index access is fast.'],
        ['How do algorithms use RandomAccess?', 'Collections methods like binarySearch choose an index-based or iterator-based loop depending on it.']],
      ['Why is ArrayList usually faster even for middle inserts?', 'The LinkedList must first walk to the position, and array shifting with arraycopy is very fast on contiguous memory.', 'Finding the insertion point in a LinkedList touches scattered nodes and misses the cache. ArrayList shifting moves a contiguous block, which hardware handles efficiently. In practice the walk often costs more than the shift.', 'Do not argue only with Big-O.',
        ['When could LinkedList win?', 'When you already hold a ListIterator at the position and do many inserts or removals there.'],
        ['How would you prove it?', 'Write a JMH benchmark with realistic sizes and operations rather than a timing loop.']],
      ['What is the memory cost of LinkedList per element?', 'A Node object of roughly 24 bytes with item, next and prev, versus a 4-byte array slot in ArrayList with compressed references.', 'Each node has an object header and three references, and it is a separate allocation the garbage collector has to track. ArrayList stores only one reference per element, plus some spare capacity. For millions of elements the difference is large.', 'Do not ignore the extra GC work from many small objects.',
        ['How can you measure object sizes?', 'Use JOL (Java Object Layout) or a heap dump analysed in Eclipse MAT.'],
        ['What about ArrayList spare capacity?', 'Up to about a third may be unused after growth; trimToSize or pre-sizing removes it.']],
      ['Why use ArrayDeque instead of LinkedList or Stack?', 'It is a circular array with O(1) operations at both ends, no node allocation and no synchronization.', 'The ArrayDeque javadoc says it is likely faster than Stack as a stack and faster than LinkedList as a queue. Stack extends Vector and synchronizes every call, and LinkedList allocates a node per element. ArrayDeque rejects nulls, so poll() returning null always means empty.', 'Do not use java.util.Stack in new code.',
        ['Is ArrayDeque thread-safe?', 'No; use ConcurrentLinkedDeque or a BlockingDeque for multiple threads.'],
        ['Which methods give stack behaviour?', 'push, pop and peek, which work on the head of the deque.']],
      ['What does list.remove(1) do on a List<Integer>?', 'It removes the element at index 1, not the value 1.', 'Overload resolution picks remove(int index) because 1 is an int and needs no boxing. To remove the value, call remove(Integer.valueOf(1)). This trap appears in code reviews and interview puzzles.', 'Do not assume autoboxing picks remove(Object).',
        ['What does remove(Object) return?', 'A boolean that tells whether an element was removed.'],
        ['What does remove(int) return?', 'The element that was at that index.']],
      ['Scenario: a report job over 200,000 rows takes an hour. You see a for loop with get(i) on a LinkedList. Fix it.', 'Switch to ArrayList or iterate with for-each.', 'Each get(i) walks up to half the list, so the loop is quadratic, about 10 billion node hops here. Changing the declaration to ArrayList makes get O(1), and a for-each loop is O(n) for either. I would also check where the list was created, since that choice was the real bug.', 'Do not blame the database.',
        ['Why not just add an index cache?', 'It adds complexity; the right data structure removes the problem.'],
        ['How would you spot it in a profiler?', 'Most CPU time appears in LinkedList.node(int), the method that walks to an index.']],
      ['Scenario: you need a FIFO work queue inside one thread with millions of operations. What do you choose?', 'ArrayDeque, using offer and poll.', 'It gives O(1) operations without allocating a node per element, which keeps GC pressure low. LinkedList works but allocates millions of nodes. If other threads later need to share the queue, I would move to a BlockingQueue implementation like ArrayBlockingQueue or LinkedBlockingQueue.', 'Do not use ArrayList.remove(0) as a queue.',
        ['Why is ArrayList.remove(0) bad?', 'It shifts every remaining element, so each poll is O(n).'],
        ['What if you need priority order?', 'Use PriorityQueue, a binary heap with O(log n) offer and poll.']],
      ['Scenario: loading 5 million ids causes long GC pauses. The code adds to an ArrayList without a capacity. What do you change?', 'Pre-size the list, and consider a primitive array or a primitive collection.', 'Without a capacity the list grows more than 30 times and copies tens of millions of references, creating large short-lived arrays. new ArrayList<>(5_000_000) removes the growth copies. Since each Long is also a boxed object, a long[] or a primitive collection library would cut memory much further.', 'Do not only raise the heap size.',
        ['How much memory does boxing cost here?', 'Each Long is a 16-byte object plus a 4-byte reference, versus 8 bytes for a long in an array.'],
        ['Could streaming avoid the list entirely?', 'Yes, if the ids are processed one batch at a time, they never need to be in memory together.']]
    ],
    revision: [
      'ArrayList = Object[]; get O(1); append amortised O(1); grows ~1.5x.',
      'LinkedList = prev/next nodes; ends O(1); get(i) O(n); ~24 B per node.',
      'Cache locality makes ArrayList faster in practice, even for many middle inserts.',
      'Pre-size with new ArrayList<>(n) when size is known.',
      'Queues and stacks: ArrayDeque, not LinkedList or Stack.',
      'List<Integer>.remove(1) removes index 1; use remove(Integer.valueOf(1)).'
    ],
    docs: [api('ArrayList'), api('LinkedList'), api('ArrayDeque'), api('RandomAccess'), source('OpenJDK JEP 431 · Sequenced Collections', 'https://openjdk.org/jeps/431')]
  }),

  'java-comparators': makePage('java-comparators', {
    title: 'Comparable vs Comparator',
    why: 'Sorting questions come up in coding rounds and in design discussions: "sort employees by department, then salary descending, then name", "why is a - b a bad comparator", "why did my TreeSet lose elements". They test whether you know the two interfaces, the Java 8 comparator combinators, and the contract that ties compareTo to equals.',
    visual: 'Picture a stack of employee cards. Comparable is the order printed on each card itself, such as alphabetical by name. A Comparator is a separate sorting rule you hand to the clerk: first by department, then highest salary, then name, with blank ratings at the bottom.',
    sections: [
      section('java-cmp-two', 'Natural order versus external order',
        'Comparable<T> is implemented by the class itself and defines its natural ordering through compareTo(T other), which returns a negative number, zero or a positive number. String, Integer, LocalDate and BigDecimal are Comparable, so Collections.sort, List.sort(null), TreeMap and TreeSet can use them without extra arguments. A class gets exactly one natural ordering.',
        'Comparator<T> is a separate object with compare(T a, T b). Use it when the class has no natural order, when you need several orders (by price, by rating, by date), or when you cannot change the class. List.sort(comparator), Stream.sorted(comparator), new TreeMap<>(comparator) and PriorityQueue all accept one. Since Java 8 Comparator is a functional interface, so a lambda or method reference works.'),
      section('java-cmp-combinators', 'Building comparators with Java 8 combinators',
        'Comparator.comparing(Employee::dept) builds a comparator from a key extractor. thenComparing adds tie-breakers, reversed() flips the whole chain built so far, and comparingInt, comparingLong and comparingDouble avoid boxing for primitive keys. A multi-key sort reads like the requirement: comparing(Employee::dept).thenComparing(Employee::salary, Comparator.reverseOrder()).thenComparing(Employee::name).',
        'Comparator.nullsFirst and nullsLast wrap another comparator so null keys do not throw: comparing(Employee::rating, Comparator.nullsLast(Comparator.reverseOrder())) sorts ratings high to low with missing ratings at the end. Be careful where reversed() sits: calling it at the end reverses every earlier key too, which is a common bug. Passing a reverseOrder() comparator to one thenComparing reverses only that key.'),
      section('java-cmp-contract', 'The contract and the a - b overflow bug',
        'The contract requires sgn(compare(a, b)) == -sgn(compare(b, a)), transitivity, and consistency. Returning a - b looks neat but overflows: Integer.MIN_VALUE - 1 wraps to a large positive number, so the comparator claims MIN_VALUE is greater than 1. The model on this page prints exactly that. Use Integer.compare(a, b) or Comparator.comparingInt, which never overflow.',
        'A comparator that violates the contract can make List.sort, which uses TimSort, throw IllegalArgumentException: "Comparison method violates its general contract!". This happens with inconsistent comparators, such as ones that read mutable fields that change during the sort or that return random results for ties. Comparators should be pure functions of their inputs and stateless.'),
      section('java-cmp-equals', 'Consistency with equals: why TreeSet loses elements',
        'The Comparable javadoc strongly recommends that natural ordering be consistent with equals: compareTo returns 0 exactly when equals returns true. HashSet and HashMap use equals and hashCode, but TreeSet and TreeMap use only compareTo or the comparator. If two different employees compare as 0, a TreeSet treats them as duplicates and keeps only one. The model shows a HashSet of size 2 next to a TreeSet of size 1 for the same data.',
        'BigDecimal is the classic JDK example: new BigDecimal("1.0") and new BigDecimal("1.00") are not equal, because the scale differs, but compareTo returns 0. A HashSet keeps both, a TreeSet keeps one. When you build a TreeMap keyed by a comparator such as salary, add a unique tie-breaker such as id at the end of the chain so distinct objects never compare as equal.')
    ],
    steps: ['Natural order: class implements Comparable.compareTo', 'Other orders: pass a Comparator', 'Build with comparing / thenComparing / reversed', 'Handle null keys with nullsFirst / nullsLast', 'Never subtract; use Integer.compare', 'Keep compare consistent with equals for Tree* collections'],
    code: javaCode['java-comparators'],
    mistakes: [
      'Writing a comparator as return a - b.',
      'Calling reversed() at the end of a chain and reversing every key.',
      'A TreeSet or TreeMap comparator without a unique tie-breaker.',
      'Comparators that read mutable or random state.',
      'Sorting with null keys without nullsFirst or nullsLast.'
    ],
    failures: [
      'A leaderboard sorted scores with (a, b) -> b.score - a.score; negative bonus scores near Integer.MIN_VALUE wrapped around and players appeared in the wrong order.',
      'A TreeMap of orders keyed by a price comparator silently dropped orders with the same price, so some orders were never shipped.',
      'A sort used a comparator reading a live "last updated" field that a background thread changed; TimSort threw "Comparison method violates its general contract!" intermittently.'
    ],
    tradeoffs: [
      ['Comparable (natural order)', 'One obvious order that the type owns, such as money or dates.', 'Several equally valid orders, or types you cannot change.', 'Comparator constants on the class, such as Employee.BY_SALARY.'],
      ['Combinator chains', 'Readable multi-key sorts.', 'Very hot loops where key extraction allocates or boxes.', 'comparingInt / a hand-written compare with Integer.compare.'],
      ['TreeMap with comparator', 'Sorted views and range queries.', 'Keys can compare equal while being different objects.', 'Add a unique tie-breaker, or sort a list on demand.']
    ],
    questions: [
      ['What is the difference between Comparable and Comparator?', 'Comparable defines a class\u2019s natural order inside the class; Comparator is a separate ordering rule.', 'A class implements Comparable once through compareTo, and sorted collections use it by default. A Comparator is passed in from outside, so you can have many orders or sort types you cannot change. Since Java 8 Comparator is a functional interface with combinators like comparing and thenComparing.', 'Do not say Comparator is only for legacy code.',
        ['Which package is each in?', 'Comparable is in java.lang and Comparator is in java.util.'],
        ['Can a record be Comparable?', 'Yes, a record can implement Comparable<T> and define compareTo like any class.']],
      ['What should compareTo return?', 'A negative number, zero or a positive number when this is less than, equal to or greater than the other.', 'Only the sign matters, not the magnitude. The contract requires antisymmetry, transitivity and consistency for repeated calls. It is strongly recommended that compareTo return zero exactly when equals returns true.', 'Do not rely on returning exactly -1 or 1 from callers.',
        ['What should compareTo do with null?', 'Throw NullPointerException, as the Comparable javadoc specifies, even though equals(null) returns false.'],
        ['Why does only the sign matter?', 'Sorting algorithms only test whether the result is below, equal to or above zero.']],
      ['How do you sort employees by department, then salary descending, then name?', 'comparing(Employee::dept).thenComparing(Employee::salary, reverseOrder()).thenComparing(Employee::name).', 'Each thenComparing breaks ties left by the previous keys. Passing reverseOrder() to the salary step reverses only that key. Calling reversed() at the end would reverse the department and name order too.', 'Do not call reversed() on the whole chain when only one key should be descending.',
        ['How do you avoid boxing for an int salary?', 'Use thenComparingInt(Employee::salary) and then reverse that key with a reversed sub-comparator.'],
        ['What does Comparator.naturalOrder() do?', 'It uses the elements\u2019 compareTo, and it is the comparator that reverseOrder() reverses.']],
      ['Why is return a - b a bad comparator?', 'Integer subtraction can overflow and give the wrong sign.', 'For a = Integer.MIN_VALUE and b = 1 the difference wraps to a large positive number, so the comparator says MIN_VALUE is greater. That breaks the contract and gives wrong orders. Integer.compare(a, b) or comparingInt never overflow.', 'Do not argue that values in your data are always small.',
        ['Does the same problem apply to long?', 'Yes; use Long.compare.'],
        ['What about doubles?', 'Use Double.compare, which also orders NaN and -0.0 consistently.']],
      ['Why can a TreeSet contain fewer elements than a HashSet with the same data?', 'TreeSet uses compareTo or the comparator for equality, HashSet uses equals and hashCode.', 'If two different objects compare as zero, TreeSet treats them as duplicates and keeps the first one. HashSet keeps both because equals says they differ. This is why ordering should be consistent with equals, or include a unique tie-breaker.', 'Do not blame TreeSet for being buggy.',
        ['Which JDK class shows this?', 'BigDecimal: 1.0 and 1.00 compare equal but are not equals, because their scale differs.'],
        ['How do you fix a salary-ordered TreeSet?', 'Add thenComparing(Employee::id) so distinct employees never compare as zero.']],
      ['How do you sort with null keys?', 'Wrap the key comparator in Comparator.nullsFirst or nullsLast.', 'comparing(Employee::rating) throws NullPointerException when a rating is null. comparing(Employee::rating, nullsLast(reverseOrder())) puts missing ratings at the end and sorts the rest high to low. If the list elements themselves can be null, wrap the whole comparator.', 'Do not filter nulls out silently if they must be shown.',
        ['Does nullsLast handle null elements or null keys?', 'Whatever it compares: wrapping the key comparator handles null keys, wrapping the outer comparator handles null elements.'],
        ['Does List.sort accept a null comparator?', 'Yes, null means natural order using compareTo.']],
      ['What does "Comparison method violates its general contract!" mean?', 'TimSort detected an inconsistent comparator and threw IllegalArgumentException.', 'TimSort checks some invariants while merging and throws when results contradict each other. Causes include subtraction overflow, comparators reading mutable state, random tie-breaking, or broken transitivity. The fix is a pure comparator built with Integer.compare or the combinators.', 'Do not set the legacy merge sort system property as a fix.',
        ['Is the exception guaranteed for every broken comparator?', 'No, it is thrown only when TimSort happens to detect the violation; otherwise you just get a wrong order.'],
        ['Which sort does List.sort use for objects?', 'A stable TimSort, a merge sort variant, through Arrays.sort for object arrays.']],
      ['Scenario: a leaderboard shows wrong ranks for players with very negative scores. The comparator is (a, b) -> b.score - a.score. Fix it.', 'The subtraction overflows; use comparingInt(Player::score).reversed() or Integer.compare(b.score, a.score).', 'Large negative scores make the difference wrap around, flipping the sign. Integer.compare or comparingInt compare without arithmetic. I would add a test with Integer.MIN_VALUE and MAX_VALUE.', 'Do not change the score type to long as the fix.',
        ['How would you break ties between equal scores?', 'Add thenComparing(Player::reachedAt) so whoever got the score first ranks higher.'],
        ['Is reversed() safe here?', 'Yes, it reverses a correct comparator, so there is no overflow.']],
      ['Scenario: orders disappear from a TreeMap keyed with a price comparator. Explain and fix.', 'Orders with equal price compare as zero and replace each other.', 'TreeMap.put uses the comparator to find the key, so a second order with the same price overwrites the first entry. I add a unique tie-breaker such as order id, making the comparator consistent with equals. If I only need sorting for display, I keep a list and sort it instead.', 'Do not switch to a HashMap and lose ordering.',
        ['Could you use a TreeMap<Price, List<Order>>?', 'Yes, grouping orders per price level is how an order book usually models it.'],
        ['How would a test have caught it?', 'Insert two orders with the same price and assert the map size is 2.']],
      ['Scenario: a nightly sort intermittently throws "Comparison method violates its general contract!". What do you investigate?', 'Whether the comparator reads state that changes during the sort, or breaks transitivity.', 'I check for subtraction, random or time-based ties, and fields that other threads update mid-sort. The fix is to sort a snapshot of immutable values, or to extract the sort keys into a record first. A property-based test can check antisymmetry and transitivity on random inputs.', 'Do not catch the exception and retry the sort.',
        ['What is a quick way to make the sort keys stable?', 'Map each item to an immutable record of its keys before sorting.'],
        ['Why does it happen only sometimes?', 'TimSort detects violations only for certain data orders and timings, so the failure looks random.']]
    ],
    revision: [
      'Comparable = natural order in the class (compareTo); Comparator = external rule (compare).',
      'Only the sign matters; must be antisymmetric, transitive, consistent.',
      'Build: comparing → thenComparing → reverseOrder per key; reversed() flips the whole chain.',
      'Never a - b; use Integer.compare / comparingInt.',
      'nullsFirst / nullsLast for null keys.',
      'TreeSet/TreeMap use compare for equality → add a unique tie-breaker.'
    ],
    docs: [api('Comparable', 'java/lang/'), api('Comparator'), api('TreeSet'), api('List'), source('Java 21 API · BigDecimal', 'https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/math/BigDecimal.html')]
  }),

  'java-functional': makePage('java-functional', {
    title: 'Functional interfaces and lambdas',
    why: 'Lambdas are everywhere in modern Java: streams, CompletableFuture, Spring callbacks, comparators. Interviewers check whether you know what a functional interface is, the main java.util.function types, method references, "effectively final" capture, how this behaves in a lambda, and how to deal with checked exceptions. These details separate people who copy stream code from people who can design APIs with it.',
    visual: 'Picture a socket with exactly one pin shape: any plug that fits that one pin works. A functional interface is that socket, with a single abstract method. A lambda or method reference is a plug made on the spot, and default methods like andThen are adapters that chain plugs together.',
    sections: [
      section('java-fn-what', 'What a functional interface is',
        'A functional interface has exactly one abstract method. It may also have default and static methods, and methods matching public methods of Object such as equals do not count. Any such interface can be the target type of a lambda expression or method reference: Runnable, Callable, Comparator and your own interfaces all qualify. The @FunctionalInterface annotation is optional but makes the compiler reject a second abstract method.',
        'A lambda has no type of its own; its type comes from the context, called the target type. The same lambda text x -> x * 2 can be a Function<Integer, Integer>, an IntUnaryOperator or your own interface, depending on where it is assigned. That is why var f = x -> x * 2 does not compile: there is no target type to infer from.'),
      section('java-fn-types', 'The java.util.function toolkit',
        'The core shapes are Supplier<T> (no input, returns T), Consumer<T> (takes T, returns nothing), Function<T, R> (T to R), Predicate<T> (T to boolean), UnaryOperator<T> and BinaryOperator<T>, and the two-argument BiFunction, BiConsumer and BiPredicate. Primitive specialisations such as IntPredicate, ToLongFunction and IntBinaryOperator avoid boxing in hot code and in primitive streams.',
        'Default methods let you compose behaviour: Function.andThen(g) applies this function then g, while compose(g) applies g first. The model shows a booking fee then GST giving 14160, and GST then the fee giving 13800, from the same two functions. Predicate has and, or and negate, plus the static Predicate.not (Java 11), which makes stream filters like filter(not(String::isBlank)) read naturally.'),
      section('java-fn-refs', 'Method references and capture rules',
        'Method references are shorthand for lambdas that just call a method. There are four kinds: static (Integer::parseInt), bound instance (seatCode::equals, an instance chosen now), unbound instance (String::toUpperCase, the first argument becomes the receiver) and constructor (ArrayList::new). Use them when they make the code clearer, not as a style rule.',
        'A lambda can read local variables only if they are final or effectively final, meaning never reassigned after initialisation. The lambda captures the value, not the variable, so mutation from inside would be confusing and unsafe across threads. Fields and array elements can still be changed, which is how people "work around" the rule; an AtomicInteger or, better, a reduction such as sum() or a collector is the clean alternative.'),
      section('java-fn-this', 'this, checked exceptions and performance',
        'Inside a lambda, this refers to the enclosing instance, because a lambda does not introduce a new scope. Inside an anonymous class, this is the anonymous object itself, and the anonymous class can shadow outer variable names. Lambdas are compiled with invokedynamic and LambdaMetafactory rather than a separate .class file per lambda, and non-capturing lambdas are typically reused as a single instance.',
        'The standard functional interfaces do not declare checked exceptions, so a lambda that calls a method throwing IOException will not compile inside map. Options are to catch inside the lambda and wrap in UncheckedIOException or a domain runtime exception, to write your own functional interface whose method declares throws, or to move the I/O out of the stream. Hiding failures by returning null or empty silently is the wrong fix.')
    ],
    steps: ['Interface with one abstract method = functional interface', 'Lambda or method reference takes its type from the target', 'Pick Supplier / Consumer / Function / Predicate or a primitive variant', 'Compose with andThen / compose / and / negate', 'Capture only effectively final locals', 'Wrap checked exceptions explicitly'],
    code: javaCode['java-functional'],
    mistakes: [
      'Mutating a captured counter through an array or field instead of using a reduction.',
      'Swallowing checked exceptions inside lambdas and returning null.',
      'Confusing andThen and compose order.',
      'Using boxed Function<Integer, Integer> in hot loops instead of primitive variants.',
      'Long multi-line lambdas instead of a named method.'
    ],
    failures: [
      'A parallel stream incremented a shared int[] counter inside forEach; totals were wrong under load because the updates raced.',
      'A file import stream wrapped IOException and returned null for failed lines; nulls flowed into the database and broke a downstream report.',
      'A pricing chain used compose where andThen was intended, applying GST before the convenience fee; customers were undercharged until finance noticed.'
    ],
    tradeoffs: [
      ['Lambda', 'Short behaviour passed to an API.', 'Logic longer than a few lines or reused in many places.', 'A named method and a method reference.'],
      ['Standard functional interfaces', 'Generic callbacks and stream operations.', 'The behaviour has domain meaning or must throw checked exceptions.', 'A custom @FunctionalInterface with a clear name.'],
      ['Primitive specialisations', 'Hot numeric code and primitive streams.', 'Rarely-called code where readability matters more.', 'Boxed Function / Predicate.']
    ],
    questions: [
      ['What is a functional interface?', 'An interface with exactly one abstract method, usable as the target of a lambda or method reference.', 'It can still have default and static methods, and Object methods like equals do not count. @FunctionalInterface is optional but makes the compiler check the rule. Runnable, Comparator and Function are examples.', 'Do not say the annotation is required.',
        ['Is Comparator functional even though it declares equals?', 'Yes, equals is a public Object method, so it does not count as an abstract method.'],
        ['What happens if you add a second abstract method to an annotated interface?', 'Compilation fails because @FunctionalInterface demands exactly one abstract method.']],
      ['What are the main functional interfaces in java.util.function?', 'Supplier, Consumer, Function, Predicate, UnaryOperator, BinaryOperator and the Bi- versions.', 'Supplier produces a value, Consumer accepts one, Function maps T to R and Predicate tests T. UnaryOperator and BinaryOperator are Functions where inputs and output share a type. Primitive variants like IntPredicate avoid boxing.', 'Do not confuse Consumer with Supplier.',
        ['Which one does Optional.orElseGet take?', 'A Supplier, which is called only when the Optional is empty.'],
        ['Which one does Stream.filter take?', 'A Predicate, which decides whether each element stays.']],
      ['What is the difference between andThen and compose?', 'f.andThen(g) runs f then g; f.compose(g) runs g then f.', 'Both return a new Function, so the order changes the result when operations do not commute. Adding a fee then GST gives a different total than GST then the fee. I prefer andThen because it reads in execution order.', 'Do not assume the two are interchangeable.',
        ['Does Predicate have andThen?', 'No, Predicate composes with and, or and negate instead.'],
        ['What does Function.identity() return?', 'A function that returns its input unchanged, often used in Collectors.toMap.']],
      ['What does "effectively final" mean for lambdas?', 'A local variable that is never reassigned after initialisation, so a lambda may capture it.', 'Lambdas capture the value of local variables, so the compiler forbids capturing ones that change. This avoids confusing semantics and data races when the lambda runs on another thread. To accumulate, use a reduction or a collector instead of mutating captured state.', 'Do not work around it with one-element arrays.',
        ['Can a lambda modify a field?', 'Yes, fields are not captured by value, but shared mutable fields are unsafe in concurrent code.'],
        ['Do anonymous classes have the same rule?', 'Yes, since Java 8 they also need effectively final locals.']],
      ['What are the four kinds of method references?', 'Static, bound instance, unbound instance and constructor.', 'Integer::parseInt is static, seat::equals is bound to an existing object, and String::toUpperCase is unbound, so the first argument becomes the receiver. ArrayList::new is a constructor reference. The target functional interface decides which method signature must match.', 'Do not force method references where a lambda is clearer.',
        ['When is a bound reference evaluated?', 'The receiver expression is evaluated once when the reference is created, not on each call.'],
        ['What does String[]::new give you?', 'An IntFunction<String[]>, which Stream.toArray uses to create the result array.']],
      ['How does this behave in a lambda compared with an anonymous class?', 'In a lambda this is the enclosing instance; in an anonymous class it is the anonymous object.', 'A lambda does not create a new scope, so names and this mean the same as in the surrounding method. An anonymous class is a real class with its own this and can shadow variables. That makes lambdas safer for capturing outer state.', 'Do not say lambdas are just syntax for anonymous classes.',
        ['Are lambdas compiled into inner classes?', 'No, they use invokedynamic and LambdaMetafactory, so no separate .class file is written for each lambda.'],
        ['Can a lambda declare a local variable with the same name as an enclosing local?', 'No, that is a compile error because the lambda body shares the enclosing scope.']],
      ['How do you handle checked exceptions inside lambdas?', 'Catch and wrap in an unchecked exception, define a throwing functional interface, or move the call out of the stream.', 'Standard interfaces like Function cannot throw checked exceptions, so code calling Files.readString will not compile in map. I wrap IOException in UncheckedIOException with context, or define a custom interface for my own APIs. I never return null to hide the failure.', 'Do not swallow the exception.',
        ['Where does UncheckedIOException live?', 'In java.io, added in Java 8 for exactly this case.'],
        ['How can callers recover the original exception?', 'Through getCause(), which returns the wrapped IOException.']],
      ['Scenario: a parallel stream that counts matches with a shared int[] gives different totals each run. Fix it.', 'Use count() or a reduction instead of mutating shared state.', 'The int[] increment is a read-modify-write race between worker threads, so updates are lost. stream.filter(pred).count() or mapToInt(...).sum() lets the stream combine results safely. If I really need a shared counter, a LongAdder is correct, but a reduction is cleaner.', 'Do not add synchronized inside the lambda.',
        ['Why does the compiler allow int[]?', 'The array reference is effectively final; only its contents change, which the compiler does not track.'],
        ['When is LongAdder better than AtomicLong?', 'Under high contention, because it spreads updates across cells and sums on read.']],
      ['Scenario: a CSV import stream returns null for lines that fail to parse, and bad data reached the database. How do you redesign it?', 'Make failures explicit: collect errors separately or fail fast with a wrapped exception.', 'I map each line to a result type, such as a sealed interface with Parsed and Failed records, then partition the stream. Valid rows are saved and failures are reported with line numbers. If any failure should stop the import, I throw a runtime exception that carries the cause.', 'Do not filter out nulls and pretend nothing happened.',
        ['How do you split results in one pass?', 'Collectors.partitioningBy or groupingBy on the result type.'],
        ['Why a sealed interface?', 'A switch over it is checked by the compiler, so every case must be handled.']],
      ['Scenario: you design a pricing pipeline where each rule may be added or reordered by configuration. How do functional interfaces help?', 'Model each rule as a UnaryOperator<Price> or a custom PricingRule and compose them with andThen.', 'Each rule is a small, testable function, and the pipeline is a reduce over the configured list using andThen. Order is explicit, so a fee before GST is a visible configuration choice. A named PricingRule interface with a name() default method makes logs and audits clearer.', 'Do not build a large if-else chain.',
        ['How do you compose a list of rules?', 'rules.stream().reduce(UnaryOperator.identity(), (a, b) -> p -> b.apply(a.apply(p))).'],
        ['How do you test the pipeline?', 'Test each rule alone, then a few configured orders with expected totals.']]
    ],
    revision: [
      'Functional interface = exactly one abstract method; @FunctionalInterface is optional.',
      'Supplier / Consumer / Function / Predicate / Unary- and BinaryOperator; primitive variants avoid boxing.',
      'f.andThen(g) = f then g; f.compose(g) = g then f.',
      'Capture only effectively final locals; use reductions, not shared counters.',
      'this in a lambda = enclosing instance; anonymous class = itself.',
      'Checked exceptions: wrap (UncheckedIOException) or custom interface; never return null.'
    ],
    docs: [api('FunctionalInterface', 'java/lang/'), source('Java 21 API · java.util.function package', 'https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/function/package-summary.html'), jls('Functional interfaces', 'jls-9.html#jls-9.8'), jls('Lambda expressions', 'jls-15.html#jls-15.27'), jls('Method reference expressions', 'jls-15.html#jls-15.13')]
  })
};
