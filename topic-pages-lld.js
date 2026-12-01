/** LLD topic pages, batch 1 (OOP, SOLID, UML). Subtopics are sections of these pages. */
import { depthSections } from './topic-pages-depth.js';
export const topicPagesLld = {
  "lld-oop": {
    "id": "lld-oop",
    "why": "Low-level rounds start here. The interviewer wants to see that a rule lives in one place, and that the rest of the program cannot break it by writing a field. A public owner, or a setter that skips the check, fails the round even if the class names sound right.",
    "sections": [
      {
        "id": "lld-oop-encapsulation",
        "title": "Encapsulation and ownership",
        "paragraphs": [
          "A class is the blueprint. An object is one seat, A1, with its own owner. Encapsulation means the owner field is private and book() is the only method that assigns it. Callers may ask for the result. They may not do seat.owner = user.",
          "book() has a written contract. A null or blank user throws IllegalArgumentException, because that input should never have been sent. A second user, when the seat already has an owner, returns false and leaves the owner as it was. False is a normal outcome, not a bug. The same call on an empty seat returns true and stores the user.",
          "private does not mean thread-safe. Two threads can both read owner == null before either writes. The field is hidden, and the check-then-assign is still two steps. Days 2 and 3, and the SQL days, are where that race is closed."
        ]
      },
      {
        "id": "lld-oop-inheritance",
        "title": "Inheritance",
        "paragraphs": [
          "Inheritance means a subclass is a kind of the superclass and must be usable anywhere the superclass is expected. That is the Liskov idea, and it is easy to break. A DiscountSeat that lets a blank user through, or that throws when the parent would return false, is not a Seat.",
          "The sample does not subclass Seat to add a second occupant. A VIP seat has a different capacity, so it is a different class that implements the same interface. Subclassing Seat and ignoring the single-owner rule would be the broken design.",
          "Prefer composition or a shared interface when the new type changes a rule. Use extends when the child really keeps every parent promise and only adds behaviour that still respects them."
        ]
      },
      {
        "id": "lld-oop-polymorphism",
        "title": "Polymorphism",
        "paragraphs": [
          "Bookable is the type the caller sees. Seat and VipSeat both implement book(String). A method can take a Bookable and call book() without an if on the concrete class. Which body runs depends on the object, not on the variable's text.",
          "That is useful when the rules really differ. It is noise when you have one seat type. Do not add an interface until a second implementation exists, or until a test double must stand in for a slow collaborator. Seat's own data does not need an interface to be tested."
        ]
      },
      {
        "id": "lld-oop-abstraction",
        "title": "Abstraction",
        "paragraphs": [
          "Abstraction is choosing what the caller is allowed to know. Bookable exposes book(). It does not expose the ArrayList inside VipSeat. The caller cannot 'just add one more name' and skip the capacity check.",
          "A good abstraction names the operation in the language of the business: book, not setOwner. A weak one is a bag of getters and setters with the rules scattered in the controller. Interviewers call that an anaemic model."
        ]
      }
    ],
    "visual": "Picture one box labelled Seat. The owner is inside the box, not on the arrow. One arrow enters, named book(user). The box answers true, or false, or throws on a blank user. A second book() arrow does not redraw the owner. VipSeat is a second box beside it, not inside it, and both boxes hang off the same Bookable label.",
    "diagram": {
      "kind": "class",
      "title": "Bookable, Seat and VipSeat. The dashed lines are 'implements', not 'extends'.",
      "boxes": [
        {
          "name": "«interface» Bookable",
          "fields": [],
          "methods": [
            "+ book(user): boolean"
          ]
        },
        {
          "name": "Seat",
          "fields": [
            "- id: String",
            "- owner: String"
          ],
          "methods": [
            "+ book(user): boolean",
            "+ owner(): String"
          ]
        },
        {
          "name": "VipSeat",
          "fields": [
            "- capacity: int",
            "- owners: List<String>"
          ],
          "methods": [
            "+ book(user): boolean"
          ]
        }
      ],
      "relations": [
        "Seat implements Bookable",
        "VipSeat implements Bookable",
        "Neither class extends the other"
      ]
    },
    "code": {
      "file": "notes/java-examples/OopSeat.java",
      "run": "java notes/java-examples/OopSeat.java",
      "text": "/**\n * OOP for a seat: the owner changes only inside book().\n * Bookable's contract, which every implementation must keep:\n * a null or blank user throws IllegalArgumentException;\n * booking the same user twice returns false and changes nothing;\n * a full seat returns false.\n * A seat chooses its own capacity. VipSeat does not accept a blank user.\n * Run: java notes/java-examples/OopSeat.java\n * Source: Java Language Specification 21, section 8 (classes). https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html\n */\nimport java.util.ArrayList;\nimport java.util.List;\n\npublic class OopSeat {\n    public static void main(String[] args) {\n        Seat a1 = new Seat(\"A1\");\n        System.out.println(\"book U1 \" + a1.book(\"U1\"));\n        System.out.println(\"owner \" + a1.owner());\n        System.out.println(\"book U2 \" + a1.book(\"U2\"));\n        System.out.println(\"owner \" + a1.owner());\n        try {\n            a1.book(\" \");\n            System.out.println(\"blank was accepted\");\n        } catch (IllegalArgumentException ex) {\n            System.out.println(\"blank rejected\");\n        }\n\n        Bookable vip = new VipSeat(\"A2\", 2);\n        System.out.println(\"vip U3 \" + vip.book(\"U3\"));\n        System.out.println(\"vip U4 \" + vip.book(\"U4\"));\n        System.out.println(\"vip U3 again \" + vip.book(\"U3\"));\n        System.out.println(\"vip U5 \" + vip.book(\"U5\"));\n    }\n}\n\ninterface Bookable {\n    boolean book(String user);\n}\n\n/** One occupant. The field is private, so a caller cannot assign the owner. */\nfinal class Seat implements Bookable {\n    private final String id;\n    private String owner;\n\n    Seat(String id) {\n        if (id == null || id.isBlank()) throw new IllegalArgumentException(\"id\");\n        this.id = id;\n    }\n\n    @Override\n    public boolean book(String user) {\n        if (user == null || user.isBlank()) throw new IllegalArgumentException(\"user\");\n        if (owner != null) return false;\n        owner = user;\n        return true;\n    }\n\n    String owner() { return owner; }\n    String id() { return id; }\n}\n\n/**\n * Up to {@code capacity} distinct users. Still rejects a blank user, so it can\n * stand in for a Bookable without breaking that rule (Liskov).\n */\nfinal class VipSeat implements Bookable {\n    private final int capacity;\n    private final List<String> owners = new ArrayList<>();\n\n    VipSeat(String id, int capacity) {\n        if (id == null || id.isBlank()) throw new IllegalArgumentException(\"id\");\n        if (capacity < 1) throw new IllegalArgumentException(\"capacity\");\n        this.capacity = capacity;\n    }\n\n    @Override\n    public boolean book(String user) {\n        if (user == null || user.isBlank()) throw new IllegalArgumentException(\"user\");\n        if (owners.size() >= capacity || owners.contains(user)) return false;\n        owners.add(user);\n        return true;\n    }\n}",
      "expected": "book U1 true\nowner U1\nbook U2 false\nowner U1\nblank rejected\nvip U3 true\nvip U4 true\nvip U3 again false\nvip U5 false"
    },
    "mistakes": [
      "Making owner public, or adding setOwner, so any caller can skip book().",
      "Throwing an exception for 'already booked'. That is a normal business result. Reserve exceptions for input that breaks the method's precondition, such as a blank user.",
      "Subclassing Seat for a VIP seat and not calling the parent check, so a blank user gets in.",
      "Saying private or synchronized on some other method makes book() atomic. It does not."
    ],
    "failures": [
      "An admin tool wrote the owner column with SQL and never called the domain method. Two rows claimed the same seat because the check lived only in the Java class, and one caller did not use it.",
      "A 'convenience' subclass for corporate bookings accepted a null employee id. The parent would have thrown. Reports then showed seats owned by null, and cancellation could not find who to refund."
    ],
    "tradeoffs": [
      {
        "choice": "Private field and one book() method",
        "use": "The rule is small and must hold for every change.",
        "avoid": "Do not hide data that has no rule. A pure value such as a money amount can be a record.",
        "alternative": "A record for an immutable SeatId. A mutable seat is a class."
      },
      {
        "choice": "Interface plus two classes",
        "use": "The booking rules really differ and callers should not branch on the class name.",
        "avoid": "One implementation and no test double. The interface is then ceremony.",
        "alternative": "One Seat class with an int capacity, if VIP is only a bigger number and not a different rule."
      },
      {
        "choice": "Return false instead of throwing",
        "use": "The seat was valid and simply lost the race or was taken.",
        "avoid": "Do not return false for a blank user. That input is a caller bug.",
        "alternative": "A small result type, accepted or rejected-with-reason, when the caller must tell 'taken' from 'bad id'."
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What is the difference between a class and an object?",
        "short": "A class is the definition. An object is one instance, such as seat A1, with its own owner.",
        "senior": "Seat is the class: the fields and the book() contract. new Seat(\"A1\") builds an object. A second new Seat(\"A2\") is a different object. They do not share an owner. If you pass the same reference to two methods, they see the same object. Interviewers listen for that, because a bug often comes from two variables pointing at one seat, or from two objects that were supposed to be the one seat A1.",
        "followups": [
          {
            "q": "What does new do?",
            "a": "It allocates the object and runs the constructor. The constructor checks the id and stores it. It does not book the seat."
          },
          {
            "q": "Can two variables be the same object?",
            "a": "Yes. Seat x = a1; Seat y = a1; then x and y are one object. x.book(\"U1\") changes what y.owner() returns."
          }
        ],
        "red": "Do not say 'an object is a function' or 'the class is the memory'."
      },
      {
        "level": "basic",
        "q": "Why is the owner field private?",
        "short": "So the only write goes through book(), which enforces the rule. A public field lets any code assign it.",
        "senior": "private is a compiler rule: other classes cannot read or write owner. book() checks the blank user, checks the current owner, then assigns. If the field is public, a controller can set it and skip both checks. Encapsulation is that gate. It is not security against a person who can edit the source, and it is not a lock against a second thread. Say that limit before the interviewer does.",
        "followups": [
          {
            "q": "How does a caller read the owner?",
            "a": "Through owner(), which returns the field and does not change it."
          },
          {
            "q": "What if a subclass is in the same file?",
            "a": "private is per class, not per file. The subclass still cannot touch the field. Use a method if the subclass must know."
          }
        ],
        "red": "Do not say 'private makes it thread-safe' or 'private encrypts the field'."
      },
      {
        "level": "mid",
        "q": "Why does a taken seat return false instead of throwing?",
        "short": "Being taken is a normal result. The caller shows 'already booked'. A blank user is a broken call, so that throws.",
        "senior": "Pick the outcome from the contract, not from habit. IllegalArgumentException means the caller violated a precondition. The program should not catch that and treat it as 'seat taken'. A false return means the seat was valid and the booking did not happen. The owner is unchanged. Tests should assert both the return value and the owner. If you only assert the return value, a method that returns false and still overwrites the owner will pass.",
        "followups": [
          {
            "q": "When would you throw for a taken seat?",
            "a": "Almost never. If you need several reasons, return a small result object, still without using exceptions for control flow."
          },
          {
            "q": "What should the HTTP layer do with false?",
            "a": "Map it to 409. Map the blank-user exception to 400. Do not map both to 500."
          }
        ],
        "red": "Do not say 'exceptions are faster' or 'never throw, always return null'."
      },
      {
        "level": "mid",
        "q": "What is the contract of Bookable in the sample?",
        "short": "A blank user throws. The same user twice returns false. A full seat returns false. Anything else may book.",
        "senior": "Write the contract before the classes. Seat's capacity is one. VipSeat's capacity is the number passed in, and it also rejects a duplicate user. Both keep the blank-user rule, so a method that accepts Bookable can rely on that rule without knowing the class. If VipSeat accepted a blank user, it would not be a safe Bookable, even if the method signatures matched. The compiler checks signatures. You check the contract with tests.",
        "followups": [
          {
            "q": "Does the compiler check the contract?",
            "a": "No. It checks types and that book(String) exists. Tests check the contract."
          },
          {
            "q": "Why does VipSeat reject the same user twice?",
            "a": "Capacity counts people, not repeated clicks. A second click by U3 must not take the other place."
          }
        ],
        "red": "Do not say 'an interface has no rules, only method names'."
      },
      {
        "level": "senior",
        "q": "When is a subclass the wrong tool?",
        "short": "When the child would break a parent rule, or when the difference is just data. Use a field or a separate class behind an interface.",
        "senior": "extends means every Seat promise still holds. If the parent says one owner, a child with a list of owners is a lie, and any code written against Seat is wrong at runtime. The sample therefore does not extend Seat. VipSeat is a sibling implementation of Bookable. If VIP were only 'capacity = 4' and every other rule matched, one Seat class with an int capacity would be smaller than two classes. Add a type when the behaviour changes, not when a column changes.",
        "followups": [
          {
            "q": "What is a Liskov break in one sentence?",
            "a": "A caller who was correct for the parent becomes wrong when handed the child, without changing the call."
          },
          {
            "q": "Where does equals fit?",
            "a": "If two seats are equal when their ids are equal, a subclass that adds a field to equals will break code that put the parent in a HashSet. Prefer composition."
          }
        ],
        "red": "Do not say 'always inherit so you can reuse fields'."
      },
      {
        "level": "senior",
        "q": "Does encapsulation stop a double booking under two threads?",
        "short": "No. private stops other classes from writing the field. It does not stop two threads inside book() from both seeing a null owner.",
        "senior": "Thread A and thread B can both pass the if (owner != null) check, then both assign. The later write wins, and both callers may have been told true if you return before you look again. Hiding the field does not create a happens-before edge. You need the check and the write in one synchronized block on the same lock, or one atomic database update. Say that in an LLD round so you are not marked as someone who thinks 'OOP' solves races. The fix is not on this page's sample, on purpose.",
        "followups": [
          {
            "q": "What would you add for one JVM?",
            "a": "synchronized on the seat, around the check and the assignment, not on a different object."
          },
          {
            "q": "What changes with two servers?",
            "a": "A JVM lock does not cross processes. The database update, where the row's owner is still null, has to be the gate."
          }
        ],
        "red": "Do not say 'private or volatile is enough for check-then-act'."
      },
      {
        "level": "senior",
        "q": "What is an anaemic domain model, and why do interviewers dislike it?",
        "short": "The class is a struct of public fields, and the rules live in controllers. The class no longer protects anything.",
        "senior": "You can still draw a UML box, and the code still compiles. The second booking check sits in one controller and is missing in the admin import. That is how double bookings ship. A rich model puts the transition in the type that owns the data. It does not mean every line of SQL or email belongs in Seat. Seat should not know about HTTP or SMTP. It should know who may become the owner. The service around it finds the seat and calls book().",
        "followups": [
          {
            "q": "Where do emails go?",
            "a": "Outside Seat. A notifier is called by the service after a true result, and a failed email must not be confused with a failed booking."
          },
          {
            "q": "Is a record anaemic?",
            "a": "A record is fine for a value that does not change, such as an id. It is the wrong tool for a seat whose owner changes under a rule."
          }
        ],
        "red": "Do not say 'getters and setters are OOP, so the model is rich'."
      },
      {
        "level": "scenario",
        "q": "A product manager wants VIP seats to hold two people. What do you change?",
        "short": "I do not weaken Seat. I add a Bookable whose capacity is 2, and I keep the blank-user rejection.",
        "senior": "First I restate the contract: blank still throws, duplicates do not consume a second place, and the third person gets false. VipSeat in the sample is that change. BookingService, if it depends on Bookable, does not grow an if (vip). I would not add a boolean vip flag and a second list inside Seat unless the class stays understandable. I would show a test: two successes, the same user again is false, the third user is false, a blank user throws, and the stored names match the successes.",
        "followups": [
          {
            "q": "What if VIP also has a longer hold?",
            "a": "That is a second rule. Put the hold deadline next to the booking, not as another subclass of Seat, unless the transition rules really differ."
          },
          {
            "q": "What if only one screen needs VIP?",
            "a": "The domain type still exists. The screen is not the place that enforces capacity."
          }
        ],
        "red": "Do not say 'add a setter and let the UI decide'."
      },
      {
        "level": "scenario",
        "q": "The UI sends the user id with spaces only. What happens, and what do you test?",
        "short": "book(\" \") throws IllegalArgumentException. The owner does not change. The test asserts both.",
        "senior": "isBlank() is true for empty and for whitespace, which is what you want for an id. Do not trim and then accept an empty string. The exception is the signal that the caller is wrong. The HTTP layer maps it to 400. A test that only checks 'no exception' is the wrong test. Assert the exception type and assert that owner() is still the previous user, including the case where the seat was already booked.",
        "followups": [
          {
            "q": "Does isBlank treat a name of three spaces as a user?",
            "a": "Yes, it treats it as blank. Java 11 and later. Do not write user.equals(\"\") only, because spaces would slip through."
          },
          {
            "q": "Should the domain trim?",
            "a": "Reject rather than silently trim, unless the product has an agreed normalisation and you test it."
          }
        ],
        "red": "Do not say 'the database will catch it' when this method is also called from a job that has no database constraint."
      },
      {
        "level": "scenario",
        "q": "How would you test OopSeat without changing production code?",
        "short": "Call book() twice, call it with a blank user, and check VipSeat's capacity. Assert return values and the stored owner.",
        "senior": "The sample's main is a demo, not a test suite. In JUnit I would construct a Seat, expect true then false, and expect the owner to stay U1. A separate test expects IllegalArgumentException and an unchanged owner. VipSeat gets four calls: two different users succeed, the repeat fails, the third user fails. I would not make owner package-visible just to assert it if owner() already exists. I would not sleep or start threads on this test: the race is a different test, with a latch, on the concurrency day.",
        "followups": [
          {
            "q": "What is a bad assertion?",
            "a": "Only assertTrue on the first call. The method could return true and store the wrong user."
          },
          {
            "q": "Do you need a mock here?",
            "a": "No. Seat has no collaborator. Mocking it tests the mock."
          }
        ],
        "red": "Do not say 'the main method printing is the test suite'."
      }
    ],
    "revision": [
      "Class is the type. Object is one seat with its own fields.",
      "The owner changes only inside book().",
      "Blank user throws. Taken seat returns false and stays taken.",
      "private hides the field. It does not make the check atomic.",
      "Do not subclass a type if you need to break its rule. Implement a shared interface instead.",
      "Polymorphism matters when a second implementation exists. Otherwise it is ceremony.",
      "Tests assert the return value and the owner, including the failure cases."
    ],
    "prompt": "Teach me OOP for a Java seat-booking class, from a private field up to a senior LLD answer. Use one Seat with book(user) that rejects a blank user by throwing and rejects a second user by returning false. Then show why a VIP seat with capacity 2 should implement an interface instead of extending Seat. Include a failing Liskov example, the test list, and the reason private is not thread-safe. Do not write a public setter. Cite the Java Language Specification section on classes rather than a blog.",
    "videos": [
      {
        "kind": "video",
        "source": "YouTube",
        "channel": "Kunal Kushwaha",
        "title": "OOP 1 | Introduction & Concepts - Classes, Objects, Constructors, Keywords",
        "url": "https://www.youtube.com/watch?v=BSVKUk58K6U",
        "minutes": 10,
        "focus": "Watch the class, object and constructor idea. This page's Seat contract, VipSeat, and the interview answers are not in that video."
      }
    ],
    "docs": [
      {
        "title": "Java Language Specification 21, chapter 8, classes",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html"
      },
      {
        "title": "Oracle tutorial: classes and objects",
        "url": "https://docs.oracle.com/javase/tutorial/java/javaOO/index.html"
      }
    ]
  },
  "lld-solid": {
    "id": "lld-solid",
    "why": "Interviewers use SOLID to see if you can change a design without a rewrite, and if you know when a principle would make the code worse. Reciting the five words is not the answer. They want one change, such as a new notifier, and a class you did not have to edit.",
    "sections": [
      {
        "id": "lld-srp",
        "title": "Single responsibility",
        "paragraphs": [
          "A responsibility is a reason to change, not 'a class may have only one method'. Seat changes when the occupancy rule changes. BookingService changes when the use case changes, for example 'notify only after success'. Notifier changes when the delivery channel changes.",
          "If Seat also formatted HTTP and opened a socket, every product tweak would edit the occupancy code. That is the failure mode SRP is about. It is not a demand to split a 40-line class into 40 types."
        ]
      },
      {
        "id": "lld-ocp",
        "title": "Open/closed",
        "paragraphs": [
          "Open for extension means a new behaviour can be added by a new type. Closed for modification means BookingService.book() does not grow a switch on 'email' versus 'slack'.",
          "The sample adds SlackNotifier implements Notifier. BookingService is unchanged. A switch inside book() would have been the modification OCP tells you to avoid, once you actually have more than one channel.",
          "Do not invent an extension point for a single implementation you only imagine. That is how codebases fill with interfaces that have one class."
        ]
      },
      {
        "id": "lld-lsp",
        "title": "Liskov substitution",
        "paragraphs": [
          "Any Notifier passed into BookingService must be usable as a Notifier. LogNotifier records a line. FailingNotifier throws. Both match the signature. They do not match the same expectation if callers assumed confirm always returns normally.",
          "Substitution is about behaviour, not the implements keyword. If the service assumes confirm cannot throw, FailingNotifier is a bad substitute and the seat is already taken when the exception escapes. The sample prints that outcome so you can see it. The fix is a contract: either confirm is allowed to throw and the service decides what a thrown confirm means, or delivery is recorded and retried outside the booking method."
        ]
      },
      {
        "id": "lld-isp",
        "title": "Interface segregation",
        "paragraphs": [
          "Notifier has one method, confirm. It does not have sendEmail, sendSms and sendPush. A Slack implementation would otherwise be forced to stub the email method, and a test would have to pretend those methods exist.",
          "Segregation is for callers that should not depend on methods they do not use. It is not a reason to make a one-method interface for every method in a class."
        ]
      },
      {
        "id": "lld-dip",
        "title": "Dependency inversion",
        "paragraphs": [
          "BookingService's constructor takes a Notifier. It does not call new LogNotifier() inside book(). The main method, which is the composition root, chooses LogNotifier, SlackNotifier or FailingNotifier.",
          "The high-level policy, 'a successful book may notify', does not depend on Slack's API. The Slack class depends on the Notifier abstraction. In Spring this is constructor injection. new inside the business method hides the collaborator and makes the failure case in the sample harder to test."
        ]
      }
    ],
    "visual": "Three boxes in a column: BookingService on top, Seat and Notifier below it. The arrow to Notifier is labelled 'interface', and two small boxes, Log and Slack, sit under Notifier. A red note on the side: if confirm throws, the owner is already set. That note is the whole senior point.",
    "diagram": {
      "kind": "class",
      "title": "BookingService depends on Notifier, not on Slack. Seat does not know either notifier.",
      "boxes": [
        {
          "name": "BookingService",
          "fields": [
            "- seat: Seat",
            "- notifier: Notifier"
          ],
          "methods": [
            "+ book(user): boolean"
          ]
        },
        {
          "name": "Seat",
          "fields": [
            "- owner: String"
          ],
          "methods": [
            "+ book(user): boolean"
          ]
        },
        {
          "name": "«interface» Notifier",
          "fields": [],
          "methods": [
            "+ confirm(seatId, user): void"
          ]
        },
        {
          "name": "LogNotifier / SlackNotifier / FailingNotifier",
          "fields": [],
          "methods": [
            "+ confirm(...)"
          ]
        }
      ],
      "relations": [
        "BookingService uses Seat",
        "BookingService uses Notifier",
        "The three notifiers implement Notifier"
      ]
    },
    "code": {
      "file": "notes/java-examples/SolidBooking.java",
      "run": "java notes/java-examples/SolidBooking.java",
      "text": "/**\n * SOLID on one booking use case.\n * Seat only guards occupancy (SRP). BookingService depends on the Notifier\n * interface (DIP, ISP) and does not change when SlackNotifier is added (OCP).\n * Both notifiers can replace each other: confirm either records a line or throws,\n * and neither accepts a different method set.\n * A throwing notifier does not undo the seat. That is the production failure\n * this demo prints. Run: java notes/java-examples/SolidBooking.java\n */\npublic class SolidBooking {\n    public static void main(String[] args) {\n        Seat a1 = new Seat(\"A1\");\n        BookingService ok = new BookingService(a1, new LogNotifier());\n        System.out.println(\"first \" + ok.book(\"U1\"));\n        System.out.println(\"second \" + ok.book(\"U2\"));\n        System.out.println(\"owner \" + a1.owner());\n\n        Seat a2 = new Seat(\"A2\");\n        BookingService slack = new BookingService(a2, new SlackNotifier());\n        System.out.println(\"slack \" + slack.book(\"U3\"));\n\n        Seat a3 = new Seat(\"A3\");\n        BookingService broken = new BookingService(a3, new FailingNotifier());\n        try {\n            broken.book(\"U4\");\n            System.out.println(\"notifier failure was hidden\");\n        } catch (IllegalStateException ex) {\n            System.out.println(\"notifier failed: \" + ex.getMessage());\n        }\n        System.out.println(\"A3 owner after failed notify \" + a3.owner());\n    }\n}\n\ninterface Notifier {\n    void confirm(String seatId, String user);\n}\n\nfinal class LogNotifier implements Notifier {\n    @Override public void confirm(String seatId, String user) {\n        System.out.println(\"log \" + seatId + \" \" + user);\n    }\n}\n\nfinal class SlackNotifier implements Notifier {\n    @Override public void confirm(String seatId, String user) {\n        System.out.println(\"slack \" + seatId + \" \" + user);\n    }\n}\n\n/** A stand-in for a mail server that is down. */\nfinal class FailingNotifier implements Notifier {\n    @Override public void confirm(String seatId, String user) {\n        throw new IllegalStateException(\"mail down\");\n    }\n}\n\nfinal class Seat {\n    private final String id;\n    private String owner;\n\n    Seat(String id) { this.id = id; }\n\n    boolean book(String user) {\n        if (user == null || user.isBlank()) throw new IllegalArgumentException(\"user\");\n        if (owner != null) return false;\n        owner = user;\n        return true;\n    }\n\n    String owner() { return owner; }\n    String id() { return id; }\n}\n\nfinal class BookingService {\n    private final Seat seat;\n    private final Notifier notifier;\n\n    BookingService(Seat seat, Notifier notifier) {\n        this.seat = seat;\n        this.notifier = notifier;\n    }\n\n    boolean book(String user) {\n        boolean accepted = seat.book(user);\n        if (accepted) notifier.confirm(seat.id(), user);\n        return accepted;\n    }\n}",
      "expected": "log A1 U1\nfirst true\nsecond false\nowner U1\nslack A2 U3\nslack true\nnotifier failed: mail down\nA3 owner after failed notify U4"
    },
    "mistakes": [
      "Listing the five acronyms and stopping. The interviewer asked which class you would not edit.",
      "Putting SMTP inside Seat so the seat 'does the whole use case'.",
      "Adding an interface for every class on day one, including types that have a single implementation and no test double.",
      "Catching the notifier exception, returning false, and leaving the seat booked. The caller thinks the booking failed. It did not."
    ],
    "failures": [
      "Mail threw after the seat row was updated. The API returned 500. The user retried, got 'already booked', and the confirmation never went out. The booking and the message were one stack frame with no outbox.",
      "A new push channel was added with a switch in BookingService. The email branch was copied wrong, and a Slack-only user was mailed. The class that should have stayed closed was the one everyone edited."
    ],
    "tradeoffs": [
      {
        "choice": "Notifier interface",
        "use": "You have, or are about to have, a second channel or a fake in tests.",
        "avoid": "A single log line you will never replace. A private method is enough.",
        "alternative": "Pass a small lambda, Consumer is too vague. A named Notifier documents the contract."
      },
      {
        "choice": "Notify inside book() after the state change",
        "use": "A demo, or a process where a failed notification should fail the request and you accept the seat is taken.",
        "avoid": "Any real system where the user must not see a 500 for a booking that committed.",
        "alternative": "Write an outbox row in the same transaction as the booking, and let a worker send. That is day 50, not this sample."
      },
      {
        "choice": "One class per SOLID noun",
        "use": "Each type has its own reason to change, and the file is still readable.",
        "avoid": "Splitting a 30-line policy into ten types nobody can follow.",
        "alternative": "Keep Seat and BookingService, and stop. Add the third type when the second notifier appears."
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What does single responsibility mean here?",
        "short": "Seat changes only when the occupancy rule changes. The service changes when the use case changes. The notifier changes when delivery changes.",
        "senior": "Robert Martin's wording is 'one reason to change', not 'one method'. Seat.book and Seat.owner share a reason: the occupancy rule. Splitting them into two classes would be worse. BookingService.book has a different reason: the order of 'change the seat, then tell someone'. Notifier.confirm has a third. If a product change to email templates forces you to edit the occupancy if, the responsibilities are tangled.",
        "followups": [
          {
            "q": "Is a 200-line class automatically a SRP break?",
            "a": "No. Count reasons to change, not lines."
          },
          {
            "q": "Can a method call two other types?",
            "a": "Yes. The service is supposed to coordinate. The rule is that it does not contain their internals."
          }
        ],
        "red": "Do not say 'each class must have exactly one method'."
      },
      {
        "level": "basic",
        "q": "What did we avoid editing when Slack was added?",
        "short": "BookingService and Seat. SlackNotifier is a new class that implements Notifier.",
        "senior": "That is the open/closed demonstration in the sample. book() calls notifier.confirm. It does not mention Slack. The composition root in main constructs BookingService with a SlackNotifier. If you had written if (channel.equals(\"slack\")) inside book(), every channel would be a change to the use case. OCP is that difference. It is not 'never edit old files'. Fixing a bug in book() is a modification you should make.",
        "followups": [
          {
            "q": "Where is the new object chosen?",
            "a": "In main, the composition root. In an app that is the Spring configuration, not the domain class."
          },
          {
            "q": "What if Slack needs a channel id?",
            "a": "The SlackNotifier constructor holds it. BookingService still sees only confirm(seatId, user)."
          }
        ],
        "red": "Do not say 'open/closed means never touch an existing file'."
      },
      {
        "level": "mid",
        "q": "Why does BookingService take Notifier in the constructor?",
        "short": "So the use case depends on the interface, and the caller decides which implementation runs. Tests pass a fake.",
        "senior": "This is dependency inversion. The policy does not call new SlackNotifier, so it does not import a vendor SDK. The constructor makes the dependency visible. A setter injection can be forgotten, and the field stays null. A service locator hidden inside book() is worse: the reader cannot see what the method needs. Spring's constructor injection is the same shape as this sample. The framework calls the constructor. It does not change the design.",
        "followups": [
          {
            "q": "What is a bad default?",
            "a": "new LogNotifier() inside the constructor, so a test cannot replace it without a subclass."
          },
          {
            "q": "Does an interface alone invert the dependency?",
            "a": "No. If the service still constructs the concrete class, it still depends on that class."
          }
        ],
        "red": "Do not say 'DIP means every class implements an interface of the same name'."
      },
      {
        "level": "mid",
        "q": "What is wrong with a Notifier that also has sendEmail, sendSms and sendPush?",
        "short": "A Slack class must stub methods it does not support, and every caller recompiles when email changes.",
        "senior": "That is the interface-segregation failure. Clients of Slack should not depend on sendEmail. Split the fat interface into the operations real callers use, or pass the channel-specific client only to the class that talks to that channel. The sample's Notifier has confirm only, because that is all BookingService needs. Adding sendPush later does not have to change BookingService if a different collaborator owns push.",
        "followups": [
          {
            "q": "Is a one-method interface always better?",
            "a": "No. If one caller always uses three methods together, one interface of three methods is honest."
          },
          {
            "q": "What about default methods that throw?",
            "a": "A default that throws UnsupportedOperationException is the fat interface in disguise."
          }
        ],
        "red": "Do not say 'smaller interfaces are always SOLID'."
      },
      {
        "level": "senior",
        "q": "The sample's FailingNotifier throws, and A3 stays booked under U4. Is that a Liskov bug or a contract bug?",
        "short": "It is a contract bug if callers believed confirm cannot fail. The type system accepted the class. The behaviour surprised the service.",
        "senior": "Liskov is about the promised behaviour. The Java interface says void and lists no checked exception. Callers still need a written rule: may confirm throw, and if it throws, has the seat changed? In the sample the seat has changed, then confirm throws, then book() does not return false. The user sees an error and the seat is taken. A substitute that throws is valid Java and a bad substitute for a caller that assumed confirm is infallible. State the contract, then decide: retry delivery separately, or do not mark the booking done until delivery is recorded. Do not 'fix' it by returning false while leaving the owner in place.",
        "followups": [
          {
            "q": "What would you change in production?",
            "a": "The booking transaction writes the seat and an outbox row. A worker sends mail and can retry. The API returns success if the seat commit succeeded."
          },
          {
            "q": "Should confirm throw a checked exception?",
            "a": "Only if every caller must handle it. A runtime failure of a remote system is usually unchecked, and the service still needs a policy."
          }
        ],
        "red": "Do not say 'if it compiles, Liskov is satisfied'."
      },
      {
        "level": "senior",
        "q": "When should you refuse a SOLID refactor in an interview?",
        "short": "When there is one implementation, no second change coming, and the split would hide a 20-line policy.",
        "senior": "SOLID is a set of heuristics for variation you actually have. An interviewer who says 'make it SOLID' may want the refactor, or may want you to push back. Say: I would extract Notifier when the second channel arrives. Today I would keep the log line inside the service so the booking story fits on one screen. I would still keep Seat free of email, because that split is already paying for itself. Pushing back with a reason scores higher than five empty interfaces.",
        "followups": [
          {
            "q": "What if they insist on the interface?",
            "a": "Add it, name the contract, and show the fake in a test. Do not also add a factory, a registry and a builder."
          },
          {
            "q": "Which split is worth it on the first day?",
            "a": "Domain rule versus IO. Seat must not open a socket, even in a small program."
          }
        ],
        "red": "Do not recite the five expansions and stop."
      },
      {
        "level": "senior",
        "q": "How do you test the service without sending mail?",
        "short": "Pass a Notifier that records the arguments. Assert it was called once on success and not called on the second book().",
        "senior": "The fake is a real class or a lambda behind the interface, in the same process. You do not need Mockito for one method, though a mock is fine if the team uses it. Assert the seat owner as well as the recorded call. A test that only verifies the mock was invoked will pass even if the seat was not updated. The failing notifier is a second test: expect the exception type and expect the owner to be the user, so nobody 'fixes' the test by wiping the owner.",
        "followups": [
          {
            "q": "Do you boot Spring for this?",
            "a": "Not for the domain test. A Spring test is for the wiring, later, with the real configuration."
          },
          {
            "q": "What is a bad fake?",
            "a": "One that returns success and never records the seat id, so the assertion cannot see a swapped id."
          }
        ],
        "red": "Do not say 'mark the test ignored until the mail server is up'."
      },
      {
        "level": "scenario",
        "q": "Product asks for SMS beside the log, this week. What do you edit?",
        "short": "A new SmsNotifier. The constructor call that chooses it. Not Seat, and not the inside of book() if it already calls Notifier.",
        "senior": "I show the class, the line in main or in Spring configuration, and a test where a fake notifier records the seat id only when book() returns true. The second book() must not call confirm. That last assertion is the one people forget: a rejected booking must not text the user. If book() still has a switch, this is the moment to replace the switch, not to add a third branch.",
        "followups": [
          {
            "q": "What if SMS needs a phone number the service does not have?",
            "a": "The notifier receives the user id and looks up the phone, or the service passes a value object. Seat still does not grow a phone field unless a seat has a phone, which it does not."
          },
          {
            "q": "What if SMS is down?",
            "a": "Same contract question as mail. Do not pretend the booking was rejected."
          }
        ],
        "red": "Do not edit Seat to import an SMS SDK."
      },
      {
        "level": "scenario",
        "q": "A colleague catches the mail exception and returns false. What does the user see?",
        "short": "The client treats the booking as failed and retries. The seat is already owned by them, so the retry looks like a conflict. Support sees a booked seat and an angry user.",
        "senior": "Return false only when the seat did not change. If the seat changed, return success and record that notification is pending, or return a result that says booked-but-not-notified. The worst API is 409 on the retry of a booking that actually succeeded a moment ago, because the first response was a 500. The sample leaves the owner as U4 and prints the exception so this is visible. The colleague's catch block hides the success.",
        "followups": [
          {
            "q": "What status code is honest?",
            "a": "201 or 200 if the seat is theirs, with a warning that mail is delayed. 500 only if the seat commit itself failed."
          },
          {
            "q": "Where is the retry?",
            "a": "On the outbox worker, not on the user's POST, once the seat is committed."
          }
        ],
        "red": "Do not say 'return false so the user tries again'."
      },
      {
        "level": "scenario",
        "q": "Someone moves confirm() into Seat so the seat 'owns the whole business'. What breaks?",
        "short": "Seat now changes when mail changes, and a unit test of occupancy needs a mail server or a stub inside the domain object.",
        "senior": "That collapses SRP and DIP. Every new channel edits Seat. A pure occupancy test constructs sockets or mocks a static mailer. The service becomes a pass-through and the domain object knows IO. I would move confirm back to the service, keep Seat as the rule, and show the two tests: occupancy without a notifier, and the service with a fake notifier. If they want one object for a whiteboard, I still draw two boxes and the arrow.",
        "followups": [
          {
            "q": "Is the service anaemic if Seat holds the rule?",
            "a": "No. The service is the use case. Thin coordination is fine. An anaemic model is a Seat with no rule."
          },
          {
            "q": "Can Seat return a domain event instead?",
            "a": "Yes. Seat.book returns accepted, and the service turns that into a notification. An event type is optional at this size."
          }
        ],
        "red": "Do not put SMTP host names in Seat."
      }
    ],
    "revision": [
      "Responsibility means a reason to change, not a method count.",
      "A second notifier is a new class, not a new branch inside book().",
      "The constructor takes the interface. main or Spring picks the class.",
      "A fat Notifier forces stubs. One method is enough while callers only confirm.",
      "implements does not prove Liskov. The contract of confirm includes failure.",
      "If mail throws after the owner is set, do not tell the user the booking failed.",
      "Skip the interface until a second implementation or a test fake needs it.",
      "Never import a mail SDK from Seat."
    ],
    "prompt": "Quiz me on SOLID using a Java BookingService, a Seat, and a Notifier interface. Ask me to add Slack without editing book(). Then ask what happens if confirm throws after the seat is taken. Make me say whether I would return false. Correct me if I recite the five acronyms without naming a class I refuse to edit. Keep the example small enough to compile as one file.",
    "videos": [
      {
        "kind": "video",
        "source": "YouTube",
        "channel": "SingleThread",
        "title": "Single Responsibility Principle Java Example 🚀",
        "url": "https://www.youtube.com/watch?v=lvFGsh2tRq0",
        "minutes": 3,
        "focus": "A short Java example of one reason to change. This page's BookingService and seat invariant are the longer case."
      },
      {
        "kind": "video",
        "source": "YouTube",
        "channel": "SingleThread",
        "title": "Open Closed Principle With Example In Software Engineering",
        "url": "https://www.youtube.com/watch?v=oUHdLrbxZiA",
        "minutes": 3,
        "focus": "Watch the extension idea. This page applies it to a new notifier that does not edit book()."
      },
      {
        "kind": "video",
        "source": "YouTube",
        "channel": "SingleThread",
        "title": "Dependency Inversion Principle",
        "url": "https://www.youtube.com/watch?v=2QWdr8t1Bm4",
        "minutes": 4,
        "focus": "Watch depending on an abstraction. This page's Notifier is that abstraction, and day 9 is the later Spring form."
      },
      {
        "kind": "video",
        "source": "Udemy",
        "channel": "Dmitri Nesteruk",
        "title": "Design Patterns in Java",
        "url": "https://www.udemy.com/course/design-patterns-java/",
        "focus": "Paid course. Course landing page only. It does not sign you in and it has no numbered lecture. The listing covers SOLID and the pattern catalogue. Compare it with this page's booking example."
      }
    ],
    "docs": [
      {
        "title": "Java Language Specification 21, interfaces",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-9.html"
      },
      {
        "title": "Spring Framework: constructor injection",
        "url": "https://docs.spring.io/spring-framework/reference/core/beans/dependencies/factory-collaborators.html"
      }
    ]
  },
  "lld-uml": {
    "id": "lld-uml",
    "why": "In a 45-minute LLD round the diagram is the product. The interviewer checks that your boxes match the rules, that the arrows have a direction, and that a failure appears in the picture. A decoration of rectangles with no failed booking is a weak answer.",
    "sections": [
      {
        "id": "lld-uml-class",
        "title": "Class diagrams",
        "paragraphs": [
          "A class box has three bands: name, fields, operations. Minus means private. Plus means public. You do not need every getter. Show the fields that carry the rule and the operations a caller uses.",
          "The line between classes has a meaning. A solid line with an open arrow toward an interface means 'implements' in the usual whiteboard shorthand. A plain line means one type holds or uses the other. Inheritance, a solid line with a hollow triangle, is the one to be careful with: draw it only when the child really is a substitute.",
          "Composition, a filled diamond, means the part does not outlive the whole. Do not draw a filled diamond from BookingService to Seat if seats live in a database and survive the service restart. That relationship is a plain association: the service uses seats. It does not own their lifetime.",
          "Multiplicity is a number at the end of the line. One BookingService talks to one Seat in the sample. A real hall is one service to many seats. Write 1 and 0..* if that is the truth. Leaving it blank is how two interviewers disagree about what you meant."
        ]
      },
      {
        "id": "lld-uml-sequence",
        "title": "Sequence diagrams",
        "paragraphs": [
          "A sequence diagram is time, top to bottom. Each participant is a column. An arrow is a call. A dashed arrow is a return. The sample's printed trace is this diagram: User calls BookingService, which calls Seat, which returns true, then Notifier, then the service returns true to the user. The second call returns false and does not call Notifier.",
          "The failure belongs on the diagram. If you only draw the happy path, you have not designed booking. An alt fragment, or a second numbered trace, shows the taken seat.",
          "A sequence diagram does not prove the check and the write are atomic. It shows the order of calls you intend. Two threads need two groups of arrows, or a note that the seat call is one locked operation. Interviewers who work on bookings will ask that. Point at the Seat arrow and say the lock or the SQL is inside that call, not between the arrows."
        ]
      }
    ],
    "visual": "Read the class picture left to right: User is not a box in the domain, BookingService holds a Seat and a Notifier. Then read the sequence top to bottom as a numbered list. Step 4, the notifier, is missing on the second booking. That missing arrow is the point of the second trace.",
    "diagram": {
      "kind": "sequence",
      "title": "Happy path, then the taken seat. The second booking has no Notifier arrow. This matches UmlBookingWalk's printed lines.",
      "steps": [
        "User -> BookingService: book(A1, U1)",
        "BookingService -> Seat: book(U1)",
        "Seat --> BookingService: true",
        "BookingService -> Notifier: confirm(A1, U1)",
        "Notifier --> BookingService: done",
        "BookingService --> User: true",
        "User -> BookingService: book(A1, U2)",
        "BookingService -> Seat: book(U2)",
        "Seat --> BookingService: false",
        "BookingService --> User: false"
      ]
    },
    "code": {
      "file": "notes/java-examples/UmlBookingWalk.java",
      "run": "java notes/java-examples/UmlBookingWalk.java",
      "text": "/**\n * The same booking, with each call recorded. The lines are the sequence diagram.\n * Run: java notes/java-examples/UmlBookingWalk.java\n * UML is the picture of this object structure, not a Java feature.\n * Specification: UML 2.5.1, https://www.omg.org/spec/UML/2.5.1/About-UML/\n */\nimport java.util.ArrayList;\nimport java.util.List;\n\npublic class UmlBookingWalk {\n    public static void main(String[] args) {\n        List<String> trace = new ArrayList<>();\n        Seat seat = new Seat(\"A1\", trace);\n        Notifier notifier = new Notifier(trace);\n        BookingService service = new BookingService(seat, notifier, trace);\n        service.book(\"U1\");\n        service.book(\"U2\");\n        trace.forEach(System.out::println);\n    }\n}\n\nfinal class BookingService {\n    private final Seat seat;\n    private final Notifier notifier;\n    private final List<String> trace;\n\n    BookingService(Seat seat, Notifier notifier, List<String> trace) {\n        this.seat = seat;\n        this.notifier = notifier;\n        this.trace = trace;\n    }\n\n    boolean book(String user) {\n        trace.add(\"User -> BookingService: book(\" + seat.id() + \", \" + user + \")\");\n        boolean accepted = seat.book(user);\n        trace.add(\"Seat --> BookingService: \" + accepted);\n        if (accepted) {\n            notifier.confirm(seat.id(), user);\n            trace.add(\"Notifier --> BookingService: done\");\n        }\n        trace.add(\"BookingService --> User: \" + accepted);\n        return accepted;\n    }\n}\n\nfinal class Seat {\n    private final String id;\n    private final List<String> trace;\n    private String owner;\n\n    Seat(String id, List<String> trace) {\n        this.id = id;\n        this.trace = trace;\n    }\n\n    boolean book(String user) {\n        trace.add(\"BookingService -> Seat: book(\" + user + \")\");\n        if (owner != null) return false;\n        owner = user;\n        return true;\n    }\n\n    String id() { return id; }\n}\n\nfinal class Notifier {\n    private final List<String> trace;\n\n    Notifier(List<String> trace) { this.trace = trace; }\n\n    void confirm(String seatId, String user) {\n        trace.add(\"BookingService -> Notifier: confirm(\" + seatId + \", \" + user + \")\");\n    }\n}",
      "expected": "User -> BookingService: book(A1, U1)\nBookingService -> Seat: book(U1)\nSeat --> BookingService: true\nBookingService -> Notifier: confirm(A1, U1)\nNotifier --> BookingService: done\nBookingService --> User: true\nUser -> BookingService: book(A1, U2)\nBookingService -> Seat: book(U2)\nSeat --> BookingService: false\nBookingService --> User: false"
    },
    "mistakes": [
      "Hollow-triangle inheritance from BookingService to Seat. A service is not a seat.",
      "A filled diamond on a database entity. The row outlives the object.",
      "A sequence that only shows success, with no false return.",
      "Arrows with no names. 'calls' is not a message.",
      "Treating the diagram as proof of thread safety."
    ],
    "failures": [
      "The diagram showed a composition diamond from the web process to Seat. Operators deleted seats on deploy because the picture said the process owned them. Seats are rows. The process only borrows them.",
      "The sequence omitted the false branch. The implementation always sent the email. Rejected users received a confirmation, which matched the incomplete diagram and not the rule."
    ],
    "tradeoffs": [
      {
        "choice": "Class diagram",
        "use": "The question is 'what are the types and who holds whom'.",
        "avoid": "A flow of calls over time. A class diagram does not show order.",
        "alternative": "A sequence diagram for the booking attempt."
      },
      {
        "choice": "Sequence diagram",
        "use": "The question is the order of calls, including the rejection.",
        "avoid": "A data model, indexes, or a deployment map.",
        "alternative": "A state diagram when the question is which transitions exist: empty to booked, booked staying booked."
      },
      {
        "choice": "State diagram for the seat",
        "use": "You need to show that booked has no arrow to a second owner.",
        "avoid": "Replacing the sequence. State does not show who calls the notifier.",
        "alternative": "Both, if you have the time: one state picture, one sequence. Skip the third picture."
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What goes in the three bands of a class box?",
        "short": "Name, then the fields that matter, then the operations callers use. Mark private with minus and public with plus.",
        "senior": "You are not drawing the JDK. Skip toString. Include owner and book(). If a field is an implementation detail the interviewer must not 'set', mark it private and do not also draw a setter. The box is an argument: these operations are the API. On a whiteboard, three bands and two classes beat twelve classes.",
        "followups": [
          {
            "q": "What does the minus sign mean?",
            "a": "Private. Language-specific, and the usual Java whiteboard convention. Say that if they use another language."
          },
          {
            "q": "Do you draw getters?",
            "a": "Only if a getter carries a rule. owner() is worth drawing because it is the read side of the contract."
          }
        ],
        "red": "Do not fill the box with every private helper."
      },
      {
        "level": "basic",
        "q": "What does a sequence diagram show that a class diagram does not?",
        "short": "Time. Who calls whom, in order, and what comes back. The class diagram shows structure, not the order of this attempt.",
        "senior": "Look at the sample trace. The class diagram cannot tell you that Notifier is skipped when Seat returns false. The sequence can, because the second group of arrows has no confirm message. If you only draw classes, say out loud that the second user never reaches the notifier. Better: draw both traces.",
        "followups": [
          {
            "q": "What is the dashed arrow?",
            "a": "A return, in the common sequence notation. A solid arrow is the call."
          },
          {
            "q": "What is an alt fragment?",
            "a": "A branch. 'seat free' versus 'seat taken'. Two numbered traces are an acceptable substitute on a whiteboard."
          }
        ],
        "red": "Do not say 'UML is one diagram'."
      },
      {
        "level": "mid",
        "q": "Why is the line from BookingService to Seat not a filled diamond?",
        "short": "A filled diamond means composition: the part dies with the whole. A seat row outlives the service process, so this is a plain association.",
        "senior": "Composition is a lifetime claim. If it were true, shutting down the JVM would delete seats. It does not. Aggregation, the hollow diamond, is vague enough that many interviewers disagree on it. Prefer a named association, 'uses' or 'books', and a multiplicity. One service, many seats, written as 1 and *. Save the filled diamond for a real part, such as the entries inside an in-memory order that you discard with the order.",
        "followups": [
          {
            "q": "What multiplicity do you write for a hall?",
            "a": "1 service to 0..* seats, or 1 hall to 0..* seats, if the hall is the aggregate."
          },
          {
            "q": "Does the Java field Seat seat mean composition?",
            "a": "No. A field is a reference. The object it points at can be shared and can outlive the holder."
          }
        ],
        "red": "Do not put a filled diamond on every arrow."
      },
      {
        "level": "mid",
        "q": "How do you show 'already booked' on a sequence diagram?",
        "short": "A second trace, or an alt fragment, where Seat returns false and there is no arrow to Notifier.",
        "senior": "The sample prints that trace. Count the arrows. The first booking has a confirm. The second does not. If your diagram has a confirm on both, the code is wrong or the diagram is. In an interview I draw the happy path, then I write 'alt seat taken' and the short return false. I also name the return values. An unnamed arrow back is how a 409 gets lost.",
        "followups": [
          {
            "q": "Where does the 409 live?",
            "a": "On the return from the service to the user, as a note. The domain returns false. The web layer maps it."
          },
          {
            "q": "Do you draw the database?",
            "a": "If the question is persistence, yes, as a participant. For a pure LLD of types, the seat is the participant and you say the lock is inside it."
          }
        ],
        "red": "Do not draw only the success path."
      },
      {
        "level": "senior",
        "q": "Does this sequence prove two threads cannot double-book?",
        "short": "No. It shows one caller's intended order. A second thread is another set of arrows that can pass the check before the first write.",
        "senior": "UML order is not a memory barrier and not a transaction. If both threads send book() before either return, both can observe an empty seat. Say so, and mark the Seat call as one atomic step: synchronized on that seat, or a single UPDATE ... WHERE owner IS NULL. I would add a note on the diagram rather than pretend the arrows are the lock. Interviewers in this domain ask this follow-up. Volunteering the limit is stronger than waiting.",
        "followups": [
          {
            "q": "What would you add to the picture?",
            "a": "A note on the Seat arrow: 'one conditional update'. Or a second pair of lifelines overlapping."
          },
          {
            "q": "Which later day in this course covers it?",
            "a": "Days 2 and 3 for threads, days 14 and 15 for the conditional SQL and row locks."
          }
        ],
        "red": "Do not say 'the arrows are single-threaded so the system is safe'."
      },
      {
        "level": "senior",
        "q": "Which one diagram do you draw if you only have ten minutes?",
        "short": "The sequence of one success and one rejection, if the question is the use case. The class diagram, if the question is the model.",
        "senior": "Ask which decision they need. For 'design book()' I draw the sequence, because the bug hides in the order and in the missing failure arrow. For 'what objects exist' I draw two or three class boxes and the association. I do not draw component, deployment and activity diagrams in a low-level round. I label multiplicity and the false return. A tidy incomplete picture beats a complete illegible one.",
        "followups": [
          {
            "q": "When is a state diagram the better single picture?",
            "a": "When the debate is which transitions exist, for example hold, expire, confirm. Booking's empty-versus-booked argument is a state picture plus one sentence."
          },
          {
            "q": "Do you draw the UI?",
            "a": "Only if the UI holds a rule. Otherwise it is an actor, not a class."
          }
        ],
        "red": "Do not start by drawing the database vendor's logo."
      },
      {
        "level": "senior",
        "q": "What does UML not specify for your Java types?",
        "short": "It does not specify memory visibility, transactions, or HTTP status codes. You add those as notes or you do not claim them.",
        "senior": "The OMG specification defines the pictures. It does not define the Java memory model, Spring's proxy, or status code 409. Those are your notes on the diagram. A plus sign is not a Java keyword in the spec, it is a convention you should state. Keeping that line clear stops you from arguing that 'the UML says it is thread-safe'. It does not.",
        "followups": [
          {
            "q": "Which document is the authority for the picture?",
            "a": "OMG UML 2.5.1. For the Java, the Java Language Specification. Do not cite one for the other's job."
          },
          {
            "q": "Is a whiteboard box 'real UML'?",
            "a": "It is a sketch in that vocabulary. Say you are using the class and sequence ideas, not a tool-perfect model."
          }
        ],
        "red": "Do not cite UML as the source of happens-before or of HTTP."
      },
      {
        "level": "scenario",
        "q": "You inherited a diagram where BookingService extends Seat. What do you say?",
        "short": "A service is not a kind of seat. The hollow triangle is the wrong relationship. Replace it with a line labelled 'uses'.",
        "senior": "extends would put book() and HTTP coordination in one type and would claim a BookingService can be passed to anything that wants a Seat. That is false. I redraw the association, keep Seat as the rule, and keep the service as the caller. I also check the code: if it really extends, the first refactor is to stop extending and to hold a Seat reference. The diagram and the code have to match before adding features.",
        "followups": [
          {
            "q": "What is the hollow triangle for, then?",
            "a": "Generalisation. Use it for VipSeat only if VipSeat keeps Seat's contract. In our sample it does not extend, so I would not draw it."
          },
          {
            "q": "What about implements?",
            "a": "A dashed line to the interface, or a solid line with a triangle and the stereotype interface. Say which convention you are using."
          }
        ],
        "red": "Do not leave the triangle because 'it was already on the slide'."
      },
      {
        "level": "scenario",
        "q": "The diagram has a confirm arrow on the failed booking. The code does not send mail. Which is wrong?",
        "short": "The diagram is wrong if the rule is 'notify only on success'. Update the diagram. Do not add the mail to match a mistaken picture.",
        "senior": "The rule comes from the product, not from whichever artefact is older. Confirming a failed booking is the production bug in the earlier story: rejected users got a confirmation. If the code is already correct, fix the picture so the next reader does not 'fix' the code. If both are wrong, fix the code first and then the picture. In the sample, the trace has no confirm line after false. That is the check.",
        "followups": [
          {
            "q": "How do you review this in a pull request?",
            "a": "Diff the arrows against the tests. A test that a rejected book sends zero notifications is the review."
          },
          {
            "q": "What if product wants a 'sorry, taken' mail?",
            "a": "Then it is a different message, a different arrow, and not the confirmation. Draw it as its own call."
          }
        ],
        "red": "Do not change production code just to match a stale diagram."
      },
      {
        "level": "scenario",
        "q": "Walk the printed trace and point at the bug if confirm ran for U2.",
        "short": "After Seat returns false there must be no confirm arrow. If the log showed confirm for U2, BookingService notified on a rejected book.",
        "senior": "I read the lines in order. U1: call, seat true, confirm, return true. U2: call, seat false, return false. A confirm between the false return from Seat and the return to the user is the bug. The fix is the if (accepted) around confirm, which the sample has, plus a test that the fake notifier's list has length one. I would not fix it by deleting Notifier from the class diagram. The association stays. The message is conditional.",
        "followups": [
          {
            "q": "What assertion matches the trace?",
            "a": "One confirm, for A1 and U1, and the owner is U1, and the second call returned false."
          },
          {
            "q": "Could the trace lie?",
            "a": "Yes, if you print the line and then skip the call. Print inside confirm, as the sample's structure does for the success path, or record in the fake."
          }
        ],
        "red": "Do not say 'the trace is documentation, not something to test'."
      }
    ],
    "revision": [
      "Class box: name, important fields, operations. Minus is private.",
      "A hollow triangle is inheritance. Do not draw it unless the child keeps the contract.",
      "A filled diamond means the part dies with the whole. Seats in a database do not.",
      "Sequence is time. Draw the false return, and do not draw confirm on that path.",
      "A dashed arrow is the return. Name it true or false.",
      "The picture is not a lock and not a transaction. Write a note if the seat update is atomic.",
      "One diagram, chosen for the question, beats five unfinished ones.",
      "UML does not define the Java memory model or HTTP. Those are notes you add."
    ],
    "prompt": "Act as an LLD interviewer. Ask me to draw, in words, a class diagram and a sequence diagram for booking seat A1. Reject my diagram if the service extends the seat, if I use a filled diamond for a database row, or if the failed booking still notifies. Then show the corrected sequence as a numbered list matching a small Java program. Cite UML only for the picture and the Java Language Specification for the code.",
    "docs": [
      {
        "title": "OMG UML 2.5.1",
        "url": "https://www.omg.org/spec/UML/2.5.1/About-UML/"
      },
      {
        "title": "Java Language Specification 21, classes",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html"
      }
    ]
  }
};

// Depth pass (Dec 2026): append extra sections authored in topic-pages-depth.js.
for (const [id, extra] of Object.entries(depthSections)) if (topicPagesLld[id]) topicPagesLld[id].sections.push(...extra);
