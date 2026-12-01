export const topicPagesLldPatterns = {
  "lld-creational": {
    "why": "Interviewers use Singleton, Factory, Builder and Prototype to see whether you know how an object should be born, and when the pattern is a hidden global. A senior answer names the thread-safety hole in a lazy singleton and says when a record or a constructor is the better tool.",
    "sections": [
      {
        "id": "lld-singleton",
        "title": "Singleton",
        "paragraphs": [
          "A singleton is one instance for the lifetime of the class loader. EagerIds creates it when the class loads. HolderIds creates it when instance() is first called, which is the initialization-on-demand holder idiom from Effective Java. Registry.INSTANCE is an enum, and the JVM guarantees one constant. DclIds is double-checked locking: the field is volatile so a second thread cannot see a reference to an object whose constructor has not finished.",
          "A lazy singleton that checks if (one == null) and then assigns one = new DclIds() with no lock and no volatile is not thread-safe. Two threads can both see null, and even one write can be published before the constructor finishes. Do not demo that race and then claim a particular interleaving; the bug is that the interleaving is not defined.",
          "Do not use a singleton as a hidden global. It is hard to pass a fake in a test, and Spring already manages one shared bean with a scope, which is not the same as writing new Singleton(). Prefer an ordinary object that the caller owns, unless the process truly has one of the thing (a process-wide id generator, a metrics registry).",
          "java.lang.Runtime.getRuntime() is the JDK example people already know: one Runtime for the process, reached through a static method, not through new. The enum form in this file, Registry.INSTANCE, is the one to recommend when you truly need a singleton, because the language rules for enum constants close the usual construction holes. EagerIds and HolderIds are here so you can say which publication rule you are relying on.",
          "Use a singleton when the process really has one of the thing, such as a metrics registry. Do not use it for a seat, a lot, or a show. Those are objects the caller owns, and a singleton makes the test pass a hidden global. The interview trap is a lazy singleton with no volatile and no lock: you do not demo that race and then bless one interleaving."
        ]
      },
      {
        "id": "lld-factory",
        "title": "Factory",
        "paragraphs": [
          "SeatFactory.simple is a simple factory: one method switches on a string and returns a SeatKind. The caller does not write new. A Factory Method moves that choice into a subclass. StandardCreator and VipCreator each implement Creator.make(). Adding a type means a new creator, not a new branch in every caller.",
          "Abstract Factory is a family of products that must match (a UI kit of button plus checkbox, for example). It is not a separate Index row. The page prints that distinction and does not add an id. Use it only when two or more products must be created together so they stay compatible.",
          "Executors.newFixedThreadPool is a factory method in the JDK: the caller asks for an ExecutorService and does not write the pool class. SeatFactory.simple is the smaller form, a switch on a string. StandardCreator and VipCreator are the factory method, so the choice of class sits in the subclass.",
          "Do not add a factory for one product and no expected second. A constructor is clearer. Abstract Factory stays a comparison: a family of products that must match. This page prints that sentence and does not add an index id. The trap is calling every static method a factory, including a method that only validates."
        ]
      },
      {
        "id": "lld-builder",
        "title": "Builder",
        "paragraphs": [
          "BookingRequest has three fields and the constructor is private. The Builder collects user, seat and holdMinutes, checks them in build(), and only then returns the request. That replaces a telescoping constructor (a pile of overloads) and a pile of setters that leave the object half built.",
          "A Java record is the better choice when every field is required, small, and there is no validation story beyond the constructor. Builder earns its place when there are many optional fields or a real invariant that should fail in build() rather than after a setter.",
          "Locale.Builder in java.util is the JDK shape: you set pieces and build() either returns a valid Locale or fails. StringBuilder is not that pattern. It is a mutable buffer, and it does not protect an invariant at the end. BookingRequest.Builder checks the fields in build() and the constructor stays private, so a half-built request cannot escape.",
          "Use a builder when there are many optional fields or a check that belongs at the end. Do not use it for three required fields with no rule. A record, or a constructor, is the better answer, and you say so. The trap is a builder whose setters leave the object mutable after build()."
        ]
      },
      {
        "id": "lld-prototype",
        "title": "Prototype",
        "paragraphs": [
          "SeatLayout.shallowCopy shares the list. After the copy changes index 0, the original also reads Z9. deepCopy copies the list, so the original stays A1. That is the whole pattern: start from an existing object instead of from a blank constructor.",
          "Object.clone() is a poor default. It is protected, it throws CloneNotSupportedException unless you implement Cloneable, and the default copy is shallow. A copy constructor or a method you wrote, like deepCopy(), makes the sharing explicit. Do not call clone() and assume the nested list was copied.",
          "The file shows the only difference that matters. shallowCopy shares the list, so editing the copy changes the original to Z9. deepCopy copies the list, so the original stays A1. Object.clone is the JDK mechanism, and the default is shallow. The file does not call clone, because the sharing would be hidden.",
          "Use a prototype when you have a valid object and you want another with small differences. Do not use it when a constructor is obvious. The trap is a copy that shares a nested collection and a test that only checks the outer reference."
        ]
      }
    ],
    "visual": "Four ways to get an object: a shared EagerIds, a Factory that picks the class, a Builder that checks fields, and a SeatLayout copy that may or may not share the list.",
    "diagram": {
      "kind": "class",
      "boxes": [
        {
          "name": "EagerIds",
          "fields": [
            "ONE"
          ],
          "methods": [
            "instance()"
          ]
        },
        {
          "name": "HolderIds",
          "fields": [
            "Holder.ONE"
          ],
          "methods": [
            "instance()"
          ]
        },
        {
          "name": "DclIds",
          "fields": [
            "volatile one"
          ],
          "methods": [
            "instance()"
          ]
        },
        {
          "name": "SeatFactory",
          "fields": [],
          "methods": [
            "simple(code)"
          ]
        },
        {
          "name": "BookingRequest.Builder",
          "fields": [
            "user",
            "seat",
            "holdMinutes"
          ],
          "methods": [
            "build()"
          ]
        },
        {
          "name": "SeatLayout",
          "fields": [
            "seats"
          ],
          "methods": [
            "shallowCopy()",
            "deepCopy()"
          ]
        }
      ],
      "relations": [
        "EagerIds, HolderIds and DclIds each keep one instance",
        "SeatFactory.simple returns a SeatKind",
        "StandardCreator and VipCreator extend Creator",
        "BookingRequest.Builder builds a BookingRequest",
        "SeatLayout.deepCopy copies the seat list; shallowCopy shares it"
      ]
    },
    "sequence": {
      "kind": "sequence",
      "steps": [
        "Caller -> Builder: user(U1)",
        "Caller -> Builder: seat(A1)",
        "Caller -> Builder: holdMinutes(15)",
        "Caller -> Builder: build()",
        "Builder --> Caller: BookingRequest"
      ]
    },
    "mistakes": [
      "A lazy singleton with no volatile and no lock, then a claim that it is thread-safe.",
      "Using Singleton because the class is important, not because the process must have one instance.",
      "Calling Abstract Factory a separate topic when the Index only has Factory.",
      "clone() used as a deep copy."
    ],
    "failures": [
      "A double-checked singleton without volatile lets a thread use an object whose fields are still default, which shows up as a null inside a published config.",
      "A simple factory switch that throws on an unknown code becomes a deploy-time outage when a new seat type is added in one service and not in the factory.",
      "A shallow copy of a layout shared between two requests lets one booking rename the other's seat."
    ],
    "tradeoffs": [
      {
        "choice": "Enum singleton",
        "use": "The instance is stateless or its state is the enum itself, and you want the JVM to forbid a second instance.",
        "avoid": "You need a subclass, or lazy construction with arguments.",
        "alternative": "Holder idiom when the instance is heavy and not always needed."
      },
      {
        "choice": "Factory method",
        "use": "The caller should depend on Creator, and each product family is a subclass.",
        "avoid": "There is one product and one line of new. A method is enough.",
        "alternative": "Simple factory when the set of types is closed and small."
      },
      {
        "choice": "Builder",
        "use": "Many fields, some optional, and build() can reject a bad combination.",
        "avoid": "Three required fields with no invariant. A record is clearer.",
        "alternative": "A compact constructor or a record."
      },
      {
        "choice": "Prototype",
        "use": "The object is expensive to set up and the copy is the variant.",
        "avoid": "The object is tiny, or the copy must not share nested mutable state and you have not written the deep copy.",
        "alternative": "A constructor that takes the parts you actually need to share."
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What does a singleton guarantee?",
        "short": "One instance of that class in that class loader, reached through a method or an enum constant.",
        "senior": "It does not guarantee one instance on the planet, or one instance across class loaders. Eager, holder, enum and volatile double-checked locking are four implementations. A test that needs a fake should not be forced through the global.",
        "followups": [
          {
            "q": "Why volatile in double-checked locking?",
            "a": "Without volatile a thread can see the reference before the constructor writes the fields."
          },
          {
            "q": "When is the holder idiom enough?",
            "a": "When you want lazy, thread-safe creation and the constructor takes no arguments."
          }
        ],
        "red": "Do not say a singleton is thread-safe just because the constructor is private."
      },
      {
        "level": "basic",
        "q": "Simple factory or factory method?",
        "short": "Simple factory is one method with a switch. Factory method is an overridable make() so the subclass chooses the class.",
        "senior": "SeatFactory.simple returns standard or vip. StandardCreator and VipCreator are the factory method. Abstract Factory would create a matching family of products; this Index has no separate row for it.",
        "followups": [
          {
            "q": "What breaks if you add a type only in the switch?",
            "a": "Every caller of the string code must learn the new string, and a missed case throws."
          },
          {
            "q": "Is a static simple() open for extension?",
            "a": "No. A new type edits SeatFactory. A new Creator subclass does not."
          }
        ],
        "red": "Do not say every new keyword needs a factory."
      },
      {
        "level": "mid",
        "q": "Why is a builder not just setters?",
        "short": "Setters leave a half-built object in the caller's hands. build() checks user, seat and holdMinutes, then returns a finished request.",
        "senior": "The constructor of BookingRequest is private, so the only way out is build(). A telescoping constructor is a pile of overloads that is hard to read at the call site. A record is better when all fields are required and small.",
        "followups": [
          {
            "q": "What if build() is called twice?",
            "a": "Each call can return a new request from the same builder values. Say so, rather than assuming a one-shot builder."
          },
          {
            "q": "When would you reject the builder?",
            "a": "Three required fields and no cross-field rule. The builder is ceremony."
          }
        ],
        "red": "Do not say a builder is required for immutability. A constructor can do that."
      },
      {
        "level": "mid",
        "q": "Shallow copy or deep copy?",
        "short": "Shallow shares the nested list, so a write through the copy changes the original. Deep copies the list.",
        "senior": "The program prints shallow Z9 and deep A1. clone() is not used, because the default is shallow and the API is awkward. A copy constructor makes the policy obvious.",
        "followups": [
          {
            "q": "What if the list holds mutable seat objects?",
            "a": "Copying the list is not enough. You copy each seat too, or you document that seats are shared."
          },
          {
            "q": "Is List.copyOf a deep copy?",
            "a": "It is an unmodifiable copy of the references. The elements are the same objects."
          }
        ],
        "red": "Do not say clone() always deep-copies."
      },
      {
        "level": "senior",
        "q": "Why not a lazy singleton without a lock?",
        "short": "Two threads can both pass the null check and both publish an instance, or one can publish an object before its fields are visible.",
        "senior": "The JLS memory model allows a write to the reference to be seen before the writes inside the constructor, unless the field is volatile or the publication is locked. This file does not try to print a race, because the interleaving is not deterministic.",
        "followups": [
          {
            "q": "What does the enum form buy you?",
            "a": "The language creates the constant once and serialization will not mint a second one by the usual path."
          },
          {
            "q": "What does Spring do instead?",
            "a": "A singleton-scoped bean is one instance in the context. It is not a private constructor you wrote."
          }
        ],
        "red": "Do not say you reproduced the race and the output is always two instances."
      },
      {
        "level": "senior",
        "q": "When is a factory showing off?",
        "short": "When there is one class and the caller can write new. The factory adds a type and no decision.",
        "senior": "Use it when the concrete class should be hidden, when the choice depends on a code, or when tests want to substitute a creator. Do not hide a single new behind a factory of one.",
        "followups": [
          {
            "q": "How do you test the factory?",
            "a": "Pass the code and assert the kind. Do not assert the class name if the contract is kind()."
          },
          {
            "q": "Where does the string code come from?",
            "a": "A request or a config, not a hard-coded branch in the seat itself."
          }
        ],
        "red": "Do not invent a factory for every class in the diagram."
      },
      {
        "level": "senior",
        "q": "What invariant does the booking builder protect?",
        "short": "user and seat are non-blank, and holdMinutes is at least 1. A bad builder never returns a request.",
        "senior": "The checks live in build(), not in the caller. That is the point of a private constructor. If a new field is added, build() is the one place that must learn the rule.",
        "followups": [
          {
            "q": "What about a hold of 0?",
            "a": "The code throws IllegalArgumentException. Say that, and say whether a zero hold should mean confirm immediately in a fuller design."
          },
          {
            "q": "Could a record do this?",
            "a": "Yes, if the canonical constructor throws. The builder is for the optional-field case."
          }
        ],
        "red": "Do not say the builder validates because the fields are final. Final does not check blank."
      },
      {
        "level": "scenario",
        "q": "A teammate stores the database in a singleton. What do you say?",
        "short": "A process-wide connection is a hidden dependency. Tests cannot point it at another database without a static setter, which is another global.",
        "senior": "Pass the data source into the service. If you truly need one pool, the pool is created in main or by the framework and handed down. The singleton keyword is not what makes pooling correct.",
        "followups": [
          {
            "q": "What about two class loaders?",
            "a": "Each loader has its own EagerIds.ONE. An application server can surprise you."
          },
          {
            "q": "Is an enum safe to serialize?",
            "a": "The enum constant is resolved back to the same constant. A hand-written singleton needs readResolve."
          }
        ],
        "red": "Do not say the singleton makes the database thread-safe. The pool has its own rules."
      },
      {
        "level": "scenario",
        "q": "The product owner wants a third seat type next week. Where does it go?",
        "short": "A new SeatKind and a new Creator, or one new branch in SeatFactory.simple if you kept the simple factory. Not a change in BookingRequest.",
        "senior": "Say which choice you already made. The simple factory must be edited. The factory method grows by a class. Abstract Factory would only matter if the new type brought a matching family of other objects.",
        "followups": [
          {
            "q": "What test do you add?",
            "a": "simple or make returns the new kind, and an unknown code still throws."
          },
          {
            "q": "What do you refuse to invent?",
            "a": "A pricing rule the prompt did not state. The factory only chooses the class."
          }
        ],
        "red": "Do not add an Abstract Factory row or a new Index id for one new class."
      },
      {
        "level": "scenario",
        "q": "Prototype of a layout that is in use by another request. What do you copy?",
        "short": "The list of ids, if the ids are immutable strings. Not the live booking state.",
        "senior": "shallowCopy is wrong the moment the copy can mutate the list. deepCopy in this file copies the list and shares the strings, which is safe because strings are immutable. If seats were mutable objects, the copy would be too shallow.",
        "followups": [
          {
            "q": "How do you test it?",
            "a": "Mutate the copy and assert the source, as the program does."
          },
          {
            "q": "When is sharing right?",
            "a": "When the nested objects are immutable and you want to save the allocation."
          }
        ],
        "red": "Do not copy a live seat and then book both, unless the copy is a new seat with its own owner."
      }
    ],
    "revision": [
      "Eager, holder, enum, and volatile double-checked locking are the four singletons in the file.",
      "A lazy singleton without volatile is not thread-safe. Do not claim a deterministic race.",
      "Simple factory switches. Factory method subclasses make(). Abstract Factory is only a comparison.",
      "Builder.build() checks the request. A record replaces a builder when the fields are few and required.",
      "Shallow copy shares the list (prints Z9). Deep copy does not (prints A1).",
      "Do not use a singleton as a stand-in for a Spring bean."
    ],
    "prompt": "Teach me creational patterns from the seat example in LldCreational.java. Start from the four singleton forms and why a lazy singleton without volatile is unsafe. Then contrast simple factory, factory method, and a short abstract-factory comparison without adding a new topic. Then builder versus a record, then shallow versus deep copy of SeatLayout. Quiz me one question at a time, and do not require my wording to match a script. Do not call an API.",
    "docs": [
      {
        "title": "Java Language Specification 21, Chapter 8 (Classes)",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html"
      },
      {
        "title": "Refactoring Guru, Singleton",
        "url": "https://refactoring.guru/design-patterns/singleton"
      },
      {
        "title": "Java enum types",
        "url": "https://docs.oracle.com/javase/tutorial/java/javaOO/enum.html"
      }
    ],
    "videos": [
      {
        "kind": "video",
        "source": "YouTube",
        "channel": "Christopher Okhravi",
        "title": "Singleton Pattern – Design Patterns (ep 6)",
        "url": "https://www.youtube.com/watch?v=hUE_j6q0LTQ",
        "minutes": 20,
        "focus": "Watch how a single instance is forced. This page adds the holder idiom, volatile double-checked locking, and when not to use a singleton. The video does not run LldCreational.java."
      },
      {
        "kind": "video",
        "source": "YouTube",
        "channel": "Christopher Okhravi",
        "title": "Factory Method Pattern – Design Patterns (ep 4)",
        "url": "https://www.youtube.com/watch?v=EcFVTgRHJLM",
        "minutes": 27,
        "focus": "Watch Factory Method as a subclass that decides the product. This page also shows the simple factory switch, and it treats Abstract Factory as a comparison only."
      },
      {
        "kind": "video",
        "source": "YouTube",
        "channel": "Udit Agarwal",
        "title": "Builder Pattern - Design Patterns |  Object Oriented Design | OOPs | Java",
        "url": "https://www.youtube.com/watch?v=6Wi2XZeAf-Q",
        "minutes": 14,
        "focus": "Watch the telescoping-constructor problem. This page's builder is BookingRequest, and a record is the alternative when the object is small."
      },
      {
        "kind": "video",
        "source": "YouTube",
        "channel": "Design Patterns Lectures",
        "title": "The Prototype Design Pattern",
        "url": "https://www.youtube.com/watch?v=ITSytkUBbZ8",
        "minutes": 7,
        "focus": "Watch the idea of copying an existing object. This page shows the shallow Z9 versus deep A1 output and why clone() is a trap."
      },
      {
        "kind": "video",
        "source": "Udemy",
        "channel": "Dmitri Nesteruk",
        "title": "Design Patterns in Java",
        "url": "https://www.udemy.com/course/design-patterns-java/",
        "focus": "Paid course. Course landing page only. It does not sign you in and it has no numbered lecture. The course covers creational, structural and behavioural patterns in Java. Compare it with this page's example and printed output."
      }
    ],
    "code": {
      "file": "notes/java-examples/LldCreational.java",
      "run": "java notes/java-examples/LldCreational.java",
      "text": "/**\n * Creational patterns on a seat booking: singleton, factory, builder, prototype.\n * A lazy singleton without volatile is not thread-safe; this file does not demo that race.\n * Run: java notes/java-examples/LldCreational.java\n * Java Language Specification 21, classes: https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html\n */\nimport java.util.ArrayList;\nimport java.util.List;\n\npublic class LldCreational {\n    public static void main(String[] args) {\n        System.out.println(\"eager \" + (EagerIds.instance() == EagerIds.instance()));\n        System.out.println(\"holder \" + (HolderIds.instance() == HolderIds.instance()));\n        System.out.println(\"enum \" + (Registry.INSTANCE == Registry.INSTANCE));\n        System.out.println(\"dcl \" + (DclIds.instance() == DclIds.instance()));\n\n        System.out.println(\"simple \" + SeatFactory.simple(\"standard\").kind());\n        System.out.println(\"simple \" + SeatFactory.simple(\"vip\").kind());\n        Creator standard = new StandardCreator();\n        Creator vip = new VipCreator();\n        System.out.println(\"method \" + standard.make().kind());\n        System.out.println(\"method \" + vip.make().kind());\n        System.out.println(\"abstract-factory families differ; not a separate index row\");\n\n        BookingRequest request = new BookingRequest.Builder().user(\"U1\").seat(\"A1\").holdMinutes(15).build();\n        System.out.println(\"builder \" + request.user() + \" \" + request.seat() + \" \" + request.holdMinutes());\n\n        SeatLayout original = new SeatLayout(new ArrayList<>(List.of(\"A1\", \"A2\")));\n        SeatLayout shallow = original.shallowCopy();\n        shallow.seats().set(0, \"Z9\");\n        System.out.println(\"shallow \" + original.seats().get(0));\n        SeatLayout source = new SeatLayout(new ArrayList<>(List.of(\"A1\", \"A2\")));\n        SeatLayout deep = source.deepCopy();\n        deep.seats().set(0, \"Z9\");\n        System.out.println(\"deep \" + source.seats().get(0));\n    }\n}\n\nfinal class EagerIds {\n    private static final EagerIds ONE = new EagerIds();\n    private EagerIds() {}\n    static EagerIds instance() { return ONE; }\n}\n\nfinal class HolderIds {\n    private HolderIds() {}\n    private static final class Holder { static final HolderIds ONE = new HolderIds(); }\n    static HolderIds instance() { return Holder.ONE; }\n}\n\nenum Registry { INSTANCE }\n\n/** Double-checked locking. volatile stops a half-built object being published. */\nfinal class DclIds {\n    private static volatile DclIds one;\n    private DclIds() {}\n    static DclIds instance() {\n        DclIds local = one;\n        if (local == null) {\n            synchronized (DclIds.class) {\n                local = one;\n                if (local == null) one = local = new DclIds();\n            }\n        }\n        return local;\n    }\n}\n\ninterface SeatKind { String kind(); }\n\nfinal class StandardSeat implements SeatKind { public String kind() { return \"standard\"; } }\nfinal class VipSeatKind implements SeatKind { public String kind() { return \"vip\"; } }\n\nfinal class SeatFactory {\n    private SeatFactory() {}\n    static SeatKind simple(String code) {\n        if (\"vip\".equals(code)) return new VipSeatKind();\n        if (\"standard\".equals(code)) return new StandardSeat();\n        throw new IllegalArgumentException(code);\n    }\n}\n\nabstract class Creator {\n    abstract SeatKind make();\n}\n\nfinal class StandardCreator extends Creator { SeatKind make() { return new StandardSeat(); } }\nfinal class VipCreator extends Creator { SeatKind make() { return new VipSeatKind(); } }\n\nfinal class BookingRequest {\n    private final String user;\n    private final String seat;\n    private final int holdMinutes;\n    private BookingRequest(String user, String seat, int holdMinutes) {\n        this.user = user; this.seat = seat; this.holdMinutes = holdMinutes;\n    }\n    String user() { return user; }\n    String seat() { return seat; }\n    int holdMinutes() { return holdMinutes; }\n    static final class Builder {\n        private String user;\n        private String seat;\n        private int holdMinutes = 10;\n        Builder user(String user) { this.user = user; return this; }\n        Builder seat(String seat) { this.seat = seat; return this; }\n        Builder holdMinutes(int minutes) { this.holdMinutes = minutes; return this; }\n        BookingRequest build() {\n            if (user == null || user.isBlank() || seat == null || seat.isBlank()) throw new IllegalArgumentException(\"user and seat\");\n            if (holdMinutes < 1) throw new IllegalArgumentException(\"hold\");\n            return new BookingRequest(user, seat, holdMinutes);\n        }\n    }\n}\n\nfinal class SeatLayout {\n    private final List<String> seats;\n    SeatLayout(List<String> seats) { this.seats = seats; }\n    List<String> seats() { return seats; }\n    SeatLayout shallowCopy() { return new SeatLayout(seats); }\n    SeatLayout deepCopy() { return new SeatLayout(new ArrayList<>(seats)); }\n}\n",
      "expected": "eager true\nholder true\nenum true\ndcl true\nsimple standard\nsimple vip\nmethod standard\nmethod vip\nabstract-factory families differ; not a separate index row\nbuilder U1 A1 15\nshallow Z9\ndeep A1"
    }
  },
  "lld-structural": {
    "why": "A structural-pattern question checks whether you can change how classes fit together without a new subclass for every combination. Day 8 only names Adapter. Interviewers then ask for the code, and they ask you not to confuse a GoF proxy with Spring's transactional proxy.",
    "sections": [
      {
        "id": "lld-adapter",
        "title": "Adapter",
        "paragraphs": [
          "EmailApi.sendEmail and SmsApi.push are two existing shapes. EmailAdapter and SmsAdapter implement Notifier.send, so BookingFacade can call one method. Day 8 only named this idea. This file is the code.",
          "The adapter does not add behaviour. It translates. If you start logging, retrying or batching inside the adapter, you have mixed in a decorator or a service.",
          "InputStreamReader is the JDK adapter: it lets you read characters from a stream that only knows bytes. EmailAdapter and SmsAdapter do the same job for two notification APIs that do not share a method name. The caller sees Notifier.send. It does not see sendEmail or push.",
          "Use an adapter when you do not own the other type and you need it to fit a type you do own. Do not use it to rename your own method. The trap is an adapter that swallows the other API's failure and returns a success string."
        ]
      },
      {
        "id": "lld-decorator",
        "title": "Decorator",
        "paragraphs": [
          "LoggingDecorator implements Notifier and holds a Notifier. send() writes log and then calls the inner send. You can wrap email or sms without an EmailAndLog subclass and an SmsAndLog subclass.",
          "Inheritance would fix the combination at compile time. A decorator is chosen when you wrap. The cost is an extra object and a stack of wrappers that is hard to read if you decorate five times.",
          "BufferedInputStream is the JDK decorator: it wraps an InputStream, adds buffering, and is itself an InputStream, so another wrapper can sit outside it. LoggingDecorator wraps a Notifier and still is a Notifier. The print is log email A2, which is the wrapper plus the adapted email.",
          "Use a decorator when you add behaviour and the caller should not change. Do not use it when the combination is one fixed pipeline you will never restack. The trap is a decorator that changes the meaning of the result so the caller can no longer treat it as the inner type."
        ]
      },
      {
        "id": "lld-proxy",
        "title": "Proxy",
        "paragraphs": [
          "ProtectionProxy.open checks allowed before it calls SeatDoor.open. A denied user gets denied U2 and the door does not run. An allowed user gets opened U1. That is a GoF protection proxy. A virtual proxy would delay construction. A remote proxy would hide a call to another process.",
          "Day 47 is Spring's transactional proxy: the container wraps a bean and starts a transaction around a method. It is not this class, and it is not a seat door. Say that out loud so the interviewer does not think you mixed them.",
          "java.lang.reflect.Proxy is a JDK dynamic proxy: it implements interfaces at runtime and forwards to an invocation handler. The ProtectionProxy in this file is the handwritten GoF protection proxy. It is not that reflection class, and it is not Day 47's Spring transactional proxy, which is a framework object around a Spring bean.",
          "Use a proxy when the extra rule is access, laziness, or a remote stand-in, and the caller should still see the same operations. Do not use it as a place to hide business rules that belong on the seat. The trap is saying 'Spring proxy' when the interviewer asked about the GoF proxy, or the reverse."
        ]
      },
      {
        "id": "lld-facade",
        "title": "Facade",
        "paragraphs": [
          "BookingFacade.book is one method that books and notifies. The caller does not see EmailApi. A facade is a front door for a subsystem.",
          "A god class is a facade that grew the rules inside itself. The seat invariant does not belong in the facade. If book() starts knowing capacities, prices and mail formats, split it.",
          "java.nio.file.Files is a JDK facade: one type in front of many file operations so the caller does not assemble streams by hand. BookingFacade.book is the small version. It books and asks the notifier, and the caller does not see both steps.",
          "Use a facade when the subsystem is real and the caller wants one operation. Do not use it as a god class that owns the rules. The trap is a facade whose method is the only place that knows the seat invariant, so the seat can be booked behind its back."
        ]
      },
      {
        "id": "lld-composite",
        "title": "Composite",
        "paragraphs": [
          "SeatLeaf and SeatGroup both implement SeatNode.free(). A row of two free seats prints 2. After one leaf is taken, the row prints 1 and the other leaf still prints 1. The caller does not care whether the node is one seat or a group.",
          "The usual mistake is to treat them so uniformly that a leaf grows children, or a group grows a single seat id. Keep the operations that make sense for both, and stop there.",
          "java.awt.Container is the JDK composite: it is a Component and it holds Components, including other containers. SeatGroup is a SeatNode and it holds SeatNodes. free() on the group is the sum of free() on the children. The leaf answers 0 or 1.",
          "Use a composite when the caller should not care whether it holds a row or a seat. Do not use it for a single level you will never nest. The trap is a group that special-cases the leaf with an instanceof instead of calling free()."
        ]
      }
    ],
    "visual": "Adapters translate two APIs into Notifier. A decorator wraps one. A proxy guards a door. A facade offers one book(). A group and a leaf both answer free().",
    "diagram": {
      "kind": "class",
      "boxes": [
        {
          "name": "Notifier",
          "fields": [],
          "methods": [
            "send(seatId)"
          ]
        },
        {
          "name": "EmailAdapter",
          "fields": [
            "EmailApi"
          ],
          "methods": [
            "send(seatId)"
          ]
        },
        {
          "name": "LoggingDecorator",
          "fields": [
            "Notifier inner"
          ],
          "methods": [
            "send(seatId)"
          ]
        },
        {
          "name": "ProtectionProxy",
          "fields": [
            "SeatDoor",
            "allowed"
          ],
          "methods": [
            "open(user)"
          ]
        },
        {
          "name": "BookingFacade",
          "fields": [
            "Notifier"
          ],
          "methods": [
            "book(user, seatId)"
          ]
        },
        {
          "name": "SeatGroup",
          "fields": [
            "children"
          ],
          "methods": [
            "free()"
          ]
        }
      ],
      "relations": [
        "EmailAdapter implements Notifier",
        "SmsAdapter implements Notifier",
        "LoggingDecorator wraps Notifier",
        "ProtectionProxy guards SeatDoor",
        "BookingFacade uses Notifier",
        "SeatGroup and SeatLeaf implement SeatNode"
      ]
    },
    "sequence": {
      "kind": "sequence",
      "steps": [
        "Caller -> BookingFacade: book(U1, A1)",
        "BookingFacade -> EmailAdapter: send(A1)",
        "EmailAdapter -> EmailApi: sendEmail(A1)",
        "EmailApi --> EmailAdapter: email A1",
        "BookingFacade --> Caller: booked U1 email A1"
      ]
    },
    "mistakes": [
      "Naming Adapter on day 8 and never wrapping the two APIs.",
      "Calling Spring's transactional proxy a GoF proxy.",
      "Putting logging in a subclass instead of a decorator, then needing a class per combination.",
      "A facade that owns every invariant."
    ],
    "failures": [
      "An adapter that swallows the vendor error turns a down email provider into a silent booked seat.",
      "A protection proxy that checks the flag and then calls the door without holding the same decision lets a second thread flip the flag. This file is single-threaded and does not claim otherwise.",
      "A composite free() that recurses with a cycle (a group containing itself) never returns."
    ],
    "tradeoffs": [
      {
        "choice": "Adapter",
        "use": "An existing API has the wrong shape and you cannot change it.",
        "avoid": "You own both sides and can give them the same interface.",
        "alternative": "Change the vendor wrapper you own, if you own it."
      },
      {
        "choice": "Decorator",
        "use": "You add behaviour in combinations you do not want as subclasses.",
        "avoid": "There is exactly one extra behaviour and a subclass is clearer.",
        "alternative": "A subclass, or a single wrapper method."
      },
      {
        "choice": "Protection proxy",
        "use": "The check must sit in front of the real object, and the real object stays unaware.",
        "avoid": "The check is the object's own invariant. Put it in the object.",
        "alternative": "A method on SeatDoor that takes the caller, if the door is allowed to know."
      },
      {
        "choice": "Facade",
        "use": "Callers need one use case and should not see the parts.",
        "avoid": "The facade becomes the only class, with every rule inside it.",
        "alternative": "Call the parts from the use case when there are only two and the names are clear."
      },
      {
        "choice": "Composite",
        "use": "A tree of the same operation, such as free seats in a row.",
        "avoid": "The leaf and the group do not share a meaningful operation.",
        "alternative": "A plain list, if you never nest groups."
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What does an adapter change?",
        "short": "The shape of a call, not the vendor's behaviour. EmailAdapter.send calls sendEmail.",
        "senior": "SmsAdapter does the same for push. The facade depends on Notifier. Day 8 only named this. The file is the implementation.",
        "followups": [
          {
            "q": "What is not an adapter?",
            "a": "A class that adds retry or logging. That is a decorator or a service."
          },
          {
            "q": "Can one adapter wrap two APIs?",
            "a": "It can, but then it is hiding a choice. Two adapters keep the choice outside."
          }
        ],
        "red": "Do not say day 8 already coded the adapter."
      },
      {
        "level": "basic",
        "q": "Decorator or subclass?",
        "short": "A decorator wraps a Notifier at runtime. A subclass fixes the combination in the type.",
        "senior": "LoggingDecorator prints log email A2. You can wrap the sms adapter with the same class. Inheritance would need LoggingEmail and LoggingSms.",
        "followups": [
          {
            "q": "What is the cost?",
            "a": "Another object, and a stack of wrappers that hides the real sender."
          },
          {
            "q": "Is a Java stream a decorator?",
            "a": "The small wrappers are a pipeline, not this pattern. Do not force the name."
          }
        ],
        "red": "Do not say every wrapper is a proxy."
      },
      {
        "level": "mid",
        "q": "Which proxy is ProtectionProxy?",
        "short": "A protection proxy. It refuses the call when allowed is false. The door never sees U2.",
        "senior": "A virtual proxy would create SeatDoor on first use. A remote proxy would stand in for an object in another process. Day 47's Spring transactional proxy starts a transaction. It is none of these three classes.",
        "followups": [
          {
            "q": "Where is the check stored?",
            "a": "In the proxy, as the allowed flag. The door has no flag."
          },
          {
            "q": "Is the proxy thread-safe?",
            "a": "No. The file never says it is. Two threads and a changing flag need a decision that does not tear."
          }
        ],
        "red": "Do not call the day 47 Spring proxy a GoF protection proxy."
      },
      {
        "level": "mid",
        "q": "Facade or god class?",
        "short": "A facade is a short front door. A god class is that door after it absorbed the rules.",
        "senior": "book() only notifies. The seat's owner rule is not in the facade. If the next change adds price, inventory and mail format to book(), stop and split.",
        "followups": [
          {
            "q": "How many subsystems does this facade hide?",
            "a": "One notifier. A facade of one is almost a pass-through. Say that."
          },
          {
            "q": "What should the caller depend on?",
            "a": "The facade, or the Notifier, depending on whether the use case is book or send."
          }
        ],
        "red": "Do not draw one class called System and stop."
      },
      {
        "level": "senior",
        "q": "What is uniform treatment in the composite?",
        "short": "Leaf and group both have free(), so a caller can ask a row or a seat.",
        "senior": "The row starts at 2 and drops to 1 when one leaf is taken. The mistake is giving the leaf a list of children, or giving the group a single occupant, because the types no longer say what they are.",
        "followups": [
          {
            "q": "How do you add a floor?",
            "a": "A SeatGroup of rows, if free() still means the same thing."
          },
          {
            "q": "What if a leaf must have a price and a group must not?",
            "a": "That operation is not on SeatNode. Do not pretend it is."
          }
        ],
        "red": "Do not put every method on the shared interface."
      },
      {
        "level": "senior",
        "q": "Why is the decorator not a proxy?",
        "short": "The decorator adds behaviour and then always calls the inner send. The proxy may refuse the call.",
        "senior": "LoggingDecorator never returns before the inner send. ProtectionProxy returns denied without calling the door. The structures look similar. The intent is the difference.",
        "followups": [
          {
            "q": "Can you stack them?",
            "a": "A proxy can sit outside a decorator. Say which check happens first."
          },
          {
            "q": "Which one did day 8 need?",
            "a": "Adapter, to hide two notification APIs. Not a decorator."
          }
        ],
        "red": "Do not use the names as synonyms."
      },
      {
        "level": "senior",
        "q": "How does the facade stay open for a new channel?",
        "short": "It depends on Notifier. A new channel is a new adapter. book() does not change.",
        "senior": "That is the open/closed idea from the SOLID page, applied here. The facade is closed. The adapter is the extension.",
        "followups": [
          {
            "q": "What test do you add?",
            "a": "A fake Notifier that records the seat id, and book() returns a string that contains it."
          },
          {
            "q": "What do you not put behind the facade?",
            "a": "The seat invariant. The facade is not the seat."
          }
        ],
        "red": "Do not edit book() for every new vendor."
      },
      {
        "level": "scenario",
        "q": "Two threads call open on the protection proxy. What do you tell the interviewer?",
        "short": "This file is not thread-safe. The allowed flag is a plain boolean read and then the door runs.",
        "senior": "If the flag can change, the check and the call need one decision, usually a lock around both, or an immutable proxy per permission. Do not invent an interleaving and print it.",
        "followups": [
          {
            "q": "What would you lock?",
            "a": "The proxy, if the flag and the door call must agree. Not a lock inside the door if the door is not the one deciding."
          },
          {
            "q": "Is SeatDoor itself shared?",
            "a": "In this file one door is handed to two proxies. The door has no mutable field."
          }
        ],
        "red": "Do not say the proxy is thread-safe because the method is short."
      },
      {
        "level": "scenario",
        "q": "A vendor changes sendEmail to return a code. Where does the change land?",
        "short": "Inside EmailAdapter, which maps the code to the Notifier result. Callers of send stay put.",
        "senior": "If the adapter starts throwing a vendor type, it has leaked the API it was meant to hide. Map the failure to a result the facade already understands.",
        "followups": [
          {
            "q": "What does the program print today?",
            "a": "email A1, sms A1, and booked U1 email A1."
          },
          {
            "q": "Is that mapping a business rule?",
            "a": "No. It is a translation. A retry rule does not belong here."
          }
        ],
        "red": "Do not change BookingFacade and every test for a vendor signature change."
      },
      {
        "level": "scenario",
        "q": "The interviewer asks you to add car-wash on a parking spot as a decorator. Do you?",
        "short": "Only if car-wash is optional behaviour stacked on a spot, and the spot's own identity stays. A spot type is usually a strategy or a field, not a decorator.",
        "senior": "This page's decorator is LoggingDecorator on a notifier. Copying it onto spots because the name sounds advanced is showing off. Say that.",
        "followups": [
          {
            "q": "When would the decorator be real?",
            "a": "When the extras combine: wash, charge, cover, and you refuse a class per combination."
          },
          {
            "q": "What does the composite already give you?",
            "a": "A group of spots that answers one question, such as free()."
          }
        ],
        "red": "Do not decorate a spot because the lecture used a decorator."
      }
    ],
    "revision": [
      "Day 8 names Adapter. EmailAdapter and SmsAdapter are the code.",
      "LoggingDecorator always calls the inner send. ProtectionProxy sometimes does not.",
      "Day 47 is a Spring transactional proxy, not ProtectionProxy.",
      "A facade is one use case. A god class is a facade that kept the rules.",
      "SeatGroup.free() is the sum of the children. A leaf is 0 or 1.",
      "None of these classes is synchronized."
    ],
    "prompt": "Teach me the structural patterns in LldStructural.java. Start from the two adapters, then the logging decorator, then the protection proxy, and say explicitly that day 47 is not this proxy. Then the facade and the composite free() count. Use the printed lines as the trace. Quiz me one question at a time. Do not call an API.",
    "docs": [
      {
        "title": "Java Language Specification 21, Chapter 9 (Interfaces)",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-9.html"
      },
      {
        "title": "Refactoring Guru, Adapter",
        "url": "https://refactoring.guru/design-patterns/adapter"
      },
      {
        "title": "Refactoring Guru, Proxy",
        "url": "https://refactoring.guru/design-patterns/proxy"
      }
    ],
    "videos": [
      {
        "kind": "video",
        "source": "YouTube",
        "channel": "Christopher Okhravi",
        "title": "Adapter Pattern – Design Patterns (ep 8)",
        "url": "https://www.youtube.com/watch?v=2PKQtcJjYvc",
        "minutes": 27,
        "focus": "Watch the translation between two interfaces. This page's adapters are EmailApi and SmsApi, which day 8 only named."
      },
      {
        "kind": "video",
        "source": "YouTube",
        "channel": "Christopher Okhravi",
        "title": "Decorator Pattern – Design Patterns (ep 3)",
        "url": "https://www.youtube.com/watch?v=GCraGHx6gso",
        "minutes": 55,
        "focus": "Watch wrapping to add behaviour. This page's wrapper only logs, and the printed line is log email A2."
      },
      {
        "kind": "video",
        "source": "YouTube",
        "channel": "Christopher Okhravi",
        "title": "Proxy Pattern – Design Patterns (ep 10)",
        "url": "https://www.youtube.com/watch?v=NwaabHqPHeM",
        "minutes": 38,
        "focus": "Watch a stand-in that controls access. This page is a protection proxy, and it is not Spring's transactional proxy from day 47."
      },
      {
        "kind": "video",
        "source": "YouTube",
        "channel": "Christopher Okhravi",
        "title": "Facade Pattern – Design Patterns (ep 9)",
        "url": "https://www.youtube.com/watch?v=K4FkHVO5iac",
        "minutes": 16,
        "focus": "Watch a single method in front of several calls. This page's facade only notifies, and the seat rule stays out of it."
      },
      {
        "kind": "video",
        "source": "YouTube",
        "channel": "Christopher Okhravi",
        "title": "Composite Pattern – Design Patterns (ep 14)",
        "url": "https://www.youtube.com/watch?v=EWDmWbJ4wRA",
        "minutes": 71,
        "focus": "Watch a tree treated as one node. This page's tree is a row of seats and free() is the sum."
      },
      {
        "kind": "video",
        "source": "Udemy",
        "channel": "Dmitri Nesteruk",
        "title": "Design Patterns in Java",
        "url": "https://www.udemy.com/course/design-patterns-java/",
        "focus": "Paid course. Course landing page only. It does not sign you in and it has no numbered lecture. The course covers creational, structural and behavioural patterns in Java. Compare it with this page's example and printed output."
      }
    ],
    "code": {
      "file": "notes/java-examples/LldStructural.java",
      "run": "java notes/java-examples/LldStructural.java",
      "text": "/**\n * Structural patterns: adapter, decorator, protection proxy, facade, composite.\n * The proxy here is a GoF protection proxy. Day 47's Spring transactional proxy is a different mechanism.\n * Run: java notes/java-examples/LldStructural.java\n * Java Language Specification 21, interfaces: https://docs.oracle.com/javase/specs/jls/se21/html/jls-9.html\n */\nimport java.util.List;\n\npublic class LldStructural {\n    public static void main(String[] args) {\n        EmailApi email = new EmailApi();\n        SmsApi sms = new SmsApi();\n        Notifier emailChannel = new EmailAdapter(email);\n        Notifier smsChannel = new SmsAdapter(sms);\n        System.out.println(emailChannel.send(\"A1\"));\n        System.out.println(smsChannel.send(\"A1\"));\n\n        Notifier logged = new LoggingDecorator(emailChannel);\n        System.out.println(logged.send(\"A2\"));\n\n        SeatDoor door = new SeatDoor();\n        System.out.println(new ProtectionProxy(door, false).open(\"U2\"));\n        System.out.println(new ProtectionProxy(door, true).open(\"U1\"));\n\n        System.out.println(new BookingFacade(emailChannel).book(\"U1\", \"A1\"));\n\n        SeatLeaf a1 = new SeatLeaf(\"A1\");\n        SeatLeaf a2 = new SeatLeaf(\"A2\");\n        SeatGroup row = new SeatGroup(\"row-A\", List.of(a1, a2));\n        System.out.println(\"free \" + row.free());\n        a1.take();\n        System.out.println(\"free \" + row.free());\n        System.out.println(\"leaf \" + a2.free());\n    }\n}\n\ninterface Notifier { String send(String seatId); }\n\nfinal class EmailApi { String sendEmail(String seatId) { return \"email \" + seatId; } }\nfinal class SmsApi { String push(String seatId) { return \"sms \" + seatId; } }\n\nfinal class EmailAdapter implements Notifier {\n    private final EmailApi api;\n    EmailAdapter(EmailApi api) { this.api = api; }\n    public String send(String seatId) { return api.sendEmail(seatId); }\n}\n\nfinal class SmsAdapter implements Notifier {\n    private final SmsApi api;\n    SmsAdapter(SmsApi api) { this.api = api; }\n    public String send(String seatId) { return api.push(seatId); }\n}\n\nfinal class LoggingDecorator implements Notifier {\n    private final Notifier inner;\n    LoggingDecorator(Notifier inner) { this.inner = inner; }\n    public String send(String seatId) { return \"log \" + inner.send(seatId); }\n}\n\nfinal class SeatDoor { String open(String user) { return \"opened \" + user; } }\n\n/** GoF protection proxy. Not Spring's transactional proxy. */\nfinal class ProtectionProxy {\n    private final SeatDoor door;\n    private final boolean allowed;\n    ProtectionProxy(SeatDoor door, boolean allowed) { this.door = door; this.allowed = allowed; }\n    String open(String user) { return allowed ? door.open(user) : \"denied \" + user; }\n}\n\nfinal class BookingFacade {\n    private final Notifier notifier;\n    BookingFacade(Notifier notifier) { this.notifier = notifier; }\n    String book(String user, String seatId) { return \"booked \" + user + \" \" + notifier.send(seatId); }\n}\n\ninterface SeatNode { int free(); }\n\nfinal class SeatLeaf implements SeatNode {\n    private final String id;\n    private boolean taken;\n    SeatLeaf(String id) { this.id = id; }\n    void take() { taken = true; }\n    public int free() { return taken ? 0 : 1; }\n    String id() { return id; }\n}\n\nfinal class SeatGroup implements SeatNode {\n    private final String name;\n    private final List<SeatNode> children;\n    SeatGroup(String name, List<SeatNode> children) { this.name = name; this.children = children; }\n    public int free() {\n        int n = 0;\n        for (SeatNode child : children) n += child.free();\n        return n;\n    }\n    String name() { return name; }\n}\n",
      "expected": "email A1\nsms A1\nlog email A2\ndenied U2\nopened U1\nbooked U1 email A1\nfree 2\nfree 1\nleaf 1"
    }
  },
  "lld-behavioral": {
    "why": "Behavioural patterns are how you answer 'where does this decision live?' Day 8 names Strategy and State and does not code them. A senior answer codes the policy, the lifecycle, the undo, and the in-process listeners, and does not call a Stream an Iterator.",
    "sections": [
      {
        "id": "lld-strategy",
        "title": "Strategy",
        "paragraphs": [
          "HoldService does not contain the number 5 or 15. It asks a HoldPolicy. FixedHold is the strategy. Swapping the policy swaps the hold. Day 8 named this for a swappable hold duration. This is that code.",
          "Use a strategy when the rule changes and the steps around it do not. If there is one rule, a private method is enough. A strategy interface for one implementation is noise.",
          "List.sort and Collections.sort take a Comparator. That is the JDK strategy: the sort owns the steps, and the comparator owns the rule. HoldService owns the call, and FixedHold owns the number of minutes. The program prints hold 5 and hold 15 because the service was given a different policy, not because the service contains those numbers.",
          "Use a strategy when the rule changes and the steps do not. Do not add the interface for one constant. The trap is a strategy that also stores undo data. That object is a command."
        ]
      },
      {
        "id": "lld-observer",
        "title": "Observer",
        "paragraphs": [
          "SeatTopic keeps a list of listeners. booked() calls each one in the same thread, in the same JVM. The program prints mail A1 and then audit A1. Nobody polled.",
          "This is not a message queue. A queue would put the event somewhere another process can read later, and the publisher would not wait for the mailer. If a listener throws, the later listeners in this loop do not run. Say that.",
          "java.beans.PropertyChangeListener is the JDK's everyday observer: a listener is registered and is called in the same process when a property changes. java.util.Observable exists and is deprecated. Do not recommend it. SeatTopic is the same shape as the listener list. booked() calls each listener before it returns. The print order is mail A1 then audit A1.",
          "Runnable is not an observer. It is a piece of work. A queue is not an observer either. Use the listener list when several in-process objects must hear one fact. The trap is a listener that sends mail on the booking thread, and a claim that the list survives a restart."
        ]
      },
      {
        "id": "lld-command",
        "title": "Command",
        "paragraphs": [
          "BookCommand.execute stores the previous owner and sets U1. undo puts the previous owner back, which is null. The command is the object you can keep, log, or undo.",
          "A strategy picks an algorithm and does not remember a past value. A command remembers enough to reverse one action. Do not undo by running a second, opposite command unless you have defined what opposite means.",
          "Runnable is the JDK command without undo: an object that is the work, so it can be handed to an executor. BookCommand is the same idea plus the previous owner, which undo restores. execute sets U1. undo puts the owner back, and the print is owner null.",
          "Use a command when you need undo, a log, or a queue of actions. Do not wrap a single call that nobody will reverse. The trap is an undo that sets the owner to null without having stored the previous value, which only works because the previous value happened to be null."
        ]
      },
      {
        "id": "lld-state",
        "title": "State",
        "paragraphs": [
          "State means the legal operations live on the current state object, not in a string the caller switches on. SeatMachine holds a SeatState. EmptyState, HeldState and BookedState are the three types. hold, confirm and cancel on the machine only delegate. EmptyState.hold moves the machine to HeldState. HeldState.confirm moves it to BookedState. BookedState.hold returns reject hold from booked and does not change the machine. BookedState.cancel returns reject cancel from booked. A fresh machine's confirm returns reject confirm from empty, and that rejection is inside EmptyState.",
          "The trace is held U1, booked U1, reject hold from booked, reject cancel from booked, reject confirm from empty. There is no string field named state. Use a state object when an illegal pair of action and lifecycle is a real rule and you expect another stage. Do not use it for two booleans. The JDK does not ship this seat lifecycle. Thread.State is an enum of a thread's status, not this pattern.",
          "The interview trap is a class full of if (state.equals(\"held\")) in the caller, described as State. The caller here is main, and it does not contain those ifs. A second trap is forgetting that the transition is a method on the machine, move, called by the state, so the state does not construct a new seat."
        ]
      },
      {
        "id": "lld-chain",
        "title": "Chain of Responsibility",
        "paragraphs": [
          "UserChecker then SeatChecker. A blank user returns blank user and the seat checker does not run. A blank seat returns blank seat. Both present returns ok.",
          "A chain is a series of handlers that may stop or pass on. A god if is one method that knows every rule. Add a handler to extend the chain. Do not add a handler that must run after a handler which already returned.",
          "UserChecker then SeatChecker is the chain. check is final on Checker, so the pass-or-stop rule sits in one place. A blank user returns blank user and the seat checker does not run. java.util.logging.Logger can forward to a parent logger, which is a chain in the platform, and it is not this class.",
          "Use a chain when each rule can stop the request and the order of rules is the design. Do not use it for one if. The trap is a handler that has already failed the request and still calls the next one."
        ]
      },
      {
        "id": "lld-template",
        "title": "Template Method",
        "paragraphs": [
          "Report.render is final. A subclass cannot reorder it and cannot replace it. SoldReport only fills header and body, and the program prints sold A1. The keyword is final, so the compiler rejects an override.",
          "InputStream.read(byte[], int, int) in the JDK is a template: the skeleton is in the base, and it calls the abstract read(). Use a template when the order is the invariant. Use a strategy when the whole operation should be replaceable. The trap is a template whose hook can skip the step the skeleton promised.",
          "The file shows the difference in one line of output, sold A1. header() and body() are the hooks. A subclass that wants a different order needs a different design, not a copy of render, because render cannot be overridden."
        ]
      },
      {
        "id": "lld-iterator",
        "title": "Iterator",
        "paragraphs": [
          "SeatCursor is a cursor: hasNext and next, and the caller does not touch the list index. The program prints next A1 and next A2.",
          "Day 6 Streams are a pipeline of map and filter. They are not this cursor, and a stream is not an excuse to skip the iterator question. java.util.Iterator is the JDK's version of the same idea. This class is hand-written so the cursor is visible.",
          "java.util.Iterator is the JDK cursor, and the enhanced for-loop uses it. SeatCursor is a hand-written cursor so the index stays inside the object. The program prints next A1 and next A2. Day 6 streams are a pipeline. They are not this cursor.",
          "Use an iterator when the caller should walk a structure without seeing its links. Do not write one for an ArrayList you could return. The trap is answering the iterator question with Stream.map, or calling next() past the end and not knowing this slice lets the list throw."
        ]
      }
    ],
    "visual": "A policy returns 5 or 15. Listeners hear one booking. A command undoes an owner. A machine rejects a hold after booking. A chain stops on the first blank. A template fixes the order. A cursor walks seats.",
    "diagram": {
      "kind": "class",
      "boxes": [
        {
          "name": "SeatMachine",
          "fields": [
            "SeatState",
            "holder"
          ],
          "methods": [
            "hold(user)",
            "confirm()",
            "cancel()"
          ]
        },
        {
          "name": "«interface» SeatState",
          "fields": [],
          "methods": [
            "hold",
            "confirm",
            "cancel"
          ]
        },
        {
          "name": "EmptyState",
          "fields": [],
          "methods": [
            "hold -> held"
          ]
        },
        {
          "name": "HeldState",
          "fields": [],
          "methods": [
            "confirm -> booked"
          ]
        },
        {
          "name": "BookedState",
          "fields": [],
          "methods": [
            "hold -> reject"
          ]
        },
        {
          "name": "HoldService",
          "fields": [
            "HoldPolicy"
          ],
          "methods": [
            "minutes()"
          ]
        }
      ],
      "relations": [
        "SeatMachine holds a SeatState",
        "EmptyState implements SeatState",
        "HeldState implements SeatState",
        "BookedState implements SeatState",
        "HoldService uses HoldPolicy"
      ]
    },
    "sequence": {
      "kind": "sequence",
      "steps": [
        "Caller -> SeatMachine: hold(U1)",
        "SeatMachine -> EmptyState: hold",
        "EmptyState --> Caller: held U1",
        "Caller -> SeatMachine: confirm()",
        "HeldState --> Caller: booked U1",
        "Caller -> SeatMachine: hold(U2)",
        "BookedState --> Caller: reject hold from booked",
        "Caller -> SeatMachine: cancel()",
        "BookedState --> Caller: reject cancel from booked"
      ]
    },
    "mistakes": [
      "Calling day 6 Streams the Iterator pattern.",
      "An observer that is actually a queue, or a queue that you call an observer.",
      "A strategy object that stores undo state. That is a command.",
      "A chain that keeps going after it has already failed the request."
    ],
    "failures": [
      "A listener that sends mail inside booked() makes the booking thread wait on the mail provider. A slow listener is a production outage for the write path.",
      "undo() that only clears the owner is wrong if a later command has already changed it. This file has one command. A stack of commands is the real undo.",
      "A template method that is not actually fixed lets a subclass skip the header and break every report parser."
    ],
    "tradeoffs": [
      {
        "choice": "Strategy",
        "use": "The rule is swappable and the caller stays the same.",
        "avoid": "There is one rule. A method is enough.",
        "alternative": "A switch that you expect never to grow."
      },
      {
        "choice": "Observer",
        "use": "Several in-process listeners must hear one fact.",
        "avoid": "The listener is another service, or it must survive a restart.",
        "alternative": "A queue, which this page does not pretend to be."
      },
      {
        "choice": "Command",
        "use": "You need undo, a log, or a queue of actions.",
        "avoid": "The call is one line and nobody will reverse it.",
        "alternative": "Call the method."
      },
      {
        "choice": "State",
        "use": "Legal actions depend on the lifecycle.",
        "avoid": "Two booleans would do, and you do not expect a third state.",
        "alternative": "A single if, stated as the lifecycle, if the interviewer agrees it is small."
      },
      {
        "choice": "Template method",
        "use": "The order of steps is the invariant.",
        "avoid": "The steps themselves are what you want to swap as a whole.",
        "alternative": "Strategy."
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "Where does the hold duration live?",
        "short": "In a HoldPolicy, not in HoldService. The service prints 5 or 15 depending on the object it was given.",
        "senior": "Day 8 named this and did not code it. A new duration is a new FixedHold, or a new policy class if the rule is not a constant. The service stays closed.",
        "followups": [
          {
            "q": "Why not a switch in the service?",
            "a": "Every new duration edits the service. The policy is the extension point."
          },
          {
            "q": "Is one FixedHold class enough?",
            "a": "Yes, while the only difference is the number. Do not add a class per number."
          }
        ],
        "red": "Do not say day 8 already implemented the strategy."
      },
      {
        "level": "basic",
        "q": "Observer or queue?",
        "short": "The observer runs listeners in this JVM, in this thread, before booked() returns. A queue would hand the event to another consumer later.",
        "senior": "The print order is mail A1 then audit A1, because that is the subscription order. If mail throws, audit does not run. A queue would not couple them that way.",
        "followups": [
          {
            "q": "What if you need both?",
            "a": "The booking records the fact. A dispatcher can be the listener that publishes. Do not pretend the list is a broker."
          },
          {
            "q": "Are the listeners thread-safe?",
            "a": "The list is an ArrayList with no lock. Two threads subscribing and booking can corrupt it. The file does not claim otherwise."
          }
        ],
        "red": "Do not say the observer survives a process restart."
      },
      {
        "level": "mid",
        "q": "What does the command remember?",
        "short": "The previous owner, so undo can restore it. execute returns true and sets U1. undo prints true and the owner is null again.",
        "senior": "A second execute on a taken seat returns false and does not overwrite. That is the seat rule living in the command's execute, which is acceptable in this slice because the memory is the whole model.",
        "followups": [
          {
            "q": "Why is this not a strategy?",
            "a": "A strategy does not store the previous owner. A command is a thing you did."
          },
          {
            "q": "What is missing for a real undo stack?",
            "a": "A stack of commands, and a rule for undo of the latest only."
          }
        ],
        "red": "Do not undo by setting the owner to null without having stored the previous value."
      },
      {
        "level": "mid",
        "q": "Why does the second hold fail?",
        "short": "The machine is booked. hold is legal only on EmptyState. BookedState returns reject hold from booked and does not change the holder.",
        "senior": "SeatMachine delegates to a SeatState. EmptyState, HeldState and BookedState are separate types. The caller does not switch on a string. confirm on a fresh machine returns reject confirm from empty, from EmptyState. cancel on a booked seat returns reject cancel from booked, from BookedState. Day 8 named the lifecycle and did not code it.",
        "followups": [
          {
            "q": "Where is the rejection for confirm on an empty seat?",
            "a": "Inside EmptyState.confirm. The program prints reject confirm from empty."
          },
          {
            "q": "Where would you add expired?",
            "a": "A new state class, and you would say which actions it allows. You would not add a string."
          }
        ],
        "red": "Do not put the lifecycle in the caller's if-else and also claim you used State."
      },
      {
        "level": "senior",
        "q": "Who stops the chain?",
        "short": "The first checker that returns a reason. A blank user never reaches the seat check.",
        "senior": "check is final on the base. Subclasses only answer probe. That keeps the pass-or-stop rule in one place. A god if would grow a branch per rule.",
        "followups": [
          {
            "q": "What if both are blank?",
            "a": "The user checker is first, so the result is blank user."
          },
          {
            "q": "Can a checker modify the request?",
            "a": "This one only reads. A checker that mutates is a surprise. Prefer a result."
          }
        ],
        "red": "Do not say the chain always runs every handler."
      },
      {
        "level": "senior",
        "q": "Template method or strategy, for the report?",
        "short": "The template fixes the order: header then body. A strategy would replace the whole render.",
        "senior": "SoldReport only fills the hooks. The program prints sold A1. If a subclass must be allowed to skip the header, the template is the wrong tool.",
        "followups": [
          {
            "q": "Why is the skeleton hard to change?",
            "a": "Because that is the contract every report shares."
          },
          {
            "q": "Could the hooks be strategies?",
            "a": "Yes. That is a template whose steps are injected. Say so if you do it."
          }
        ],
        "red": "Do not call every base class a template method."
      },
      {
        "level": "senior",
        "q": "Why is a stream not the iterator in this page?",
        "short": "Day 6 streams are a pipeline. SeatCursor is a cursor with hasNext and next over a list the caller does not index.",
        "senior": "java.util.Iterator is the library form. This class exists so the index stays inside the cursor. You can still use a for-each in production. The interview point is the separation.",
        "followups": [
          {
            "q": "What if next() is called past the end?",
            "a": "The list throws. A stricter cursor would return a result or throw its own exception. This slice does not."
          },
          {
            "q": "Does the cursor see a later add?",
            "a": "It holds the same list. A structural change during next is not supported."
          }
        ],
        "red": "Do not answer the iterator question with Stream.map."
      },
      {
        "level": "scenario",
        "q": "A listener sends email. The booking times out. What do you change?",
        "short": "Do not send mail on the booking thread. Record the booking, then notify after the state is saved, and bound the listener.",
        "senior": "In this file the listener runs inside booked(). That is correct for an audit line and wrong for a network call. The production failure is a slow listener, not a wrong pattern name.",
        "followups": [
          {
            "q": "What does the page refuse to build?",
            "a": "A broker, retries, and a dead-letter queue. Those are outside this one JVM."
          },
          {
            "q": "How do you test the order?",
            "a": "Two listeners appending to a list, as main does."
          }
        ],
        "red": "Do not add a queue and still call the whole thing an in-process observer."
      },
      {
        "level": "scenario",
        "q": "The interviewer asks for undo of a hold. What do you store?",
        "short": "The previous state and the previous holder, the same way BookCommand stores the previous owner.",
        "senior": "If hold and confirm are both commands, undo of confirm returns to held, and undo of hold returns to empty. A single undo that always sets empty is wrong after two commands.",
        "followups": [
          {
            "q": "Does the state machine already reject a bad undo?",
            "a": "Not in this file. undo is on the command, not on the machine."
          },
          {
            "q": "What is the red flag?",
            "a": "An undo method that reruns confirm."
          }
        ],
        "red": "Do not say undo means delete the row unless the prompt said so."
      },
      {
        "level": "scenario",
        "q": "Which of these patterns would you leave out of a three-class seat model?",
        "short": "The ones that have only one implementation and no expected change. A single hold policy does not need an interface yet.",
        "senior": "Strategy, state and observer earn a place when the prompt already has a varying rule, a lifecycle, or a second listener. Command, chain, template and iterator are real, and they are showing off if the prompt never asked for undo, validation stages, a fixed report, or a custom walk.",
        "followups": [
          {
            "q": "What did day 8 actually name?",
            "a": "Strategy for hold duration, and State for the seat lifecycle. Adapter was the structural name."
          },
          {
            "q": "What do you say if they ask for all seven?",
            "a": "Name them, then say which one this prompt needs, and code that one."
          }
        ],
        "red": "Do not put seven interfaces on a class that books one seat."
      }
    ],
    "revision": [
      "HoldService prints 5 or 15 from the policy it was given.",
      "Listeners run in-process, in order. That is not a queue.",
      "BookCommand restores the previous owner, which was null.",
      "EmptyState, HeldState and BookedState are real types. The machine does not switch on a status name.",
      "BookedState rejects a second hold and a cancel. EmptyState rejects confirm.",
      "The chain stops at the first blank field.",
      "Report.render is final. The cursor is not a stream."
    ],
    "prompt": "Teach me the behavioural patterns in LldBehavioral.java, one at a time: strategy, observer, command, state, chain, template method, and the hand-written iterator. Keep the observer inside one JVM and do not call day 6 Streams an iterator. Use the printed lines as the trace. Quiz me one question at a time. Do not call an API.",
    "docs": [
      {
        "title": "Java Language Specification 21, Chapter 8 (Classes)",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html"
      },
      {
        "title": "java.util.Iterator",
        "url": "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Iterator.html"
      },
      {
        "title": "Refactoring Guru, Strategy",
        "url": "https://refactoring.guru/design-patterns/strategy"
      }
    ],
    "videos": [
      {
        "kind": "video",
        "source": "YouTube",
        "channel": "Christopher Okhravi",
        "title": "Strategy Pattern – Design Patterns (ep 1)",
        "url": "https://www.youtube.com/watch?v=v9ejT8FO-7I",
        "minutes": 35,
        "focus": "Watch a swappable algorithm. This page's algorithm is the hold duration, which day 8 only named."
      },
      {
        "kind": "video",
        "source": "YouTube",
        "channel": "Christopher Okhravi",
        "title": "State Pattern – Design Patterns (ep 17)",
        "url": "https://www.youtube.com/watch?v=N12L5D78MAA",
        "minutes": 81,
        "focus": "Watch behaviour that depends on a lifecycle. This page's lifecycle is empty, held, booked, and the second hold is rejected."
      },
      {
        "kind": "video",
        "source": "YouTube",
        "channel": "Christopher Okhravi",
        "title": "Observer Pattern – Design Patterns (ep 2)",
        "url": "https://www.youtube.com/watch?v=_BpmfnqjgzQ",
        "minutes": 50,
        "focus": "Watch in-process notification instead of polling. This page is not a message queue, and a slow listener is the failure it calls out."
      },
      {
        "kind": "video",
        "source": "YouTube",
        "channel": "HotShard",
        "title": "Design Patterns for LLD Interviews, Part 1: State, Strategy, Observer, Command, Chain Responsibility",
        "url": "https://www.youtube.com/watch?v=w8IEN9Ajs84",
        "minutes": 19,
        "focus": "One sitting covers state, strategy, observer, command and chain on interview problems. This page's code is the seat slice, not the ATM and parking-fee examples in the video."
      },
      {
        "kind": "video",
        "source": "Udemy",
        "channel": "Dmitri Nesteruk",
        "title": "Design Patterns in Java",
        "url": "https://www.udemy.com/course/design-patterns-java/",
        "focus": "Paid course. Course landing page only. It does not sign you in and it has no numbered lecture. The course covers creational, structural and behavioural patterns in Java. Compare it with this page's example and printed output."
      }
    ],
    "code": {
      "file": "notes/java-examples/LldBehavioral.java",
      "run": "java notes/java-examples/LldBehavioral.java",
      "text": "/**\n * Behavioral patterns in one JVM: strategy, observer, command, state, chain, template method, iterator.\n * SeatMachine delegates hold, confirm and cancel to EmptyState, HeldState or BookedState.\n * Report.render() is final, so a subclass cannot reorder the skeleton.\n * The iterator is a hand-written cursor. It is not java.util.stream.Stream from day 6.\n * Run: java notes/java-examples/LldBehavioral.java\n * Java Language Specification 21, classes: https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html\n */\nimport java.util.ArrayList;\nimport java.util.List;\n\npublic class LldBehavioral {\n    public static void main(String[] args) {\n        System.out.println(\"hold \" + new HoldService(new FixedHold(5)).minutes());\n        System.out.println(\"hold \" + new HoldService(new FixedHold(15)).minutes());\n\n        SeatTopic topic = new SeatTopic();\n        List<String> heard = new ArrayList<>();\n        topic.subscribe(seat -> heard.add(\"mail \" + seat));\n        topic.subscribe(seat -> heard.add(\"audit \" + seat));\n        topic.booked(\"A1\");\n        heard.forEach(System.out::println);\n\n        SeatMemory memory = new SeatMemory();\n        BookCommand command = new BookCommand(memory, \"U1\");\n        System.out.println(\"do \" + command.execute());\n        System.out.println(\"owner \" + memory.owner());\n        System.out.println(\"undo \" + command.undo());\n        System.out.println(\"owner \" + memory.owner());\n\n        SeatMachine machine = new SeatMachine();\n        System.out.println(machine.hold(\"U1\"));\n        System.out.println(machine.confirm());\n        System.out.println(machine.hold(\"U2\"));\n        System.out.println(machine.cancel());\n        System.out.println(new SeatMachine().confirm());\n\n        Checker chain = new UserChecker(new SeatChecker(null));\n        System.out.println(chain.check(\"\", \"A1\"));\n        System.out.println(chain.check(\"U1\", \"\"));\n        System.out.println(chain.check(\"U1\", \"A1\"));\n\n        System.out.println(new SoldReport().render());\n\n        SeatCursor cursor = new SeatCursor(List.of(\"A1\", \"A2\"));\n        while (cursor.hasNext()) System.out.println(\"next \" + cursor.next());\n    }\n}\n\ninterface HoldPolicy { int minutes(); }\nfinal class FixedHold implements HoldPolicy {\n    private final int minutes;\n    FixedHold(int minutes) { this.minutes = minutes; }\n    public int minutes() { return minutes; }\n}\nfinal class HoldService {\n    private final HoldPolicy policy;\n    HoldService(HoldPolicy policy) { this.policy = policy; }\n    int minutes() { return policy.minutes(); }\n}\n\ninterface SeatListener { void onBooked(String seatId); }\nfinal class SeatTopic {\n    private final List<SeatListener> listeners = new ArrayList<>();\n    void subscribe(SeatListener listener) { listeners.add(listener); }\n    void booked(String seatId) { for (SeatListener listener : listeners) listener.onBooked(seatId); }\n}\n\nfinal class SeatMemory {\n    private String owner;\n    String owner() { return owner == null ? \"null\" : owner; }\n    void setOwner(String owner) { this.owner = owner; }\n    boolean isFree() { return owner == null; }\n}\nfinal class BookCommand {\n    private final SeatMemory memory;\n    private final String user;\n    private String previous;\n    BookCommand(SeatMemory memory, String user) { this.memory = memory; this.user = user; }\n    boolean execute() {\n        if (!memory.isFree()) return false;\n        previous = null;\n        memory.setOwner(user);\n        return true;\n    }\n    boolean undo() {\n        memory.setOwner(previous);\n        return true;\n    }\n}\n\ninterface SeatState {\n    String name();\n    String hold(SeatMachine machine, String user);\n    String confirm(SeatMachine machine);\n    String cancel(SeatMachine machine);\n}\n\nfinal class EmptyState implements SeatState {\n    public String name() { return \"empty\"; }\n    public String hold(SeatMachine machine, String user) {\n        machine.move(SeatMachine.HELD, user);\n        return \"held \" + user;\n    }\n    public String confirm(SeatMachine machine) { return \"reject confirm from empty\"; }\n    public String cancel(SeatMachine machine) { return \"reject cancel from empty\"; }\n}\n\nfinal class HeldState implements SeatState {\n    public String name() { return \"held\"; }\n    public String hold(SeatMachine machine, String user) { return \"reject hold from held\"; }\n    public String confirm(SeatMachine machine) {\n        machine.move(SeatMachine.BOOKED, machine.holder());\n        return \"booked \" + machine.holder();\n    }\n    public String cancel(SeatMachine machine) {\n        machine.move(SeatMachine.EMPTY, null);\n        return \"cancelled to empty\";\n    }\n}\n\nfinal class BookedState implements SeatState {\n    public String name() { return \"booked\"; }\n    public String hold(SeatMachine machine, String user) { return \"reject hold from booked\"; }\n    public String confirm(SeatMachine machine) { return \"reject confirm from booked\"; }\n    public String cancel(SeatMachine machine) { return \"reject cancel from booked\"; }\n}\n\nfinal class SeatMachine {\n    static final SeatState EMPTY = new EmptyState();\n    static final SeatState HELD = new HeldState();\n    static final SeatState BOOKED = new BookedState();\n    private SeatState state = EMPTY;\n    private String holder;\n\n    String hold(String user) { return state.hold(this, user); }\n    String confirm() { return state.confirm(this); }\n    String cancel() { return state.cancel(this); }\n    String holder() { return holder; }\n    void move(SeatState next, String nextHolder) {\n        state = next;\n        holder = nextHolder;\n    }\n}\n\nabstract class Checker {\n    private final Checker next;\n    Checker(Checker next) { this.next = next; }\n    final String check(String user, String seat) {\n        String reason = probe(user, seat);\n        if (reason != null) return reason;\n        return next == null ? \"ok\" : next.check(user, seat);\n    }\n    abstract String probe(String user, String seat);\n}\nfinal class UserChecker extends Checker {\n    UserChecker(Checker next) { super(next); }\n    String probe(String user, String seat) { return user == null || user.isBlank() ? \"blank user\" : null; }\n}\nfinal class SeatChecker extends Checker {\n    SeatChecker(Checker next) { super(next); }\n    String probe(String user, String seat) { return seat == null || seat.isBlank() ? \"blank seat\" : null; }\n}\n\nabstract class Report {\n    final String render() { return header() + \" \" + body(); }\n    abstract String header();\n    abstract String body();\n}\nfinal class SoldReport extends Report {\n    String header() { return \"sold\"; }\n    String body() { return \"A1\"; }\n}\n\nfinal class SeatCursor {\n    private final List<String> seats;\n    private int index;\n    SeatCursor(List<String> seats) { this.seats = seats; }\n    boolean hasNext() { return index < seats.size(); }\n    String next() { return seats.get(index++); }\n}",
      "expected": "hold 5\nhold 15\nmail A1\naudit A1\ndo true\nowner U1\nundo true\nowner null\nheld U1\nbooked U1\nreject hold from booked\nreject cancel from booked\nreject confirm from empty\nblank user\nblank seat\nok\nsold A1\nnext A1\nnext A2"
    }
  }
};
