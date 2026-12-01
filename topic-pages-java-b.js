// Java + Spring Boot, core language pages (P1): OOP, generics, streams, records, sealed types, exceptions, immutability.
// Index ids, days and coming flags are unchanged; these pages fill rows that already existed.
import { makePage, section, source } from './topic-pages-format-v2.js';
import { javaCode } from './topic-pages-java-code.js';

const api = path => 'https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/' + path;
const jls = (chapter, title) => source('Java Language Specification 21 · ' + title, 'https://docs.oracle.com/javase/specs/jls/se21/html/jls-' + chapter + '.html');

export const javaPagesB = {
  'java-oop': makePage('java-oop', {
    title: 'OOP internals',
    why: 'Every Java interview opens with OOP, but at five years the interviewer is not checking definitions. They want to hear how dynamic dispatch actually picks a method, why overloading and overriding behave differently, when inheritance breaks a design and why composition is the default. Good answers connect the four pillars to code you have written, such as a pricing strategy or a payment gateway interface.',
    visual: 'Picture a remote control (the reference type) and a TV (the object). The buttons you can press are fixed by the remote, but which TV responds is decided at runtime. Overloading is choosing which button to press while writing the code; overriding is the TV deciding what that button does.',
    sections: [
      section('java-oop-pillars', 'The four pillars, the way seniors explain them',
        'Encapsulation means an object owns its state and exposes behaviour, not fields. A Seat keeps owner private and offers book(user), so the rule "a booked seat cannot be booked again" lives in one place. If any class could set owner directly, that rule would be copied, forgotten and broken. Encapsulation is about protecting invariants, not about writing getters and setters for every field.',
        'Abstraction means callers depend on what something does, not how. A BookingService depends on a PaymentGateway interface with pay(amount); Razorpay, Stripe or a test fake can sit behind it. Inheritance lets a subtype reuse and specialise a supertype, and polymorphism lets one call site work with many implementations: gateway.pay(...) runs different code depending on the object behind the reference.',
        'Interviewers often follow up with "which pillar matters most in real code?" A strong answer: encapsulation and abstraction through interfaces carry most of the value; inheritance is the riskiest and should be used only for true is-a relationships that keep every promise of the parent (the Liskov Substitution Principle).'),
      section('java-oop-dispatch', 'How dynamic dispatch works in the JVM',
        'When you call s.describe() on a reference of type Seat, the compiler checks that Seat has describe() and emits an invokevirtual instruction. At runtime the JVM looks at the actual class of the object and uses its virtual method table (vtable), an array of method pointers per class, to jump to the most specific override. Interface calls use invokeinterface with a similar lookup through interface tables (itables).',
        'The JIT compiler makes this almost free. If a call site has only ever seen one receiver class (monomorphic), HotSpot inlines the target method with a cheap type guard. With two classes (bimorphic) it still inlines both. Only megamorphic call sites, with many receiver classes, pay for a real table lookup. So "virtual calls are slow" is mostly a myth in modern Java.',
        'Overloading is different: the compiler picks the overload from the static types of the arguments at compile time. In the example, kind(s) with s declared as Seat calls kind(Seat) even though the object is a ReclinerSeat. Static methods, private methods and fields are also not polymorphic; a field with the same name in a subclass hides the parent field instead of overriding it.'),
      section('java-oop-composition', 'Composition over inheritance',
        'Inheritance couples the child to the parent\'s implementation. If the parent changes a method that the child relied on (the fragile base class problem), the child breaks without being edited. The classic example is extending HashSet to count additions: addAll calls add internally, so the counter double-counts. Composition avoids this because you call only the public behaviour of the object you hold.',
        'In the example, a Show has a Pricing strategy instead of WeekendShow and RegularShow subclasses. Adding a festival price is a new Pricing class, not a new branch in a class hierarchy, and the strategy can be changed at runtime or injected by Spring. This is the Strategy pattern, and it also makes tests easy: pass a fixed-price strategy.',
        'Use inheritance when the subtype truly is the supertype and the parent was designed for extension (abstract classes with template methods, framework base classes). Mark other classes final, or use sealed hierarchies, so nobody extends them by accident. Java 21 records and sealed interfaces push design toward data plus behaviour behind interfaces rather than deep class trees.')
    ],
    steps: ['Caller holds a reference of the interface or parent type', 'Compiler checks the method exists on the static type and picks the overload', 'invokevirtual or invokeinterface is emitted', 'JVM looks up the runtime class in its vtable or itable', 'Most specific override runs; JIT inlines it if the call site is mono- or bimorphic'],
    code: javaCode['java-oop'],
    mistakes: [
      'Defining encapsulation as "private fields with public getters and setters" instead of protecting invariants.',
      'Using inheritance for code reuse between classes that are not truly is-a related.',
      'Expecting overloaded methods to be chosen by the runtime type of the argument.',
      'Believing static methods or fields can be overridden; they are hidden, not overridden.',
      'Building deep class hierarchies where a strategy interface or a sealed type would be simpler.'
    ],
    failures: [
      'A subclass of a third-party base class broke after a library upgrade changed an internal method the subclass overrode.',
      'An entity hierarchy with JOINED inheritance caused slow multi-table queries for every read of the base type.',
      'A setter exposed on a domain object let a batch job bypass validation and mark already-paid bookings as unpaid.'
    ],
    tradeoffs: [
      ['Interface + composition', 'Behaviour varies by configuration or at runtime, and tests need fakes.', 'There is only ever one implementation and no variation is planned.', 'A plain final class; extract an interface later.'],
      ['Abstract class', 'Several subtypes share real state and a fixed algorithm skeleton (template method).', 'Subtypes only share a method signature.', 'An interface with default methods.'],
      ['Sealed hierarchy', 'A closed set of variants that the compiler should check exhaustively.', 'Other teams or plugins must add variants.', 'An open interface with a registry of implementations.']
    ],
    questions: [
      ['What are the four pillars of OOP, in one line each?', 'Encapsulation protects state, abstraction hides how, inheritance reuses a type, polymorphism lets one call run many implementations.', 'Encapsulation keeps invariants inside the object, like a seat that cannot be double-booked. Abstraction lets code depend on an interface such as PaymentGateway. Inheritance and polymorphism let one call site work with many implementations, and in practice I prefer composition over inheritance.', 'Do not define encapsulation as only adding getters and setters.',
        ['Which pillar do you lean on most in Spring code?', 'Abstraction through interfaces, because injection and testing depend on it.'],
        ['Is a class with all public fields encapsulated?', 'No, any caller can break its invariants.']],
      ['What is the difference between overloading and overriding?', 'Overloading is same name, different parameters, chosen at compile time; overriding is a subclass replacing a method, chosen at runtime.', 'The compiler picks an overload from the static types of the arguments. Overriding is resolved at runtime from the actual class of the receiver through virtual dispatch. That is why kind(seat) calls the Seat overload even when the object is a ReclinerSeat.', 'Do not say overloading is runtime polymorphism.',
        ['Can you override a static method?', 'No, a static method with the same signature in a subclass hides the parent one.'],
        ['Can an override narrow the return type?', 'Yes, covariant return types are allowed since Java 5.']],
      ['How does the JVM decide which overridden method to run?', 'It looks up the receiver object\'s runtime class in its virtual method table.', 'The call compiles to invokevirtual or invokeinterface against the static type. At runtime the JVM uses the object\'s class vtable or itable to find the most specific override. The JIT inlines monomorphic and bimorphic call sites, so the cost is usually negligible.', 'Do not say the method is chosen from the variable\'s declared type.',
        ['What is a megamorphic call site?', 'One that has seen many receiver classes, so the JIT cannot inline it cheaply.'],
        ['Are private methods dispatched virtually?', 'No, they are bound statically because they cannot be overridden.']],
      ['Why prefer composition over inheritance?', 'Composition depends only on public behaviour, so changes in the other class do not silently break you.', 'Inheritance couples a subclass to its parent\'s internals, the fragile base class problem. Composition holds a collaborator behind an interface, so it can be swapped, injected or faked. I keep inheritance for genuine is-a types designed for extension.', 'Do not say inheritance should never be used.',
        ['Give the HashSet counting example.', 'Extending HashSet to count adds double-counts because addAll calls add internally.'],
        ['How does Spring encourage composition?', 'Beans receive collaborators through constructor injection instead of extending them.']],
      ['Explain the Liskov Substitution Principle with an example.', 'A subtype must be usable wherever its parent is expected without breaking callers.', 'If code works with a Rectangle and setting width does not change height, a Square subclass that changes both breaks that promise. In payments, a RefundablePayment that throws on refund() for some subtypes also violates LSP. The fix is to model capabilities as separate interfaces instead of forcing a bad is-a.', 'Do not reduce LSP to "a subclass can be assigned to a parent variable".',
        ['How do tests reveal LSP violations?', 'Run the parent type\'s contract tests against every subtype.'],
        ['What design fixes the Square problem?', 'Make shapes immutable or do not relate Square and Rectangle by inheritance.']],
      ['When would you choose an abstract class over an interface in Java 21?', 'When subtypes share state or a fixed algorithm with protected steps.', 'Interfaces can have default and private methods but no instance state. An abstract class fits a template method, such as a base report job with fixed steps and abstract parse and write hooks. Otherwise I start with an interface because a class can implement many interfaces but extend one class.', 'Do not say interfaces cannot have any method bodies.',
        ['What is the diamond problem with default methods?', 'If two interfaces give the same default method, the class must override it and pick one explicitly.'],
        ['Can an interface have static methods?', 'Yes, static and private methods are allowed in interfaces.']],
      ['How do you stop a class from being extended, and why would you?', 'Mark it final, give it a private constructor, or use a sealed hierarchy.', 'Classes not designed for extension should be final, because subclasses can break invariants or depend on internals. Records and enums are implicitly final. Sealed interfaces allow a controlled set of subtypes when variation is real but closed.', 'Do not say final classes hurt testing; Mockito can mock final classes with the inline mock maker.',
        ['Is String final? Why?', 'Yes, so its immutability and security guarantees cannot be broken by subclasses.'],
        ['Does Spring need non-final classes?', 'CGLIB proxies subclass the bean, so proxied beans must not be final; interface-based proxies avoid that.']],
      ['Scenario: pricing has weekday, weekend, festival and corporate rules, and the if-else keeps growing. How do you redesign it?', 'Use a Pricing strategy interface with one class per rule, chosen by configuration.', 'I would extract a Pricing interface, one implementation per rule, and a small resolver that picks the rule from show, date and customer. New rules become new classes, existing ones stay untouched (open-closed), and each rule gets its own unit test. Spring can inject all strategies as a List and the resolver chooses.', 'Do not answer with a deeper subclass hierarchy of Show types.',
        ['How do you combine two rules, like weekend plus corporate?', 'Use a decorator or a chain of rules that each adjust the price.'],
        ['Where do the rule parameters live?', 'In configuration or a database table, so business can change values without a deploy.']],
      ['Scenario: a subclass of a library class started failing after a minor library upgrade. What happened and how do you prevent it?', 'The parent changed an internal method the subclass relied on; prefer wrapping over extending.', 'The fragile base class problem: the subclass overrode or depended on behaviour the library never promised. I would replace the subclass with a wrapper that delegates to the library object and adds my behaviour. Contract tests against the library version catch the next change early.', 'Do not blame the library without checking which internal behaviour the subclass relied on.',
        ['How does a wrapper differ from a decorator?', 'A decorator implements the same interface so it can be stacked; a wrapper may expose a different API.'],
        ['How do you pin library behaviour?', 'Lock versions and add tests around the behaviour you depend on.']],
      ['Scenario: a junior made every field of the Booking class public "for speed". What do you say in the review?', 'Public fields let any code break booking rules; expose behaviour methods instead.', 'I would explain that status and amount rules, like "paid bookings cannot change amount", now live nowhere. I would make fields private, add intent methods such as confirm() and cancel(), and use a record for pure data carriers. The performance argument is wrong because the JIT inlines simple accessors.', 'Do not reject the change without explaining the invariant that is at risk.',
        ['When are public fields acceptable?', 'For constants and in small private nested data holders, though records are cleaner.'],
        ['What is "tell, don\'t ask"?', 'Call a method that does the work on the object instead of reading its fields and deciding outside.']]
    ],
    revision: [
      'Encapsulation protects invariants; abstraction is depending on interfaces.',
      'Overloading: compile time, static argument types. Overriding: runtime, receiver class.',
      'Dispatch: invokevirtual/invokeinterface + vtable/itable; JIT inlines mono/bimorphic sites.',
      'Static, private and fields are not polymorphic.',
      'Prefer composition; inheritance only for true is-a designed for extension.',
      'LSP: a subtype must keep every promise of the parent.'
    ],
    docs: [jls(8, 'Classes (overriding and hiding)'), jls(15, 'Method invocation expressions'), source('Java tutorial · Interfaces and inheritance', 'https://docs.oracle.com/javase/tutorial/java/IandI/index.html')]
  }),

  'java-generics': makePage('java-generics', {
    title: 'Generics',
    why: 'Generics show up in interviews as PECS, wildcards and type erasure questions, and in real code as reusable repositories, result wrappers and API clients. A 5-year developer is expected to read signatures like <T extends Comparable<? super T>> calmly, explain why List<Integer> is not a List<Number>, and know what erasure means for reflection, overloads and Jackson.',
    visual: 'Think of a labelled box. The label (the type argument) is checked by the compiler when you put things in and take them out, then torn off before runtime. At runtime every box looks the same, which is why you cannot ask a box what its label was.',
    sections: [
      section('java-generics-why', 'What generics give you and why invariance matters',
        'Generics move type errors from runtime to compile time. Before Java 5, a List held Objects and every read needed a cast that could fail far from the bad write. With List<String>, the compiler rejects adding an Integer and inserts the casts for you. Generic methods such as <T> T first(List<T> xs) let one implementation serve every type safely.',
        'Generic types are invariant: List<Integer> is not a subtype of List<Number>, even though Integer is a Number. If it were, you could pass a List<Integer> as List<Number> and add a Double to it, corrupting the list. Arrays are covariant (Integer[] is a Number[]), which is why storing a Double into such an array fails at runtime with ArrayStoreException.',
        'Wildcards bring back flexibility safely. List<? extends Number> means "a list of some subtype of Number": you can read Numbers but cannot add (except null). List<? super Integer> means "a list of Integer or a supertype": you can add Integers but reads only give Object.'),
      section('java-generics-pecs', 'PECS and bounded types',
        'PECS stands for Producer Extends, Consumer Super. If a parameter produces values you read, use ? extends T. If it consumes values you write, use ? super T. Collections.copy(List<? super T> dest, List<? extends T> src) is the textbook example. Comparator<? super T> appears in sort signatures because a Comparator<Object> can compare Strings too.',
        'Bounded type parameters restrict what T may be: <T extends Comparable<? super T>> T max(Collection<T> xs) accepts any type that can compare itself, including a subclass that inherits compareTo from its parent. Multiple bounds use &, for example <T extends Number & Comparable<T>>; the class bound must come first.',
        'Use wildcards in method parameters to make APIs flexible for callers, and avoid wildcards in return types, because they force callers to deal with capture types. If a method needs to both read and write the same element type, use a named type parameter instead of a wildcard.'),
      section('java-generics-erasure', 'Type erasure and its consequences',
        'The compiler erases type arguments: List<String> and List<Integer> both become List at runtime, with casts inserted where values are read. This kept bytecode compatible with pre-generic code. Consequences: you cannot write new T(), new T[], instanceof List<String>, or overload foo(List<String>) and foo(List<Integer>), because after erasure they have the same signature.',
        'When a framework needs the type argument at runtime, it reads it from a place erasure keeps: field and method signatures, or a subclass of a generic type. That is the trick behind Jackson TypeReference<List<Booking>>() {} and Spring ParameterizedTypeReference: the anonymous subclass records the full generic supertype in the class file.',
        'Raw types (List without a type argument) switch the checks off and cause heap pollution: a List<String> that actually contains an Integer. The compiler only warns, and the ClassCastException appears later at the read, as the example shows. Treat unchecked warnings as bugs and never use raw types in new code.')
    ],
    steps: ['Write List<Booking> in source', 'Compiler checks every add and get against Booking', 'Compiler inserts casts at reads and erases the type argument', 'Bytecode sees a plain List of Object', 'Frameworks read retained generic signatures (TypeReference) when they need the type'],
    code: javaCode['java-generics'],
    mistakes: [
      'Expecting List<Integer> to be accepted where List<Number> is required.',
      'Using ? extends T for a parameter you need to add elements to.',
      'Ignoring unchecked warnings and mixing raw types with generic code.',
      'Trying to create new T() or new T[n] instead of passing a Class<T> or Supplier<T>.',
      'Returning wildcard types from public methods, forcing awkward code on callers.'
    ],
    failures: [
      'A raw Map passed through a legacy utility put Integer values into a Map<String, String>; the ClassCastException surfaced hours later in a report job.',
      'Jackson deserialised a generic response as List<LinkedHashMap> because the code passed List.class instead of a TypeReference, and the cast failed in the service.',
      'Two overloads differing only by generic type failed to compile after a refactor because they had the same erasure.'
    ],
    tradeoffs: [
      ['Bounded wildcard parameter', 'Public APIs that should accept many related types.', 'The method must read and write the same element type.', 'A named type parameter <T>.'],
      ['Generic class', 'A reusable container or wrapper such as Result<T> or Page<T>.', 'Only one concrete type is ever used.', 'A concrete class, simpler to read.'],
      ['Class<T> token or Supplier<T>', 'You need to create instances or check types at runtime.', 'Only compile-time safety is needed.', 'Plain generics without tokens.']
    ],
    questions: [
      ['Why use generics at all?', 'They move type errors to compile time and remove manual casts.', 'Without generics, collections hold Object and every read needs a cast that may fail far from the bug. Generics let the compiler check every write and insert the casts on reads. Generic methods let one implementation serve many types safely.', 'Do not say generics make code run faster.',
        ['Do generics exist at runtime?', 'Mostly no; type arguments are erased, only signatures keep them.'],
        ['What is a generic method?', 'A method that declares its own type parameter, like <T> T first(List<T> xs).']],
      ['Is List<Integer> a subtype of List<Number>?', 'No, generic types are invariant.', 'If it were, you could add a Double to a list of Integers through the Number view. Arrays are covariant, which is why Integer[] as Number[] fails at runtime with ArrayStoreException. Use an extends-Number wildcard when you only need to read numbers.', 'Do not confuse it with arrays, which are covariant.',
        ['What can you add to a List<? extends Number>?', 'Only null, because the exact element type is unknown.'],
        ['What do you get when reading from List<? super Integer>?', 'Object, because the exact supertype is unknown.']],
      ['Explain PECS with an example.', 'Producer extends, consumer super: read from ? extends T, write into ? super T.', 'A method that sums numbers takes a List of extends-Number because it only reads from it. A method that fills a list with integers takes a List of super-Integer because it only writes into it. Collections.copy uses both: the destination uses super T and the source uses extends T.', 'Do not use extends for a parameter you need to write to.',
        ['Why do sort methods take Comparator<? super T>?', 'A comparator for a supertype can compare subtypes too.'],
        ['When do you avoid wildcards?', 'In return types and when you need to read and write the same type.']],
      ['What is type erasure?', 'The compiler removes type arguments after checking them, so runtime sees raw types.', 'Generics are checked at compile time and erased to their bounds in bytecode, with casts inserted at reads. This kept binary compatibility with older code. As a result you cannot use instanceof List<String>, create new T(), or overload methods that differ only by type argument.', 'Do not say the JVM checks generic types at runtime.',
        ['What does T erase to with a bound?', 'To its first bound, for example Comparable for T extends Comparable<T>.'],
        ['What are bridge methods?', 'Synthetic methods the compiler adds so overriding still works after erasure.']],
      ['How does Jackson know to build List<Booking> if types are erased?', 'You pass a TypeReference subclass whose generic supertype is kept in the class file.', 'new TypeReference<List<Booking>>() {} creates an anonymous subclass, and its generic superclass signature survives erasure. Jackson reads it through reflection to get the full type. Spring\'s ParameterizedTypeReference uses the same trick for RestClient and WebClient.', 'Do not pass List.class and cast the result.',
        ['What do you get if you pass List.class?', 'A list of LinkedHashMap objects, not Booking objects.'],
        ['Which signatures keep generic information?', 'Fields, method parameters, return types and superclass declarations.']],
      ['What does <T extends Comparable<? super T>> mean?', 'T must be comparable to itself or to one of its supertypes.', 'It lets max work for a type whose compareTo is inherited from a parent, such as a subclass of a Comparable base class. Without ? super T, that subclass would not satisfy Comparable<Sub>. Collections.max and sort use this pattern.', 'Do not read it as "T must implement Comparable<T> exactly".',
        ['How do you declare multiple bounds?', 'With &, class bound first, like <T extends Number & Comparable<T>>.'],
        ['Can a type parameter be primitive?', 'No, you use wrappers such as Integer, with boxing costs.']],
      ['What are raw types and heap pollution?', 'A raw type drops generic checks, so a generic collection can end up holding the wrong type.', 'Assigning a raw List to List<String> compiles with only a warning. If an Integer was added through the raw reference, the ClassCastException happens at a later read, far from the bad write. I treat unchecked warnings as errors and keep raw types out of new code.', 'Do not suppress unchecked warnings without proving the cast is safe.',
        ['What does @SafeVarargs promise?', 'That the method does not store or expose its generic varargs array unsafely.'],
        ['Why are generic arrays not allowed?', 'Arrays check element types at runtime, and erased types cannot be checked.']],
      ['Scenario: you need a reusable API response wrapper for success or error with data of any type. How do you design it?', 'Use a generic sealed type like ApiResult<T> with Success<T> and Failure records.', 'I would define sealed interface ApiResult<T> permits Success, Failure, with Success<T>(T data) and Failure<T>(ProblemDetail error). Callers switch on it exhaustively. For HTTP clients I would pass a ParameterizedTypeReference so the body type survives erasure.', 'Do not use Object fields with casts in every caller.',
        ['How do you map ApiResult<A> to ApiResult<B>?', 'Add a map(Function<? super A, ? extends B>) method that transforms only Success.'],
        ['Why use PECS in that map signature?', 'So callers can pass functions written for supertypes or returning subtypes.']],
      ['Scenario: a generic repository method findAll(Class<T>) works, but a teammate wants new T() inside it. What do you say?', 'Erasure makes new T() impossible; pass a Class<T> or a Supplier<T>.', 'At runtime T is gone, so the compiler cannot know which constructor to call. A Class<T> token allows reflection, and a Supplier<T> such as Booking::new is cleaner and type-safe. Spring Data avoids the problem by resolving the entity type from the repository interface signature.', 'Do not suggest casting Object to T to work around it.',
        ['How does Spring Data know the entity type?', 'It reads the generic arguments of your repository interface, like JpaRepository<Booking, Long>.'],
        ['Why is Supplier<T> better than Class<T> here?', 'No reflection, no checked exceptions, and constructor arguments are possible.']],
      ['Scenario: a ClassCastException appears in a report job when reading a Map<String, String>. How do you investigate?', 'Look for raw types or unchecked casts upstream that put the wrong value in.', 'Heap pollution means the bad write happened earlier, often in legacy code using a raw Map or an unchecked cast from deserialised data. I would search for unchecked warnings and raw types on that map\'s path and add a checked wrapper such as Collections.checkedMap in a test to fail at the write. Then I would fix the producer to use proper generic types.', 'Do not only add a try-catch at the read site.',
        ['What does Collections.checkedMap do?', 'It checks types on every write, so the error appears where the bad value is inserted.'],
        ['How do you prevent this in the build?', 'Compile with -Xlint:unchecked and -Werror.']]
    ],
    revision: [
      'Generics: compile-time checks plus inserted casts; erased at runtime.',
      'Invariance: List<Integer> is not List<Number>; arrays are covariant.',
      'PECS: read from ? extends T, write into ? super T.',
      'Erasure: no new T(), no instanceof List<String>, no overloads by type argument.',
      'TypeReference / ParameterizedTypeReference keep generic types for frameworks.',
      'Raw types cause heap pollution; treat unchecked warnings as bugs.'
    ],
    docs: [source('Java tutorial · Generics', 'https://docs.oracle.com/javase/tutorial/java/generics/index.html'), jls(4, 'Types, values and variables (type erasure)'), source('Java 21 API · Collections', api('util/Collections.html'))]
  }),

  'java-streams': makePage('java-streams', {
    title: 'Streams',
    why: 'Streams are used in almost every Java codebase, and interviewers test them with collector puzzles (groupingBy, toMap duplicates), laziness questions and "when would you not use a stream". Senior answers also cover parallel streams and the common pool, side effects in lambdas, and readable pipeline design.',
    visual: 'A stream is a conveyor belt with stations. Nothing moves until someone at the end asks for an item. Then items travel one by one through every station, and a station like findFirst can shut the belt down as soon as it is satisfied.',
    sections: [
      section('java-streams-lazy', 'Laziness and the pipeline',
        'A stream pipeline has a source (a collection, an array, Stream.of, Files.lines), zero or more intermediate operations (filter, map, flatMap, sorted, distinct, limit) and exactly one terminal operation (collect, forEach, reduce, findFirst, count). Intermediate operations only build the pipeline; nothing runs until the terminal operation is called.',
        'Elements flow one at a time through all stages, not stage by stage over the whole list. That is why, in the example, findFirst after filter pulled only two elements: the second one matched and the pipeline stopped. Short-circuiting operations (findFirst, anyMatch, limit) can make streams work on huge or infinite sources such as Stream.iterate.',
        'Stateful operations like sorted and distinct must see all elements before passing any on, so they break this one-at-a-time flow and hold elements in memory. A stream can be consumed only once; calling a second terminal operation throws IllegalStateException.'),
      section('java-streams-collectors', 'Collectors you must know',
        'groupingBy(classifier) builds a Map from key to List; with a downstream collector it can sum, count or map instead, for example groupingBy(Booking::city, summingLong(Booking::amount)). Pass a map factory such as TreeMap::new when you need sorted keys. partitioningBy splits into exactly two groups, true and false.',
        'toMap(keyFn, valueFn) throws IllegalStateException on a duplicate key. Always ask whether keys can repeat; if they can, pass a merge function such as Integer::sum or (a, b) -> a. toMap also rejects null values. Collectors.toList() makes no mutability promise (in practice an ArrayList), while Stream.toList() (Java 16) returns an unmodifiable list.',
        'For numbers, use primitive streams (mapToInt, mapToLong) to avoid boxing, and summaryStatistics() to get count, min, max and average in one pass. Collectors.teeing (Java 12) combines two collectors, for example min and max at once.'),
      section('java-streams-pitfalls', 'Side effects, parallel streams and readability',
        'Lambdas in a stream should be stateless and free of side effects. Adding to an external list inside map works sequentially but breaks under parallel(), and it hides the real intent; use a collector instead. peek exists for debugging only, and in some pipelines it may not run at all because the implementation can skip work (for example count() on a sized source).',
        'parallel() splits work across the ForkJoinPool common pool, shared by the whole JVM. In a web application, a slow parallel stream can starve other users of that pool, and blocking I/O inside it is particularly harmful. Parallel streams help for large, CPU-bound, easily split data (arrays, ArrayList) with cheap merges; they rarely help in request-handling code.',
        'Readability matters more than cleverness. A pipeline longer than about six steps, or one with nested collectors three levels deep, is often clearer as a named method or a loop. Checked exceptions inside lambdas are another sign a loop may be better.')
    ],
    steps: ['Source creates a stream (list.stream())', 'Intermediate ops (filter, map) only build the pipeline', 'Terminal op (collect, findFirst) starts the pull', 'Each element flows through all stages one by one', 'Short-circuit ops stop early; stateful ops (sorted) buffer everything'],
    code: javaCode['java-streams'],
    mistakes: [
      'Using toMap without a merge function when keys can repeat.',
      'Mutating external collections from inside map or forEach.',
      'Calling parallel() in request-handling code that does blocking I/O.',
      'Reusing a stream after a terminal operation.',
      'Relying on peek for real work instead of debugging.'
    ],
    failures: [
      'A report used toMap on customer email; one duplicate email in production threw IllegalStateException and the nightly job failed.',
      'A parallel stream calling a remote pricing API blocked the common ForkJoinPool and slowed unrelated CompletableFuture work across the service.',
      'A stream with sorted() on a 50 million row export loaded everything into memory and caused an OutOfMemoryError.'
    ],
    tradeoffs: [
      ['Stream pipeline', 'Declarative transforms, grouping and aggregation over collections.', 'Complex control flow, checked exceptions or early returns with side effects.', 'A plain for loop.'],
      ['parallel()', 'Large CPU-bound data in arrays or ArrayLists with cheap merging.', 'Web request paths, blocking I/O, small collections or order-sensitive work.', 'Sequential stream, or an explicit executor.'],
      ['Primitive streams (IntStream)', 'Numeric aggregation over many elements.', 'Small lists where clarity matters more than boxing cost.', 'Stream<Integer> with Collectors.summingInt.']
    ],
    questions: [
      ['What is the difference between intermediate and terminal operations?', 'Intermediate operations build the pipeline lazily; a terminal operation runs it and produces a result.', 'filter, map and sorted return a new stream and do nothing on their own. collect, reduce, findFirst or forEach start the pull of elements through the pipeline. A stream can have only one terminal operation.', 'Do not say map runs immediately on the whole list.',
        ['What happens if you call two terminal operations?', 'The second throws IllegalStateException because the stream is consumed.'],
        ['Name three short-circuiting operations.', 'findFirst, anyMatch and limit.']],
      ['What does groupingBy return, and how do you change the value type?', 'A Map from key to List by default; a downstream collector changes the values.', 'groupingBy(Booking::city) gives Map<String, List<Booking>>. Adding a downstream such as summingLong, counting or mapping changes the values. A map factory argument such as TreeMap::new chooses the map type.', 'Do not post-process the map with a loop when a downstream collector does it.',
        ['What does partitioningBy give you?', 'A Map<Boolean, ...> with exactly the keys true and false.'],
        ['How do you group by two keys?', 'Nest groupingBy, or group by a record key such as new CityMovie(city, movie).']],
      ['What happens with toMap when two elements have the same key?', 'It throws IllegalStateException unless you pass a merge function.', 'The two-argument toMap assumes unique keys and fails on the first duplicate. The three-argument form takes a merge function such as Integer::sum or (a, b) -> a. A fourth argument chooses the map implementation.', 'Do not assume the later value silently wins.',
        ['Does toMap allow null values?', 'No, it throws NullPointerException for a null value.'],
        ['How do you keep insertion order?', 'Pass LinkedHashMap::new as the map factory.']],
      ['Explain laziness with an example.', 'Elements flow one at a time and stop as soon as the terminal operation is satisfied.', 'In filter then findFirst over five bookings, only elements up to the first match are pulled. This is why streams can work on infinite sources with limit. Stateful operations like sorted break this because they need every element first.', 'Do not say each stage runs over the whole collection before the next stage.',
        ['Why can peek appear not to run?', 'The terminal operation may skip work, for example count on a sized stream.'],
        ['How do you create an infinite stream?', 'With Stream.iterate or Stream.generate, followed by limit or takeWhile.']],
      ['When should you avoid parallel streams?', 'In request paths, with blocking I/O, small data, or when order and shared state matter.', 'Parallel streams run on the common ForkJoinPool shared by the whole JVM, so blocking work starves other users. Splitting and merging costs more than it saves for small or linked data. I use them only for large, CPU-bound work on splittable sources and measure first.', 'Do not say parallel streams always make code faster.',
        ['How can you run a parallel stream in your own pool?', 'Submit it from a custom ForkJoinPool, though an explicit executor is clearer.'],
        ['Which sources split well?', 'Arrays, ArrayList and IntStream.range; LinkedList and iterators split poorly.']],
      ['Why should lambdas in streams avoid side effects?', 'Side effects make results order- and thread-dependent and hide intent.', 'Adding to an external ArrayList from map works sequentially but corrupts data under parallel execution. The stream API also does not promise that every stage runs for every element. Use collectors to build results, and keep peek for debugging.', 'Do not mutate shared state from inside a pipeline.',
        ['Is forEach with a side effect always wrong?', 'No, a terminal forEach that writes output or sends events is fine.'],
        ['What does "effectively final" mean for lambdas?', 'A captured local variable must not be reassigned after initialisation.']],
      ['What is the difference between Collectors.toList() and Stream.toList()?', 'Stream.toList() returns an unmodifiable list; Collectors.toList() gives no such guarantee and is usually an ArrayList.', 'Stream.toList() arrived in Java 16 and returns an unmodifiable list that allows nulls. Collectors.toList() makes no promise about mutability or type, and in practice returns an ArrayList. Code that later adds to the list breaks when you switch, so pick deliberately.', 'Do not assume both are interchangeable.',
        ['How do you get a guaranteed mutable list?', 'Collectors.toCollection(ArrayList::new). Stream.toList returns an unmodifiable list and Collectors.toList makes no promise about mutability, so ask for the collection type explicitly.'],
        ['What does Collectors.toUnmodifiableList reject?', 'Null elements. Collectors.toUnmodifiableList throws NullPointerException if the stream contains a null.']],
      ['Scenario: build revenue per city per movie from a list of bookings, sorted by city. How do you write it?', 'groupingBy city into a TreeMap with a downstream groupingBy movie summing amounts.', 'I would write groupingBy(Booking::city, TreeMap::new, groupingBy(Booking::movie, summingLong(Booking::amount))). If the nesting hurts readability, I would group by a record key CityMovie and sum once. For very large data I would push the aggregation into SQL with GROUP BY instead.', 'Do not loop and build nested maps by hand with containsKey checks.',
        ['When should this be done in SQL instead?', 'When the data is in the database and large; aggregate there and fetch only the result.'],
        ['How do you get the top movie per city?', 'Use collectingAndThen with maxBy, or compute after grouping.']],
      ['Scenario: a nightly job failed with "Duplicate key" from a stream. How do you fix it properly?', 'Decide the business rule for duplicates and encode it with a merge function.', 'First I would find why keys repeat, for example duplicate emails across accounts. Then I would choose the rule, such as keep the latest by updatedAt, pass that merge function, and add a test with duplicates. If duplicates should not exist at all, I would add a unique constraint upstream.', 'Do not just add (a, b) -> a without understanding the data.',
        ['How do you keep both values?', 'Use groupingBy to collect a list per key.'],
        ['How do you alert on unexpected duplicates?', 'Count them in the job and emit a metric when the count is not zero.']],
      ['Scenario: response times grew after someone added .parallel() to a pricing pipeline that calls a remote service. What do you do?', 'Remove parallel and run remote calls on a bounded executor or virtual threads with timeouts.', 'The remote calls block common-pool threads, which also serve CompletableFuture and other parallel streams, so everything slows. I would remove parallel() and fan out with a bounded executor or virtual threads, plus per-call timeouts and a concurrency limit. Then I would compare p95 and p99 before and after.', 'Do not raise the common pool size as the main fix.',
        ['How do you limit concurrency with virtual threads?', 'Use a Semaphore around the remote call.'],
        ['What shows common pool starvation?', 'Queued tasks and active threads of ForkJoinPool.commonPool, plus rising latency.']]
    ],
    revision: [
      'Source → lazy intermediate ops → one terminal op; one use only.',
      'Elements flow one by one; short-circuit ops stop early; sorted buffers all.',
      'groupingBy + downstream; partitioningBy for true/false.',
      'toMap needs a merge function when keys can repeat.',
      'No side effects in lambdas; peek is for debugging.',
      'parallel() uses the shared common pool: avoid in request paths and I/O.'
    ],
    docs: [source('Java 21 API · java.util.stream package', api('util/stream/package-summary.html')), source('Java 21 API · Collectors', api('util/stream/Collectors.html')), source('Java 21 API · Stream', api('util/stream/Stream.html'))]
  }),

  'java-records': makePage('java-records', {
    title: 'Records',
    why: 'Records (Java 16) are now the default way to model DTOs, value objects and events, and Java 21 adds record patterns. Interviewers ask what records generate, whether they are truly immutable, how to validate them, and whether they can be JPA entities. These questions separate people who have used modern Java from those who only read about it.',
    visual: 'A record is a sealed envelope with a printed list of contents on the front. You fill it once when you create it, anyone can read the list, two envelopes with the same contents are equal, and you cannot change what is inside without making a new envelope.',
    sections: [
      section('java-records-basics', 'What a record generates',
        'record Money(long paise, String currency) {} declares a final class with private final fields, a canonical constructor taking all components in order, accessor methods named paise() and currency() (no get prefix), and equals, hashCode and toString based on all components. Records implicitly extend java.lang.Record and cannot extend another class, but they can implement interfaces.',
        'You can add static fields, static methods, instance methods and extra constructors that delegate to the canonical one. You cannot add instance fields beyond the components, which keeps the state exactly what the header declares. Nested records are implicitly static, so they do not capture an outer instance.',
        'A compact constructor, written without a parameter list, runs before the fields are assigned. It is the right place for validation (reject negative amounts) and normalisation (trim a string, copy a list). Assigning to the parameter inside the compact constructor changes what is stored, which is how List.copyOf in the example makes the record safe.'),
      section('java-records-immutability', 'Shallow immutability and defensive copies',
        'Records are shallowly immutable: the reference in each field cannot change, but the object it points to can. A record holding a mutable ArrayList can be changed through the original list or through the accessor. Copy collections in the compact constructor with List.copyOf, Set.copyOf or Map.copyOf, which also reject nulls.',
        'Because equals and hashCode use every component, records make excellent map keys and value objects, as long as the components themselves are immutable. Arrays are the exception: a record compares array components by reference, so two records holding equal arrays are not equal. Wrap arrays in a List or override equals and hashCode.',
        'To "change" a record, create a new one, often through a wither method such as withSeat(String seat) that returns new Booking(id, seat, amount). Java 21 has no built-in with-expressions, so withers are written by hand.'),
      section('java-records-patterns', 'Record patterns and where records fit in Spring',
        'Java 21 finalised record patterns: case Line(Point(var x1, var y1), Point(var x2, var y2)) deconstructs nested records in a switch or instanceof, and guards with when add conditions. Combined with sealed interfaces, this gives exhaustive, compiler-checked handling of data variants without visitor boilerplate.',
        'In Spring Boot, records are ideal for request and response DTOs (Jackson supports them), @ConfigurationProperties classes (constructor binding is automatic), projections in Spring Data JPA, and domain events. They are a poor fit for JPA entities, because entities need a no-argument constructor, mutable state for dirty checking and proxies for lazy loading, all of which records do not allow.',
        'Records also replace Lombok @Value in many codebases. The trade-off is that records expose all components publicly through accessors and always use all components in equals; if you need hidden state or identity-based equality, use a normal class.')
    ],
    steps: ['Declare record Money(long paise, String currency)', 'Compiler generates fields, canonical constructor, accessors, equals, hashCode, toString', 'Compact constructor validates and copies before fields are assigned', 'Callers read via accessors; "changes" create new instances', 'switch with record patterns deconstructs nested data safely'],
    code: javaCode['java-records'],
    mistakes: [
      'Assuming a record holding a List is fully immutable without copying the list.',
      'Using records as JPA entities.',
      'Putting arrays in records and expecting value equality.',
      'Writing a full canonical constructor just to validate, instead of a compact one.',
      'Calling accessors getAmount() out of habit; record accessors are amount().'
    ],
    failures: [
      'A cached record held a mutable list from the caller; a later request changed the list and corrupted cached responses for other users.',
      'A record used as an @Entity failed at startup because Hibernate needs a no-argument constructor and non-final fields.',
      'Two records with equal byte[] payloads were treated as different keys, causing duplicate processing in an idempotency map.'
    ],
    tradeoffs: [
      ['Record', 'DTOs, value objects, events, configuration properties, map keys.', 'Entities with identity, lazy loading or mutable lifecycle.', 'A normal class, or a JPA entity class.'],
      ['Lombok @Value / @Data', 'Older codebases below Java 16, or when you need builders.', 'New Java 21 code where records cover the need.', 'Records plus a hand-written builder.'],
      ['Sealed interface of records', 'A closed set of data variants handled with pattern matching.', 'Variants added by other modules.', 'An open interface plus polymorphic methods.']
    ],
    questions: [
      ['What does the compiler generate for a record?', 'Private final fields, a canonical constructor, accessors, equals, hashCode and toString.', 'For record Money(long paise, String currency) you get final fields, a constructor taking both, accessors paise() and currency(), and value-based equals, hashCode and toString. The class is final and extends java.lang.Record. You may add methods, static members and delegating constructors, but no extra instance fields.', 'Do not say records generate setters.',
        ['Can a record implement an interface?', 'Yes, records can implement any interfaces.'],
        ['Can a record extend a class?', 'No, it already extends java.lang.Record.']],
      ['Are records immutable?', 'Shallowly: fields cannot be reassigned, but referenced objects may still change.', 'The fields are final, but a List component can still be modified through the original reference. I copy collections in the compact constructor with List.copyOf. With immutable components, the record is effectively immutable.', 'Do not claim records are deeply immutable.',
        ['What does List.copyOf do with nulls?', 'It throws NullPointerException. List.copyOf does not allow null elements, which is useful in a record\'s compact constructor to reject bad input early.'],
        ['How do you change one field?', 'Create a new record, usually through a hand-written wither method.']],
      ['What is a compact constructor?', 'A constructor without a parameter list that runs before fields are assigned, used for validation and normalisation.', 'It sees the parameters and can reject bad values or reassign them, for example trimming or copying. After it finishes, the compiler assigns the fields from the possibly updated parameters. It removes the need to write a full canonical constructor.', 'Do not assign this.field inside a compact constructor; that does not compile.',
        ['Can you have other constructors?', 'Yes, but they must delegate to the canonical constructor with this(...).'],
        ['Where should cross-field validation go?', 'In the compact constructor, for example start date before end date.']],
      ['Why are records a bad fit for JPA entities?', 'Entities need a no-arg constructor, mutable fields and proxying, which records do not allow.', 'Hibernate instantiates entities reflectively, tracks changes by mutating fields, and creates proxy subclasses for lazy loading. Records are final with final fields, so none of that works. Records fit very well as projections and DTOs returned from repositories.', 'Do not force records into entities with workarounds.',
        ['Can Spring Data return records?', 'Yes, as DTO projections through derived queries or constructor expressions.'],
        ['Can an @Embeddable be a record?', 'Hibernate 6.2 and later support records as embeddables.']],
      ['How do record patterns work in Java 21?', 'They deconstruct a record into its components inside instanceof or switch, including nested records.', 'case Line(Point(var x1, var y1), Point(var x2, var y2)) when x1 == x2 binds all four values at once. With a sealed interface of records, the switch is checked for exhaustiveness. This replaces chains of instanceof and casts.', 'Do not confuse record patterns with simple type patterns like case Line l.',
        ['What does a guard do?', 'when adds a condition that must also hold for the case to match.'],
        ['Does the order of cases matter?', 'Yes, a more general case before a specific one is a compile error (dominance).']],
      ['How do equals and hashCode work for a record with an array component?', 'The array is compared by reference, so equal contents are not equal records.', 'Records use each component\'s equals, and arrays inherit identity equals from Object. Two records holding equal byte arrays are therefore not equal and hash differently. Use a List or override equals and hashCode with Arrays.equals and Arrays.hashCode.', 'Do not use array components in records used as keys.',
        ['What about toString with an array?', 'It prints the array identity like [B@1b6d3586, not its contents.'],
        ['Is overriding equals in a record allowed?', 'Yes, but equal components must still give equal records.']],
      ['Where do you use records in a Spring Boot application?', 'Request/response DTOs, configuration properties, projections and domain events.', 'Jackson serialises and deserialises records through the canonical constructor. @ConfigurationProperties binds to records through constructor binding automatically. Spring Data supports record projections, and events published with ApplicationEventPublisher work well as records.', 'Do not use records for beans with mutable state.',
        ['How do you validate a record DTO in a controller?', 'Put Jakarta constraints on the components and @Valid on the parameter.'],
        ['How do you give a record property a default value?', 'Normalise it in the compact constructor or use @DefaultValue for configuration properties.']],
      ['Scenario: a cached DTO record started showing data from another user. What could cause it?', 'A mutable component, such as a list, was shared and changed after caching.', 'If the record stored the caller\'s ArrayList, later code that reused or modified that list changed the cached object. I would copy collections in the compact constructor and return unmodifiable data. I would also add a test that mutates the source after construction.', 'Do not blame the cache library before checking mutability.',
        ['Would Stream.toList() help?', 'Yes, it returns an unmodifiable list, but copying in the record is still the safe rule.'],
        ['How do you detect such sharing?', 'Check list identity in a debugger, or make the source immutable and see what fails.']],
      ['Scenario: you are migrating Lombok @Value classes to records. What do you check?', 'Accessor names, builders, inheritance, JSON field names and frameworks that need getters.', 'Records use paise() not getPaise(), which can break expression languages or libraries expecting getters. Lombok builders and @With need replacements, and records cannot extend a base class. I would run serialisation tests to confirm JSON field names stay the same.', 'Do not migrate entity classes to records.',
        ['How do you replace @Builder?', 'Write a small static builder class or keep Lombok only for that type.'],
        ['Does Jackson need annotations for records?', 'No, recent Jackson versions map records automatically.']],
      ['Scenario: modelling a payment result that can be success, declined or pending. Records or a class with nullable fields?', 'A sealed interface with one record per outcome.', 'One class with nullable fields allows invalid states, like a declined result with a transaction id. A sealed interface with Success, Declined and Pending records makes each state carry exactly its data. A pattern-matching switch then forces every caller to handle every outcome.', 'Do not use a status enum plus a bag of optional fields.',
        ['What happens when you add a new outcome?', 'Every exhaustive switch without default fails to compile until it is handled.'],
        ['How does Jackson handle the sealed type?', 'Use @JsonTypeInfo and @JsonSubTypes, or a type field you map yourself.']]
    ],
    revision: [
      'Record = final class + final fields + canonical ctor + accessors + equals/hashCode/toString.',
      'Compact constructor: validate and copy before fields are assigned.',
      'Shallow immutability: copy collections with List.copyOf.',
      'Arrays in records compare by reference.',
      'Great for DTOs, config properties, projections and events; not for JPA entities.',
      'Java 21 record patterns + sealed types = exhaustive switches.'
    ],
    docs: [source('Java 21 API · java.lang.Record', api('lang/Record.html')), source('JEP 395 · Records', 'https://openjdk.org/jeps/395'), source('JEP 440 · Record Patterns', 'https://openjdk.org/jeps/440')]
  }),

  'java-sealed': makePage('java-sealed', {
    title: 'Sealed classes',
    why: 'Sealed classes and interfaces (Java 17) let you model a closed set of variants, and with Java 21 pattern matching for switch they give compiler-checked exhaustive handling. Interviewers use them to see whether you write modern Java and whether you understand algebraic data types: payment results, order states, API errors and commands.',
    visual: 'A sealed interface is a guest list at the door. Only the names on the list may enter, so when you count the guests you know exactly who can be there, and the compiler shouts if you forget one.',
    sections: [
      section('java-sealed-rules', 'The rules',
        'sealed interface PaymentResult permits Success, Declined, Pending declares that only these three types may implement it. Each permitted subtype must say how it continues the hierarchy: final (records and enums are implicitly final), sealed with its own permits list, or non-sealed to reopen extension below that point.',
        'Permitted subclasses must be in the same module, or in the same package if the code is in the unnamed module. If all subtypes are in the same source file, the permits clause can be omitted and the compiler infers it. Reflection exposes the list with Class.getPermittedSubclasses() and Class.isSealed().',
        'Sealing restricts who may extend a type, not who may use it. Any code can still declare variables of type PaymentResult and call its methods. The point is that the set of possible runtime classes is known and fixed at compile time.'),
      section('java-sealed-exhaustive', 'Exhaustive switches with pattern matching',
        'With a sealed type, a switch expression that covers every permitted subtype needs no default branch. If someone later adds a Refunded record to the permits list, every such switch stops compiling until the new case is handled. A default branch would silently swallow the new case, so leave it out on purpose.',
        'Java 21 pattern matching for switch adds type patterns (case Declined d), record patterns (case Declined(String reason, boolean retryable)) and guards (case Declined d when d.retryable()). Cases are checked for dominance: a general case placed before a more specific one is a compile error. case null can be handled explicitly; otherwise a null selector throws NullPointerException.',
        'This style replaces the visitor pattern for many uses. With visitors, adding an operation is easy but adding a variant means changing every visitor; with sealed types plus switch, both remain compiler-checked and the code reads top to bottom.'),
      section('java-sealed-design', 'Designing with sealed types',
        'Use sealed types for outcomes and states where each variant carries different data: PaymentResult, BookingState (Held, Confirmed, Cancelled with a reason), command types in a handler, or domain errors (NotFound, Conflict, Invalid). Each record holds exactly the fields that make sense for it, which removes nullable fields and impossible states.',
        'Do not seal types meant for extension by others: plugin interfaces, SPI contracts or a PaymentGateway that new providers implement. Those need an open interface and polymorphic methods. A simple rule: if adding a variant should force every handler to be reviewed, seal it; if adding an implementation should need no changes elsewhere, keep it open.',
        'For JSON, sealed hierarchies need type information. With Jackson use @JsonTypeInfo(use = Id.NAME, property = "type") and @JsonSubTypes on the interface, so the API contract shows a discriminator field. In a database, store a discriminator column and map variants explicitly rather than relying on Java class names.')
    ],
    steps: ['Declare sealed interface PaymentResult permits Success, Declined, Pending', 'Each permitted subtype is final, sealed or non-sealed', 'Callers switch over the value with type or record patterns', 'Compiler checks that every permitted subtype is covered', 'Adding a subtype breaks every switch until handled'],
    code: javaCode['java-sealed'],
    mistakes: [
      'Adding a default branch to an exhaustive switch over a sealed type, hiding future variants.',
      'Sealing plugin or SPI interfaces that other teams must implement.',
      'Forgetting that a permitted subtype must be final, sealed or non-sealed.',
      'Placing a general case before a guarded specific case, which does not compile.',
      'Serialising sealed hierarchies to JSON without a type discriminator.'
    ],
    failures: [
      'A new REFUND_PENDING status was added to an enum-and-if design; two services had default branches and silently treated it as success, releasing seats incorrectly.',
      'A Jackson payload for a sealed result had no type field, so the consumer could not tell Declined from Pending and retried everything.',
      'A teammate made a subtype non-sealed to silence a compile error, and an unexpected subclass in another package broke assumptions in later reviews.'
    ],
    tradeoffs: [
      ['Sealed interface + records', 'Closed set of variants with different data, handled in many places.', 'Variants are added by other modules or plugins.', 'Open interface with polymorphic methods.'],
      ['Enum', 'Variants carry no or identical data, like status codes.', 'Variants need different fields.', 'Sealed records.'],
      ['Visitor pattern', 'Older Java versions without pattern matching.', 'Java 21 code where switch patterns are available.', 'Sealed types with pattern-matching switch.']
    ],
    questions: [
      ['What is a sealed class or interface?', 'A type that lists exactly which classes may extend or implement it.', 'sealed interface PaymentResult permits Success, Declined, Pending fixes the set of subtypes at compile time. Each subtype must be final, sealed or non-sealed. It restricts extension, not use.', 'Do not say sealed means the class cannot be used outside its package.',
        ['Where must permitted subtypes live?', 'In the same module, or the same package in the unnamed module.'],
        ['When can you omit permits?', 'When all subtypes are declared in the same source file.']],
      ['What does non-sealed mean?', 'A permitted subtype that reopens extension to any subclass below it.', 'It lets one branch of a sealed hierarchy be extended freely while the top level stays closed. Exhaustiveness still works at the top level, because any subclass is still a kind of that non-sealed type. Use it rarely and deliberately.', 'Do not use non-sealed only to silence compile errors.',
        ['Are records allowed as permitted subtypes?', 'Yes, records are implicitly final.'],
        ['Can enums implement sealed interfaces?', 'Yes, enums are implicitly final or sealed.']],
      ['Why is a switch over a sealed type better without a default branch?', 'Without default, adding a variant breaks compilation until every switch handles it.', 'The compiler knows all permitted subtypes, so it can prove the switch is exhaustive. A default branch would catch a future variant silently and run the wrong logic. Leaving it out turns a missed case into a compile error.', 'Do not add default "just in case".',
        ['What happens at runtime if a new subtype appears from separately compiled code?', 'The switch throws MatchException.'],
        ['How is null handled?', 'It throws NullPointerException unless there is an explicit case null.']],
      ['How do guards work in pattern switches?', 'A when clause adds a boolean condition to a pattern case.', 'case Declined d when d.retryable() matches only retryable declines; a later case Declined d handles the rest. Cases are checked in order and dominance rules forbid a general case before a specific one. Guards keep business rules close to the variant.', 'Do not put the unguarded case first.',
        ['Do guarded cases count for exhaustiveness?', 'No, an unguarded case must still cover the type.'],
        ['Can guards call methods?', 'Yes, any boolean expression using the bound variables.']],
      ['Sealed types versus the visitor pattern: which do you choose in Java 21?', 'Sealed types with switch patterns, unless you must support old Java versions.', 'Visitors need accept methods and a visitor interface, and adding a variant changes every visitor. Sealed switches are shorter, read top to bottom and are still compiler-checked. Visitors remain useful in libraries that must support older Java.', 'Do not say visitors are always better OOP.',
        ['What is the expression problem?', 'The trade-off between adding new operations and adding new variants without changing existing code.'],
        ['Where do you put behaviour shared by all variants?', 'As a method on the sealed interface, possibly a default method.']],
      ['Sealed records or an enum: how do you decide?', 'Enum when variants carry the same or no data; sealed records when each variant has different data.', 'OrderStatus PENDING, PAID, SHIPPED fits an enum. A PaymentResult where Success has a transaction id and Declined has a reason fits sealed records, because each state carries only valid fields. Both give exhaustive switches.', 'Do not create an enum plus many nullable fields.',
        ['Can you mix them?', 'Yes, an enum can implement a sealed interface alongside records.'],
        ['Which is easier to store in a database?', 'Enums; sealed records need a discriminator column and mapping.']],
      ['How do you serialise a sealed hierarchy with Jackson?', 'Add a type discriminator with @JsonTypeInfo and list subtypes with @JsonSubTypes.', 'Use @JsonTypeInfo(use = Id.NAME, property = "type") on the interface and register each record with a stable name. The JSON then carries a "type" field that consumers can switch on. Never depend on Java class names in the public contract.', 'Do not expose fully qualified class names in JSON.',
        ['Why stable logical names?', 'Renaming a Java class must not break API clients.'],
        ['How do you test it?', 'Round-trip each variant through the mapper in a JSON slice test.']],
      ['Scenario: a new payment status was added and production silently treated it as success. How would sealed types have prevented this?', 'An exhaustive switch over a sealed type would fail to compile until the new status was handled.', 'The old code used an enum with if-else and a default branch that fell through to success. With a sealed interface and switch expressions without default, adding RefundPending would break every handler at compile time. I would also add a test per variant.', 'Do not rely on code review alone to find every handler.',
        ['What about consumers in other services?', 'Version the event contract and send unknown types to a dead letter path, not a default success.'],
        ['How do you roll out a new variant safely?', 'Deploy consumers that handle it before producers start sending it.']],
      ['Scenario: design the booking lifecycle states with sealed types.', 'sealed BookingState permits Held, Confirmed, Cancelled, Expired, each record with its own data.', 'Held carries expiresAt, Confirmed carries paymentId, Cancelled carries a reason and refund amount, and Expired carries nothing extra. Transitions are methods returning the next state, and a switch maps states to UI messages. Invalid combinations cannot even be constructed.', 'Do not model it as one class with status plus eight nullable fields.',
        ['Where do transition rules live?', 'In a small state machine method, for example confirm(Held h) returns Confirmed.'],
        ['How do you persist it?', 'Store a status column plus nullable columns, mapped to records in the repository layer.']],
      ['Scenario: a teammate wants to seal the PaymentGateway interface. Do you agree?', 'No, gateways are an extension point; keep the interface open.', 'New providers should be added by writing a new implementation, without touching code elsewhere. Sealing would force a change to the permits list for every provider, and plugins in other modules could not implement it. I would seal the result type, not the gateway.', 'Do not seal interfaces that are meant as extension points.',
        ['What would you seal instead?', 'PaymentResult and the error types the gateway returns.'],
        ['How do you add providers without code changes elsewhere?', 'Inject all PaymentGateway beans as a Map and select by configuration.']]
    ],
    revision: [
      'sealed + permits fixes the subtypes; each is final, sealed or non-sealed.',
      'Restricts extension, not usage.',
      'Switch over sealed type: exhaustive, no default, compile error on new variant.',
      'Patterns: type, record, guards with when; dominance order matters.',
      'Seal outcomes and states; keep extension points open.',
      'JSON needs a type discriminator.'
    ],
    docs: [source('JEP 409 · Sealed Classes', 'https://openjdk.org/jeps/409'), source('JEP 441 · Pattern Matching for switch', 'https://openjdk.org/jeps/441'), source('Java 21 API · Class (getPermittedSubclasses)', api('lang/Class.html'))]
  }),

  'java-exceptions': makePage('java-exceptions', {
    title: 'Exceptions',
    why: 'Exception handling decides whether production incidents are easy or impossible to debug. Interviewers ask checked versus unchecked, try-with-resources and suppressed exceptions, exception translation, and how errors flow through a Spring REST API. Senior candidates are expected to have a clear policy: where to catch, what to log, and what to return to the client.',
    visual: 'An exception is a fire alarm travelling up the floors of a building. Each floor (method) can handle it or let it rise. Good buildings handle it at the right floor, write one clear incident report, and never pull the alarm wire out (swallowing).',
    sections: [
      section('java-exceptions-hierarchy', 'The hierarchy and checked versus unchecked',
        'Throwable has two branches. Error (OutOfMemoryError, StackOverflowError) signals problems the application usually cannot recover from. Exception covers the rest; its subclass RuntimeException and its children are unchecked, while every other Exception is checked and must be declared with throws or caught.',
        'Checked exceptions force callers to think about recoverable conditions, such as IOException when reading a file. In practice they spread through layers and do not work well with lambdas, so modern frameworks, including Spring, prefer unchecked exceptions and translate checked ones at the boundary. Spring converts SQLException into its DataAccessException hierarchy for this reason.',
        'A useful rule: use checked exceptions only when the immediate caller can realistically recover. Use unchecked exceptions for programming errors (IllegalArgumentException, IllegalStateException) and for domain failures you handle centrally, such as SeatUnavailableException mapped to HTTP 409.'),
      section('java-exceptions-twr', 'try-with-resources, suppressed exceptions and finally',
        'try (var conn = ...; var stmt = ...) closes every AutoCloseable resource automatically, in reverse order of opening, even when the body throws. If both the body and close() throw, the body\'s exception is the one you see, and the close exception is attached as a suppressed exception, available through getSuppressed(). Before Java 7, the close exception often replaced the real error.',
        'finally always runs when the try block exits, whether normally, by return or by exception (except System.exit or a JVM crash). Never return from finally: it overrides any return value and swallows any in-flight exception. Use finally for cleanup that is not an AutoCloseable, such as releasing a lock in lock.lock(); try { ... } finally { lock.unlock(); }.',
        'Multi-catch (catch (IOException | SQLException e)) shares handling code. Catch the most specific exceptions first. Catching Exception or Throwable broadly is acceptable only at boundaries, such as a top-level job runner or a global handler, where you log and convert.'),
      section('java-exceptions-policy', 'An exception policy for a Spring service',
        'Translate low-level exceptions into domain exceptions at the layer that understands them, and always keep the cause: throw new SeatUnavailableException("could not reach inventory", e). Losing the cause, for example by throwing a new exception with only e.getMessage(), deletes the stack trace you need during an incident.',
        'Log an exception once, at the place where it is handled, with context (booking id, user id, trace id). Logging and rethrowing at every layer creates five copies of one stack trace and hides other errors. In a REST API, a @RestControllerAdvice maps exceptions to status codes and RFC 9457 problem details, logging 5xx errors with stack traces and 4xx errors briefly.',
        'Exceptions are not for normal control flow: creating them captures a stack trace and costs real CPU. For expected outcomes like "seat already booked" in a hot path, a result type (a sealed PaymentResult or Optional) can be clearer. In @Transactional methods, remember that Spring rolls back by default only on unchecked exceptions; checked exceptions commit unless you set rollbackFor.')
    ],
    steps: ['Low-level call throws IOException or SQLException', 'Repository or client translates it to a domain or Spring exception, keeping the cause', 'Service lets it propagate or handles a recoverable case', 'Transaction rolls back on unchecked exceptions', '@RestControllerAdvice logs once and returns a problem detail with the right status'],
    code: javaCode['java-exceptions'],
    mistakes: [
      'Swallowing exceptions with an empty catch block or only printStackTrace.',
      'Rethrowing a new exception without the original cause.',
      'Logging and rethrowing the same exception at every layer.',
      'Returning from a finally block.',
      'Expecting @Transactional to roll back on a checked exception by default.'
    ],
    failures: [
      'An empty catch around a payment callback hid a parsing error; bookings stayed in PENDING for two days before anyone noticed.',
      'A wrapper exception dropped the cause, so the logs showed only "booking failed" and the team could not see the underlying timeout.',
      'A service threw a checked exception inside @Transactional; the partial update committed and seats were marked sold without payment.'
    ],
    tradeoffs: [
      ['Unchecked domain exceptions', 'Failures handled centrally, such as a global REST handler.', 'The immediate caller must always handle the case.', 'Checked exception or a result type.'],
      ['Checked exceptions', 'Recoverable conditions the direct caller can act on.', 'Deep call chains and lambdas.', 'Translate to unchecked at the boundary.'],
      ['Result type (sealed or Optional)', 'Expected outcomes in hot paths, like validation or availability.', 'Truly exceptional, rare failures.', 'Exceptions with a global handler.']
    ],
    questions: [
      ['What is the difference between checked and unchecked exceptions?', 'Checked must be declared or caught; unchecked (RuntimeException and subclasses) need not be.', 'The compiler enforces handling of checked exceptions such as IOException. Unchecked ones signal programming errors or failures handled centrally. Spring prefers unchecked exceptions and translates checked ones, like SQLException into DataAccessException.', 'Do not say Error is a kind of Exception.',
        ['Should you catch Error?', 'Generally no, except at top-level boundaries to log before the process dies.'],
        ['Is NullPointerException checked?', 'No, it is a RuntimeException.']],
      ['How does try-with-resources work?', 'It closes every AutoCloseable in reverse order, even if the body throws.', 'Resources declared in the try header are closed automatically after the block. If the body and close both throw, the body\'s exception wins and the close exception is attached as suppressed. This replaced error-prone finally blocks.', 'Do not close resources manually in finally when try-with-resources fits.',
        ['How do you read suppressed exceptions?', 'Call getSuppressed() on the main exception.'],
        ['Can you use an existing variable as a resource?', 'Yes, since Java 9, if it is effectively final.']],
      ['Why should you never return from finally?', 'It overrides the try\'s return value and swallows any exception in flight.', 'A return in finally replaces whatever the try block returned or threw. The original exception disappears without a trace. Use finally only for cleanup.', 'Do not put business logic in finally.',
        ['Does finally run if try returns?', 'Yes, finally runs before the method actually returns.'],
        ['When does finally not run?', 'On System.exit, a JVM crash or a killed process.']],
      ['What is exception translation and why keep the cause?', 'Wrapping a low-level exception in a higher-level one while passing the original as the cause.', 'The service should not expose IOException to controllers, so it throws a domain exception like SeatUnavailableException. Passing the original as cause keeps the full stack trace under "Caused by". Without it, the root cause is lost during incidents.', 'Do not build a new exception from e.getMessage() only.',
        ['What does Spring translate SQLException into?', 'Its DataAccessException hierarchy, such as DuplicateKeyException.'],
        ['How do you add context without losing the cause?', 'Include ids in the message and pass the original as cause.']],
      ['Where should exceptions be logged?', 'Once, where they are handled, with context.', 'Logging at every layer duplicates the stack trace and buries the real signal. I let exceptions propagate to a handler such as @RestControllerAdvice or a job runner, which logs once with booking id and trace id. 4xx errors are logged briefly, 5xx with full stack traces.', 'Do not log-and-rethrow in every layer.',
        ['What context should a log line have?', 'Trace id, user or booking id, operation and key parameters, never secrets.'],
        ['Why not log 4xx errors as ERROR?', 'Client mistakes are expected and would flood alerts.']],
      ['Does @Transactional roll back on every exception?', 'By default only on unchecked exceptions and Errors.', 'Checked exceptions commit the transaction unless rollbackFor is set. This is a common source of half-saved data. I either use unchecked domain exceptions or declare rollbackFor explicitly.', 'Do not assume any thrown exception rolls back.',
        ['How do you mark rollback without throwing?', 'Call TransactionAspectSupport.currentTransactionStatus().setRollbackOnly(). The method can then return normally and Spring still rolls the transaction back at the end.'],
        ['What if the exception is caught inside the method?', 'The proxy never sees it, so no rollback happens.']],
      ['Are exceptions expensive?', 'Creating one captures a stack trace, which costs CPU; throwing itself is relatively cheap.', 'In hot paths that fail often, exceptions for normal outcomes waste CPU and clutter logs. A result type is clearer for expected cases like "seat taken". For truly rare failures, exceptions are fine.', 'Do not use exceptions as normal control flow in loops.',
        ['How can you make an exception cheaper?', 'Use the constructor with writableStackTrace set to false, for special cases only.'],
        ['What is OmitStackTraceInFastThrow?', 'A HotSpot optimisation that drops stack traces for frequently thrown built-in exceptions.']],
      ['Scenario: logs show "Booking failed" with no stack trace and no cause. How do you fix the code?', 'Find where the exception is wrapped or caught and keep the cause, logging once at the handler.', 'Somewhere a catch block either swallowed the exception or created a new one without the cause. I would pass the original as cause, remove intermediate log statements, and ensure the global handler logs 5xx with stack trace and trace id. Then I would add a test asserting the cause chain.', 'Do not add more log statements at every layer.',
        ['How do you find the swallowing catch?', 'Search for catch blocks that neither rethrow nor log the exception object.'],
        ['What static analysis helps?', 'Sonar or Error Prone rules for empty catch blocks and lost causes.']],
      ['Scenario: bookings were marked sold although payment threw an exception. What went wrong?', 'The exception was checked or caught inside @Transactional, so the transaction committed.', 'Either the method threw a checked exception without rollbackFor, or a catch inside the method swallowed the failure. I would make the payment failure an unchecked exception or set rollbackFor, and remove the inner catch. A test with a failing fake gateway would prove the rollback.', 'Do not fix it by manually deleting rows later.',
        ['How do you test rollback?', 'An integration test where the fake gateway throws, then assert nothing was saved.'],
        ['What if payment is a remote call?', 'Do not hold a DB transaction open across it; use a saga or outbox.']],
      ['Scenario: a file import job must keep going when one row is bad. How do you handle exceptions?', 'Catch per row, record the failure with context, continue, and report a summary.', 'The loop catches exceptions for one row, records the row number and reason, and writes the row to an error table. The job ends with counts of good and bad rows and fails only if errors exceed a threshold. Infrastructure errors like a lost DB connection still stop the job.', 'Do not catch Exception around the whole loop and stop at the first error.',
        ['How do you avoid flooding logs?', 'Log a summary and a few samples; store details in the error table.'],
        ['How do you make reruns safe?', 'Make the import idempotent with natural keys or upserts.']]
    ],
    revision: [
      'Throwable → Error | Exception → RuntimeException (unchecked).',
      'Checked only when the direct caller can recover.',
      'try-with-resources: reverse close order, close errors become suppressed.',
      'Never return from finally.',
      'Translate with the cause; log once where handled.',
      '@Transactional rolls back only on unchecked by default.'
    ],
    docs: [source('Java tutorial · Exceptions', 'https://docs.oracle.com/javase/tutorial/essential/exceptions/index.html'), jls(11, 'Exceptions'), source('Java 21 API · Throwable', api('lang/Throwable.html'))]
  }),

  'java-immutability': makePage('java-immutability', {
    title: 'Immutability',
    why: 'Immutable objects are thread-safe without locks, safe as map keys and safe to cache and share. Interviewers ask how to write an immutable class, why String is immutable, the difference between unmodifiable views and copies, and what final really guarantees. It is also a core part of concurrency answers.',
    visual: 'An immutable object is a printed train ticket: once printed, no one can change the seat on it. To change the seat, you print a new ticket. A mutable object is a whiteboard anyone with access can rewrite.',
    sections: [
      section('java-immutability-recipe', 'How to build an immutable class',
        'Make the class final (or use a record) so subclasses cannot add mutable state. Make every field private and final. Set all fields in the constructor and provide no setters. For mutable inputs such as lists or arrays, make a defensive copy in the constructor, and never return the internal mutable object; return an unmodifiable copy or an immutable type.',
        'Changes become methods that return a new instance, like withTime in the example or plus in a Money class. This style is called a functional update or "wither". Value objects such as Money, DateRange and SeatId fit this naturally and make domain code easier to reason about.',
        'Do not let this escape during construction, for example by registering a listener in the constructor. Another thread could see the object before its fields are set. Correctly constructed objects with final fields are safely published under the Java Memory Model.'),
      section('java-immutability-views', 'Unmodifiable views versus immutable copies',
        'Collections.unmodifiableList(list) returns a read-only view: you cannot modify through it, but changes to the underlying list are visible. That is not immutability. List.copyOf, Set.copyOf, Map.copyOf, List.of and Stream.toList() give unmodifiable collections that do not depend on the source.',
        'List.of and List.copyOf reject null elements and throw UnsupportedOperationException on add, remove or set. List.copyOf returns the same instance if the input is already an unmodifiable list from these factories, so copying is cheap when the data is already immutable.',
        'final applies to the reference, not the object. A final StringBuilder can still be appended to, and a final List can still be modified. Immutability requires final references plus immutable objects behind them, all the way down to the data you care about.'),
      section('java-immutability-why', 'Why immutability pays off',
        'Immutable objects are thread-safe by construction: there is no state to race on, so they can be shared across threads, cached and reused without locks. The final-field guarantee of the Java Memory Model ensures that any thread that sees the reference also sees the fields as set by the constructor.',
        'String is immutable so it can be shared in the string pool, used safely as a HashMap key (its hash is cached), and passed into security-sensitive APIs (file paths, class names, URLs) without the caller changing it after a check. That last point prevents time-of-check to time-of-use attacks.',
        'The cost is allocation: every change creates a new object. Modern JVMs make short-lived objects cheap, so this rarely matters, but in tight loops use a mutable builder (StringBuilder) locally and freeze the result. Keep mutable state confined to one method or one thread, and share only immutable results.')
    ],
    steps: ['Mark the class final or use a record', 'Make fields private final; set them once in the constructor', 'Defensively copy mutable inputs (List.copyOf)', 'Return immutable data, never internal mutable objects', 'Changes return a new instance (withX / plus)'],
    code: javaCode['java-immutability'],
    mistakes: [
      'Treating Collections.unmodifiableList as an immutable copy.',
      'Declaring a field final and assuming the object behind it cannot change.',
      'Returning the internal mutable list from a getter.',
      'Forgetting to make the class final, so a subclass adds mutable state.',
      'Leaking this from the constructor before fields are set.'
    ],
    failures: [
      'A configuration object exposed its internal Map; one request handler modified it and every later request used the wrong rate limits.',
      'A cache key object had a mutable field that was changed after insertion, so the entry could never be found again and memory grew.',
      'An unmodifiable view over a list that a background job kept updating returned inconsistent data to API callers mid-update.'
    ],
    tradeoffs: [
      ['Immutable value objects', 'Shared data, cache entries, map keys, concurrent code.', 'Very large objects updated in tight loops.', 'Local mutable builders, frozen at the end.'],
      ['Unmodifiable view', 'Exposing read-only access to state you still own and update.', 'Callers need a stable snapshot.', 'List.copyOf snapshot.'],
      ['Copy-on-write swap', 'Read-mostly shared config or routing tables.', 'Frequent writes to large structures.', 'ConcurrentHashMap or a lock.']
    ],
    questions: [
      ['How do you make a class immutable?', 'Final class, private final fields, no setters, defensive copies in and out.', 'I make the class final or use a record, set every field once in the constructor and copy mutable inputs with List.copyOf. Getters return immutable data, never internal mutable objects. Changes return a new instance.', 'Do not stop at "make the fields final".',
        ['Why make the class final?', 'A subclass could add mutable state or override methods to break guarantees.'],
        ['Why copy inputs?', 'The caller still holds the original reference and could change it.']],
      ['What is the difference between Collections.unmodifiableList and List.copyOf?', 'unmodifiableList is a read-only view of a list that can still change; List.copyOf is an independent unmodifiable copy.', 'Changes to the source show through the view. List.copyOf creates a separate unmodifiable list and rejects nulls. Use copyOf for snapshots and the view only when you deliberately expose live read-only state.', 'Do not call the view immutable.',
        ['What does List.of do with nulls?', 'It throws NullPointerException. List.of rejects null elements, and the list it returns is unmodifiable.'],
        ['Is Stream.toList() unmodifiable?', 'Yes, it returns an unmodifiable list.']],
      ['Does final make an object immutable?', 'No, final only stops the reference from being reassigned.', 'A final List can still have elements added, and a final StringBuilder can still be appended to. Immutability needs final references to immutable objects. final fields do give safe publication guarantees.', 'Do not equate final with immutable.',
        ['What does final do for a method?', 'It prevents overriding. A final method cannot be overridden in a subclass, which is different from a final field that cannot be reassigned.'],
        ['What does final do for a local variable?', 'It prevents reassignment and allows capture in lambdas.']],
      ['Why is String immutable?', 'For sharing in the string pool, safe hashing and security.', 'Immutable strings can be shared from the pool and cache their hash, which makes them great map keys. Security APIs can check a path or class name without the caller changing it afterwards. They are also thread-safe for free.', 'Do not say it is immutable only for performance.',
        ['What does String.intern do?', 'Returns the canonical pooled instance for that content.'],
        ['Why use char[] for passwords?', 'You can wipe a char array after use; a String stays until garbage collected.']],
      ['Why are immutable objects thread-safe?', 'There is no state to change, so there is nothing to race on.', 'Multiple threads can read the same instance without locks. The Java Memory Model guarantees that final fields set in the constructor are visible to any thread that sees the reference, if this did not escape during construction. That makes sharing and caching safe.', 'Do not forget the "this must not escape" condition.',
        ['What is safe publication?', 'Making an object visible to other threads so they see its fully constructed state.'],
        ['Is an effectively immutable object thread-safe?', 'Only if it is published safely, for example via a volatile field or a concurrent collection.']],
      ['How do you "modify" an immutable object?', 'Return a new instance with the changed value.', 'Methods like withSeat or plus build a new object, leaving the old one unchanged. This is how String, BigDecimal and java.time types work. The old instance can still be safely used by other threads.', 'Do not add setters "for convenience".',
        ['Does this create too much garbage?', 'Short-lived objects are cheap in modern GCs; measure before optimising.'],
        ['What about large objects?', 'Use structural sharing or a builder for batched changes.']],
      ['Are java.time types immutable?', 'Yes, LocalDate, Instant and friends are immutable and thread-safe.', 'Unlike java.util.Date and SimpleDateFormat, java.time types never change after creation. plusDays returns a new instance, and DateTimeFormatter is thread-safe. That is a major reason to prefer java.time.', 'Do not share a SimpleDateFormat between threads.',
        ['What happens if you call date.plusDays(1) and ignore the result?', 'Nothing changes; the result is lost.'],
        ['Is BigDecimal immutable?', 'Yes, its operations return new instances.']],
      ['Scenario: a shared config Map was modified by one request and broke rate limits for everyone. How do you fix it?', 'Make the config immutable with Map.copyOf and expose no mutable references.', 'I would build the config once, freeze it with Map.copyOf, and have getters return the unmodifiable map. Reloads create a new config object and swap it atomically through a volatile field or AtomicReference. Tests would assert that modifying the returned map throws.', 'Do not fix it by adding synchronized around every read.',
        ['How do you reload config safely?', 'Build a new immutable instance and swap the reference atomically.'],
        ['How does Spring help?', '@ConfigurationProperties bound to records gives immutable configuration.']],
      ['Scenario: cache entries disappear and memory grows. The key class has a mutable field. What happened?', 'The key changed after insertion, so its hash bucket no longer matches and the entry is unreachable.', 'Changing a field used in hashCode moves the logical key without moving the entry, so get cannot find it and put adds a duplicate. Memory grows with orphaned entries. I would make the key an immutable record.', 'Do not only increase the cache size.',
        ['How do you find this in a heap dump?', 'Look for a map with many entries whose keys look identical.'],
        ['What else does the cache need?', 'A bounded size and expiry, for example with Caffeine.']],
      ['Scenario: a hot loop builds a report string with += and is slow. Does immutability matter here?', 'Yes, each += creates a new String; use a local StringBuilder and freeze the result.', 'Since String is immutable, concatenation in a loop copies the growing text every time, which is quadratic. A StringBuilder confined to the method is mutable but not shared, so it is safe. The final toString gives an immutable result to share.', 'Do not share a StringBuilder between threads.',
        ['Does the compiler optimise + in a loop?', 'It optimises single expressions, not concatenation across loop iterations.'],
        ['What about String.join or Collectors.joining?', 'They are clean alternatives for joining collections.']]
    ],
    revision: [
      'Final class, private final fields, no setters, copy in and out.',
      'Views reflect source changes; copies (List.copyOf) do not.',
      'final = reference cannot change; the object may still mutate.',
      'Immutable = thread-safe + safe keys + safe to cache.',
      'String immutable for pool, hashing and security.',
      'Mutate locally (builder), share only immutable results.'
    ],
    docs: [source('Java tutorial · Immutable objects', 'https://docs.oracle.com/javase/tutorial/essential/concurrency/immutable.html'), source('Java 21 API · List (unmodifiable lists)', api('util/List.html')), jls(17, 'Threads and locks (final field semantics)')]
  })
};
