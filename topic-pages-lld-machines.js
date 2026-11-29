export const topicPagesLldMachines = {
  "lld-parking": {
    "why": "A parking round is about one invariant: a spot is free or it holds exactly one vehicle. A 5+ year answer names floors, spot types, the ticket, who calculates the fee, and the lock around check-and-set. It does not invent a nearest-gate rule the prompt did not state.",
    "sections": [
      {
        "id": "clarify",
        "title": "Clarify",
        "paragraphs": [
          "Before coding, ask how many floors, which vehicle types fit which spots, whether a ticket exists, how the fee is computed, and whether two gates can park at once. This file locks four answers. There are two floors. A bike fits any free spot. A car fits only a large spot. The first fitting spot in list order wins. There is no nearest-to-entrance rule.",
          "A ticket is issued when a vehicle parks and is the only handle for leave. The fee is an HourlyFee of 10 per parked hour, injected as a FeePolicy, so a flat fee would be a new class rather than a branch inside Lot. The clock is the int the caller passes. The program does not read the wall clock.",
          "What this slice refuses: reservations, handicapped spots, and a payment gateway. Those are extensions you name out loud. They are not hidden inside park()."
        ]
      },
      {
        "id": "entities",
        "title": "Entities and responsibilities",
        "paragraphs": [
          "Spot owns its size and its current vehicle id. fits(type) is the only place that knows a car cannot take a compact spot. Lot owns the list of spots, the open tickets, and the fee policy. A vehicle does not choose a spot and does not know the fee.",
          "Ticket remembers the vehicle, the spot, and the entry hour. leave(ticketId, hour) is the only method that clears a spot, and it clears the spot named by that ticket. A caller who types a spot id cannot free someone else's car.",
          "HourlyFee owns the rate. Lot asks it for fee(hours) and does not multiply by 10 itself. That is the strategy split: the lot's invariant is occupancy, and the policy's invariant is the price."
        ]
      },
      {
        "id": "classes",
        "title": "Class design",
        "paragraphs": [
          "Lot has many Spots and many open Tickets. Each Ticket points at one Spot. Lot uses a FeePolicy, and HourlyFee is the only implementation in this file. The diagram's relations are the ones the Java actually uses.",
          "park walks spots in insertion order under the lot lock, writes vehicleId, and stores the ticket. leave removes the ticket and then clears that spot. There is no Floor class. The floor id is a field on Spot, which is enough for two floors without a class that would only hold a list."
        ]
      },
      {
        "id": "walk",
        "title": "Walk that matches the output",
        "paragraphs": [
          "car-1 takes F1 L1 and receives T1. bike-1 takes the compact spot C1 and receives T2. car-2 takes F2 L2 and receives T3. car-3 is rejected because both large spots are taken. leave T1 at hour 3, after entry at hour 1, prints hours 2 and fee 20. car-3 then parks on the freed L1 as T4.",
          "The last line, spot-lock held true, is main calling proveLock on the same monitor. It is not a second parking. The bike is still on C1 while L1 is freed and taken again."
        ]
      },
      {
        "id": "hard",
        "title": "The hard part",
        "paragraphs": [
          "Spot assignment is the interview. The scan and the write are one decision. If they are two methods a caller can interleave, two cars can both observe L1 as free. This file keeps them inside one synchronized (lock) block in park.",
          "The fee is easy to get wrong at the boundary. hours is leave hour minus entry hour, and HourlyFee multiplies a non-negative count. A zero-hour stay costs 0. The file does not round up to a minimum charge. Say that if the interviewer wants a minimum of one hour.",
          "Ticket identity matters more than spot identity at the gate. The driver presents T1, not 'the large spot on floor 1'. That also makes a lost ticket an explicit case: unknown ticket id, spot unchanged."
        ]
      },
      {
        "id": "concurrency",
        "title": "Concurrency",
        "paragraphs": [
          "The demo is one thread. The safe version is in the same file, and main exercises it. park, leave, and proveLock all synchronize on the lot's lock. proveLock prints spot-lock held true because Thread.holdsLock is true on that monitor. JLS 17 is the rule: the unlock happens-before the next lock on the same monitor.",
          "A ReentrantLock is the same idea with tryLock and a fairness policy. This file uses the language monitor so the critical section is visible. Do not add a second lock per spot unless you can say which lock is taken first. Two locks in opposite orders deadlock the two gates.",
          "Do not print a race and call one interleaving the expected output. The expected output is the single-threaded trace plus the lock proof."
        ]
      },
      {
        "id": "extensions",
        "title": "Extensions an interviewer often adds",
        "paragraphs": [
          "A second fee, such as a daily cap, is another FeePolicy. Lot does not change. A nearest-to-gate rule needs an order on spots and a scan that follows it. Say you would sort by distance instead of pretending the current list order is the gate order.",
          "More than two floors is already the shape: add spots with a new floor id. A Floor object is worth it when a floor has its own display or its own gate lock. EV charging is a spot capability, not a subclass of Vehicle, until the fee depends on it.",
          "The CodeNCode parking video draws a larger model. Use it for the extra classes. The printed lines in this page are only the trace above."
        ]
      }
    ],
    "visual": "Two large spots and one compact spot. A car skips the compact spot, a second car takes the other floor, and the third car waits until ticket T1 pays for two hours.",
    "diagram": {
      "kind": "class",
      "title": "Lot owns spots and tickets. The fee is a policy.",
      "boxes": [
        {
          "name": "Lot",
          "fields": [
            "spots",
            "open tickets",
            "lock"
          ],
          "methods": [
            "park(vehicle, hour)",
            "leave(ticket, hour)"
          ]
        },
        {
          "name": "Spot",
          "fields": [
            "floorId",
            "id",
            "size",
            "vehicleId"
          ],
          "methods": [
            "fits(type)"
          ]
        },
        {
          "name": "Ticket",
          "fields": [
            "id",
            "vehicleId",
            "spot",
            "fromHour"
          ],
          "methods": []
        },
        {
          "name": "«interface» FeePolicy",
          "fields": [],
          "methods": [
            "fee(hours)"
          ]
        },
        {
          "name": "HourlyFee",
          "fields": [
            "perHour"
          ],
          "methods": [
            "fee(hours)"
          ]
        }
      ],
      "relations": [
        "Lot has Spots",
        "Lot has Tickets",
        "Ticket points at one Spot",
        "Lot uses FeePolicy",
        "HourlyFee implements FeePolicy"
      ]
    },
    "sequence": {
      "kind": "sequence",
      "steps": [
        "Caller -> Lot: park(car-1, hour 1)",
        "Lot -> Spot L1: fits(car)",
        "Lot --> Caller: parked car-1 F1 L1 ticket T1",
        "Caller -> Lot: park(car-3)",
        "Lot --> Caller: rejected car-3",
        "Caller -> Lot: leave(T1, hour 3)",
        "Lot --> Caller: left car-1 L1 hours 2 fee 20"
      ]
    },
    "mistakes": [
      "Letting a car take a compact spot because it was first.",
      "Returning the spot id to the driver and then clearing by a typed spot id.",
      "Computing the fee inside Lot so a new rate edits the occupancy code.",
      "Claiming the scan is thread-safe without a lock around the check and the write."
    ],
    "failures": [
      "Two gates that both read a free spot and both write it. One vehicle is then stored nowhere.",
      "A fee computed from the wall clock in a test, so the same leave prints a different number tomorrow.",
      "A leave of an unknown ticket that still clears some spot."
    ],
    "tradeoffs": [
      {
        "choice": "First fitting spot",
        "use": "The prompt did not rank spots.",
        "avoid": "The prompt says nearest to a gate. Then you need an order.",
        "alternative": "Sort spots by distance and document the order."
      },
      {
        "choice": "FeePolicy",
        "use": "The rate is expected to change independently of occupancy.",
        "avoid": "There is one rate and nobody asked for a second.",
        "alternative": "A private method, named as the rate."
      },
      {
        "choice": "One lot lock",
        "use": "Two gates share one inventory.",
        "avoid": "You need throughput across floors and you have an ordering rule for finer locks.",
        "alternative": "A lock per floor, always taken in floor-id order."
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "Who is allowed to decide that a car fits a spot?",
        "short": "Spot.fits. Lot only asks. A vehicle does not contain the size rule.",
        "senior": "Putting the rule in the controller means the next caller can skip it. The spot's size and the vehicle's type meet in one method.",
        "followups": [
          {
            "q": "Where does the floor live?",
            "a": "On the spot, as floorId. There is no Floor class in this file."
          },
          {
            "q": "Why is a bike allowed on a large spot?",
            "a": "fits says a bike fits every free spot. A car fits only large."
          }
        ],
        "red": "Do not say the UI picks the spot."
      },
      {
        "level": "basic",
        "q": "What does a ticket represent?",
        "short": "The right to leave one parked vehicle, plus the entry hour used for the fee.",
        "senior": "T1 is stored in the open map and points at L1. leave removes that ticket and clears only that spot.",
        "followups": [
          {
            "q": "What if the ticket id is unknown?",
            "a": "leave returns unknown and does not clear a spot."
          },
          {
            "q": "Why not key the open map by spot id?",
            "a": "The driver has a ticket, not a spot code. The spot is reached through the ticket."
          }
        ],
        "red": "Do not treat the ticket as a printed string with no object."
      },
      {
        "level": "mid",
        "q": "Why is the fee an interface?",
        "short": "So a new price is a new class. Lot's occupancy code stays closed.",
        "senior": "HourlyFee multiplies hours by 10. The two-hour stay of T1 prints fee 20. A daily cap would implement FeePolicy and would not edit park.",
        "followups": [
          {
            "q": "What is hours?",
            "a": "leave hour minus entry hour. This file does not round up."
          },
          {
            "q": "Is 10 a magic number?",
            "a": "It is the constructor argument of HourlyFee, not a literal inside Lot."
          }
        ],
        "red": "Do not hard-code the rate in leave and also claim the design is open."
      },
      {
        "level": "mid",
        "q": "Why can car-3 park after being rejected?",
        "short": "Because leave T1 freed L1 before the second park. The rejection was about occupancy, not about the vehicle.",
        "senior": "car-3 was rejected while L1 and L2 were full. After T1 leaves, the same vehicle id parks on L1 as T4. The ticket number advances.",
        "followups": [
          {
            "q": "Does the rejected attempt hold a ticket?",
            "a": "No. park returns rejected and does not insert a ticket."
          },
          {
            "q": "Which spot does the bike still hold?",
            "a": "C1, ticket T2. The leave of T1 does not touch it."
          }
        ],
        "red": "Do not say the car was banned."
      },
      {
        "level": "senior",
        "q": "Where is the check-and-set, and what lock covers it?",
        "short": "Inside park, on the lot lock, from the scan through the write of vehicleId and the ticket.",
        "senior": "leave uses the same lock, so a leave cannot clear a spot while a park is in the middle of choosing it. The demo is one thread. proveLock shows the monitor is the one main entered.",
        "followups": [
          {
            "q": "Why not a lock per spot?",
            "a": "You can, if every park takes locks in a fixed order. This file does not."
          },
          {
            "q": "What does JLS 17 give you?",
            "a": "A happens-before between the unlock and the next lock on that monitor."
          }
        ],
        "red": "Do not say HashMap is thread-safe. It is not, and the lock is the protection."
      },
      {
        "level": "senior",
        "q": "What did you refuse to invent?",
        "short": "Nearest-to-gate, reservations, and a payment provider. The prompt of this slice did not include them.",
        "senior": "First-fitting order is list order. If the interviewer adds a gate, you sort or you scan by distance. You do not pretend the current order is geographic.",
        "followups": [
          {
            "q": "Is two floors a Floor class?",
            "a": "Not yet. A floor id on the spot is enough until a floor has its own behaviour."
          },
          {
            "q": "Where would EV charging go?",
            "a": "A capability of the spot, or a different fee policy, once the prompt defines it."
          }
        ],
        "red": "Do not draw classes you will not code and then describe them as implemented."
      },
      {
        "level": "senior",
        "q": "How does this relate to a strategy pattern without turning the round into a pattern recital?",
        "short": "FeePolicy is a strategy because the pricing rule is swappable and the parking steps are not.",
        "senior": "Name it only after the occupancy invariant is clear. Interviewers want the spot rule first. The strategy is the answer to 'how do I add a weekend rate'.",
        "followups": [
          {
            "q": "What is the JDK cousin?",
            "a": "Comparator, passed into a sort, is the same shape: the caller keeps the algorithm's steps and swaps the rule."
          },
          {
            "q": "Would you use it for spot choice too?",
            "a": "Only if a second assignment rule is real. One scan does not need a strategy."
          }
        ],
        "red": "Do not start the answer with the pattern name."
      },
      {
        "level": "scenario",
        "q": "Two gates call park on the last large spot at the same time. What do you guarantee?",
        "short": "One park wins and the other is rejected, because both run the scan and the write on one lock.",
        "senior": "This main does not start two threads, so the printed trace is not a race. The guarantee is the synchronized block. A test of the race would have to be scheduled on purpose and would not be this expected output.",
        "followups": [
          {
            "q": "What if you lock only the write?",
            "a": "Both threads can pass the free check. The lock has to cover the check too."
          },
          {
            "q": "What if fee calculation calls the network inside the lock?",
            "a": "You hold the inventory lock across a slow call. Charge after the spot is reserved, or accept a reserved-but-unpaid state."
          }
        ],
        "red": "Do not demo a race and call one winner the specification."
      },
      {
        "level": "scenario",
        "q": "The interviewer adds 'nearest to entrance' halfway through. What changes?",
        "short": "Spots need an order, and the scan follows that order. fits does not change.",
        "senior": "Ticket, fee, and the lock stay. You do not rewrite Vehicle. You say the old list order was an assumption and you are replacing it.",
        "followups": [
          {
            "q": "Do you still reject a car on a compact spot?",
            "a": "Yes. Nearness does not override size."
          },
          {
            "q": "Where is the entrance?",
            "a": "You ask. This file has no coordinate."
          }
        ],
        "red": "Do not sort by spot id and call that distance."
      },
      {
        "level": "scenario",
        "q": "A driver lost the ticket. How do you leave the spot without breaking the invariant?",
        "short": "Not by clearing an arbitrary spot. You need a staff operation that names the spot and writes an audit, separate from the driver leave.",
        "senior": "This file returns unknown for a bad ticket id and leaves occupancy alone. A staff override is a new method, still under the same lock, and it should record who cleared the spot.",
        "followups": [
          {
            "q": "Can the fee still be charged?",
            "a": "Only if you still know the entry hour. The ticket was that record."
          },
          {
            "q": "What if two tickets pointed at one spot?",
            "a": "They must not. park writes one vehicleId and one ticket."
          }
        ],
        "red": "Do not add a method that sets vehicleId to null from the UI."
      }
    ],
    "revision": [
      "Spot.fits is the size rule. A car needs a large spot.",
      "Lot issues a ticket and leave uses that ticket.",
      "HourlyFee is 10 per hour. T1 from hour 1 to 3 costs 20.",
      "park and leave share one lock around check and write.",
      "The demo is one thread. proveLock shows that monitor.",
      "First-fitting order is list order, not distance.",
      "Two floors are floor ids on spots, not a Floor class."
    ],
    "prompt": "Teach me the parking-lot design in LldParkingLot.java. Cover spot types, the ticket, HourlyFee, and the single lock around park and leave. Use the printed trace. Do not invent a nearest-gate rule. Quiz me one question at a time. Do not call an API.",
    "docs": [
      {
        "title": "java.util.concurrent.locks.ReentrantLock",
        "url": "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/ReentrantLock.html"
      },
      {
        "title": "Refactoring Guru, Strategy",
        "url": "https://refactoring.guru/design-patterns/strategy"
      },
      {
        "title": "Java Language Specification 21, chapter 17 (Threads and Locks)",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html"
      }
    ],
    "videos": [
      {
        "kind": "video",
        "source": "YouTube",
        "channel": "CodeNCode",
        "title": "L04: Parking Lot LLD | Low Level Design",
        "url": "https://www.youtube.com/watch?v=wIo7igW3sW4",
        "minutes": 39,
        "focus": "A full parking-lot LLD in Java. This page codes two floors, a ticket, and an hourly fee. The video draws a larger class model than this file."
      }
    ],
    "code": {
      "file": "notes/java-examples/LldParkingLot.java",
      "run": "java notes/java-examples/LldParkingLot.java",
      "text": "/**\n * Parking lot: two floors, compact and large spots, a ticket, and an hourly fee policy.\n * park and leave take one lock so the free-spot check and the write cannot split.\n * main is one thread and also calls proveLock.\n * Run: java notes/java-examples/LldParkingLot.java\n * ReentrantLock is the JDK form of the same idea: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/ReentrantLock.html\n */\nimport java.util.ArrayList;\nimport java.util.LinkedHashMap;\nimport java.util.List;\nimport java.util.Map;\n\npublic class LldParkingLot {\n    public static void main(String[] args) {\n        Lot lot = new Lot(new HourlyFee(10));\n        lot.add(new Spot(\"F1\", \"C1\", \"compact\"));\n        lot.add(new Spot(\"F1\", \"L1\", \"large\"));\n        lot.add(new Spot(\"F2\", \"L2\", \"large\"));\n        System.out.println(lot.park(new Vehicle(\"car-1\", \"car\"), 1));\n        System.out.println(lot.park(new Vehicle(\"bike-1\", \"bike\"), 1));\n        System.out.println(lot.park(new Vehicle(\"car-2\", \"car\"), 1));\n        System.out.println(lot.park(new Vehicle(\"car-3\", \"car\"), 1));\n        System.out.println(lot.leave(\"T1\", 3));\n        System.out.println(lot.park(new Vehicle(\"car-3\", \"car\"), 3));\n        System.out.println(lot.proveLock());\n    }\n}\n\ninterface FeePolicy { int fee(int hours); }\n\nfinal class HourlyFee implements FeePolicy {\n    private final int perHour;\n    HourlyFee(int perHour) { this.perHour = perHour; }\n    public int fee(int hours) { return Math.max(0, hours) * perHour; }\n}\n\nfinal class Vehicle {\n    final String id;\n    final String type;\n    Vehicle(String id, String type) { this.id = id; this.type = type; }\n}\n\nfinal class Spot {\n    final String floorId;\n    final String id;\n    final String size;\n    String vehicleId;\n    Spot(String floorId, String id, String size) {\n        this.floorId = floorId;\n        this.id = id;\n        this.size = size;\n    }\n    boolean fits(String type) {\n        if (vehicleId != null) return false;\n        if (\"bike\".equals(type)) return true;\n        if (\"car\".equals(type)) return \"large\".equals(size);\n        return false;\n    }\n}\n\nfinal class Ticket {\n    final String id;\n    final String vehicleId;\n    final Spot spot;\n    final int fromHour;\n    Ticket(String id, String vehicleId, Spot spot, int fromHour) {\n        this.id = id;\n        this.vehicleId = vehicleId;\n        this.spot = spot;\n        this.fromHour = fromHour;\n    }\n}\n\nfinal class Lot {\n    private final FeePolicy fees;\n    private final List<Spot> spots = new ArrayList<>();\n    private final Map<String, Ticket> open = new LinkedHashMap<>();\n    private final Object lock = new Object();\n    private int next = 1;\n\n    Lot(FeePolicy fees) { this.fees = fees; }\n    void add(Spot spot) { spots.add(spot); }\n\n    String park(Vehicle vehicle, int hour) {\n        synchronized (lock) {\n            for (Spot spot : spots) {\n                if (!spot.fits(vehicle.type)) continue;\n                spot.vehicleId = vehicle.id;\n                String id = \"T\" + next++;\n                open.put(id, new Ticket(id, vehicle.id, spot, hour));\n                return \"parked \" + vehicle.id + \" \" + spot.floorId + \" \" + spot.id + \" ticket \" + id;\n            }\n            return \"rejected \" + vehicle.id;\n        }\n    }\n\n    String leave(String ticketId, int hour) {\n        synchronized (lock) {\n            Ticket ticket = open.remove(ticketId);\n            if (ticket == null) return \"unknown \" + ticketId;\n            ticket.spot.vehicleId = null;\n            int hours = hour - ticket.fromHour;\n            return \"left \" + ticket.vehicleId + \" \" + ticket.spot.id + \" hours \" + hours + \" fee \" + fees.fee(hours);\n        }\n    }\n\n    String proveLock() {\n        synchronized (lock) {\n            return \"spot-lock held \" + Thread.holdsLock(lock);\n        }\n    }\n}",
      "expected": "parked car-1 F1 L1 ticket T1\nparked bike-1 F1 C1 ticket T2\nparked car-2 F2 L2 ticket T3\nrejected car-3\nleft car-1 L1 hours 2 fee 20\nparked car-3 F1 L1 ticket T4\nspot-lock held true"
    }
  },
  "lld-elevator": {
    "why": "An elevator round is about who chooses the car and what 'direction' means. A senior answer has more than one car, a dispatcher, real pending stops, and a door that only opens because the car arrived. Idle, up and down are not three print labels.",
    "sections": [
      {
        "id": "clarify",
        "title": "Clarify",
        "paragraphs": [
          "Ask how many cars, what a hall button means, and whether the door is part of the model. This file has car A on floor 1 and car B on floor 10. A hall call has a floor and a direction. An idle car may take it. A car that is already moving takes it only when its travel direction matches and the floor is still ahead.",
          "The door is an enum, CLOSED or OPEN, not a string the caller sets. It opens when the car arrives at a stop and closes on the next step. There is no passenger count, no weight limit, and no scan of every floor between stops. The car moves from its floor to the next pending stop in one step. The pending stops themselves are real."
        ]
      },
      {
        "id": "entities",
        "title": "Entities and responsibilities",
        "paragraphs": [
          "Car owns its floor, its travel direction, its TreeSet of stops, and its door. addStop is the only way to add work. step is the only way to move or to close the door. Dispatcher owns the choice of car and the lock.",
          "The hall direction is an input to canTake. It is not stored as a second direction on the car. The printed word on a stop line is the direction the car actually moved, which can differ from the hall word when an idle car above the floor accepts an up call and travels down to pick the passenger up."
        ]
      },
      {
        "id": "classes",
        "title": "Class design",
        "paragraphs": [
          "Dispatcher has Cars. Each Car has a TreeSet of pending stops. Door is the car's door state. There is no Scheduler interface because there is one policy: nearest eligible car.",
          "canTake encodes the direction rule. hall and inside both call addStop under the same lock. stepAll steps every car once, so two cars can move in the same printed batch.",
          "The hall direction is an argument to canTake. It is not a second field beside the car's travel direction, and the diagram does not pretend it is."
        ]
      },
      {
        "id": "walk",
        "title": "Walk that matches the output",
        "paragraphs": [
          "A at 1 is nearer to hall 4 up than B at 10, so the first line is assign A hall 4 up. B is nearer to hall 9, so B is assigned and its travel direction becomes down because 9 is below 10. A then takes an inside call for 6, which is ahead of it. The later hall 8 down is given to B, because A is going up and B is already going down with 8 still ahead.",
          "The batches are A stop 4 up door-open with B stop 9 down door-open, then both doors close, then A stop 6 up door-open with B stop 8 down door-open, then both doors close. Idle lines are A on 6 and B on 8, doors closed. B's stop says down because B moved down, even though the first hall call for B was the word up."
        ]
      },
      {
        "id": "hard",
        "title": "The hard part",
        "paragraphs": [
          "Scheduling is the hard part, not the door. A moving car must not reverse for a call behind it while it still has stops ahead. canTake is that rule. Pending stops are a TreeSet so the next stop in the current direction is ceiling or floor, not a scan that forgets a floor.",
          "The door is small on purpose. OPEN only happens in step when a stop is reached. The next step from OPEN only closes. A caller cannot print door-open without arriving. That is the state rule, using an enum rather than a free string."
        ]
      },
      {
        "id": "concurrency",
        "title": "Concurrency",
        "paragraphs": [
          "The demo is one thread. hall, inside, stepAll and proveLock share one lock, so a new call cannot change the TreeSet while step is removing a stop. main calls proveLock and the last line is car-lock held true.",
          "A real building has a button thread and a motor thread. They must use this same lock, or one queue of commands drained by the motor. Do not let the button mutate the TreeSet directly. This file does not start those threads, and it does not print a race."
        ]
      },
      {
        "id": "extensions",
        "title": "Extensions an interviewer often adds",
        "paragraphs": [
          "A third car is another Car passed to the dispatcher. The nearest-eligible rule does not change. A look algorithm that continues past the turn is a different canTake, not a new print statement.",
          "Capacity and a door timer are the usual next questions. Capacity belongs on the car and rejects inside() when full. A timer would be an injected clock, the same way other pages inject time, not a Thread.sleep.",
          "The video is a longer elevator LLD. This page's printed lines are the two-car trace above, including the down move from 10 to 9."
        ]
      }
    ],
    "visual": "A starts on 1 and climbs through 4 to 6. B starts on 10 and drops to 9, then to 8, because the down call is still ahead of it.",
    "diagram": {
      "kind": "class",
      "title": "Dispatcher chooses a car. The car owns stops and the door.",
      "boxes": [
        {
          "name": "Dispatcher",
          "fields": [
            "cars",
            "lock"
          ],
          "methods": [
            "hall(floor, dir)",
            "inside(car, floor)",
            "stepAll()"
          ]
        },
        {
          "name": "Car",
          "fields": [
            "floor",
            "direction",
            "stops",
            "door"
          ],
          "methods": [
            "canTake(target, dir)",
            "addStop(floor)",
            "step()"
          ]
        },
        {
          "name": "Door",
          "fields": [
            "CLOSED",
            "OPEN"
          ],
          "methods": []
        }
      ],
      "relations": [
        "Dispatcher has Cars",
        "Car has a TreeSet of stops",
        "Car has a Door"
      ]
    },
    "sequence": {
      "kind": "sequence",
      "steps": [
        "Caller -> Dispatcher: hall(4, up)",
        "Dispatcher -> Car A: addStop(4)",
        "Dispatcher --> Caller: assign A hall 4 up",
        "Caller -> Dispatcher: hall(8, down)",
        "Dispatcher -> Car B: addStop(8)",
        "Dispatcher -> Car A: step()",
        "Car A --> Caller: stop 4 up door-open"
      ]
    },
    "mistakes": [
      "Storing only a string idle, up or down and calling that a schedule.",
      "Letting a car that is going up accept a down call behind it.",
      "Opening the door from the dispatcher instead of from arrival.",
      "Ignoring the hall direction once the car is moving."
    ],
    "failures": [
      "A button thread and a motor thread editing one TreeSet. The set throws or loses a stop.",
      "Reversing for every new call, so the first passenger never arrives.",
      "A door that stays open because close was a separate forgotten call."
    ],
    "tradeoffs": [
      {
        "choice": "Nearest eligible car",
        "use": "The prompt wants a simple fleet rule.",
        "avoid": "The building wants energy or wait-time fairness. Then you need a cost, not only distance.",
        "alternative": "A look or SCAN policy with an explicit cost."
      },
      {
        "choice": "Jump to the next stop",
        "use": "The trace stays readable and the pending set is still real.",
        "avoid": "The interviewer wants every floor printed. Then step moves one floor.",
        "alternative": "A loop from the current floor to the stop, still under the lock."
      },
      {
        "choice": "Door as an enum",
        "use": "There are two legal values and illegal pairs are easy.",
        "avoid": "Door behaviour grows into open-obstructed and closing-timer. Then use a state object.",
        "alternative": "A DoorState like the vending states."
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What does the dispatcher own that a car does not?",
        "short": "The choice of which car receives a hall call.",
        "senior": "Each car owns its stops and its door. The dispatcher compares distance only among cars that canTake the floor and the direction.",
        "followups": [
          {
            "q": "Can a car assign itself a hall call?",
            "a": "Not in this file. hall goes through the dispatcher."
          },
          {
            "q": "What does inside() do?",
            "a": "It adds a stop to a named car, under the same lock."
          }
        ],
        "red": "Do not put the fleet rule inside Car."
      },
      {
        "level": "basic",
        "q": "Why is the door not a string?",
        "short": "Because the only values are CLOSED and OPEN, and only step changes them.",
        "senior": "Arrival sets OPEN. The next step from OPEN sets CLOSED and does not move. A caller cannot request 'door-open' as a floor.",
        "followups": [
          {
            "q": "When does the door open?",
            "a": "In the same step that reaches a pending stop."
          },
          {
            "q": "What do the idle lines show?",
            "a": "A on 6 and B on 8, both doors closed."
          }
        ],
        "red": "Do not let the UI set the door text."
      },
      {
        "level": "mid",
        "q": "Why does B's first stop say down when the hall call said up?",
        "short": "Because B was on 10 and the stop is 9. The stop word is the direction B moved. The hall word is the passenger's request.",
        "senior": "An idle car may accept that request and travel the other way to the pickup floor. After B is moving down, a further down call at 8 is eligible. An up-moving A is not.",
        "followups": [
          {
            "q": "Does the car store the hall word?",
            "a": "No. It stores the stop floor and a travel direction."
          },
          {
            "q": "Is that a bug?",
            "a": "No. Say the difference out loud so you are not accused of dropping the direction."
          }
        ],
        "red": "Do not claim the printed down means the passenger asked to go down."
      },
      {
        "level": "mid",
        "q": "What makes the pending stops real?",
        "short": "A TreeSet on the car. step removes the next stop in the current direction. It does not forget the other one.",
        "senior": "A is given 4 and then 6. It stops at 4, closes the door, then stops at 6. B is given 9 and then 8 and visits both, higher floor first because it is travelling down.",
        "followups": [
          {
            "q": "Why a TreeSet?",
            "a": "ceiling and floor find the next stop in one direction without a hand-written scan."
          },
          {
            "q": "What if the same floor is requested twice?",
            "a": "The set keeps it once."
          }
        ],
        "red": "Do not use a single integer called nextFloor and drop the rest."
      },
      {
        "level": "senior",
        "q": "State the direction rule for a car that is already moving.",
        "short": "It accepts a call only when the call's direction matches its travel and the floor is still ahead. An idle car may accept either.",
        "senior": "That is canTake. The third hall call, 8 down, is rejected for A because A is going up, and accepted by B because B is going down and 8 is below 10.",
        "followups": [
          {
            "q": "What if no car can take it?",
            "a": "hall returns unassigned. This trace does not hit that line."
          },
          {
            "q": "Where would you add SCAN?",
            "a": "Replace the eligibility and the choice of next stop. Do not add a print."
          }
        ],
        "red": "Do not say 'it goes up and down' and stop there."
      },
      {
        "level": "senior",
        "q": "Which lock covers a new call and a move?",
        "short": "The dispatcher lock. hall, inside and stepAll take it. A button cannot edit the TreeSet during step.",
        "senior": "The demo is one thread. proveLock prints car-lock held true on that monitor. Two real threads would use the same lock or a command queue.",
        "followups": [
          {
            "q": "Why is a lock per car not enough?",
            "a": "The dispatcher reads every car's floor to choose. That read has to be stable."
          },
          {
            "q": "What does the JDK offer instead of synchronized?",
            "a": "A ReentrantLock. The happens-before rule is still JLS 17."
          }
        ],
        "red": "Do not start two threads and hope the set survives."
      },
      {
        "level": "senior",
        "q": "What did you leave out, on purpose?",
        "short": "Weight, a full car, and a door timer. Also every intermediate floor.",
        "senior": "The move jumps to the next stop so the trace shows the schedule. If the interviewer wants each floor, step changes and the stops do not.",
        "followups": [
          {
            "q": "Is there a third car?",
            "a": "Not in the run. The constructor already takes a list."
          },
          {
            "q": "Is this the HLD of a lift system?",
            "a": "No. There is no building network and no group controller beyond this dispatcher."
          }
        ],
        "red": "Do not describe a dispatch service you did not code."
      },
      {
        "level": "scenario",
        "q": "A hall call arrives while A is between 4 and 6, going up, and the call is for floor 3 down. Who takes it?",
        "short": "Not A. A is moving up and 3 is behind it. An idle car, or a car already going down with 3 ahead, can take it.",
        "senior": "In the printed run the similar choice is floor 8 down, which went to B. The same method decides this one.",
        "followups": [
          {
            "q": "What if every car refuses?",
            "a": "Return unassigned and let the next step try again, or keep the call on the dispatcher. This file returns unassigned."
          },
          {
            "q": "Do you reverse A?",
            "a": "Not while 6 is still pending."
          }
        ],
        "red": "Do not reverse the car because the new call is closer."
      },
      {
        "level": "scenario",
        "q": "The interviewer asks for a stuck door. Where does it go?",
        "short": "On the door transition, not in the dispatcher. step from OPEN currently always closes.",
        "senior": "A stuck door would refuse the close and would not take the next stop. The car stays on that floor with the door open. You would inject that failure the way the vending machine injects a sold-out slot.",
        "followups": [
          {
            "q": "Does the other car stop?",
            "a": "No. stepAll still steps the other car."
          },
          {
            "q": "Is the door a State pattern object yet?",
            "a": "It is an enum. Promote it if the transitions grow."
          }
        ],
        "red": "Do not add a boolean stuck beside a string door."
      },
      {
        "level": "scenario",
        "q": "Two hall buttons are pressed in the same instant. What is the invariant?",
        "short": "Each call is assigned or refused under the lock, one at a time, seeing the stops the previous call just added.",
        "senior": "The printed assigns happen in order: 4, then 9, then the inside call, then 8. A concurrent press would block on the same lock instead of both choosing A.",
        "followups": [
          {
            "q": "Can both calls choose the same car?",
            "a": "Yes, if it is eligible for both. A received 4 and 6."
          },
          {
            "q": "What must not happen?",
            "a": "A lost update in the TreeSet."
          }
        ],
        "red": "Do not answer with 'the CPU is fast'."
      }
    ],
    "revision": [
      "Two cars. Dispatcher picks the nearest car that canTake the call.",
      "Moving up accepts only an up call still ahead. Idle accepts either.",
      "Stops live in a TreeSet. The car visits each one.",
      "The door opens only on arrival and closes on the next step.",
      "B moved down from 10 to 9. The stop line says down.",
      "One lock covers assign and step. The demo is one thread.",
      "A third car is another Car, not a new design."
    ],
    "prompt": "Teach me the elevator design in LldElevator.java. Explain canTake, the TreeSet of stops, why B's stop says down, and the door enum. Use the printed trace. Quiz me one question at a time. Do not call an API.",
    "docs": [
      {
        "title": "java.util.TreeSet",
        "url": "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/TreeSet.html"
      },
      {
        "title": "Java Language Specification 21, chapter 17 (Threads and Locks)",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html"
      },
      {
        "title": "java.util.concurrent.locks.ReentrantLock",
        "url": "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/ReentrantLock.html"
      }
    ],
    "videos": [
      {
        "kind": "video",
        "source": "YouTube",
        "channel": "CodeNCode",
        "title": "L13: Elevator System | Low Level Design",
        "url": "https://www.youtube.com/watch?v=-ajr7rBfhgQ",
        "minutes": 39,
        "focus": "An elevator LLD walk-through. This page has two cars, a dispatcher, pending stops, and a door that opens on arrival. The video may add more building detail than the printed trace."
      }
    ],
    "code": {
      "file": "notes/java-examples/LldElevator.java",
      "run": "java notes/java-examples/LldElevator.java",
      "text": "/**\n * Two cars, a nearest-car dispatcher, real pending stops, and a door that opens only on arrival.\n * Direction is up or down while stops remain ahead. The door is CLOSED or OPEN, not a free string.\n * dispatch and step share one lock. main is one thread and also calls proveLock.\n * Run: java notes/java-examples/LldElevator.java\n * java.util.TreeSet: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/TreeSet.html\n */\nimport java.util.ArrayList;\nimport java.util.List;\nimport java.util.TreeSet;\n\npublic class LldElevator {\n    public static void main(String[] args) {\n        Car a = new Car(\"A\", 1);\n        Car b = new Car(\"B\", 10);\n        Dispatcher dispatcher = new Dispatcher(a, b);\n        System.out.println(dispatcher.hall(4, \"up\"));\n        System.out.println(dispatcher.hall(9, \"up\"));\n        System.out.println(dispatcher.inside(a, 6));\n        System.out.println(dispatcher.hall(8, \"down\"));\n        String line;\n        while ((line = dispatcher.stepAll()) != null) System.out.println(line);\n        System.out.println(\"idle A \" + a.floor() + \" door \" + a.door());\n        System.out.println(\"idle B \" + b.floor() + \" door \" + b.door());\n        System.out.println(dispatcher.proveLock());\n    }\n}\n\nenum Door { CLOSED, OPEN }\n\nfinal class Car {\n    private final String name;\n    private int floor;\n    private int direction;\n    private Door door = Door.CLOSED;\n    private final TreeSet<Integer> stops = new TreeSet<>();\n\n    Car(String name, int floor) { this.name = name; this.floor = floor; }\n    String name() { return name; }\n    int floor() { return floor; }\n    String door() { return door == Door.OPEN ? \"open\" : \"closed\"; }\n    boolean idle() { return direction == 0 && stops.isEmpty() && door == Door.CLOSED; }\n\n    boolean canTake(int target, String dir) {\n        if (idle()) return true;\n        if (\"up\".equals(dir) && direction > 0 && target >= floor) return true;\n        if (\"down\".equals(dir) && direction < 0 && target <= floor) return true;\n        return false;\n    }\n\n    void addStop(int target) {\n        if (target == floor && door == Door.CLOSED && stops.isEmpty()) return;\n        stops.add(target);\n        if (direction == 0 && target != floor) direction = target > floor ? 1 : -1;\n    }\n\n    String step() {\n        if (door == Door.OPEN) {\n            door = Door.CLOSED;\n            return name + \" door-close\";\n        }\n        if (stops.isEmpty()) { direction = 0; return null; }\n        Integer next = direction >= 0 ? stops.ceiling(floor + 1) : stops.floor(floor - 1);\n        if (next == null) {\n            direction = direction >= 0 ? -1 : 1;\n            next = direction >= 0 ? stops.ceiling(floor + 1) : stops.floor(floor - 1);\n        }\n        if (next == null) { direction = 0; return null; }\n        String way = next > floor ? \"up\" : \"down\";\n        direction = next > floor ? 1 : -1;\n        floor = next;\n        stops.remove(next);\n        door = Door.OPEN;\n        if (stops.isEmpty()) direction = 0;\n        return name + \" stop \" + floor + \" \" + way + \" door-open\";\n    }\n}\n\nfinal class Dispatcher {\n    private final List<Car> cars = new ArrayList<>();\n    private final Object lock = new Object();\n\n    Dispatcher(Car... cars) { for (Car car : cars) this.cars.add(car); }\n\n    String hall(int floor, String dir) {\n        synchronized (lock) {\n            Car best = null;\n            int bestDist = Integer.MAX_VALUE;\n            for (Car car : cars) {\n                if (!car.canTake(floor, dir)) continue;\n                int dist = Math.abs(car.floor() - floor);\n                if (dist < bestDist) { bestDist = dist; best = car; }\n            }\n            if (best == null) return \"unassigned \" + floor + \" \" + dir;\n            best.addStop(floor);\n            return \"assign \" + best.name() + \" hall \" + floor + \" \" + dir;\n        }\n    }\n\n    String inside(Car car, int floor) {\n        synchronized (lock) {\n            car.addStop(floor);\n            return car.name() + \" inside \" + floor;\n        }\n    }\n\n    String stepAll() {\n        synchronized (lock) {\n            StringBuilder out = new StringBuilder();\n            for (Car car : cars) {\n                String line = car.step();\n                if (line == null) continue;\n                if (out.length() > 0) out.append('\\n');\n                out.append(line);\n            }\n            return out.length() == 0 ? null : out.toString();\n        }\n    }\n\n    String proveLock() {\n        synchronized (lock) {\n            return \"car-lock held \" + Thread.holdsLock(lock);\n        }\n    }\n}",
      "expected": "assign A hall 4 up\nassign B hall 9 up\nA inside 6\nassign B hall 8 down\nA stop 4 up door-open\nB stop 9 down door-open\nA door-close\nB door-close\nA stop 6 up door-open\nB stop 8 down door-open\nA door-close\nB door-close\nidle A 6 door closed\nidle B 8 door closed\ncar-lock held true"
    }
  },
  "lld-vending": {
    "why": "A vending round is a state machine with money. A senior answer separates idle from has-credit, dispenses only after the price is covered, returns change, and refunds a sold-out selection instead of swallowing the coins.",
    "sections": [
      {
        "id": "clarify",
        "title": "Clarify",
        "paragraphs": [
          "Ask what the coins are, whether change is returned, and what happens when the slot is empty. This file has one slot, A1, price 10, stock 1. Coins are an int the caller inserts. There is no note acceptor and no card. The machine does not read a clock.",
          "Illegal actions are rejected by the current state object. Idle refuses select with 'need money'. Has-credit can insert more, select, or return the coins. After a dispense or a sold-out refund the machine becomes idle again. Unknown codes are rejected only once the machine has credit, because idle never looks at the code."
        ]
      },
      {
        "id": "entities",
        "title": "Entities and responsibilities",
        "paragraphs": [
          "Machine owns the slot, the credit, and the current VendState. It does not decide whether select is legal. The state object does. Idle and HasCredit are the two types. There is no third type for sold-out: sold-out is a fact about the slot, and HasCredit.select refunds.",
          "Stock and price live on the machine. A UI that stored them could skip the check. takeOne happens only after the price has been covered and the credit, including change, has been taken off the machine."
        ]
      },
      {
        "id": "classes",
        "title": "Class design",
        "paragraphs": [
          "Machine has a VendState. Idle and HasCredit implement VendState. The machine exposes addCredit, takeCredit, known, stock, price and takeOne so a state can do its job without becoming a subclass of Machine.",
          "insert, select and returnCoins are synchronized on one lock and then delegate. The state transition is become(), called by the state, still inside that lock.",
          "Idle and HasCredit are not subclasses of Machine. They call back into it, which keeps the credit in one place."
        ]
      },
      {
        "id": "walk",
        "title": "Walk that matches the output",
        "paragraphs": [
          "insert 10 from idle prints credit 10 and moves to has-credit. select A1 covers the price exactly, prints dispense A1 change 0, and the stock is now 0. insert 5 prints credit 5. select A1 finds stock 0, refunds 5, and returns to idle. select B1 is now idle, so it prints need money and does not say unknown. returnCoins on idle prints credit 0. The last line is vend-lock held true.",
          "The change on the successful sale is 0 because the credit was exactly the price. A larger insert would print the leftover as change and still clear the credit."
        ]
      },
      {
        "id": "hard",
        "title": "The hard part",
        "paragraphs": [
          "The hard part is the order of the money and the stock. You take the credit, including the future change, before you decrement stock, and you do both before you return to idle. A crash between those lines is the production bug. This single-threaded method keeps them in one state method, on one lock.",
          "Sold-out must not keep the coins. HasCredit.select sees stock 0, takes the credit, becomes idle, and returns sold-out refund. Idle.select does not refund, because idle holds no credit.",
          "Exact change is not required. The file returns change. It does not stock coins in denominations. Say that if the interviewer asks which coins come out."
        ]
      },
      {
        "id": "concurrency",
        "title": "Concurrency",
        "paragraphs": [
          "The demo is one thread. insert, select, returnCoins and proveLock share the machine lock, so two buttons cannot both pass the stock check. main prints vend-lock held true.",
          "A second thread is the other physical button. It must take this lock. Do not print two interleavings and pick one as the expected output. The expected output is the trace above.",
          "A second physical button is the other thread. It must take this same lock. The printed trace is not a chosen interleaving."
        ]
      },
      {
        "id": "extensions",
        "title": "Extensions an interviewer often adds",
        "paragraphs": [
          "A second slot is a map of code to price and stock. known, stock and price already take a code. The demo stocks only A1. A coin inventory for change is a new object the HasCredit state asks before dispensing.",
          "A cancelled sale is returnCoins, already coded. A card payment is another state, or a strategy beside the coins, and it should not share the coin credit field.",
          "The video walks a longer machine. This page's states are the ones in the output: credit, dispense, sold-out refund, then need money."
        ]
      }
    ],
    "visual": "Idle takes 10 and becomes has-credit. The only item is dispensed with no change. The next 5 is refunded because the slot is empty, and a later select is refused because the machine is idle again.",
    "diagram": {
      "kind": "class",
      "title": "The machine holds a state. The state rejects the illegal action.",
      "boxes": [
        {
          "name": "Machine",
          "fields": [
            "state",
            "code",
            "price",
            "stock",
            "credit",
            "lock"
          ],
          "methods": [
            "insert(coins)",
            "select(code)",
            "returnCoins()"
          ]
        },
        {
          "name": "«interface» VendState",
          "fields": [],
          "methods": [
            "insert",
            "select",
            "returnCoins"
          ]
        },
        {
          "name": "Idle",
          "fields": [],
          "methods": [
            "select -> need money"
          ]
        },
        {
          "name": "HasCredit",
          "fields": [],
          "methods": [
            "select -> dispense or refund"
          ]
        }
      ],
      "relations": [
        "Machine has a VendState",
        "Idle implements VendState",
        "HasCredit implements VendState"
      ]
    },
    "sequence": {
      "kind": "sequence",
      "steps": [
        "Caller -> Machine: insert(10)",
        "Idle -> Machine: become(HasCredit)",
        "Machine --> Caller: credit 10",
        "Caller -> Machine: select(A1)",
        "HasCredit -> Machine: takeOne(A1)",
        "Machine --> Caller: dispense A1 change 0",
        "Caller -> Machine: select(A1)",
        "Machine --> Caller: sold-out refund 5"
      ]
    },
    "mistakes": [
      "A string state with the ifs in the caller.",
      "Decrementing stock before you know the credit covers the price.",
      "Keeping the coins when the slot is empty.",
      "Returning unknown for a code while idle, which hides the fact that the machine took no money."
    ],
    "failures": [
      "Two select calls that both see stock 1 and both dispense. The lock is what prevents it.",
      "Change computed but credit not cleared, so the next person spends the previous person's money.",
      "A sold-out path that returns to has-credit with the coins still in."
    ],
    "tradeoffs": [
      {
        "choice": "State objects",
        "use": "Legal actions differ, and you expect another state.",
        "avoid": "Two booleans would do and you will not add a state.",
        "alternative": "A single method, if you say the lifecycle out loud."
      },
      {
        "choice": "Sold-out as data, not a state",
        "use": "The machine can still hold credit while one slot is empty, and other slots could exist.",
        "avoid": "The whole machine is one slot and empty means a different keypad. Then a SoldOut state is clearer.",
        "alternative": "A SoldOut state that only refunds."
      },
      {
        "choice": "Int coins",
        "use": "The trace is exact.",
        "avoid": "You need denominations. Then you need a coin inventory.",
        "alternative": "A small purse of coin counts."
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "Who rejects select when nobody has inserted money?",
        "short": "Idle.select. The machine delegates. The caller does not if on a string.",
        "senior": "The print is need money. Idle does not look at the code, so B1 after a refund also prints need money.",
        "followups": [
          {
            "q": "What does HasCredit do with a bad code?",
            "a": "It returns unknown, because it does look."
          },
          {
            "q": "Where is the credit stored?",
            "a": "On the machine. The state does not keep a second copy."
          }
        ],
        "red": "Do not put the lifecycle in the main method."
      },
      {
        "level": "basic",
        "q": "When is change returned?",
        "short": "On a successful select, after the price is covered. The credit is cleared.",
        "senior": "The first sale had credit 10 and price 10, so change is 0. returnCoins is the other way to get money back, and it also returns to idle.",
        "followups": [
          {
            "q": "What if credit is 15 and price is 10?",
            "a": "dispense prints change 5. This run does not show that line."
          },
          {
            "q": "Does insert of 0 add credit?",
            "a": "Idle and HasCredit both return reject coins."
          }
        ],
        "red": "Do not leave the leftover credit for the next person."
      },
      {
        "level": "mid",
        "q": "Why is sold-out not its own state in this file?",
        "short": "Because empty is a property of the slot. The machine may still be holding coins, which is has-credit, until it refunds.",
        "senior": "select on an empty A1 prints sold-out refund and then becomes idle. A later select is idle's answer.",
        "followups": [
          {
            "q": "Could you add a SoldOut state?",
            "a": "Yes, if the whole machine should ignore the keypad until it is restocked."
          },
          {
            "q": "Does the refund happen inside the lock?",
            "a": "Yes. select is synchronized, and the state runs inside it."
          }
        ],
        "red": "Do not refund in the UI after the machine has already gone idle."
      },
      {
        "level": "mid",
        "q": "What is the order inside a successful select?",
        "short": "Check the code, check the stock, check the credit, take the credit, take one item, become idle, then return the line.",
        "senior": "takeCredit clears the coins before takeOne. The change is credit minus price, computed from the value takeCredit returned.",
        "followups": [
          {
            "q": "Why take the credit before the item?",
            "a": "So a second select cannot spend the same coins. The lock already helps. The clear makes the state true."
          },
          {
            "q": "What is stock after the first sale?",
            "a": "0. The next paid select refunds."
          }
        ],
        "red": "Do not dispense and then discover the money was short."
      },
      {
        "level": "senior",
        "q": "Where would a second slot go without breaking the states?",
        "short": "In a map from code to price and stock. known, stock and price already take the code. Idle and HasCredit stay.",
        "senior": "The demo stocks one code so the trace stays short. A second code would not need a new state unless its rules differ.",
        "followups": [
          {
            "q": "What stays on the machine?",
            "a": "Credit and the current state. Slots do not own the coins."
          },
          {
            "q": "What if one slot is empty and another is not?",
            "a": "HasCredit.select refunds only when the chosen slot is empty. Another code can still dispense."
          }
        ],
        "red": "Do not make a subclass per product."
      },
      {
        "level": "senior",
        "q": "What does the lock cover?",
        "short": "insert, select and returnCoins. The check of stock and the decrement cannot split.",
        "senior": "The demo is one thread. proveLock prints vend-lock held true. Two buttons in production use this lock. The expected output is not one of several races.",
        "followups": [
          {
            "q": "Why is synchronized enough?",
            "a": "There is one machine monitor. JLS 17 gives you the happens-before."
          },
          {
            "q": "What if the coin device is slow?",
            "a": "Do not hold the lock across a network call. Take the coins, then enter the lock with the amount."
          }
        ],
        "red": "Do not say the state object is thread-safe by itself."
      },
      {
        "level": "senior",
        "q": "How is this the State pattern and not a pile of ifs?",
        "short": "Each state class implements the three actions and rejects the ones it cannot do. The machine only delegates.",
        "senior": "Idle's select does not contain the price check. HasCredit's select does not contain 'if we were idle'. Adding a state means a new class, not a new branch in every method.",
        "followups": [
          {
            "q": "What does the JDK do?",
            "a": "Java does not ship a vending state. The pattern is the GoF one. Sealed classes are how you would close the set of states."
          },
          {
            "q": "Is the door on the elevator the same?",
            "a": "It is a smaller enum. This one is the object form."
          }
        ],
        "red": "Do not keep a string and also claim you used State."
      },
      {
        "level": "scenario",
        "q": "The item drops and the code throws before change is returned. What do you want to be true?",
        "short": "The credit is already cleared and the stock is already reduced, or neither is. You do not want stock reduced and credit still spendable.",
        "senior": "This method does both before it returns the string. It is still one thread and one lock. A crash in between is a process death, which this demo does not simulate.",
        "followups": [
          {
            "q": "What would you add for a real device?",
            "a": "A journal line: took money, then dropped item. Recovery reads the journal."
          },
          {
            "q": "Does the page print that journal?",
            "a": "No."
          }
        ],
        "red": "Do not catch the exception and leave the coins in place after the item moved."
      },
      {
        "level": "scenario",
        "q": "The interviewer wants exact change only. What do you delete?",
        "short": "The change calculation. select then requires credit == price, and a larger credit stays or is rejected by a rule you state.",
        "senior": "Today a larger credit would dispense and return change. You say you are replacing that rule. You do not silently keep the change in the machine.",
        "followups": [
          {
            "q": "Where is the rule?",
            "a": "In HasCredit.select."
          },
          {
            "q": "What does returnCoins still do?",
            "a": "Give back whatever credit remains, unless you also remove cancellation."
          }
        ],
        "red": "Do not keep change logic and tell the interviewer you require exact change."
      },
      {
        "level": "scenario",
        "q": "Restock happens while a customer holds credit. What is safe?",
        "short": "restock takes the same lock and only changes stock. It does not clear credit and it does not switch the state to idle.",
        "senior": "This file has no restock method. The safe place is beside stock(), under the lock. The customer's select then sees the new stock.",
        "followups": [
          {
            "q": "Can restock run inside HasCredit?",
            "a": "Yes. Stock is not the state."
          },
          {
            "q": "What must it not do?",
            "a": "Become idle and drop the coins."
          }
        ],
        "red": "Do not restock by constructing a new Machine and losing the credit."
      }
    ],
    "revision": [
      "Idle rejects select with need money. HasCredit does the sale.",
      "A1 costs 10. The first sale returns change 0 and stock becomes 0.",
      "The next select refunds the new credit because the slot is empty.",
      "Credit is cleared before the item is taken.",
      "One lock covers insert, select and returnCoins.",
      "Sold-out is stock, not a third state, in this file.",
      "A second slot is a map, not a new state."
    ],
    "prompt": "Teach me the vending machine in LldVending.java. Explain Idle and HasCredit, the refund on sold-out, and the lock. Use the printed lines. Quiz me one question at a time. Do not call an API.",
    "docs": [
      {
        "title": "Refactoring Guru, State",
        "url": "https://refactoring.guru/design-patterns/state"
      },
      {
        "title": "Sealed classes and interfaces, Java 21",
        "url": "https://docs.oracle.com/en/java/javase/21/language/sealed-classes-and-interfaces.html"
      },
      {
        "title": "Java Language Specification 21, chapter 17 (Threads and Locks)",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html"
      }
    ],
    "videos": [
      {
        "kind": "video",
        "source": "YouTube",
        "channel": "CodeNCode",
        "title": "L05: Vending Machine | Low Level Design",
        "url": "https://www.youtube.com/watch?v=SxWF_RKQxEc",
        "minutes": 53,
        "focus": "A longer vending-machine LLD. This page codes idle and has-credit, dispense, change, and a sold-out refund. Compare the video's extra states with these two classes."
      }
    ],
    "code": {
      "file": "notes/java-examples/LldVending.java",
      "run": "java notes/java-examples/LldVending.java",
      "text": "/**\n * Vending machine with state objects: idle, has-credit, and a sold-out select that refunds.\n * insert, select and returnCoins are synchronized. main is one thread and calls proveLock.\n * Run: java notes/java-examples/LldVending.java\n * Sealed classes: https://docs.oracle.com/en/java/javase/21/language/sealed-classes-and-interfaces.html\n */\npublic class LldVending {\n    public static void main(String[] args) {\n        Machine machine = new Machine();\n        machine.stock(\"A1\", 10, 1);\n        System.out.println(machine.insert(10));\n        System.out.println(machine.select(\"A1\"));\n        System.out.println(machine.insert(5));\n        System.out.println(machine.select(\"A1\"));\n        System.out.println(machine.select(\"B1\"));\n        System.out.println(machine.returnCoins());\n        System.out.println(machine.proveLock());\n    }\n}\n\ninterface VendState {\n    String name();\n    String insert(Machine machine, int coins);\n    String select(Machine machine, String code);\n    String returnCoins(Machine machine);\n}\n\nfinal class Idle implements VendState {\n    public String name() { return \"idle\"; }\n    public String insert(Machine machine, int coins) {\n        if (coins <= 0) return \"reject coins\";\n        machine.addCredit(coins);\n        machine.become(Machine.HAS_CREDIT);\n        return \"credit \" + machine.credit();\n    }\n    public String select(Machine machine, String code) { return \"need money\"; }\n    public String returnCoins(Machine machine) { return \"credit 0\"; }\n}\n\nfinal class HasCredit implements VendState {\n    public String name() { return \"has-credit\"; }\n    public String insert(Machine machine, int coins) {\n        if (coins <= 0) return \"reject coins\";\n        machine.addCredit(coins);\n        return \"credit \" + machine.credit();\n    }\n    public String select(Machine machine, String code) {\n        if (!machine.known(code)) return \"unknown \" + code;\n        if (machine.stock(code) <= 0) {\n            int back = machine.takeCredit();\n            machine.become(Machine.IDLE);\n            return \"sold-out refund \" + back;\n        }\n        if (machine.credit() < machine.price(code)) return \"need \" + (machine.price(code) - machine.credit());\n        int change = machine.takeCredit() - machine.price(code);\n        machine.takeOne(code);\n        machine.become(Machine.IDLE);\n        return \"dispense \" + code + \" change \" + change;\n    }\n    public String returnCoins(Machine machine) {\n        int back = machine.takeCredit();\n        machine.become(Machine.IDLE);\n        return \"refund \" + back;\n    }\n}\n\nfinal class Machine {\n    static final VendState IDLE = new Idle();\n    static final VendState HAS_CREDIT = new HasCredit();\n    private final Object lock = new Object();\n    private VendState state = IDLE;\n    private String code;\n    private int price;\n    private int stock;\n    private int credit;\n\n    void stock(String code, int price, int stock) {\n        this.code = code;\n        this.price = price;\n        this.stock = stock;\n    }\n\n    String insert(int coins) { synchronized (lock) { return state.insert(this, coins); } }\n    String select(String code) { synchronized (lock) { return state.select(this, code); } }\n    String returnCoins() { synchronized (lock) { return state.returnCoins(this); } }\n\n    void become(VendState next) { state = next; }\n    void addCredit(int coins) { credit += coins; }\n    int credit() { return credit; }\n    int takeCredit() { int n = credit; credit = 0; return n; }\n    boolean known(String want) { return want.equals(code); }\n    int stock(String want) { return known(want) ? stock : 0; }\n    int price(String want) { return price; }\n    void takeOne(String want) { stock--; }\n\n    String proveLock() {\n        synchronized (lock) { return \"vend-lock held \" + Thread.holdsLock(lock); }\n    }\n}",
      "expected": "credit 10\ndispense A1 change 0\ncredit 5\nsold-out refund 5\nneed money\ncredit 0\nvend-lock held true"
    }
  },
  "lld-lru": {
    "why": "LRU is the interview that checks whether get and put are really O(1). A senior answer is a HashMap plus a doubly linked list, with the eviction of the least recently used node, and a sentence on LinkedHashMap.removeEldestEntry as the JDK form. Day 29's file is the same idea and is not edited here.",
    "sections": [
      {
        "id": "clarify",
        "title": "Clarify",
        "paragraphs": [
          "Ask the capacity, what a get does to the order, and whether put of an existing key counts as use. This file has capacity 2. get moves the node to the front. put of an existing key updates the value and moves it to the front. put of a new key evicts the tail's predecessor when the map is full.",
          "The clock is not involved. There is no TTL. Capacity below 1 throws. The page program is notes/java-examples/LldLruPage.java. Day 29's notes/java-examples/LruCache.java is a separate lesson and this change does not touch it."
        ]
      },
      {
        "id": "entities",
        "title": "Entities and responsibilities",
        "paragraphs": [
          "The map owns key to node, so lookup is O(1). The list owns the order. head is the most recently used side. tail is a sentinel, and the node before tail is the victim.",
          "Node owns key, value, and the two links. unlink and insertAfterHead are the only link edits. A caller cannot move a node by editing next from the outside.",
          "head and tail are sentinels. They are not keys, and they are not evicted. The victim is the node before tail."
        ]
      },
      {
        "id": "classes",
        "title": "Class design",
        "paragraphs": [
          "Lru has a HashMap and two sentinel nodes. Node is the element. There is no LinkedHashMap in the running code, so the links stay visible. The JDK class is the comparison you say, not a type this main constructs.",
          "get, put, order and proveLock are synchronized on one lock. The demo is one thread.",
          "Day 29's LruCache.java is the lesson file and is not a parent of this class. The page program stands on its own."
        ]
      },
      {
        "id": "walk",
        "title": "Walk that matches the output",
        "paragraphs": [
          "put 1 and put 2 fill the cache. get 1 prints a and makes 1 the newest. put 3 evicts 2, the least recently used. get 2 prints miss. get 3 prints c. put 1 updates the value to A and moves 1 to the front, so order prints 1,3. A capacity of 0 throws and the catch prints capacity 0 rejected. cache-lock held true is the lock proof.",
          "order walks from head toward tail, newest first. After the update, 1 is newer than 3."
        ]
      },
      {
        "id": "hard",
        "title": "The hard part",
        "paragraphs": [
          "O(1) is the hard part. A LinkedList plus a scan to find the key is O(n). The map finds the node, and the links move it without a scan. Both sentinels exist so the empty list and the single-node list do not need null checks on the neighbours.",
          "Eviction removes the map entry and unlinks the node. Forgetting either leaves a ghost key or a node the order walk still prints.",
          "LinkedHashMap constructed with accessOrder true, and removeEldestEntry when size exceeds capacity, is the library version of this. Say it. Then say this file shows the links because that is what the interviewer asked to see. Day 29's program is that same hand-written shape for the lesson, and it is not modified."
        ]
      },
      {
        "id": "concurrency",
        "title": "Concurrency",
        "paragraphs": [
          "The demo is one thread. get and put take the cache lock so a move of the links cannot interleave with an unlink. proveLock prints cache-lock held true.",
          "Two threads on an unsynchronized doubly linked list corrupt prev and next. A ConcurrentHashMap alone does not protect the list. One lock around the map update and the link update is the small safe version. A segmented design is a later optimisation you do not pretend to have."
        ]
      },
      {
        "id": "extensions",
        "title": "Extensions an interviewer often adds",
        "paragraphs": [
          "TTL is a timestamp on the node and a check on get. It is not in this file. A second level, or a disk, is a different component behind the same get and put.",
          "Generics instead of Integer and String are a cleanup. They do not change the order rule. removeEldestEntry is the extension you mention as the JDK, not a second implementation you half-write.",
          "The video is an LRU walk-through. The printed miss and the order 1,3 are this file, not a change to the Day 29 source."
        ]
      }
    ],
    "visual": "Keys sit in a line, newest next to the head. Reading 1 pulls it to the front. Inserting 3 drops the node that was sitting against the tail.",
    "diagram": {
      "kind": "class",
      "title": "The map finds the node. The links remember who is oldest.",
      "boxes": [
        {
          "name": "Lru",
          "fields": [
            "capacity",
            "index",
            "head",
            "tail",
            "lock"
          ],
          "methods": [
            "get(key)",
            "put(key, value)",
            "order()"
          ]
        },
        {
          "name": "Node",
          "fields": [
            "key",
            "value",
            "prev",
            "next"
          ],
          "methods": []
        }
      ],
      "relations": [
        "Lru has a HashMap of Nodes",
        "Nodes form a doubly linked list between head and tail"
      ]
    },
    "sequence": {
      "kind": "sequence",
      "steps": [
        "Caller -> Lru: get(1)",
        "Lru -> Node 1: moveToFront",
        "Lru --> Caller: a",
        "Caller -> Lru: put(3, c)",
        "Lru -> Node 2: unlink and drop from the map",
        "Lru --> Caller: get2 miss"
      ]
    },
    "mistakes": [
      "Using only a list and scanning it on every get.",
      "Updating the map and forgetting to unlink the victim.",
      "Calling LinkedHashMap the implementation when the file shows the nodes.",
      "Editing Day 29's LruCache.java from this page."
    ],
    "failures": [
      "A race that breaks the sentinel links, so order walks forever or skips a live key.",
      "A capacity of 0 that is accepted and then divides or evicts nothing.",
      "get that returns the value but leaves the node at the tail, so the next put evicts the key you just read."
    ],
    "tradeoffs": [
      {
        "choice": "HashMap plus a linked list",
        "use": "The interviewer asked to see O(1) eviction.",
        "avoid": "You are allowed to use the JDK. Then say removeEldestEntry and use it.",
        "alternative": "LinkedHashMap in access order."
      },
      {
        "choice": "One lock",
        "use": "The map and the list must move together.",
        "avoid": "The cache is huge and the lock shows up in a profile. Then you design a shard, carefully.",
        "alternative": "A lock per segment, with the node and the key in the same segment."
      },
      {
        "choice": "Sentinels",
        "use": "Insert and unlink do not special-case the empty list.",
        "avoid": "You want the smallest possible object. Then you null-check.",
        "alternative": "A single pointer to the oldest, with more branches."
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What is O(1) here, and what is not?",
        "short": "get and put, including eviction. order() is O(n) and is only for the trace.",
        "senior": "The map finds the node. The links move it. A scan of the list to find the key would be O(n) and would fail the round.",
        "followups": [
          {
            "q": "Which side is newest?",
            "a": "The node after head."
          },
          {
            "q": "Which node is evicted?",
            "a": "The node before tail."
          }
        ],
        "red": "Do not say the whole class is O(1) including the printed order."
      },
      {
        "level": "basic",
        "q": "What does get of a missing key do?",
        "short": "It returns miss and does not insert.",
        "senior": "get 2 after 2 was evicted prints miss. A miss does not change the list.",
        "followups": [
          {
            "q": "What does get of 1 do before the eviction?",
            "a": "It prints a and moves 1 to the front, which is why 2 is the victim."
          },
          {
            "q": "Does get refresh a TTL?",
            "a": "There is no TTL in this file."
          }
        ],
        "red": "Do not insert on miss unless the prompt said so."
      },
      {
        "level": "mid",
        "q": "Why is Day 29's file left alone?",
        "short": "Because that lesson has its own expected output and its own progress. This page has LldLruPage.java for the same idea.",
        "senior": "Both are a map and a doubly linked list with sentinels. Changing LruCache.java would change a day the student may already have run.",
        "followups": [
          {
            "q": "What do you say in the interview?",
            "a": "I would ship LinkedHashMap unless you want the links on the board."
          },
          {
            "q": "Where is removeEldestEntry?",
            "a": "On LinkedHashMap. Not called by this main."
          }
        ],
        "red": "Do not claim you edited the day lesson."
      },
      {
        "level": "mid",
        "q": "Why did put 3 evict 2 and not 1?",
        "short": "Because get 1 ran first and moved 1 to the front. 2 was then the least recently used.",
        "senior": "put of an existing key would also move that key. The later put 1 updates the value to A and the order becomes 1,3.",
        "followups": [
          {
            "q": "What if put 3 happened before get 1?",
            "a": "1 would be the victim. The trace would differ."
          },
          {
            "q": "What does capacity 0 do?",
            "a": "The constructor throws. The catch prints capacity 0 rejected."
          }
        ],
        "red": "Do not evict the key you just read."
      },
      {
        "level": "senior",
        "q": "Why do the sentinels exist?",
        "short": "So every real node has a prev and a next, including when the list is empty or holds one key.",
        "senior": "insertAfterHead and unlink do not check for null neighbours. head and tail are not in the map and are not evicted.",
        "followups": [
          {
            "q": "Can head be evicted?",
            "a": "No. Eviction takes tail.prev, and the constructor plus the size check keep that a real node when the cache is full."
          },
          {
            "q": "What if you forget to unlink?",
            "a": "The map drops the key and the order walk still shows it."
          }
        ],
        "red": "Do not draw one pointer and call it a doubly linked list."
      },
      {
        "level": "senior",
        "q": "What is the JDK equivalent, precisely?",
        "short": "LinkedHashMap with accessOrder true, and removeEldestEntry returning true when size is above capacity.",
        "senior": "That map keeps the order for you. This file does not construct it, because the point of the page is the visible list. Mention the JDK, then show the nodes.",
        "followups": [
          {
            "q": "Does a normal HashMap remember order?",
            "a": "No. That is why the list exists."
          },
          {
            "q": "Is ConcurrentHashMap an LRU?",
            "a": "No. It is a concurrent map, not an eviction policy."
          }
        ],
        "red": "Do not say HashMap alone evicts the oldest."
      },
      {
        "level": "senior",
        "q": "What does the lock have to cover?",
        "short": "The map write and the link write together. A ConcurrentHashMap does not save the pointers.",
        "senior": "get, put and order take the cache lock. The demo is one thread. proveLock prints cache-lock held true. Two threads without that lock can split a node from the list.",
        "followups": [
          {
            "q": "Would you lock only put?",
            "a": "No. get also moves links."
          },
          {
            "q": "When would you shard?",
            "a": "After a measurement, not in this interview slice."
          }
        ],
        "red": "Do not call the structure thread-safe because the map is a HashMap."
      },
      {
        "level": "scenario",
        "q": "The interviewer asks for an expire-after-write of 10 seconds. Where does it go?",
        "short": "A timestamp on the node, set on put, checked on get. Expired means miss and unlink.",
        "senior": "This file has no clock. You would inject the time, as the booking page injects now, so the test does not sleep.",
        "followups": [
          {
            "q": "Does a get refresh the TTL?",
            "a": "You ask. The prompt must say access or write."
          },
          {
            "q": "Does eviction by capacity stay?",
            "a": "Yes, unless they replace it."
          }
        ],
        "red": "Do not Thread.sleep in the test."
      },
      {
        "level": "scenario",
        "q": "put of a key that is already there, when the cache is full. Do you evict?",
        "short": "No. You replace the value and move the node. Size stays the same.",
        "senior": "The trace does this with key 1, value A, after 3 is present. order is 1,3 and nothing else was dropped.",
        "followups": [
          {
            "q": "What if the key is new?",
            "a": "Then you evict first when size equals capacity."
          },
          {
            "q": "Is the old node reused?",
            "a": "Yes, in the update branch. The new-key branch allocates."
          }
        ],
        "red": "Do not evict on an update."
      },
      {
        "level": "scenario",
        "q": "How would you test the order without printing the private links?",
        "short": "A package-visible order method, or a sequence of gets that miss exactly the key you claim was evicted.",
        "senior": "This main does both: get 2 is miss, and order prints 1,3. The test compares that stdout.",
        "followups": [
          {
            "q": "Is order part of the public cache?",
            "a": "It is a teaching method. Production might not have it."
          },
          {
            "q": "What is the failure if order and get disagree?",
            "a": "A link update that skipped the map, or the reverse."
          }
        ],
        "red": "Do not test only one get and claim the order is proven."
      }
    ],
    "revision": [
      "HashMap plus sentinels. Newest is next to head.",
      "get moves the node. A miss does not insert.",
      "Capacity 2. After get 1, put 3 evicts 2.",
      "put of an existing key updates and moves. It does not evict.",
      "LinkedHashMap removeEldestEntry is the JDK form. This file does not call it.",
      "Day 29's LruCache.java is not edited.",
      "One lock covers the map and the links. The demo is one thread."
    ],
    "prompt": "Teach me the LRU in LldLruPage.java. Explain the map, the sentinels, why 2 is evicted, and how LinkedHashMap.removeEldestEntry relates. Do not change the Day 29 file. Quiz me one question at a time. Do not call an API.",
    "docs": [
      {
        "title": "java.util.LinkedHashMap",
        "url": "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedHashMap.html"
      },
      {
        "title": "java.util.HashMap",
        "url": "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html"
      },
      {
        "title": "Java Language Specification 21, chapter 17 (Threads and Locks)",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html"
      }
    ],
    "videos": [
      {
        "kind": "video",
        "source": "YouTube",
        "channel": "CodeNCode",
        "title": "L10: LRU Cache | Low Level Design",
        "url": "https://www.youtube.com/watch?v=vV_H_TDeYlU",
        "minutes": 36,
        "focus": "An LRU LLD walk-through. This page is the map and the sentinel list, plus the lock. It is not a change to the Day 29 source. The JDK alternative is LinkedHashMap.removeEldestEntry."
      }
    ],
    "code": {
      "file": "notes/java-examples/LldLruPage.java",
      "run": "java notes/java-examples/LldLruPage.java",
      "text": "/**\n * LRU for the topic page: HashMap plus a doubly linked list with sentinel nodes, so get and put are O(1).\n * Day 29's notes/java-examples/LruCache.java is the same idea and is not edited by this file.\n * LinkedHashMap(accessOrder) plus removeEldestEntry is the JDK equivalent; this file does not use it,\n * so the links stay visible.\n * get and put are synchronized. main is one thread and calls proveLock.\n * Run: java notes/java-examples/LldLruPage.java\n * LinkedHashMap: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedHashMap.html\n */\nimport java.util.HashMap;\nimport java.util.Map;\n\npublic class LldLruPage {\n    public static void main(String[] args) {\n        Lru cache = new Lru(2);\n        cache.put(1, \"a\");\n        cache.put(2, \"b\");\n        System.out.println(\"get1 \" + cache.get(1));\n        cache.put(3, \"c\");\n        System.out.println(\"get2 \" + cache.get(2));\n        System.out.println(\"get3 \" + cache.get(3));\n        cache.put(1, \"A\");\n        System.out.println(\"get1 \" + cache.get(1));\n        System.out.println(\"order \" + cache.order());\n        try {\n            new Lru(0);\n            System.out.println(\"capacity 0 accepted\");\n        } catch (IllegalArgumentException ex) {\n            System.out.println(\"capacity 0 rejected\");\n        }\n        System.out.println(cache.proveLock());\n    }\n}\n\nfinal class Lru {\n    private final int capacity;\n    private final Map<Integer, Node> index = new HashMap<>();\n    private final Node head = new Node(0, \"\");\n    private final Node tail = new Node(0, \"\");\n    private final Object lock = new Object();\n\n    Lru(int capacity) {\n        if (capacity < 1) throw new IllegalArgumentException(\"capacity\");\n        this.capacity = capacity;\n        head.next = tail;\n        tail.prev = head;\n    }\n\n    String get(int key) {\n        synchronized (lock) {\n            Node node = index.get(key);\n            if (node == null) return \"miss\";\n            moveToFront(node);\n            return node.value;\n        }\n    }\n\n    void put(int key, String value) {\n        synchronized (lock) {\n            Node node = index.get(key);\n            if (node != null) {\n                node.value = value;\n                moveToFront(node);\n                return;\n            }\n            if (index.size() == capacity) {\n                Node victim = tail.prev;\n                unlink(victim);\n                index.remove(victim.key);\n            }\n            Node created = new Node(key, value);\n            index.put(key, created);\n            insertAfterHead(created);\n        }\n    }\n\n    String order() {\n        synchronized (lock) {\n            StringBuilder out = new StringBuilder();\n            for (Node node = head.next; node != tail; node = node.next) {\n                if (out.length() > 0) out.append(',');\n                out.append(node.key);\n            }\n            return out.toString();\n        }\n    }\n\n    String proveLock() {\n        synchronized (lock) { return \"cache-lock held \" + Thread.holdsLock(lock); }\n    }\n\n    private void moveToFront(Node node) { unlink(node); insertAfterHead(node); }\n    private void insertAfterHead(Node node) {\n        node.next = head.next;\n        node.prev = head;\n        head.next.prev = node;\n        head.next = node;\n    }\n    private void unlink(Node node) {\n        node.prev.next = node.next;\n        node.next.prev = node.prev;\n    }\n\n    static final class Node {\n        final int key;\n        String value;\n        Node prev;\n        Node next;\n        Node(int key, String value) { this.key = key; this.value = value; }\n    }\n}",
      "expected": "get1 a\nget2 miss\nget3 c\nget1 A\norder 1,3\ncapacity 0 rejected\ncache-lock held true"
    }
  },
  "lld-splitwise": {
    "why": "Splitwise is about balances, not about a list of expenses the UI redraws. A senior answer supports equal, exact and percent, keeps integer minor units, and then simplifies who pays whom. The day file ExpenseSplit.java is a different lesson and is not edited.",
    "sections": [
      {
        "id": "clarify",
        "title": "Clarify",
        "paragraphs": [
          "Ask which split types, what the unit of money is, and whether you must simplify. This file supports equal, exact and percent. Amounts are int paise, not double. A percent that does not add to 100 is rejected. A percent that does not divide the amount exactly is rejected, so there is no leftover paise to assign by a hidden rule.",
          "People are A, B and C. The ledger stores a net per person, not a list of pairwise debts, until simplify runs. ExpenseSplit.java is not this program."
        ]
      },
      {
        "id": "entities",
        "title": "Entities and responsibilities",
        "paragraphs": [
          "Split owns one expense: payer, amount, and the shares. The factories equal, exact and percent are the only way to build one, and they reject a bad total before the ledger sees it.",
          "Ledger owns the nets. add applies plus the amount to the payer and minus each share. simplify does not change the nets. It only prints a set of payments that settle them. The lock is on the ledger, so two adds cannot lose an update."
        ]
      },
      {
        "id": "classes",
        "title": "Class design",
        "paragraphs": [
          "Ledger has people and a net array. Split does not point back at the ledger. There is no Group or Expense graph. Percent validation lives on Split, not in the UI.",
          "simplify sorts creditors and debtors by name so the printed payments do not depend on hash order.",
          "Name order in simplify is deliberate, so the payments do not depend on hash iteration. Creditors and debtors are sorted by name before they are matched."
        ]
      },
      {
        "id": "walk",
        "title": "Walk that matches the output",
        "paragraphs": [
          "Equal: A paid 90, split three ways, 30 each. Exact: B paid 50, A owes 20 of it and C owes 30. The percent 30 and 30 is rejected because 60 is not 100, and nothing is added. The good percent is C paid 100, A owes 25 and B owes 75.",
          "Nets print A=15 B=-55 C=40. simplify prints B pays 15 to A, then B pays 40 to C. The last line is ledger-lock held true.",
          "After the rejected percent, the accepted one is the only percent that touches the nets."
        ]
      },
      {
        "id": "hard",
        "title": "The hard part",
        "paragraphs": [
          "The hard part is the net, not the expense list. Each expense updates nets once. You do not store 'A owes B' on every expense and then try to merge them by eye. simplify is a second step that greedily matches a debtor to a creditor.",
          "Percent is where interviews go wrong. Integer division drops a remainder. This file refuses a split that would drop paise, instead of giving the remainder to the first person without saying so.",
          "Equal refuses an amount that does not divide by the number of people, for the same reason."
        ]
      },
      {
        "id": "concurrency",
        "title": "Concurrency",
        "paragraphs": [
          "The demo is one thread. add, netLine, simplify and proveLock take the ledger lock. Two expenses cannot both read a net and both write it. The last line is ledger-lock held true.",
          "A production server would still want one lock per group, or a database transaction. This file is the in-memory group. It does not open a connection.",
          "One expense touches several nets, so the lock is on the ledger and not on a single person."
        ]
      },
      {
        "id": "extensions",
        "title": "Extensions an interviewer often adds",
        "paragraphs": [
          "Shares that do not divide evenly can use the largest remainder method, but you must state who receives the extra paise. This file rejects instead, which is the honest smaller rule.",
          "A graph of minimum cash flow is the same nets with a different simplify. BigDecimal is the JDK type if you leave integers. The docs link is that class. This main stays on int so the trace cannot drift.",
          "The video is a larger Splitwise model. The printed nets and the two payments are this file. ExpenseSplit.java is not the video and is not modified."
        ]
      }
    ],
    "visual": "Three people, one net each. After the expenses, B is the only debtor and pays A and C until every net would be zero.",
    "diagram": {
      "kind": "class",
      "title": "A split knows the shares. The ledger knows only nets.",
      "boxes": [
        {
          "name": "Ledger",
          "fields": [
            "names",
            "net",
            "lock"
          ],
          "methods": [
            "add(split)",
            "simplify()"
          ]
        },
        {
          "name": "Split",
          "fields": [
            "payer",
            "amount",
            "shares"
          ],
          "methods": [
            "equal",
            "exact",
            "percent"
          ]
        }
      ],
      "relations": [
        "Ledger applies a Split to nets",
        "Split does not store the ledger"
      ]
    },
    "sequence": {
      "kind": "sequence",
      "steps": [
        "Caller -> Split: percent that sums to 60",
        "Split --> Caller: throws, percent rejected",
        "Caller -> Ledger: add equal, exact, and a 100 percent",
        "Ledger --> Caller: net A=15 B=-55 C=40",
        "Ledger --> Caller: B pays 15 to A"
      ]
    },
    "mistakes": [
      "Using double for money.",
      "Giving the percent remainder to the first person without a rule.",
      "Editing ExpenseSplit.java while describing this page.",
      "Storing only pairwise strings and losing a net when three people are involved."
    ],
    "failures": [
      "A percent of 30 and 70 on an amount that does not divide, if you accept it and drop a paise. Someone's books do not sum.",
      "Two requests adding the same expense without a lock or a transaction, so a net update is lost.",
      "simplify that also mutates the nets and is run twice, paying everyone again."
    ],
    "tradeoffs": [
      {
        "choice": "Integer paise",
        "use": "The output is exact.",
        "avoid": "The business already has BigDecimal and a rounding mode. Then use that, and name the mode.",
        "alternative": "BigDecimal with a stated RoundingMode."
      },
      {
        "choice": "Reject a bad percent",
        "use": "You refuse to invent who gets the remainder.",
        "avoid": "The product must accept any amount. Then you state the remainder rule.",
        "alternative": "Largest remainder, documented."
      },
      {
        "choice": "Nets, then simplify",
        "use": "Any number of expenses collapses to one number per person.",
        "avoid": "You must show the original expense to the user. Then you keep the expense and also keep the net.",
        "alternative": "A list of expenses plus the derived nets."
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What does the ledger store?",
        "short": "One net integer per person, in paise.",
        "senior": "Positive means the group owes that person. Negative means that person owes the group. The trace ends at A=15, B=-55, C=40.",
        "followups": [
          {
            "q": "Does it store every expense?",
            "a": "The expenses are applied and not kept. simplify reads the nets."
          },
          {
            "q": "Why not double?",
            "a": "Binary fractions cannot hold every paise. The file uses int."
          }
        ],
        "red": "Do not store money as double."
      },
      {
        "level": "basic",
        "q": "What is rejected before it touches the nets?",
        "short": "A percent that does not add to 100, a percent that does not divide the amount, and an equal split that does not divide.",
        "senior": "The run prints percent rejected for 30 and 30. The later 25 and 75 of 100 is accepted.",
        "followups": [
          {
            "q": "Who throws?",
            "a": "Split.percent, before add."
          },
          {
            "q": "Is 25 and 75 exact?",
            "a": "Yes. 100 * 25 / 100 and 100 * 75 / 100 use the whole amount."
          }
        ],
        "red": "Do not add a rejected split."
      },
      {
        "level": "mid",
        "q": "Why is simplify separate from add?",
        "short": "add maintains the invariant that the nets sum to zero. simplify is a presentation of those nets as payments.",
        "senior": "Running simplify twice would print the same payments, because it does not clear the nets. A settle operation would be a different method.",
        "followups": [
          {
            "q": "What is the payment order?",
            "a": "Creditors and debtors are sorted by name, then matched greedily."
          },
          {
            "q": "Why does B pay both?",
            "a": "B is the only debtor. A and C are creditors."
          }
        ],
        "red": "Do not clear the nets inside the print method."
      },
      {
        "level": "mid",
        "q": "How does equal differ from exact?",
        "short": "Equal divides by the number of people and refuses a remainder. Exact takes the shares and refuses a sum that is not the amount.",
        "senior": "A paid 90 for three people, 30 each. B paid 50 with shares 20 and 30. Those are different factories.",
        "followups": [
          {
            "q": "Can the payer be one of the sharers?",
            "a": "Yes. A's equal split includes A, so A is also debited 30 and the net is plus 60 from that expense alone."
          },
          {
            "q": "Where is that coded?",
            "a": "add credits the payer with the whole amount and then debits every share, including the payer's own."
          }
        ],
        "red": "Do not forget to debit the payer when the payer is in the split."
      },
      {
        "level": "senior",
        "q": "Why refuse the remainder instead of giving it to the first person?",
        "short": "Because a silent rule is how books drift. If the product needs it, you name the person.",
        "senior": "The file throws percent remainder when integer division would drop paise, and percent when the percentages are not 100. The demo hits the second one.",
        "followups": [
          {
            "q": "What does BigDecimal change?",
            "a": "You still need a RoundingMode. The class does not remove the decision."
          },
          {
            "q": "Is paise enough for this interview?",
            "a": "Yes, if you say the unit."
          }
        ],
        "red": "Do not say 'floating point is basically fine'."
      },
      {
        "level": "senior",
        "q": "What is the lock for, if the demo is one thread?",
        "short": "It is the safe version of add, in the same file, and main calls proveLock.",
        "senior": "Two concurrent adds of different expenses must not lose a read-modify-write on a net. The printed trace is still one thread. It is not a race you happened to win.",
        "followups": [
          {
            "q": "Is the lock per person?",
            "a": "No. One ledger lock, because one expense touches several nets."
          },
          {
            "q": "What would a database do?",
            "a": "One transaction for the expense."
          }
        ],
        "red": "Do not leave the array unsynchronized and call it safe."
      },
      {
        "level": "senior",
        "q": "How is this different from ExpenseSplit.java?",
        "short": "That file belongs to a day lesson. This page is LldSplitwise.java and does not change the day file.",
        "senior": "Both are about splitting. The interview page adds percent validation, simplify, and the lock, and it prints this trace. Do not describe the day file's output as this page's output.",
        "followups": [
          {
            "q": "Do the day ids change?",
            "a": "No."
          },
          {
            "q": "Which file do you open in the interview?",
            "a": "The one you are asked to write. Here, the page file."
          }
        ],
        "red": "Do not edit the day example to make the page look finished."
      },
      {
        "level": "scenario",
        "q": "The interviewer wants the extra paise to go to the payer. What do you change?",
        "short": "The percent factory, and you say the rule. You stop throwing percent remainder, and you add the leftover to the payer's share.",
        "senior": "You also add a test amount that does not divide, because the current demo was chosen so it divides. The nets must still sum to zero.",
        "followups": [
          {
            "q": "Does equal need the same rule?",
            "a": "Only if equal amounts can also have a remainder. Today equal throws."
          },
          {
            "q": "Where must the rule not live?",
            "a": "In the UI, after the ledger has stored a short total."
          }
        ],
        "red": "Do not add the remainder in simplify, which does not know the original expense."
      },
      {
        "level": "scenario",
        "q": "Someone is missing from the ledger and appears in a split. What happens?",
        "short": "add throws on the unknown name. The split is not partly applied if the throw happens on the first unknown debit, so you still want the validation before any net changes.",
        "senior": "The current add updates as it goes. A name that fails on the second person would leave the first update in place. That is a real gap. The fix is to resolve every name before mutating, still inside the lock.",
        "followups": [
          {
            "q": "Does the demo hit it?",
            "a": "No. A, B and C are the whole ledger."
          },
          {
            "q": "Why mention a bug in your own file?",
            "a": "Because a senior names the invariant that is not closed yet."
          }
        ],
        "red": "Do not pretend the partial update cannot happen."
      },
      {
        "level": "scenario",
        "q": "Two groups share a person. Can they share this ledger?",
        "short": "No. A ledger is one group. A person in two groups has two nets. Combining them spends one group's money on the other.",
        "senior": "You would key a ledger by group id. The simplify of one group must not see the other group's net.",
        "followups": [
          {
            "q": "Does the lock become global?",
            "a": "No. One lock per ledger, unless a transfer crosses groups."
          },
          {
            "q": "Is that in this file?",
            "a": "No. Say so."
          }
        ],
        "red": "Do not put every user in one net array."
      }
    ],
    "revision": [
      "Amounts are int paise. Equal, exact and percent are the three factories.",
      "A percent must sum to 100 and must divide the amount.",
      "The demo rejects 30/30 and then posts 25/75.",
      "Nets end at A=15, B=-55, C=40.",
      "B pays 15 to A and 40 to C. simplify does not clear the nets.",
      "One lock covers add. The demo is one thread.",
      "ExpenseSplit.java is not this file and is not edited."
    ],
    "prompt": "Teach me the Splitwise ledger in LldSplitwise.java. Explain equal, exact, percent, the nets, and simplify. Do not use the Day expense file. Quiz me one question at a time. Do not call an API.",
    "docs": [
      {
        "title": "java.math.BigDecimal",
        "url": "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/math/BigDecimal.html"
      },
      {
        "title": "Java Language Specification 21, chapter 17 (Threads and Locks)",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html"
      },
      {
        "title": "java.util.HashMap",
        "url": "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html"
      }
    ],
    "videos": [
      {
        "kind": "video",
        "source": "YouTube",
        "channel": "CodeNCode",
        "title": "L15: Splitwise LLD | Low Level Design",
        "url": "https://www.youtube.com/watch?v=DtCkzn9JiFY",
        "minutes": 60,
        "focus": "A Splitwise LLD. This page is the integer ledger, the rejected percent, and the two payments. It is not ExpenseSplit.java."
      }
    ],
    "code": {
      "file": "notes/java-examples/LldSplitwise.java",
      "run": "java notes/java-examples/LldSplitwise.java",
      "text": "/**\n * Equal, exact and percent splits, then simplify debts. Amounts are integer paise.\n * This is not notes/java-examples/ExpenseSplit.java. add is synchronized. main is one thread and calls proveLock.\n * Run: java notes/java-examples/LldSplitwise.java\n * BigDecimal, if you leave integers: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/math/BigDecimal.html\n */\nimport java.util.Arrays;\nimport java.util.Comparator;\n\npublic class LldSplitwise {\n    public static void main(String[] args) {\n        Ledger ledger = new Ledger(\"A\", \"B\", \"C\");\n        ledger.add(Split.equal(\"A\", 90, \"A\", \"B\", \"C\"));\n        ledger.add(Split.exact(\"B\", 50, new String[] {\"A\", \"C\"}, new int[] {20, 30}));\n        try {\n            ledger.add(Split.percent(\"C\", 100, new String[] {\"A\", \"B\"}, new int[] {30, 30}));\n            System.out.println(\"percent accepted\");\n        } catch (IllegalArgumentException ex) {\n            System.out.println(\"percent rejected\");\n        }\n        ledger.add(Split.percent(\"C\", 100, new String[] {\"A\", \"B\"}, new int[] {25, 75}));\n        System.out.println(\"net \" + ledger.netLine());\n        for (String line : ledger.simplify()) System.out.println(line);\n        System.out.println(ledger.proveLock());\n    }\n}\n\nfinal class Split {\n    final String payer;\n    final int amount;\n    final String[] people;\n    final int[] shares;\n\n    private Split(String payer, int amount, String[] people, int[] shares) {\n        this.payer = payer;\n        this.amount = amount;\n        this.people = people;\n        this.shares = shares;\n    }\n\n    static Split equal(String payer, int amount, String... people) {\n        if (people.length == 0 || amount % people.length != 0) throw new IllegalArgumentException(\"equal split remainder\");\n        int each = amount / people.length;\n        int[] shares = new int[people.length];\n        Arrays.fill(shares, each);\n        return new Split(payer, amount, people, shares);\n    }\n\n    static Split exact(String payer, int amount, String[] people, int[] shares) {\n        int sum = 0;\n        for (int share : shares) sum += share;\n        if (sum != amount) throw new IllegalArgumentException(\"exact shares\");\n        return new Split(payer, amount, people, shares);\n    }\n\n    static Split percent(String payer, int amount, String[] people, int[] percents) {\n        int sum = 0;\n        for (int percent : percents) sum += percent;\n        if (sum != 100) throw new IllegalArgumentException(\"percent\");\n        int[] shares = new int[people.length];\n        int used = 0;\n        for (int i = 0; i < people.length; i++) {\n            shares[i] = amount * percents[i] / 100;\n            used += shares[i];\n        }\n        if (used != amount) throw new IllegalArgumentException(\"percent remainder\");\n        return new Split(payer, amount, people, shares);\n    }\n}\n\nfinal class Ledger {\n    private final String[] names;\n    private final int[] net;\n    private final Object lock = new Object();\n\n    Ledger(String... names) {\n        this.names = names;\n        this.net = new int[names.length];\n    }\n\n    void add(Split split) {\n        synchronized (lock) {\n            addNet(split.payer, split.amount);\n            for (int i = 0; i < split.people.length; i++) addNet(split.people[i], -split.shares[i]);\n        }\n    }\n\n    private void addNet(String name, int delta) {\n        for (int i = 0; i < names.length; i++) if (names[i].equals(name)) { net[i] += delta; return; }\n        throw new IllegalArgumentException(name);\n    }\n\n    String netLine() {\n        synchronized (lock) {\n            StringBuilder out = new StringBuilder();\n            for (int i = 0; i < names.length; i++) {\n                if (i > 0) out.append(' ');\n                out.append(names[i]).append('=').append(net[i]);\n            }\n            return out.toString();\n        }\n    }\n\n    java.util.List<String> simplify() {\n        synchronized (lock) {\n            record Party(String name, int amount) {}\n            java.util.List<Party> creditors = new java.util.ArrayList<>();\n            java.util.List<Party> debtors = new java.util.ArrayList<>();\n            for (int i = 0; i < names.length; i++) {\n                if (net[i] > 0) creditors.add(new Party(names[i], net[i]));\n                else if (net[i] < 0) debtors.add(new Party(names[i], -net[i]));\n            }\n            creditors.sort(Comparator.comparing(Party::name));\n            debtors.sort(Comparator.comparing(Party::name));\n            java.util.List<String> lines = new java.util.ArrayList<>();\n            int i = 0, j = 0;\n            int[] credit = creditors.stream().mapToInt(Party::amount).toArray();\n            int[] debt = debtors.stream().mapToInt(Party::amount).toArray();\n            while (i < creditors.size() && j < debtors.size()) {\n                int pay = Math.min(credit[i], debt[j]);\n                lines.add(debtors.get(j).name + \" pays \" + pay + \" to \" + creditors.get(i).name);\n                credit[i] -= pay;\n                debt[j] -= pay;\n                if (credit[i] == 0) i++;\n                if (debt[j] == 0) j++;\n            }\n            return lines;\n        }\n    }\n\n    String proveLock() {\n        synchronized (lock) { return \"ledger-lock held \" + Thread.holdsLock(lock); }\n    }\n}",
      "expected": "percent rejected\nnet A=15 B=-55 C=40\nB pays 15 to A\nB pays 40 to C\nledger-lock held true"
    }
  },
  "lld-bookmyshow": {
    "why": "BookMyShow at LLD depth is a seat lifecycle: free, held, booked, and the money in between. A senior answer holds with an expiry, charges, and only then marks booked. If the charge is declined, the hold is released before anyone else is told the seat is taken.",
    "sections": [
      {
        "id": "clarify",
        "title": "Clarify",
        "paragraphs": [
          "Ask whether a hold expires, whether payment can fail, and how many seats. This file is one show, S1. A hold lasts 10 time units. The caller passes now. Payment is an interface. A receipt that starts with paid books the seat. Anything else releases the hold.",
          "This is not the HLD of ticket search, cities, or a payment provider. Days 1, 19 and 44 are a single-seat lesson, not this show. The charge happens inside the same lock as the state change, so a decline cannot leave the seat held while another confirm races in."
        ]
      },
      {
        "id": "entities",
        "title": "Entities and responsibilities",
        "paragraphs": [
          "Show owns the seats and the lock. Seat owns state, user and until. Payment owns the charge result and nothing about seats. The show does not construct a gateway.",
          "expire is the only path from held back to free because of time. A declined confirm is the other path back to free, and it does not wait for the clock. A booked seat does not expire.",
          "A booked seat is not a hold. expire will not free it, and a decline never produced a booked seat."
        ]
      },
      {
        "id": "classes",
        "title": "Class design",
        "paragraphs": [
          "Show has Seats. Seat is a nested type so its fields stay with the show. Payment is an interface the caller supplies. There is no Booking class beyond the seat state, because one seat has one holder.",
          "hold, confirm and expire all take the show lock. confirm calls payment.charge while holding it. That is acceptable in this slice because the payment is an in-memory function. A real network call should reserve, leave the lock, charge, and re-enter to commit or release. The page says that, and the code keeps the call inside so the failure path is visible and deterministic."
        ]
      },
      {
        "id": "walk",
        "title": "Walk that matches the output",
        "paragraphs": [
          "U1 holds A1 at time 0 until 10. U2 is rejected because A1 is held. U1 confirms with a payment that returns paid 200, so the line is booked A1 paid 200. U3 holds A2 until 10. The declined payment releases A2. U4 can then hold A2 until 12. U5 holds A3 until 10. expire at 11 frees only A3, because A2's hold runs until 12 and A1 is booked. U6 holds A3 until 22. show-lock held true follows.",
          "The release happens before the method returns. There is no booked line for the declined seat."
        ]
      },
      {
        "id": "hard",
        "title": "The hard part",
        "paragraphs": [
          "The hard part is the order. The previous version of this file charged and then set booked with no path for a decline. A failed charge would have left the seat booked or still held with the money story unclear. confirm now charges first and books only on paid. On any other receipt it clears user and until and sets free.",
          "Expiry is the other race with time. expire and confirm share the lock and both call seat.expire(now) first, so a confirm after the deadline does not book an expired hold.",
          "The hold duration is on the show, not a magic number inside the seat."
        ]
      },
      {
        "id": "concurrency",
        "title": "Concurrency",
        "paragraphs": [
          "The demo is one thread. The lock around hold, confirm and expire is the safe version, and proveLock prints show-lock held true.",
          "Two users confirming one hold must not both see held. The lock gives you that, as long as the charge either stays inside the lock or the seat is marked pending before you leave it. This file keeps the charge inside. Do not print two interleavings as the expected output.",
          "The charge in this file is an in-memory function, which is why it is allowed to sit inside the lock."
        ]
      },
      {
        "id": "extensions",
        "title": "Extensions an interviewer often adds",
        "paragraphs": [
          "A real charge moves outside the lock: set a paying state, unlock, charge, lock again, and commit only if the seat is still paying for that user. A timeout in paying releases like a decline. That state is the extension. It is described here and not coded, because the in-memory payment makes the smaller order testable.",
          "Many shows are a map of show id to Show. A search page is the HLD, and this file does not add one. Seat holds for a group of seats should succeed or fail together, under the same lock, in seat-id order.",
          "The video is a short BookMyShow LLD. Cities, search and Redis are not in this output."
        ]
      }
    ],
    "visual": "A1 is held, then booked because the payment says paid. A2 is held, released because the payment says declined, then held by someone else. A3 expires and can be held again.",
    "diagram": {
      "kind": "class",
      "title": "The show owns seats. Payment is called before the seat becomes booked.",
      "boxes": [
        {
          "name": "Show",
          "fields": [
            "id",
            "holdFor",
            "seats",
            "lock"
          ],
          "methods": [
            "hold",
            "confirm",
            "expire"
          ]
        },
        {
          "name": "Seat",
          "fields": [
            "state",
            "user",
            "until"
          ],
          "methods": [
            "expire(now)"
          ]
        },
        {
          "name": "«interface» Payment",
          "fields": [],
          "methods": [
            "charge(amount)"
          ]
        }
      ],
      "relations": [
        "Show has Seats",
        "Show uses Payment on confirm",
        "Seat does not call Payment"
      ]
    },
    "sequence": {
      "kind": "sequence",
      "steps": [
        "Caller -> Show: confirm(A1, U1, paid)",
        "Show -> Payment: charge(200)",
        "Payment --> Show: paid 200",
        "Show --> Caller: booked A1 paid 200",
        "Caller -> Show: confirm(A2, U3, declined)",
        "Show --> Caller: released A2 declined 200"
      ]
    },
    "mistakes": [
      "Marking booked before you know the charge succeeded.",
      "Leaving the hold in place after a decline, so the seat looks taken and the user was not charged.",
      "Using the wall clock in the test.",
      "Calling this the distributed design."
    ],
    "failures": [
      "A timeout after the provider took the money and before you mark booked. You need an idempotency key. This file's payment cannot do that, and the page does not invent a retrieved amount.",
      "Two confirms outside the lock that both charge the user.",
      "expire running on a booked seat and freeing a sold ticket. The code does not. Booked is not held."
    ],
    "tradeoffs": [
      {
        "choice": "Charge inside the lock",
        "use": "The failure path is one method and the demo cannot interleave.",
        "avoid": "The provider is a network call. Then you will hold the inventory lock across the network.",
        "alternative": "A paying state, unlock, charge, lock, commit or release."
      },
      {
        "choice": "Injected int clock",
        "use": "expire(11) is deterministic.",
        "avoid": "You are in production. Then the clock is a Clock you can still fake.",
        "alternative": "java.time.Clock."
      },
      {
        "choice": "Release on any non-paid receipt",
        "use": "The seat does not stay stuck.",
        "avoid": "The provider says unknown and might have taken the money. Then you do not release until you know.",
        "alternative": "A pending receipt and a reconcile step."
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What are the seat states in this file?",
        "short": "free, held and booked.",
        "senior": "hold moves free to held. confirm moves held to booked only after a paid receipt. A decline moves held back to free. expire moves a due hold back to free.",
        "followups": [
          {
            "q": "Does booked expire?",
            "a": "No."
          },
          {
            "q": "How long is a hold?",
            "a": "10, from the show constructor. U1's hold at 0 lasts until 10."
          }
        ],
        "red": "Do not add a fifth state and claim the file has it."
      },
      {
        "level": "basic",
        "q": "Who calls the payment?",
        "short": "Show.confirm. The seat does not.",
        "senior": "Payment is an interface. The demo passes one function that returns paid 200 and one that returns declined 200.",
        "followups": [
          {
            "q": "What amount is charged?",
            "a": "200, a constant in confirm."
          },
          {
            "q": "What if the seat is missing?",
            "a": "confirm returns missing."
          }
        ],
        "red": "Do not let the seat know the gateway."
      },
      {
        "level": "mid",
        "q": "Why was the old order wrong?",
        "short": "It charged and then set booked, and it had no release if the charge failed.",
        "senior": "A decline would have been printed as a success or the seat would stay held with no rule. The file now books only when the receipt starts with paid, and otherwise clears the hold before returning.",
        "followups": [
          {
            "q": "What is the printed release?",
            "a": "released A2 declined 200."
          },
          {
            "q": "Can U4 hold A2 after that?",
            "a": "Yes. The next line is held S1 A2 U4 until 12."
          }
        ],
        "red": "Do not mark booked and refund later unless you have a refund path."
      },
      {
        "level": "mid",
        "q": "Why does expire(11) free one seat and not three?",
        "short": "A1 is booked, so it is not a hold. A2 is held until 12, so time 11 is early. A3 is held until 10, so 11 expires it.",
        "senior": "The count printed is expired 1. U6 can then hold A3. The booked seat stays booked.",
        "followups": [
          {
            "q": "Where is the comparison?",
            "a": "Seat.expire: held and now >= until."
          },
          {
            "q": "Does confirm also expire first?",
            "a": "Yes. A late confirm does not book a dead hold."
          }
        ],
        "red": "Do not free a booked seat because the hold time passed."
      },
      {
        "level": "senior",
        "q": "What is the invariant around a failed payment?",
        "short": "The seat is free, the user is cleared, and no booked line was printed. The next hold can take it.",
        "senior": "The update is inside the same lock as the charge in this file. Another confirm cannot observe the seat as held after the decline returns.",
        "followups": [
          {
            "q": "What if the receipt is null?",
            "a": "It is treated as not paid, and the hold is released."
          },
          {
            "q": "What if it is paid but you crash before the write?",
            "a": "You need an idempotency key. This in-memory payment does not provide one. Say that."
          }
        ],
        "red": "Do not say the payment service rolls the seat back. The show does."
      },
      {
        "level": "senior",
        "q": "When would you move the charge outside the lock?",
        "short": "When charge is a network call. You mark the seat paying, leave the lock, charge, and re-enter to book or release.",
        "senior": "This file does not, because the payment is a function and the trace must show the order without a race. The extension is a paying state, not a new framework.",
        "followups": [
          {
            "q": "What must the second lock acquisition check?",
            "a": "That the seat is still paying for the same user."
          },
          {
            "q": "What does the HLD add?",
            "a": "Not this page. Search, cities and Redis are out of scope. hld-rate-limiter is a different topic."
          }
        ],
        "red": "Do not hold a JDBC connection and a remote charge in one unmeasured lock and call it fine without saying the cost."
      },
      {
        "level": "senior",
        "q": "What does the lock cover?",
        "short": "hold, confirm, expire, and the charge inside confirm.",
        "senior": "proveLock prints show-lock held true. The demo is one thread. Two real requests use this lock so they cannot both pass the held check.",
        "followups": [
          {
            "q": "Why is the seat map a HashMap?",
            "a": "One show, keyed by seat id. The lock is what makes the check-and-set safe, not the map."
          },
          {
            "q": "Is ConcurrentHashMap enough on its own?",
            "a": "No. The state change is several fields."
          }
        ],
        "red": "Do not say HashMap is thread-safe."
      },
      {
        "level": "scenario",
        "q": "The provider returns 'unknown' after a timeout. Do you release?",
        "short": "Not with this file's rule, if unknown might mean paid. The current rule releases anything that does not start with paid, which is wrong for unknown.",
        "senior": "You say you would add a third result and leave the seat paying until reconcile. You do not pretend the demo's decline is that case. The demo's declined is a definite no.",
        "followups": [
          {
            "q": "What is definite in the output?",
            "a": "declined 200 releases. paid 200 books."
          },
          {
            "q": "What do you store for reconcile?",
            "a": "The seat, the user, and an idempotency key. Not in this file."
          }
        ],
        "red": "Do not release a seat that might have been charged."
      },
      {
        "level": "scenario",
        "q": "The interviewer asks for five seats in one order. What is the failure you design against?",
        "short": "Three seats held and two rejected, with the user charged for five.",
        "senior": "You hold all five or none, under the lock, in a fixed seat order, and you charge only after every seat is held. A decline releases every seat in the order.",
        "followups": [
          {
            "q": "Does this main do that?",
            "a": "No. Each call is one seat."
          },
          {
            "q": "Where is the all-or-nothing?",
            "a": "A new method, not five calls from the UI."
          }
        ],
        "red": "Do not charge per seat and leave the user half booked."
      },
      {
        "level": "scenario",
        "q": "U2 calls confirm on A1 after U1 booked it. What is the result?",
        "short": "reject confirm, because the seat is booked, not held by U2.",
        "senior": "The demo shows the related reject on hold: reject hold A1 held. confirm checks held and the same user after expire.",
        "followups": [
          {
            "q": "Can U1 confirm twice?",
            "a": "The second time the seat is booked, so reject confirm."
          },
          {
            "q": "Does the second call charge?",
            "a": "No. The charge is after the state check."
          }
        ],
        "red": "Do not charge and then notice the seat was booked."
      }
    ],
    "revision": [
      "Hold, then charge, then book. A decline releases the hold.",
      "A1 books with paid 200. A2 releases on declined 200 and U4 can hold it.",
      "expire(11) frees only the hold that is due. Booked does not expire.",
      "The clock is an argument. Holds last 10.",
      "One lock covers hold, confirm and expire.",
      "A network charge should use a paying state. This payment is in memory, so the charge stays inside the lock.",
      "This is not the HLD and not days 1, 19 or 44."
    ],
    "prompt": "Teach me the show booking in LldBookMyShow.java. Explain hold, expiry, and why a declined charge releases the seat before it is booked. Use the printed lines. Quiz me one question at a time. Do not call an API.",
    "docs": [
      {
        "title": "java.util.HashMap",
        "url": "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html"
      },
      {
        "title": "Java Language Specification 21, chapter 17 (Threads and Locks)",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html"
      },
      {
        "title": "Java Language Specification 21, chapter 9 (Interfaces)",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-9.html"
      }
    ],
    "videos": [
      {
        "kind": "video",
        "source": "YouTube",
        "channel": "SingleThread",
        "title": "Low Level Design of BookMyShow",
        "url": "https://www.youtube.com/watch?v=cK1_3DVpIGc",
        "minutes": 14,
        "focus": "A short BookMyShow LLD. This page holds, charges, books, or releases the hold when payment is declined. It is not a city search and not Redis."
      }
    ],
    "code": {
      "file": "notes/java-examples/LldBookMyShow.java",
      "run": "java notes/java-examples/LldBookMyShow.java",
      "text": "/**\n * One show. Hold, then charge, then book. A declined charge releases the hold before anyone else can take it.\n * The clock is an injected int. hold, confirm and expire share one lock. main is one thread and calls proveLock.\n * Not the HLD.\n * Run: java notes/java-examples/LldBookMyShow.java\n * java.util.HashMap: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html\n */\nimport java.util.HashMap;\nimport java.util.Map;\n\npublic class LldBookMyShow {\n    public static void main(String[] args) {\n        Show show = new Show(\"S1\", 10);\n        Payment ok = amount -> \"paid \" + amount;\n        Payment declined = amount -> \"declined \" + amount;\n        System.out.println(show.hold(\"A1\", \"U1\", 0));\n        System.out.println(show.hold(\"A1\", \"U2\", 1));\n        System.out.println(show.confirm(\"A1\", \"U1\", 2, ok));\n        System.out.println(show.hold(\"A2\", \"U3\", 0));\n        System.out.println(show.confirm(\"A2\", \"U3\", 1, declined));\n        System.out.println(show.hold(\"A2\", \"U4\", 2));\n        System.out.println(show.hold(\"A3\", \"U5\", 0));\n        System.out.println(show.expire(11));\n        System.out.println(show.hold(\"A3\", \"U6\", 12));\n        System.out.println(show.proveLock());\n    }\n}\n\ninterface Payment { String charge(int amount); }\n\nfinal class Show {\n    private final String id;\n    private final int holdFor;\n    private final Map<String, Seat> seats = new HashMap<>();\n    private final Object lock = new Object();\n\n    Show(String id, int holdFor) { this.id = id; this.holdFor = holdFor; }\n\n    String hold(String seatId, String user, int now) {\n        synchronized (lock) {\n            Seat seat = seats.computeIfAbsent(seatId, Seat::new);\n            seat.expire(now);\n            if (!\"free\".equals(seat.state)) return \"reject hold \" + seatId + \" \" + seat.state;\n            seat.state = \"held\";\n            seat.user = user;\n            seat.until = now + holdFor;\n            return \"held \" + id + \" \" + seatId + \" \" + user + \" until \" + seat.until;\n        }\n    }\n\n    String confirm(String seatId, String user, int now, Payment payment) {\n        synchronized (lock) {\n            Seat seat = seats.get(seatId);\n            if (seat == null) return \"missing \" + seatId;\n            seat.expire(now);\n            if (!\"held\".equals(seat.state) || !user.equals(seat.user)) return \"reject confirm \" + seatId;\n            String receipt = payment.charge(200);\n            if (receipt == null || !receipt.startsWith(\"paid\")) {\n                seat.state = \"free\";\n                seat.user = null;\n                seat.until = 0;\n                return \"released \" + seatId + \" \" + receipt;\n            }\n            seat.state = \"booked\";\n            seat.until = 0;\n            return \"booked \" + seatId + \" \" + receipt;\n        }\n    }\n\n    String expire(int now) {\n        synchronized (lock) {\n            int n = 0;\n            for (Seat seat : seats.values()) if (seat.expire(now)) n++;\n            return \"expired \" + n;\n        }\n    }\n\n    String proveLock() {\n        synchronized (lock) { return \"show-lock held \" + Thread.holdsLock(lock); }\n    }\n\n    static final class Seat {\n        final String id;\n        String state = \"free\";\n        String user;\n        int until;\n        Seat(String id) { this.id = id; }\n        boolean expire(int now) {\n            if (\"held\".equals(state) && now >= until) {\n                state = \"free\";\n                user = null;\n                until = 0;\n                return true;\n            }\n            return false;\n        }\n    }\n}",
      "expected": "held S1 A1 U1 until 10\nreject hold A1 held\nbooked A1 paid 200\nheld S1 A2 U3 until 10\nreleased A2 declined 200\nheld S1 A2 U4 until 12\nheld S1 A3 U5 until 10\nexpired 1\nheld S1 A3 U6 until 22\nshow-lock held true"
    }
  },
  "lld-rate-limiter": {
    "why": "A rate-limiter LLD is three policies behind one decision: allow or not, at a time the caller supplies. A senior answer can say what a fixed window gets wrong at the boundary, what a sliding window stores, and what a token bucket calls a burst. Day 42 is the DSA queue. The HLD limiter is a different page and is not written here.",
    "sections": [
      {
        "id": "clarify",
        "title": "Clarify",
        "paragraphs": [
          "Ask the limit, the window, and whether a burst is allowed. This file has three classes. FixedWindow allows 2 hits per 10 time units and resets when the window id changes. SlidingWindow keeps timestamps inside (now - width, now]. TokenBucket starts full, capacity 2, and refills one token per time unit.",
          "The clock is the int passed to allow. There is no Redis and no other process. Day 42's sliding-window queue is the algorithm lesson, not these classes. The distributed case is the HLD topic, not this file."
        ]
      },
      {
        "id": "entities",
        "title": "Entities and responsibilities",
        "paragraphs": [
          "Limiter is the interface: allow(now) and the lock proof. Each class owns its own counters or deque and its own lock. A caller cannot reset a window by touching a field.",
          "FixedWindow owns the window id and the used count. SlidingWindow owns the deque of hit times. TokenBucket owns the token count and the last refill time. None of them owns the user's identity. A per-user limiter is a map of these, which this main does not build."
        ]
      },
      {
        "id": "classes",
        "title": "Class design",
        "paragraphs": [
          "FixedWindow, SlidingWindow and TokenBucket implement Limiter. The main constructs one of each. There is no superclass that stores the hits, because the three policies do not share a representation.",
          "allow is synchronized on that instance. The strategy shape is the interface. Refactoring Guru's Strategy page is the name for 'same call, different rule'.",
          "The three classes do not share a hit list. A change to the bucket's tokens cannot affect the fixed window's counter."
        ]
      },
      {
        "id": "walk",
        "title": "Walk that matches the output",
        "paragraphs": [
          "Fixed, limit 2, width 10: times 0, 1 and 2 are the same window, so the third is false. Time 10 is the next window id, so it is true. The line is fixed true true false true.",
          "Sliding, same limit and width: hits at 0 and 5 fill it. Time 9 is still inside the window that contains 0, because 0 is not older than 9 - 10, so the third is false. Time 10 drops the hit at 0, because the deque drops times <= now - width, and the fourth is true. The line is slide true true false true.",
          "Bucket, capacity 2: the first two calls at time 0 take the burst, the third at time 0 is false, and time 2 has refilled two tokens so one allow is true. Then limiter-lock held true, taken on the fixed-window instance."
        ]
      },
      {
        "id": "hard",
        "title": "The hard part",
        "paragraphs": [
          "The hard part is the boundary, not the boolean. A fixed window can allow twice the limit across the cut: the end of one window and the start of the next. The trace shows the reset, not that attack. You say the attack.",
          "The sliding window in this file drops timestamps at or before now - width. That is why time 10 forgets time 0 and time 9 does not. Off-by-one here is the whole question.",
          "The bucket's burst is the capacity. The refill is per time unit, capped at capacity. It is not a leaky bucket. This file does not implement a leak."
        ]
      },
      {
        "id": "concurrency",
        "title": "Concurrency",
        "paragraphs": [
          "The demo is one thread. Each allow synchronizes on that limiter, so two requests cannot both read used == 1 and both increment. proveLock on the fixed window prints limiter-lock held true.",
          "A process-wide limiter needs this lock, or an atomic, around the read and the increment together. A ConcurrentHashMap of user to limiter still needs the inner lock. The HLD problem, one limit across many servers, is not solved by this monitor. That is the HLD rate-limiting case, not this page."
        ]
      },
      {
        "id": "extensions",
        "title": "Extensions an interviewer often adds",
        "paragraphs": [
          "Per user: a map from user id to a limiter, and the map's insertion also needs a rule. Leaky bucket: a queue that drains at a fixed rate. This file does not have it. Say so, and point at the token bucket if the prompt allowed a burst.",
          "Day 42 remains the place the curriculum practises the deque as a DSA problem. This page is the class split. The HLD page, when it exists, is where Redis or a gateway would live. This sentence is only a cross-link. It does not specify that design.",
          "The video walks token, fixed and sliding windows and may also show a leaky bucket. The leaky bucket is not in this output."
        ]
      }
    ],
    "visual": "Three policies, one shape of answer: true or false at a time you pass in. The fixed window resets on a boundary. The sliding window forgets old hits. The bucket refills.",
    "diagram": {
      "kind": "class",
      "title": "One interface, three policies, each with its own lock.",
      "boxes": [
        {
          "name": "«interface» Limiter",
          "fields": [],
          "methods": [
            "allow(now)"
          ]
        },
        {
          "name": "FixedWindow",
          "fields": [
            "limit",
            "width",
            "window",
            "used",
            "lock"
          ],
          "methods": [
            "allow(now)"
          ]
        },
        {
          "name": "SlidingWindow",
          "fields": [
            "hits",
            "lock"
          ],
          "methods": [
            "allow(now)"
          ]
        },
        {
          "name": "TokenBucket",
          "fields": [
            "capacity",
            "tokens",
            "last",
            "lock"
          ],
          "methods": [
            "allow(now)"
          ]
        }
      ],
      "relations": [
        "FixedWindow implements Limiter",
        "SlidingWindow implements Limiter",
        "TokenBucket implements Limiter"
      ]
    },
    "sequence": {
      "kind": "sequence",
      "steps": [
        "Caller -> FixedWindow: allow(0), allow(1), allow(2)",
        "FixedWindow --> Caller: true true false",
        "Caller -> FixedWindow: allow(10)",
        "FixedWindow --> Caller: true",
        "Caller -> TokenBucket: allow(0) three times",
        "TokenBucket --> Caller: true true false"
      ]
    },
    "mistakes": [
      "Using the wall clock so the test flickers.",
      "Forgetting that a fixed window allows a burst at the boundary.",
      "Calling this Day 42 or the distributed HLD.",
      "Implementing a leaky bucket in the explanation and not in the code."
    ],
    "failures": [
      "Two threads both passing the used < limit check. The count goes past the limit.",
      "A sliding window that drops hits newer than the window because the comparison is reversed.",
      "A bucket that refills without a cap and then allows an unbounded burst after a long quiet period. This one caps at capacity."
    ],
    "tradeoffs": [
      {
        "choice": "Fixed window",
        "use": "You need a cheap counter.",
        "avoid": "A burst of twice the limit at the boundary is unacceptable.",
        "alternative": "Sliding window or a token bucket."
      },
      {
        "choice": "Sliding window of timestamps",
        "use": "The limit is exact over the last width.",
        "avoid": "The hit rate is high enough that the deque is the cost.",
        "alternative": "A sliding-window counter with two fixed windows, and you say it is approximate."
      },
      {
        "choice": "Token bucket",
        "use": "You want a burst and then a steady rate.",
        "avoid": "You want a hard cap with no burst. Then the capacity is 1, or you use a different policy.",
        "alternative": "A leaky bucket, which this file does not code."
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What does allow return, and who supplies the time?",
        "short": "A boolean. The caller supplies now. The class does not read a clock.",
        "senior": "That is why the trace is stable. fixed true true false true is four calls at 0, 1, 2 and 10.",
        "followups": [
          {
            "q": "What is the limit in the demo?",
            "a": "2, and the width is 10, for the windowed policies."
          },
          {
            "q": "Does a false consume a hit?",
            "a": "No. The fixed window does not increment when used is already at the limit. The sliding window does not append. The bucket does not decrement."
          }
        ],
        "red": "Do not call System.currentTimeMillis in the test."
      },
      {
        "level": "basic",
        "q": "Which class uses a deque?",
        "short": "SlidingWindow. It stores hit times and drops the ones that have fallen out of the window.",
        "senior": "FixedWindow stores a counter. TokenBucket stores a token count. The deque is not shared.",
        "followups": [
          {
            "q": "What is Day 42?",
            "a": "The curriculum's DSA sliding-window queue, not these three classes."
          },
          {
            "q": "Is this Redis?",
            "a": "No."
          }
        ],
        "red": "Do not say every limiter is a queue."
      },
      {
        "level": "mid",
        "q": "Why is the third fixed-window call false and the fourth true?",
        "short": "Times 0, 1 and 2 share a window id. The third exceeds 2. Time 10 is the next id, so the counter resets and the call is allowed.",
        "senior": "The window id is floorDiv(now, width). That reset is also the boundary burst: a full window just before the cut and a full window just after.",
        "followups": [
          {
            "q": "Does the trace show the double burst?",
            "a": "It shows the reset, not two full bursts."
          },
          {
            "q": "What would times 9 and 10 do with limit 2 if both windows were full?",
            "a": "Each window would allow its own 2. That is the bug you name."
          }
        ],
        "red": "Do not say the fixed window is exact across the cut."
      },
      {
        "level": "mid",
        "q": "Why does sliding allow time 10 and not time 9?",
        "short": "The hit at 0 is still inside the window at time 9, and the window already holds 0 and 5. At time 10 the hit at 0 is dropped because it is <= now - width.",
        "senior": "The condition is peek <= now - width. Changing it to < would keep time 0 at time 10 and the fourth call would be false. The off-by-one is the design.",
        "followups": [
          {
            "q": "What does the bucket do at time 0?",
            "a": "Two trues and a false. Capacity is the burst."
          },
          {
            "q": "What does time 2 do for the bucket?",
            "a": "It refills two tokens, capped at 2, then one allow takes one. The line is true true false true."
          }
        ],
        "red": "Do not describe the bucket as a leaky bucket."
      },
      {
        "level": "senior",
        "q": "What is thread-safe here, and what is not?",
        "short": "One limiter's allow is safe against two threads because the check and the increment share that instance's lock.",
        "senior": "A map of users, and a limit across servers, are not in the file. The HLD rate-limiting topic is the cross-server one. This page only points at it.",
        "followups": [
          {
            "q": "What does proveLock print?",
            "a": "limiter-lock held true, on the fixed-window lock."
          },
          {
            "q": "Does the sliding window share that lock?",
            "a": "No. Each instance has its own."
          }
        ],
        "red": "Do not say the algorithm is distributed because the method is synchronized."
      },
      {
        "level": "senior",
        "q": "When would you choose a token bucket over a sliding window?",
        "short": "When a short burst is legitimate and the long-term rate is what you care about. The bucket allows capacity immediately and then refills.",
        "senior": "A sliding window of timestamps is stricter and stores more. A fixed window is cheaper and wrong at the boundary. Say which wrongness the product can accept.",
        "followups": [
          {
            "q": "Is refill in this file one token per time unit?",
            "a": "Yes. perUnit is 1."
          },
          {
            "q": "What caps it?",
            "a": "capacity. A quiet period does not save more than capacity."
          }
        ],
        "red": "Do not claim one policy is always the senior answer."
      },
      {
        "level": "senior",
        "q": "What did you refuse to code?",
        "short": "A leaky bucket, Redis, and a per-user map.",
        "senior": "The video may show a leaky bucket. The output does not. Day 42 stays the DSA exercise. You can say the deque there is the same idea as SlidingWindow's hits.",
        "followups": [
          {
            "q": "Where is the strategy?",
            "a": "The Limiter interface. The caller does not if on a type string."
          },
          {
            "q": "Would you add a fourth class?",
            "a": "Yes, if the rule is real. The main would construct it and print it."
          }
        ],
        "red": "Do not describe Redis as if this main connected to it."
      },
      {
        "level": "scenario",
        "q": "Two servers must share one limit. Does this lock help?",
        "short": "No. Each server has its own memory. The lock is inside one JVM.",
        "senior": "You say that is the HLD problem: a shared store, and a decision about accuracy versus the extra hop. You do not invent the store in this file.",
        "followups": [
          {
            "q": "What can you reuse?",
            "a": "The policy. A fixed window is a counter in that store. A sliding window is harder to share."
          },
          {
            "q": "What is the failure if you forget?",
            "a": "Each server allows the full limit, so the user gets N times the limit."
          }
        ],
        "red": "Do not answer the distributed question with synchronized."
      },
      {
        "level": "scenario",
        "q": "The interviewer says the third request at the same timestamp must be allowed if the first two were retries. What do you change?",
        "short": "The identity of a hit. Today every allow is a hit. A retry needs an idempotency key that does not consume a second token.",
        "senior": "You store the keys you have already charged, with a bound. You do not just raise the limit.",
        "followups": [
          {
            "q": "Does this file have keys?",
            "a": "No."
          },
          {
            "q": "Where would the check go?",
            "a": "Inside allow, before the counter moves, still under the lock."
          }
        ],
        "red": "Do not raise the limit and call retries free."
      },
      {
        "level": "scenario",
        "q": "A clock jumps backwards. What does each policy do?",
        "short": "FixedWindow may reopen a window or stay in it, depending on the id. SlidingWindow may refuse to drop hits. TokenBucket ignores a now that is not greater than last, so it does not refill.",
        "senior": "The bucket's else-if now > last is that rule. You still want a monotonic clock from the caller. This demo only moves forward.",
        "followups": [
          {
            "q": "Is a backwards step in the output?",
            "a": "No."
          },
          {
            "q": "What should the caller do?",
            "a": "Pass a monotonic time, not a wall clock that NTP can step."
          }
        ],
        "red": "Do not refill the bucket when time goes backwards."
      }
    ],
    "revision": [
      "Three classes, one allow(now). The caller passes time.",
      "Fixed window: 2 per window of 10. The third call is false, time 10 resets.",
      "A fixed window can allow twice the limit at the boundary.",
      "Sliding window drops hits <= now - width. Time 9 stays false, time 10 becomes true.",
      "Token bucket capacity is the burst. This file is not a leaky bucket.",
      "Each allow is synchronized. That does not make a distributed limit.",
      "Day 42 is the DSA queue. The HLD limiter is not this page."
    ],
    "prompt": "Teach me the three limiters in LldRateLimiter.java. Explain the fixed-window boundary, the sliding-window off-by-one, and the token bucket. Do not turn it into the HLD. Quiz me one question at a time. Do not call an API.",
    "docs": [
      {
        "title": "java.util.ArrayDeque",
        "url": "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/ArrayDeque.html"
      },
      {
        "title": "Refactoring Guru, Strategy",
        "url": "https://refactoring.guru/design-patterns/strategy"
      },
      {
        "title": "Java Language Specification 21, chapter 17 (Threads and Locks)",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html"
      }
    ],
    "videos": [
      {
        "kind": "video",
        "source": "YouTube",
        "channel": "Devaraj Umapathi",
        "title": "Rate Limiter Design (LLD) | Token, Leaky, Fixed & Sliding Window | Code Implementation | Part 2",
        "url": "https://www.youtube.com/watch?v=7rjVcUqsJWM",
        "minutes": 37,
        "focus": "A code walk-through of token, fixed and sliding windows. This page implements those three and not a leaky bucket, and it does not use Redis. Day 42 is still the DSA queue."
      }
    ],
    "code": {
      "file": "notes/java-examples/LldRateLimiter.java",
      "run": "java notes/java-examples/LldRateLimiter.java",
      "text": "/**\n * Fixed window, sliding window and token bucket behind one Limiter interface.\n * Each allow is synchronized on that limiter. main is one thread and calls proveLock.\n * Day 42 is the DSA queue, not these classes. This is not a distributed limiter.\n * Run: java notes/java-examples/LldRateLimiter.java\n * ArrayDeque: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/ArrayDeque.html\n */\nimport java.util.ArrayDeque;\nimport java.util.Deque;\n\npublic class LldRateLimiter {\n    public static void main(String[] args) {\n        Limiter fixed = new FixedWindow(2, 10);\n        System.out.println(\"fixed \" + fixed.allow(0) + \" \" + fixed.allow(1) + \" \" + fixed.allow(2) + \" \" + fixed.allow(10));\n        Limiter sliding = new SlidingWindow(2, 10);\n        System.out.println(\"slide \" + sliding.allow(0) + \" \" + sliding.allow(5) + \" \" + sliding.allow(9) + \" \" + sliding.allow(10));\n        Limiter bucket = new TokenBucket(2, 1);\n        System.out.println(\"bucket \" + bucket.allow(0) + \" \" + bucket.allow(0) + \" \" + bucket.allow(0) + \" \" + bucket.allow(2));\n        System.out.println(fixed.proveLock());\n    }\n}\n\ninterface Limiter {\n    boolean allow(int now);\n    String proveLock();\n}\n\n/** Count resets when the window id changes. A burst at the boundary can be twice the limit. */\nfinal class FixedWindow implements Limiter {\n    private final int limit;\n    private final int width;\n    private final Object lock = new Object();\n    private int window = Integer.MIN_VALUE;\n    private int used;\n    FixedWindow(int limit, int width) { this.limit = limit; this.width = width; }\n    public boolean allow(int now) {\n        synchronized (lock) {\n            int id = Math.floorDiv(now, width);\n            if (id != window) { window = id; used = 0; }\n            if (used >= limit) return false;\n            used++;\n            return true;\n        }\n    }\n    public String proveLock() {\n        synchronized (lock) { return \"limiter-lock held \" + Thread.holdsLock(lock); }\n    }\n}\n\n/** Keeps timestamps inside (now - width, now]. */\nfinal class SlidingWindow implements Limiter {\n    private final int limit;\n    private final int width;\n    private final Deque<Integer> hits = new ArrayDeque<>();\n    private final Object lock = new Object();\n    SlidingWindow(int limit, int width) { this.limit = limit; this.width = width; }\n    public boolean allow(int now) {\n        synchronized (lock) {\n            while (!hits.isEmpty() && hits.peekFirst() <= now - width) hits.removeFirst();\n            if (hits.size() >= limit) return false;\n            hits.addLast(now);\n            return true;\n        }\n    }\n    public String proveLock() {\n        synchronized (lock) { return \"limiter-lock held \" + Thread.holdsLock(lock); }\n    }\n}\n\n/** Capacity is the burst. One token arrives per time unit, up to capacity. */\nfinal class TokenBucket implements Limiter {\n    private final int capacity;\n    private final int perUnit;\n    private final Object lock = new Object();\n    private int tokens;\n    private int last;\n    private boolean started;\n    TokenBucket(int capacity, int perUnit) { this.capacity = capacity; this.perUnit = perUnit; }\n    public boolean allow(int now) {\n        synchronized (lock) {\n            if (!started) { tokens = capacity; last = now; started = true; }\n            else if (now > last) {\n                tokens = Math.min(capacity, tokens + (now - last) * perUnit);\n                last = now;\n            }\n            if (tokens <= 0) return false;\n            tokens--;\n            return true;\n        }\n    }\n    public String proveLock() {\n        synchronized (lock) { return \"limiter-lock held \" + Thread.holdsLock(lock); }\n    }\n}",
      "expected": "fixed true true false true\nslide true true false true\nbucket true true false true\nlimiter-lock held true"
    }
  },
  "lld-chess": {
    "why": "Chess at LLD depth is a piece hierarchy and a board that asks the piece, then applies the move only if it is legal. A senior answer makes the rook look along the path. A rook that jumps a piece is wrong even if the rank or file matches.",
    "sections": [
      {
        "id": "clarify",
        "title": "Clarify",
        "paragraphs": [
          "Ask which pieces, whether capture exists, and whether you must find check. This file has a king, a rook and a pawn on an otherwise small position. There is no capture: a destination that holds a piece is occupied, and the mover stays. There is no castling, no en passant, and no check search.",
          "A white pawn moves one rank forward and that is all. The double step from the home rank is a stated scope cut. It is not implemented, and the trace shows e2 to e4 rejected as illegal pawn. Path checking is implemented for the rook."
        ]
      },
      {
        "id": "entities",
        "title": "Entities and responsibilities",
        "paragraphs": [
          "Piece answers whether the move shape is legal and, for the rook, whether a square in between is blocked. The board owns the map from square to piece and is the only object that removes and puts.",
          "The king does not look past one square, so its path is empty. The pawn does not check a path because its only legal step is the next rank. The rook does. The rule lives on the rook, and the board calls it before it trusts tryMove."
        ]
      },
      {
        "id": "classes",
        "title": "Class design",
        "paragraphs": [
          "King, Rook and Pawn implement Piece. Board has a HashMap of squares. There is no Move object. A rejected move returns a string and does not change the map.",
          "move is synchronized. The demo is one thread. Colour is stored and used by the pawn. The rook's colour is not used, because there is no capture.",
          "Colour is on the piece. Only the pawn reads it. The rook's path check does not care which colour blocks the square."
        ]
      },
      {
        "id": "walk",
        "title": "Walk that matches the output",
        "paragraphs": [
          "e1 to e2 is occupied, because the white pawn is on e2. The king does not move. e1 to f2 is a king step and prints ok king e1 f2. a1 to a4 is blocked a3, because the pawn on a3 sits between a1 and a4. The rook stays on a1.",
          "a1 to h1 is then clear, because the king has left e1 and no other piece stands on the first rank. It prints ok rook a1 h1. e2 to e4 is illegal pawn, the double step this slice does not allow, and the pawn stays. e2 to e3 prints ok pawn e2 e3. board-lock held true follows."
        ]
      },
      {
        "id": "hard",
        "title": "The hard part",
        "paragraphs": [
          "The hard part is the path, not the shape. A rook on the same file is not enough. blocked walks every square strictly between from and to. a3 is between a1 and a4, so the move is refused and the board does not change.",
          "The destination is a different check. occupied is the board's rule and it runs before the path. This slice does not capture, so a piece on the destination is never taken.",
          "Check and checkmate are a search over the opponent's moves. They are not in this file. Do not describe them as if the main ran them."
        ]
      },
      {
        "id": "concurrency",
        "title": "Concurrency",
        "paragraphs": [
          "The demo is one thread. move and proveLock take the board lock so two moves cannot both pass an empty destination and both write it. The last line is board-lock held true.",
          "A real game is turn-based, so the lock is the turn. You still want it if the UI can deliver two clicks. This file does not start a second thread and does not print a race.",
          "A turn-based UI can still deliver two clicks. The lock is the turn, even though main is one thread."
        ]
      },
      {
        "id": "extensions",
        "title": "Extensions an interviewer often adds",
        "paragraphs": [
          "Capture is the usual next rule: if the destination holds the other colour, the path is clear, and the piece allows that landing, remove the other piece. Same colour stays occupied. That is a board rule plus a piece rule. It is not coded.",
          "The pawn double step, promotion, and en passant are the pawn interview. This page states the double step as a scope cut and shows it rejected. A bishop and a knight are new Piece classes. The board does not grow a switch.",
          "The video is a fuller chess LLD. Checkmate search is not in this output. The path block is."
        ]
      }
    ],
    "visual": "The rook on a1 cannot reach a4 because a pawn stands on a3. After the king leaves e1, the same rook can slide along the first rank to h1. The pawn on e2 may step to e3 and may not jump to e4.",
    "diagram": {
      "kind": "class",
      "title": "The board asks the piece, then moves the piece only if the answer is ok.",
      "boxes": [
        {
          "name": "Board",
          "fields": [
            "squares",
            "lock"
          ],
          "methods": [
            "move(from, to)"
          ]
        },
        {
          "name": "«interface» Piece",
          "fields": [],
          "methods": [
            "tryMove",
            "blocked"
          ]
        },
        {
          "name": "Rook",
          "fields": [
            "colour"
          ],
          "methods": [
            "blocked walks the path"
          ]
        },
        {
          "name": "King",
          "fields": [
            "colour"
          ],
          "methods": [
            "one square"
          ]
        },
        {
          "name": "Pawn",
          "fields": [
            "colour"
          ],
          "methods": [
            "one rank forward"
          ]
        }
      ],
      "relations": [
        "Board has Pieces on squares",
        "Rook implements Piece",
        "King implements Piece",
        "Pawn implements Piece"
      ]
    },
    "sequence": {
      "kind": "sequence",
      "steps": [
        "Caller -> Board: move(a1, a4)",
        "Board -> Rook: blocked(a1, a4)",
        "Rook --> Board: blocked a3",
        "Board --> Caller: blocked a3",
        "Caller -> Board: move(a1, h1)",
        "Board --> Caller: ok rook a1 h1"
      ]
    },
    "mistakes": [
      "A rook that checks only the rank or file and jumps a piece.",
      "Applying the move before the verdict.",
      "Coding a double pawn step and forgetting you called it out of scope.",
      "Searching for checkmate and claiming this main did it."
    ],
    "failures": [
      "A path check that includes the destination and then disagrees with the capture rule you add later.",
      "Two clicks that both move the same piece because the empty check was outside the lock.",
      "A pawn that can move backwards because colour was ignored."
    ],
    "tradeoffs": [
      {
        "choice": "Path check on the rook",
        "use": "The piece knows its geometry.",
        "avoid": "Every piece shares a ray caster. Then one helper can walk a delta, and the rook passes 0,1 or 1,0.",
        "alternative": "A shared ray method. This file keeps the walk on the rook so it is obvious."
      },
      {
        "choice": "No capture",
        "use": "The slice stays about path and shape.",
        "avoid": "The prompt says 'take the piece'. Then destination occupancy becomes a capture for the other colour.",
        "alternative": "A capture branch you state and test."
      },
      {
        "choice": "Strings for squares",
        "use": "e1 and a3 are readable in the trace.",
        "avoid": "You need arithmetic on every neighbour. Then a file and rank pair is clearer.",
        "alternative": "Two ints, and a print format for the trace."
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "Who decides that a move is applied?",
        "short": "The board, and only after occupied, blocked and tryMove all allow it.",
        "senior": "A rejected call leaves the map as it was. illegal pawn does not move the pawn. blocked a3 does not move the rook.",
        "followups": [
          {
            "q": "What does the piece return?",
            "a": "A string. ok means the shape is legal."
          },
          {
            "q": "Where is the map?",
            "a": "On the board, square text to piece."
          }
        ],
        "red": "Do not move the piece and then undo on failure."
      },
      {
        "level": "basic",
        "q": "What does the rook check that the king does not?",
        "short": "Every square strictly between the ends. The king only has a one-square shape, so its default blocked returns null.",
        "senior": "a1 to a4 prints blocked a3. The pawn on a3 is not the destination. It is in the way.",
        "followups": [
          {
            "q": "Does a1 to a2 need a path check?",
            "a": "The between-set is empty, so a clear adjacent rook move would pass the path. This trace does not print that one."
          },
          {
            "q": "Does the rook capture?",
            "a": "No. A piece on the destination is occupied, from the board, before the path."
          }
        ],
        "red": "Do not say a rook can jump."
      },
      {
        "level": "mid",
        "q": "Why is e2 to e4 illegal?",
        "short": "The pawn allows only one rank forward for white. Two ranks is the double step, and this slice does not implement it.",
        "senior": "The print is illegal pawn, and the later e2 to e3 succeeds. Say the cut. Do not imply the pawn may double-step because real chess does.",
        "followups": [
          {
            "q": "Why is e1 to e2 occupied rather than an illegal king move?",
            "a": "The pawn is already on e2. The board checks the destination first."
          },
          {
            "q": "Does the king then move?",
            "a": "Yes, e1 to f2, after that rejection."
          }
        ],
        "red": "Do not claim the double step works."
      },
      {
        "level": "mid",
        "q": "Why can the rook reach h1 on the second try?",
        "short": "Because the king has left e1, and the path along rank 1 is clear. The earlier a4 try failed and did not move the rook, so it is still on a1.",
        "senior": "blocked walks b1, c1, d1, e1, f1 and g1. None of them holds a piece after the king moves. The print is ok rook a1 h1.",
        "followups": [
          {
            "q": "What sat on e1 at the start?",
            "a": "The white king."
          },
          {
            "q": "What if the king had stayed?",
            "a": "The rook would print blocked e1 and stay on a1."
          }
        ],
        "red": "Do not say the first rook call partially moved it."
      },
      {
        "level": "senior",
        "q": "Where would capture go?",
        "short": "On the board, for 'destination holds the other colour', and on the piece, for whether that landing is a shape it can attack.",
        "senior": "A rook capture still needs a clear path. A king capture is one square. A pawn capture is diagonal, which this pawn refuses because a file change is illegal pawn. You would add that shape when you add capture, not before.",
        "followups": [
          {
            "q": "What about the same colour?",
            "a": "Stays occupied. You do not take your own piece."
          },
          {
            "q": "Is that coded?",
            "a": "No. The current destination rule is occupied for any piece."
          }
        ],
        "red": "Do not remove the piece on the destination in this file and call it capture."
      },
      {
        "level": "senior",
        "q": "Why is check not a method on the king?",
        "short": "Because check means the other side can attack the king's square. That is a search over the other pieces, using the same move rules, including paths.",
        "senior": "This file has no such search. A king that only knows its own step cannot answer. You would add a method on the board that asks every opposing piece.",
        "followups": [
          {
            "q": "Does the demo leave the king in check?",
            "a": "It does not look. Do not claim the position is legal beyond the moves it printed."
          },
          {
            "q": "What is the scope cut you should say unprompted?",
            "a": "No check, no castling, no en passant, no double pawn step. The path is in scope."
          }
        ],
        "red": "Do not say the king is safe because the method returned ok."
      },
      {
        "level": "senior",
        "q": "What does the lock actually protect?",
        "short": "The read of the destination and the path, together with the write of the two squares.",
        "senior": "Two moves could otherwise both see a square empty. The demo is one thread. proveLock prints board-lock held true. A turn-based UI still has two clicks.",
        "followups": [
          {
            "q": "Is HashMap the safety?",
            "a": "No. The lock is."
          },
          {
            "q": "What if you lock only the write?",
            "a": "Both callers can pass the empty check."
          }
        ],
        "red": "Do not call the board thread-safe because moves are 'obviously' sequential."
      },
      {
        "level": "scenario",
        "q": "The interviewer places a piece on a2 and asks for a1 to a4 again. What do you answer before typing?",
        "short": "blocked a2, if a2 is the first occupied square between them. The rook does not jump to the first blocker and stop on it, because this slice does not capture.",
        "senior": "You trace the between-squares in order. You do not re-check only the square next to the rook and ignore a3.",
        "followups": [
          {
            "q": "What if the blocker is the destination?",
            "a": "The board returns occupied, and blocked is not called."
          },
          {
            "q": "Does the mover move one square toward the blocker?",
            "a": "No."
          }
        ],
        "red": "Do not slide as far as you can unless the prompt asked for that."
      },
      {
        "level": "scenario",
        "q": "Add a knight. What do you not change?",
        "short": "The board's move method. A knight's blocked is the default null, and tryMove checks the L shape. It is allowed to jump, so the path walk must not be copied onto it.",
        "senior": "Putting the path walk in Board.move for every piece would make the knight illegal whenever something sits beside it. The rook keeps its own blocked.",
        "followups": [
          {
            "q": "Where does colour go?",
            "a": "On the knight, unused until capture exists."
          },
          {
            "q": "What does the demo do today?",
            "a": "It does not construct a knight."
          }
        ],
        "red": "Do not special-case the knight inside Board."
      },
      {
        "level": "scenario",
        "q": "The interviewer wants the pawn's double step after all. What is the smallest honest change?",
        "short": "Pawn.tryMove allows a delta of 2 only from rank 2 for white, and only if the square in between is empty. You delete the sentence that says the double step is out of scope.",
        "senior": "The current output's illegal pawn for e2 e4 would change, so the expected output changes with the rule. You do not keep the old line and describe a new rule.",
        "followups": [
          {
            "q": "What about a black pawn?",
            "a": "The sign of the delta flips. This file's black pawn would already fail the white-only check."
          },
          {
            "q": "What about en passant?",
            "a": "Still a separate rule. Do not smuggle it in."
          }
        ],
        "red": "Do not allow every two-rank pawn move."
      }
    ],
    "revision": [
      "The board applies a move only after occupied, blocked and tryMove.",
      "The rook on a1 cannot pass the pawn on a3.",
      "After the king leaves e1, a1 to h1 is clear.",
      "The pawn steps one rank. e2 to e4 is illegal. That double step is a scope cut.",
      "There is no capture and no check search.",
      "One lock covers the check and the write.",
      "A knight must not reuse the rook's path walk."
    ],
    "prompt": "Teach me the chess slice in LldChess.java. Explain why the rook stops for the pawn on a3, why e2 to e4 is illegal, and what was left out on purpose. Quiz me one question at a time. Do not call an API.",
    "docs": [
      {
        "title": "java.util.HashMap",
        "url": "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html"
      },
      {
        "title": "Java Language Specification 21, chapter 9 (Interfaces)",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-9.html"
      },
      {
        "title": "Java Language Specification 21, chapter 17 (Threads and Locks)",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html"
      }
    ],
    "videos": [
      {
        "kind": "video",
        "source": "YouTube",
        "channel": "Shubh Patel",
        "title": "Chess Game LLD in Java | UML, Move Strategies & Code Explained ♟️",
        "url": "https://www.youtube.com/watch?v=Fx6Z9Jfvk0o",
        "minutes": 50,
        "focus": "A fuller chess LLD. This page codes king, rook and pawn, and the rook checks that the path is clear. It does not search for check. The pawn double step is a stated scope cut."
      }
    ],
    "code": {
      "file": "notes/java-examples/LldChess.java",
      "run": "java notes/java-examples/LldChess.java",
      "text": "/**\n * King, rook and pawn. The rook refuses a move when any square strictly between from and to is occupied.\n * Capture, castling and a pawn's double step are not implemented. An illegal move does not change the board.\n * move is synchronized. main is one thread and calls proveLock.\n * Run: java notes/java-examples/LldChess.java\n * java.util.HashMap: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html\n */\nimport java.util.HashMap;\nimport java.util.Map;\n\npublic class LldChess {\n    public static void main(String[] args) {\n        Board board = new Board();\n        board.put(\"e1\", new King(\"white\"));\n        board.put(\"a1\", new Rook(\"white\"));\n        board.put(\"a3\", new Pawn(\"white\"));\n        board.put(\"e2\", new Pawn(\"white\"));\n        System.out.println(board.move(\"e1\", \"e2\"));\n        System.out.println(board.move(\"e1\", \"f2\"));\n        System.out.println(board.move(\"a1\", \"a4\"));\n        System.out.println(board.move(\"a1\", \"h1\"));\n        System.out.println(board.move(\"e2\", \"e4\"));\n        System.out.println(board.move(\"e2\", \"e3\"));\n        System.out.println(board.proveLock());\n    }\n}\n\ninterface Piece {\n    String name();\n    String tryMove(String from, String to);\n    default String blocked(String from, String to, Map<String, Piece> squares) { return null; }\n}\n\nfinal class King implements Piece {\n    private final String colour;\n    King(String colour) { this.colour = colour; }\n    public String name() { return \"king\"; }\n    public String tryMove(String from, String to) {\n        int file = Math.abs(to.charAt(0) - from.charAt(0));\n        int rank = Math.abs(to.charAt(1) - from.charAt(1));\n        return file <= 1 && rank <= 1 && (file + rank) > 0 ? \"ok king\" : \"illegal king\";\n    }\n}\n\nfinal class Rook implements Piece {\n    private final String colour;\n    Rook(String colour) { this.colour = colour; }\n    public String name() { return \"rook\"; }\n    public String tryMove(String from, String to) {\n        boolean sameFile = from.charAt(0) == to.charAt(0);\n        boolean sameRank = from.charAt(1) == to.charAt(1);\n        return sameFile ^ sameRank ? \"ok rook\" : \"illegal rook\";\n    }\n    public String blocked(String from, String to, Map<String, Piece> squares) {\n        if (from.charAt(0) != to.charAt(0) && from.charAt(1) != to.charAt(1)) return null;\n        int fileStep = Integer.compare(to.charAt(0), from.charAt(0));\n        int rankStep = Integer.compare(to.charAt(1), from.charAt(1));\n        char file = (char) (from.charAt(0) + fileStep);\n        char rank = (char) (from.charAt(1) + rankStep);\n        while (file != to.charAt(0) || rank != to.charAt(1)) {\n            String square = \"\" + file + rank;\n            if (squares.containsKey(square)) return \"blocked \" + square;\n            file = (char) (file + fileStep);\n            rank = (char) (rank + rankStep);\n        }\n        return null;\n    }\n}\n\nfinal class Pawn implements Piece {\n    private final String colour;\n    Pawn(String colour) { this.colour = colour; }\n    public String name() { return \"pawn\"; }\n    public String tryMove(String from, String to) {\n        if (from.charAt(0) != to.charAt(0)) return \"illegal pawn\";\n        int delta = to.charAt(1) - from.charAt(1);\n        if (\"white\".equals(colour) && delta == 1) return \"ok pawn\";\n        return \"illegal pawn\";\n    }\n}\n\nfinal class Board {\n    private final Map<String, Piece> squares = new HashMap<>();\n    private final Object lock = new Object();\n\n    void put(String square, Piece piece) { squares.put(square, piece); }\n\n    String move(String from, String to) {\n        synchronized (lock) {\n            Piece piece = squares.get(from);\n            if (piece == null) return \"empty \" + from;\n            if (squares.containsKey(to)) return \"occupied \" + to;\n            String blocked = piece.blocked(from, to, squares);\n            if (blocked != null) return blocked;\n            String verdict = piece.tryMove(from, to);\n            if (!verdict.startsWith(\"ok\")) return verdict;\n            squares.remove(from);\n            squares.put(to, piece);\n            return verdict + \" \" + from + \" \" + to;\n        }\n    }\n\n    String proveLock() {\n        synchronized (lock) { return \"board-lock held \" + Thread.holdsLock(lock); }\n    }\n}",
      "expected": "occupied e2\nok king e1 f2\nblocked a3\nok rook a1 h1\nillegal pawn\nok pawn e2 e3\nboard-lock held true"
    }
  },
  "lld-snake": {
    "why": "This page is the board game Snake and Ladder, not the arcade snake that eats food. A senior answer has a board, jumps that go up or down, an injected dice, an exact-landing rule, and a winner on the last cell.",
    "sections": [
      {
        "id": "clarify",
        "title": "Clarify",
        "paragraphs": [
          "Ask the board size, whether you must land exactly, and how the dice is supplied. This board has cells 1 to 10. Players start at 0, off the board. A roll that would pass 10 leaves the player where they were. The dice is a FixedDice with a fixed sequence, so the trace does not depend on random.",
          "A ladder's end is above its start. A snake's end is below its start. Two jumps may not share a start. A jump may not start on cell 10. Those checks run before the game, and the rejected ones are printed."
        ]
      },
      {
        "id": "entities",
        "title": "Entities and responsibilities",
        "paragraphs": [
          "Board owns the size and the map of jump starts to ends. addJump is the only writer, and it rejects a bad jump instead of storing it. Game owns the players, their positions, the dice, and whose turn it is.",
          "The dice does not know the board. A player does not apply their own jump. takeTurn rolls, adds, applies the exact-landing rule, then asks the board where that cell sends the player.",
          "The winner flag is on the game. The board does not know whose turn it is."
        ]
      },
      {
        "id": "classes",
        "title": "Class design",
        "paragraphs": [
          "Game has a Board and a Dice. FixedDice implements Dice. Board has a HashMap of jumps. There is no arcade body, no food, and no grid of coordinates.",
          "takeTurn is synchronized on the turn lock. The players alternate because turn is an index into the player array. The winner is the first player whose landed cell is 10.",
          "FixedDice implements Dice. The game never constructs a random source, so the expected output can be exact."
        ]
      },
      {
        "id": "walk",
        "title": "Walk that matches the output",
        "paragraphs": [
          "ok ladder 2 -> 8 and ok snake 9 -> 4 are stored. reject overlap 2 refuses a second jump from 2. reject start on last 10 refuses a snake that would start on the winning cell.",
          "P1 rolls 2, goes from 0 to 2, and jumps to 8. P2 rolls 3 and goes from 0 to 3, with no jump. P1 rolls 3 from 8, 11 is past 10, so the line is from 8 to 8 stay. P2 rolls 5 and goes from 3 to 8. P1 rolls 1, goes from 8 to 9, and the snake jumps to 4. P2 rolls 2, goes from 8 to 10, and that is the exact landing. winner P2. turn-lock held true follows.",
          "The snake went down, from 9 to 4. The ladder went up, from 2 to 8. Nobody grew a tail. There is no food on this board."
        ]
      },
      {
        "id": "hard",
        "title": "The hard part",
        "paragraphs": [
          "The hard part is the jump after the roll, and the exact landing before the jump. You add the roll first. If that cell is past the last cell, you do not move and you do not look for a jump. If it is a jump start, you replace the cell with the end.",
          "Validation is the other half. A snake that climbed, a ladder that descended, two jumps from the same cell, or a jump off the winning cell would make the rest of the rules arguable. addJump refuses them before play.",
          "The winner is the landed cell, after the jump. A jump that ended on 10 would win. This trace wins by an exact roll, not by a jump."
        ]
      },
      {
        "id": "concurrency",
        "title": "Concurrency",
        "paragraphs": [
          "The demo is one thread. takeTurn is synchronized, so a roll and the jump cannot interleave with another player's roll. proveTurnLock prints turn-lock held true on that monitor. main calls it after the winner.",
          "Two clients pressing roll at once are the production case. They take this lock, or the server accepts one roll per turn and rejects the other. This file does not start a second thread and does not print a race."
        ]
      },
      {
        "id": "extensions",
        "title": "Extensions an interviewer often adds",
        "paragraphs": [
          "A board of 100 is the same class with last = 100 and more jumps. The trace would be longer, so this page uses 10 and says so. Extra players are more names in the constructor.",
          "A rule that bounces the extra pips backwards, instead of staying, is a different takeTurn. You say you are replacing the stay rule. You do not leave the stay line in the output and describe a bounce.",
          "The Shubh Patel video is this board game, with ladders as well as snakes. This page's jumps are the two that were accepted, on a board of 10, with the exact-landing rule."
        ]
      }
    ],
    "visual": "A strip of cells from 1 to 10. Landing on 2 climbs to 8. Landing on 9 falls to 4. A roll past 10 does not move the token. The second player reaches 10 and wins.",
    "diagram": {
      "kind": "class",
      "title": "The board owns jumps. The game owns turns and the dice.",
      "boxes": [
        {
          "name": "Game",
          "fields": [
            "board",
            "dice",
            "players",
            "positions",
            "turnLock"
          ],
          "methods": [
            "takeTurn()"
          ]
        },
        {
          "name": "Board",
          "fields": [
            "last",
            "jumps"
          ],
          "methods": [
            "addJump",
            "land"
          ]
        },
        {
          "name": "«interface» Dice",
          "fields": [],
          "methods": [
            "roll()"
          ]
        },
        {
          "name": "FixedDice",
          "fields": [
            "rolls",
            "index"
          ],
          "methods": [
            "roll()"
          ]
        }
      ],
      "relations": [
        "Game has a Board",
        "Game has a Dice",
        "FixedDice implements Dice",
        "Board has jump starts mapped to ends"
      ]
    },
    "sequence": {
      "kind": "sequence",
      "steps": [
        "Caller -> Game: takeTurn",
        "Game -> Dice: roll()",
        "Dice --> Game: 2",
        "Game -> Board: land(2)",
        "Board --> Game: 8",
        "Game --> Caller: P1 roll 2 from 0 to 2 jump 8",
        "Caller -> Game: takeTurn",
        "Game --> Caller: winner P2"
      ]
    },
    "mistakes": [
      "Coding the arcade snake, with food and a growing body, under the title Snake and Ladder.",
      "Applying a jump when the roll already passed the last cell.",
      "Allowing two jumps to start on the same cell.",
      "Using a random dice and then pasting one run as the expected output."
    ],
    "failures": [
      "A snake stored with the ends swapped, so the player climbs a snake.",
      "A turn counter that is not advanced on a stay, so the same player rolls forever at the end.",
      "Two requests both rolling the same dice index."
    ],
    "tradeoffs": [
      {
        "choice": "Board of 10",
        "use": "Every rule appears in a short trace.",
        "avoid": "The interviewer wants the classic 100 and a picture of many jumps. The class already takes the size.",
        "alternative": "last = 100 and a longer injected dice."
      },
      {
        "choice": "Stay when the roll passes 10",
        "use": "The usual exact-landing rule, and the trace shows it.",
        "avoid": "The prompt says the extra pips bounce backwards.",
        "alternative": "A backward step you state and print."
      },
      {
        "choice": "Injected dice",
        "use": "The test can replay the game.",
        "avoid": "You are showing a live game. Then the dice is a boundary and the test still injects one.",
        "alternative": "java.util.Random behind the same Dice interface, not in this main."
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What game is this file?",
        "short": "Snake and Ladder on cells 1 to 10. Players start at 0. There is no food and no growing body.",
        "senior": "A ladder goes to a higher cell. A snake goes to a lower cell. The accepted jumps are 2 to 8 and 9 to 4.",
        "followups": [
          {
            "q": "What does reject overlap 2 mean?",
            "a": "A jump from 2 was already stored."
          },
          {
            "q": "What does reject start on last 10 mean?",
            "a": "Cell 10 is the win cell. A jump may not start there."
          }
        ],
        "red": "Do not describe an arcade snake."
      },
      {
        "level": "basic",
        "q": "What happens if the roll would pass 10?",
        "short": "The player stays. The line says from and to the same cell, and the word stay. The dice is still consumed and the turn advances.",
        "senior": "P1 on 8 rolls 3. 11 is past 10, so the print is P1 roll 3 from 8 to 8 stay. The snake on 9 is not consulted, because the player did not land on 9.",
        "followups": [
          {
            "q": "Who wins, and how?",
            "a": "P2, by rolling 2 from 8 to 10. That is an exact landing, not a jump."
          },
          {
            "q": "Where is the dice sequence?",
            "a": "FixedDice, 2, 3, 3, 5, 1, 2."
          }
        ],
        "red": "Do not move the token past the last cell."
      },
      {
        "level": "mid",
        "q": "When is the jump applied?",
        "short": "After the roll lands on a cell that is on the board, and only if that cell is a jump start.",
        "senior": "P1's first roll lands on 2 and the board sends them to 8. P1's later roll lands on 9 and the board sends them to 4. A roll that stays does not call the jump.",
        "followups": [
          {
            "q": "Can a jump start on 10?",
            "a": "No. addJump rejects it."
          },
          {
            "q": "Can two jumps start on one cell?",
            "a": "No. The second add from 2 is rejected."
          }
        ],
        "red": "Do not jump and then add the roll."
      },
      {
        "level": "mid",
        "q": "Who owns the rule that a snake goes down?",
        "short": "Board.addJump. A snake whose end is above its start is rejected. A ladder whose end is below its start is rejected.",
        "senior": "The stored snake is 9 to 4. The stored ladder is 2 to 8. The game does not re-check the direction on each turn. It trusts the map the board accepted.",
        "followups": [
          {
            "q": "What if the ends were equal?",
            "a": "reject bad, because start == end."
          },
          {
            "q": "Does land() know the words snake and ladder?",
            "a": "No. It only maps a cell to an end. The kind was checked at insert time."
          }
        ],
        "red": "Do not let the game special-case a negative jump that the board should have refused."
      },
      {
        "level": "senior",
        "q": "Why is the dice an interface?",
        "short": "So the sequence is a test double. The game asks roll() and does not construct a random source.",
        "senior": "FixedDice walks an array. A live dice would be another class. The expected output would be illegal if this main used Random.",
        "followups": [
          {
            "q": "What if the array runs out?",
            "a": "It throws. The scripted game ends on the winner first."
          },
          {
            "q": "Is the dice thread-safe?",
            "a": "The index moves inside takeTurn, which holds the turn lock. A dice used outside that lock would need its own rule."
          }
        ],
        "red": "Do not demo one random run and call it the spec."
      },
      {
        "level": "senior",
        "q": "What does the lock cover?",
        "short": "The roll, the position write, the jump, and the winner flag. That is one turn.",
        "senior": "The demo is one thread. proveTurnLock prints turn-lock held true. Two clients must not both execute that block. The expected lines are one game, not a race.",
        "followups": [
          {
            "q": "What is the invariant?",
            "a": "One player moves per turn, and the winner does not move again."
          },
          {
            "q": "What if takeTurn is called after the winner?",
            "a": "It returns done. The main loop stops on finished() first."
          }
        ],
        "red": "Do not lock only the print."
      },
      {
        "level": "senior",
        "q": "How is a board of 100 the same design?",
        "short": "Pass 100 as last, add the jumps, and inject a dice long enough to finish or to show the rule you care about.",
        "senior": "The exact-landing check compares with board.last. The jump map does not know the size except through addJump's range check. You do not copy the class.",
        "followups": [
          {
            "q": "What gets noisier?",
            "a": "The trace. That is why this page uses 10."
          },
          {
            "q": "Do the overlap rules change?",
            "a": "No."
          }
        ],
        "red": "Do not hard-code 10 inside takeTurn. It is not hard-coded. The board holds it."
      },
      {
        "level": "scenario",
        "q": "The interviewer wants a bounce: a roll of 3 from 8 ends on 9, because 11 bounces back one. What do you change?",
        "short": "The stay branch in takeTurn. You say you are replacing the exact-landing stay. The printed stay line would disappear for that roll.",
        "senior": "You still apply a jump only to the cell you actually finish on. You do not also keep the stay behaviour.",
        "followups": [
          {
            "q": "Does addJump change?",
            "a": "No."
          },
          {
            "q": "What must the test do?",
            "a": "A new expected line. You do not describe a bounce while printing stay."
          }
        ],
        "red": "Do not implement both rules."
      },
      {
        "level": "scenario",
        "q": "Two players would land on the same cell. Is that allowed?",
        "short": "Yes in this file. There is no 'send the other player home' rule. P2 goes to 8 while P1 is also on 8, before P1's next turn leaves.",
        "senior": "If the interviewer adds that rule, it is a check after the landing, inside the same lock, and it needs a printed result. It is not in this output.",
        "followups": [
          {
            "q": "Can both win?",
            "a": "No. The first landed cell equal to last sets the winner, and the loop stops."
          },
          {
            "q": "Where would the kick happen?",
            "a": "At the end of takeTurn, before releasing the lock."
          }
        ],
        "red": "Do not claim the tokens block each other."
      },
      {
        "level": "scenario",
        "q": "A ladder and a snake are chained: 2 goes to 8, and 8 goes to 3. What does this board do?",
        "short": "One jump. land() looks up the cell you rolled, once. It does not look up the destination.",
        "senior": "Chained jumps are a product rule you must state. A loop in the map would otherwise spin if you looked up until stable. This file will not loop, and it also will not follow the chain.",
        "followups": [
          {
            "q": "Does addJump allow the second start?",
            "a": "Yes, if the starts differ. Overlap is about starts, not about an end that is someone else's start."
          },
          {
            "q": "What should you say?",
            "a": "I apply one jump. Tell me if you want me to follow the chain, and I will guard against a cycle."
          }
        ],
        "red": "Do not recurse without a visited set."
      }
    ],
    "revision": [
      "Board of 10. Players start at 0. This is Snake and Ladder, not the arcade game.",
      "Ladder 2 goes to 8. Snake 9 goes to 4. A second start at 2 is rejected. A start at 10 is rejected.",
      "A roll past 10 stays. P1's roll of 3 from 8 stays.",
      "A jump is applied after a legal landing. P1 falls from 9 to 4.",
      "P2 wins by landing on 10.",
      "The dice is injected. takeTurn holds one lock.",
      "A board of 100 is the same class with a larger last."
    ],
    "prompt": "Teach me the Snake and Ladder game in LldSnake.java. Explain the board of 10, exact landing, snakes, ladders, and the injected dice. Do not describe an arcade snake. Quiz me one question at a time. Do not call an API.",
    "docs": [
      {
        "title": "java.util.HashMap",
        "url": "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html"
      },
      {
        "title": "Java Language Specification 21, chapter 17 (Threads and Locks)",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html"
      }
    ],
    "videos": [
      {
        "kind": "video",
        "source": "YouTube",
        "channel": "Shubh Patel",
        "title": "Snakes and Ladders LLD in Java | UML, Extensible Design & Code Explained",
        "url": "https://www.youtube.com/watch?v=L7hvkK188Ek",
        "minutes": 43,
        "focus": "A snakes-and-ladders LLD with jumps. This page is a board of 10, exact landing, one ladder, one snake, and a fixed dice. The video may use a larger board and more jumps than the printed game."
      }
    ],
    "code": {
      "file": "notes/java-examples/LldSnake.java",
      "run": "java notes/java-examples/LldSnake.java",
      "text": "/**\n * Snake and Ladder on a board of 10 cells, numbered 1 to 10. Players start at 0, off the board.\n * A ladder start is lower than its end. A snake start is higher than its end.\n * Two jumps may not share a start. A jump may not start on cell 10.\n * Exact landing: position + roll past 10 leaves the player where they were.\n * The dice is injected. takeTurn is synchronized so one roll and the following jump cannot interleave.\n * The main method is one thread and also calls proveTurnLock.\n * Run: java notes/java-examples/LldSnake.java\n * java.util.HashMap: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html\n */\nimport java.util.HashMap;\nimport java.util.Map;\n\npublic class LldSnake {\n    public static void main(String[] args) {\n        Board board = new Board(10);\n        System.out.println(board.addJump(\"ladder\", 2, 8));\n        System.out.println(board.addJump(\"snake\", 9, 4));\n        System.out.println(board.addJump(\"ladder\", 2, 5));\n        System.out.println(board.addJump(\"snake\", 10, 1));\n        Game game = new Game(board, new FixedDice(2, 3, 3, 5, 1, 2), \"P1\", \"P2\");\n        while (!game.finished()) System.out.println(game.takeTurn());\n        System.out.println(game.winnerLine());\n        System.out.println(game.proveTurnLock());\n    }\n}\n\ninterface Dice { int roll(); }\n\nfinal class FixedDice implements Dice {\n    private final int[] rolls;\n    private int index;\n    FixedDice(int... rolls) { this.rolls = rolls; }\n    public int roll() { return rolls[index++]; }\n}\n\nfinal class Board {\n    final int last;\n    private final Map<Integer, Integer> jumps = new HashMap<>();\n\n    Board(int last) { this.last = last; }\n\n    String addJump(String kind, int start, int end) {\n        if (start == last) return \"reject start on last \" + start;\n        if (start < 1 || end < 1 || start > last || end > last || start == end) return \"reject bad \" + start;\n        if (\"ladder\".equals(kind) && end < start) return \"reject ladder down \" + start;\n        if (\"snake\".equals(kind) && end > start) return \"reject snake up \" + start;\n        if (jumps.containsKey(start)) return \"reject overlap \" + start;\n        jumps.put(start, end);\n        return \"ok \" + kind + \" \" + start + \" -> \" + end;\n    }\n\n    int land(int cell) {\n        return jumps.getOrDefault(cell, cell);\n    }\n}\n\nfinal class Game {\n    private final Board board;\n    private final Dice dice;\n    private final String[] players;\n    private final int[] at;\n    private final Object turnLock = new Object();\n    private int turn;\n    private String winner;\n\n    Game(Board board, Dice dice, String... players) {\n        this.board = board;\n        this.dice = dice;\n        this.players = players;\n        this.at = new int[players.length];\n    }\n\n    boolean finished() { return winner != null; }\n\n    String takeTurn() {\n        synchronized (turnLock) {\n            if (winner != null) return \"done\";\n            int i = turn % players.length;\n            String player = players[i];\n            int roll = dice.roll();\n            int from = at[i];\n            int raw = from + roll;\n            if (raw > board.last) {\n                turn++;\n                return player + \" roll \" + roll + \" from \" + from + \" to \" + from + \" stay\";\n            }\n            int landed = board.land(raw);\n            at[i] = landed;\n            turn++;\n            String line = player + \" roll \" + roll + \" from \" + from + \" to \" + raw;\n            if (landed != raw) line += \" jump \" + landed;\n            if (landed == board.last) winner = player;\n            return line;\n        }\n    }\n\n    String winnerLine() { return \"winner \" + winner; }\n\n    String proveTurnLock() {\n        synchronized (turnLock) {\n            return \"turn-lock held \" + Thread.holdsLock(turnLock);\n        }\n    }\n}",
      "expected": "ok ladder 2 -> 8\nok snake 9 -> 4\nreject overlap 2\nreject start on last 10\nP1 roll 2 from 0 to 2 jump 8\nP2 roll 3 from 0 to 3\nP1 roll 3 from 8 to 8 stay\nP2 roll 5 from 3 to 8\nP1 roll 1 from 8 to 9 jump 4\nP2 roll 2 from 8 to 10\nwinner P2\nturn-lock held true"
    }
  },
  "lld-library": {
    "why": "A library round is about copies, not titles. A senior answer separates the title from the copy a member actually borrows, states the due rule, and charges a late fine from that rule. Two members cannot hold one copy.",
    "sections": [
      {
        "id": "clarify",
        "title": "Clarify",
        "paragraphs": [
          "Ask whether you lend a title or a copy, how due dates work, and what a late return costs. This file lends a copy. The title is Clean Code, with copies C1 and C2. Due is the borrow day plus 7. The fine is one unit per day late, and zero when the copy comes back on or before the due day.",
          "There is no hold queue and no reservation. A second borrow of a copy that is out is rejected. The clock is the day argument, not the wall clock."
        ]
      },
      {
        "id": "entities",
        "title": "Entities and responsibilities",
        "paragraphs": [
          "The library owns the map from copy id to title, the set of members, and the open loans. A loan owns the member and the due day. The title does not own the loan. The copy does, through the loan map keyed by copy id.",
          "borrow is the only method that creates a loan, and it refuses an unknown copy, an unknown member, and a copy that is already out. giveBack refuses a member who does not hold that copy.",
          "Returning a copy deletes the loan. It does not delete the copy from the catalogue."
        ]
      },
      {
        "id": "classes",
        "title": "Class design",
        "paragraphs": [
          "Library has copies, loans and members. Loan is the open borrow. There is no separate Title class. The title is the value in the copy map, which is enough to print the name without a class that would have no behaviour yet.",
          "borrow and giveBack share one lock. Two desks cannot both lend C1.",
          "An empty Title class is not here. The title string is the value in the copy map until a title has behaviour of its own."
        ]
      },
      {
        "id": "walk",
        "title": "Walk that matches the output",
        "paragraphs": [
          "M1 borrows C1 on day 1. Due is 8. M2 is rejected: already out C1. M1 borrows the other copy, C2, on day 2, due 9. That is the point of a second copy.",
          "M1 returns C1 on day 10. Due was 8, so the fine is 2. M1 returns C2 on day 9, which is the due day, so the fine is 0. M2 then borrows C1 on day 11, due 18. loan-lock held true follows.",
          "M1 holding both copies is legal in this slice. A per-member limit is an extension, not the current rule."
        ]
      },
      {
        "id": "hard",
        "title": "The hard part",
        "paragraphs": [
          "The hard part is the copy. If you key the loan by title, the second copy does not exist and M1 cannot borrow Clean Code twice. The loan key is the copy id. The title is printed so a human can see what C1 is.",
          "The fine is max(0, day - due). There is no grace day and no cap. Day 10 against due 8 is 2. Day 9 against due 9 is 0. Say the rule before you code a more complicated fee.",
          "Returning someone else's copy is rejected. The loan remembers the member."
        ]
      },
      {
        "id": "concurrency",
        "title": "Concurrency",
        "paragraphs": [
          "The demo is one thread. borrow and giveBack take the library lock, so the check 'is this copy out' and the insert of the loan cannot split. proveLock prints loan-lock held true.",
          "Two desks are the production case. They use this lock, or a database unique constraint on the open loan. This file does not print a race.",
          "A unique constraint on the open loan would be the database form of this lock. The file is the in-memory form."
        ]
      },
      {
        "id": "extensions",
        "title": "Extensions an interviewer often adds",
        "paragraphs": [
          "A reservation queue is a list per copy, served when giveBack removes the loan. It is not in this file. A hold that expires is the booking page's idea, not this one.",
          "A member borrow limit is a count of that member's loans, checked inside borrow, under the same lock. A fine that depends on the title is a policy, the same shape as the parking fee, once you have more than one rate.",
          "The video may add a hold queue or more of the catalogue. This output is two copies, one title, and the fines 2 and 0."
        ]
      }
    ],
    "visual": "One title, two copies. C1 goes out to M1 and comes back late. C2 goes out to the same member and comes back on the due day. M2 cannot take C1 until it is back.",
    "diagram": {
      "kind": "class",
      "title": "A loan is on a copy. The title is what the copy is a copy of.",
      "boxes": [
        {
          "name": "Library",
          "fields": [
            "copyTitle",
            "loans",
            "members",
            "lock"
          ],
          "methods": [
            "borrow(copy, member, day)",
            "giveBack(copy, member, day)"
          ]
        },
        {
          "name": "Loan",
          "fields": [
            "member",
            "due"
          ],
          "methods": []
        }
      ],
      "relations": [
        "Library has Loans keyed by copy id",
        "Library maps a copy id to a title",
        "A Loan belongs to one member"
      ]
    },
    "sequence": {
      "kind": "sequence",
      "steps": [
        "Caller -> Library: borrow(C1, M1, day 1)",
        "Library --> Caller: borrowed C1 Clean Code due 8",
        "Caller -> Library: borrow(C1, M2, day 2)",
        "Library --> Caller: already out C1",
        "Caller -> Library: giveBack(C1, M1, day 10)",
        "Library --> Caller: returned C1 fine 2"
      ]
    },
    "mistakes": [
      "Keying the loan by title, so the second copy cannot be borrowed.",
      "Charging a fine on the due day.",
      "Using the wall clock.",
      "Letting any member return any copy."
    ],
    "failures": [
      "Two desks lending the last copy. The lock, or a unique constraint, is the fix.",
      "A fine that goes negative because the subtraction was reversed.",
      "A return that deletes the copy instead of the loan, so the catalogue shrinks."
    ],
    "tradeoffs": [
      {
        "choice": "Copy id as the loan key",
        "use": "Two copies of one title are real.",
        "avoid": "You only ever have one copy. Then the title id is the copy id, and you say so.",
        "alternative": "One id, documented as both."
      },
      {
        "choice": "Fine equals days late",
        "use": "The rule fits in one sentence and the trace checks it.",
        "avoid": "The library has a cap or a grace period. Then the policy changes, and the trace changes.",
        "alternative": "A FinePolicy, when you have a second rule."
      },
      {
        "choice": "No reservation queue",
        "use": "The prompt of this slice did not ask who waits.",
        "avoid": "The interviewer adds a wait list. Then giveBack offers the copy to the head of the queue.",
        "alternative": "A deque per copy."
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What is borrowed, the title or the copy?",
        "short": "The copy. C1 and C2 are both Clean Code, and each has its own loan.",
        "senior": "M1 borrows C1 and then C2. M2 cannot borrow C1 while that loan exists. The title string is only printed.",
        "followups": [
          {
            "q": "What is the due rule?",
            "a": "Borrow day plus 7."
          },
          {
            "q": "What is the fine rule?",
            "a": "max(0, return day - due), one unit per day."
          }
        ],
        "red": "Do not lend the title as if it were the object on the shelf."
      },
      {
        "level": "basic",
        "q": "Why is M2 rejected?",
        "short": "C1 already has a loan. already out C1 is that invariant.",
        "senior": "The copy is still in the catalogue. The loan is the reason. A missing member or a missing copy would print unknown instead.",
        "followups": [
          {
            "q": "When can M2 borrow C1?",
            "a": "After M1 returns it. The last borrow is M2 on day 11, due 18."
          },
          {
            "q": "Does returning C2 free C1?",
            "a": "No. Each loan is its own copy."
          }
        ],
        "red": "Do not delete the book to mark it out."
      },
      {
        "level": "mid",
        "q": "Why is the fine 2 for C1 and 0 for C2?",
        "short": "C1 was due on 8 and came back on 10. C2 was due on 9 and came back on 9. The due day is not late.",
        "senior": "The subtraction is day - due, then max with 0. There is no grace day in this file.",
        "followups": [
          {
            "q": "Who owes the fine?",
            "a": "The member on the loan. The print does not store a balance. It reports the number."
          },
          {
            "q": "What if they return early?",
            "a": "Fine 0. The loan is still removed."
          }
        ],
        "red": "Do not charge a fine for the days the book was allowed to be out."
      },
      {
        "level": "mid",
        "q": "Who may return a copy?",
        "short": "The member on the loan. Another member gets not borrowed.",
        "senior": "giveBack checks the member before it computes the fine. It does not transfer the loan.",
        "followups": [
          {
            "q": "What if the copy was never out?",
            "a": "not borrowed, because there is no loan."
          },
          {
            "q": "Does the title matter at return time?",
            "a": "No. The copy id is the key."
          }
        ],
        "red": "Do not let the desk clerk clear a loan without the member check, unless you add a staff override and say so."
      },
      {
        "level": "senior",
        "q": "Why is a Title class absent?",
        "short": "Because the title has no behaviour yet. The copy map stores the name. A class appears when a title has its own rules, such as a fine rate or a reservation policy.",
        "senior": "Adding an empty Title object would not protect the invariant. The invariant is one open loan per copy.",
        "followups": [
          {
            "q": "What would you add first?",
            "a": "A borrow limit per member, or a queue. Both are behaviour."
          },
          {
            "q": "Where is the name used?",
            "a": "In the borrow line: borrowed C1 Clean Code due 8."
          }
        ],
        "red": "Do not add classes that only rename a string."
      },
      {
        "level": "senior",
        "q": "What does the lock cover?",
        "short": "The check that the copy is free and the insert of the loan, and the same for return.",
        "senior": "The demo is one thread. proveLock prints loan-lock held true. Two desks need this lock or a unique constraint. A HashMap does not provide it.",
        "followups": [
          {
            "q": "What if you lock only the insert?",
            "a": "Both desks can pass the containsKey check."
          },
          {
            "q": "Is the member map in the same lock?",
            "a": "Yes, because borrow reads it before inserting the loan."
          }
        ],
        "red": "Do not say the single-threaded demo proves the desks are safe. The lock is what you point at."
      },
      {
        "level": "senior",
        "q": "What is a reservation, and why is it not here?",
        "short": "A queue of members who want a copy that is out. giveBack would offer it to the head instead of marking it free for anyone.",
        "senior": "This file marks the copy free by deleting the loan. The next borrow is whoever calls next. The video may show the queue. The output does not.",
        "followups": [
          {
            "q": "Where would the queue live?",
            "a": "On the library, keyed by copy id, beside the loans."
          },
          {
            "q": "What must be inside the lock?",
            "a": "The pop of the queue and the creation of the new loan."
          }
        ],
        "red": "Do not describe a wait list as if M2 had been queued."
      },
      {
        "level": "scenario",
        "q": "The interviewer adds a third copy and a limit of one book per member. What fails in the current trace?",
        "short": "M1 borrows both C1 and C2. A limit of one would reject the second borrow.",
        "senior": "You count the member's open loans inside borrow, under the lock. The due rule does not change. The expected output changes, and you say so.",
        "followups": [
          {
            "q": "Does the fine change?",
            "a": "No."
          },
          {
            "q": "What about two copies returned the same day?",
            "a": "The count drops in giveBack, still under the lock."
          }
        ],
        "red": "Do not enforce the limit only in the UI."
      },
      {
        "level": "scenario",
        "q": "A book is returned damaged. Where does that go?",
        "short": "Not in the fine formula, unless you extend it. Damage is a different charge, recorded on the return, with its own amount.",
        "senior": "The current giveBack only knows days. You would add an argument or a second method and a printed line. You would not hide the damage fee inside max(0, day - due).",
        "followups": [
          {
            "q": "Does the copy stay in the catalogue?",
            "a": "You decide. A withdrawn copy is removed from copyTitle under the lock, after the loan is closed."
          },
          {
            "q": "Is that in the output?",
            "a": "No."
          }
        ],
        "red": "Do not overload the late fine."
      },
      {
        "level": "scenario",
        "q": "The due day is a Sunday and the library is closed. What do you need before coding?",
        "short": "A calendar, or a statement that days are library days already. This file treats the int as the rule. It does not know weekends.",
        "senior": "If they want the next open day, you inject a function from day to due day. You do not call the real clock and you do not hard-code a Sunday.",
        "followups": [
          {
            "q": "What stays the same?",
            "a": "One loan per copy, and the member check."
          },
          {
            "q": "What must the test pass?",
            "a": "A day you call Sunday, and the due day you claim."
          }
        ],
        "red": "Do not add a weekend table you cannot explain."
      }
    ],
    "revision": [
      "A title has copies. Loans are keyed by copy id.",
      "Due is borrow day plus 7. Fine is days late, and the due day costs 0.",
      "C1 comes back on day 10 with fine 2. C2 comes back on day 9 with fine 0.",
      "The same member can borrow two copies. Another member cannot take a copy that is out.",
      "One lock covers borrow and giveBack.",
      "There is no reservation queue in this file.",
      "The day number is an argument."
    ],
    "prompt": "Teach me the library in LldLibrary.java. Explain copy versus title, the due rule, and the fine. Use the printed lines. Quiz me one question at a time. Do not call an API.",
    "docs": [
      {
        "title": "java.util.HashMap",
        "url": "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html"
      },
      {
        "title": "Java Language Specification 21, chapter 17 (Threads and Locks)",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html"
      }
    ],
    "videos": [
      {
        "kind": "video",
        "source": "YouTube",
        "channel": "Jhabar Singh Bhati",
        "title": "Library Management System LLD | System Design Interview (Step-by-Step UML + Code)",
        "url": "https://www.youtube.com/watch?v=diaZDSR5N7g",
        "minutes": 13,
        "focus": "A library LLD with a class diagram. This page separates a title from its copies, borrows one copy, and charges one unit per late day. A hold queue is not in the output."
      }
    ],
    "code": {
      "file": "notes/java-examples/LldLibrary.java",
      "run": "java notes/java-examples/LldLibrary.java",
      "text": "/**\n * A title has copies. A member borrows one copy. Due is borrow day + 7. Fine is one unit per late day.\n * borrow and giveBack share one lock. main is one thread and calls proveLock.\n * Run: java notes/java-examples/LldLibrary.java\n * java.util.HashMap: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html\n */\nimport java.util.HashMap;\nimport java.util.Map;\n\npublic class LldLibrary {\n    public static void main(String[] args) {\n        Library library = new Library();\n        library.addTitle(\"Clean Code\");\n        library.addCopy(\"Clean Code\", \"C1\");\n        library.addCopy(\"Clean Code\", \"C2\");\n        library.addMember(\"M1\");\n        library.addMember(\"M2\");\n        System.out.println(library.borrow(\"C1\", \"M1\", 1));\n        System.out.println(library.borrow(\"C1\", \"M2\", 2));\n        System.out.println(library.borrow(\"C2\", \"M1\", 2));\n        System.out.println(library.giveBack(\"C1\", \"M1\", 10));\n        System.out.println(library.giveBack(\"C2\", \"M1\", 9));\n        System.out.println(library.borrow(\"C1\", \"M2\", 11));\n        System.out.println(library.proveLock());\n    }\n}\n\nfinal class Library {\n    private final Map<String, String> copyTitle = new HashMap<>();\n    private final Map<String, Loan> loans = new HashMap<>();\n    private final Map<String, Boolean> members = new HashMap<>();\n    private final Object lock = new Object();\n\n    void addTitle(String title) { copyTitle.putIfAbsent(\"title:\" + title, title); }\n    void addCopy(String title, String copyId) { copyTitle.put(copyId, title); }\n    void addMember(String id) { members.put(id, true); }\n\n    String borrow(String copyId, String member, int day) {\n        synchronized (lock) {\n            if (!copyTitle.containsKey(copyId) || !members.containsKey(member)) return \"unknown\";\n            if (loans.containsKey(copyId)) return \"already out \" + copyId;\n            int due = day + 7;\n            loans.put(copyId, new Loan(member, due));\n            return \"borrowed \" + copyId + \" \" + copyTitle.get(copyId) + \" due \" + due;\n        }\n    }\n\n    String giveBack(String copyId, String member, int day) {\n        synchronized (lock) {\n            Loan loan = loans.get(copyId);\n            if (loan == null || !loan.member.equals(member)) return \"not borrowed \" + copyId;\n            int late = Math.max(0, day - loan.due);\n            loans.remove(copyId);\n            return \"returned \" + copyId + \" fine \" + late;\n        }\n    }\n\n    String proveLock() {\n        synchronized (lock) { return \"loan-lock held \" + Thread.holdsLock(lock); }\n    }\n\n    static final class Loan {\n        final String member;\n        final int due;\n        Loan(String member, int due) { this.member = member; this.due = due; }\n    }\n}",
      "expected": "borrowed C1 Clean Code due 8\nalready out C1\nborrowed C2 Clean Code due 9\nreturned C1 fine 2\nreturned C2 fine 0\nborrowed C1 Clean Code due 18\nloan-lock held true"
    }
  },
  "lld-logger": {
    "why": "A logger round is about what is dropped and who still sees the line. A senior answer has a level floor, more than one appender, and a filter that can drop a line the others keep. The JDK cousin is java.lang.System.Logger, and this file is not that class.",
    "sections": [
      {
        "id": "clarify",
        "title": "Clarify",
        "paragraphs": [
          "Ask which levels exist, what the floor is, and whether every appender sees the same lines. This file has DEBUG, INFO and ERROR. The floor is INFO, so DEBUG is dropped before any appender runs. INFO and ERROR go to a memory appender, a console appender, and an error-only appender.",
          "The error-only appender drops INFO and keeps ERROR. There is no file, no rotation, and no network appender. The format is the level, a space, and the message."
        ]
      },
      {
        "id": "entities",
        "title": "Entities and responsibilities",
        "paragraphs": [
          "Log owns the floor and the list of appenders. It is the only place that compares the level with the floor. An appender owns what it does with a line that was not dropped.",
          "ErrorOnlyAppender owns a second filter. It is not a second logger. MemoryAppender and ConsoleAppender do not look at the level, so they keep both INFO and ERROR. That split is the point.",
          "Log formats the line once, before any appender sees it, so the sinks cannot disagree about the text."
        ]
      },
      {
        "id": "classes",
        "title": "Class design",
        "paragraphs": [
          "Log has Appenders. MemoryAppender, ConsoleAppender and ErrorOnlyAppender implement Appender. There is no chain of next pointers in this version. The list is the simple form: every appender that should see the line is in the array, and a filter inside an appender can still refuse.",
          "write is synchronized on the log lock, so a line cannot be torn across appenders by another thread. The demo is one thread."
        ]
      },
      {
        "id": "walk",
        "title": "Walk that matches the output",
        "paragraphs": [
          "DEBUG hidden is dropped. Nothing prints it. INFO booked is written by all three appenders, and the error-only one ignores it. ERROR down is written by all three, and the error-only one keeps it.",
          "The console lines appear as the log walks the array: console INFO booked, then console ERROR down. The memory line is mem INFO booked|mem ERROR down. The error-only line is err ERROR down. log-lock held true follows. hidden is absent."
        ]
      },
      {
        "id": "hard",
        "title": "The hard part",
        "paragraphs": [
          "The hard part is two filters that are not the same. The floor protects every appender. The error-only appender protects itself. If you put the ERROR check in Log.write, the console would also lose INFO, and the trace would be wrong.",
          "Order is the other part. Appenders run in constructor order, inside the lock. A formatter belongs in one place if you add it. This file formats in Log.write, so the appenders cannot disagree about the text.",
          "System.Logger is the JDK's own logging facade, with its own Level. This class does not implement that interface. Mention it so you are not pretending the platform has no logger."
        ]
      },
      {
        "id": "concurrency",
        "title": "Concurrency",
        "paragraphs": [
          "The demo is one thread. write takes the log lock for the floor check and for every appender. Two threads cannot interleave halves of a line inside this method. proveLock prints log-lock held true.",
          "A console that blocks will hold the lock. A production logger often queues. This file does not have a queue, and it does not claim one. The safe version you can point at is the synchronized write.",
          "Two Log instances would not share this lock. Their console lines could interleave. The demo has one Log."
        ]
      },
      {
        "id": "extensions",
        "title": "Extensions an interviewer often adds",
        "paragraphs": [
          "A file appender is another Appender. Rotation is state on that appender, with a size limit, not a change to the floor. A filter by logger name is a second argument write does not have yet.",
          "Async logging is a queue in front of the appenders, and then the lock moves to the consumer. You say the caller's write returns after the enqueue. You do not add the queue in this trace.",
          "The video may show files and rotation. Those lines are not in this output."
        ]
      }
    ],
    "visual": "DEBUG dies at the floor. INFO reaches memory and the console, and dies inside the error-only appender. ERROR reaches all three.",
    "diagram": {
      "kind": "class",
      "title": "The log filters by floor. One appender filters again.",
      "boxes": [
        {
          "name": "Log",
          "fields": [
            "floor",
            "appenders",
            "lock"
          ],
          "methods": [
            "write(level, message)"
          ]
        },
        {
          "name": "«interface» Appender",
          "fields": [],
          "methods": [
            "write(level, line)"
          ]
        },
        {
          "name": "MemoryAppender",
          "fields": [
            "buffer"
          ],
          "methods": [
            "write"
          ]
        },
        {
          "name": "ConsoleAppender",
          "fields": [],
          "methods": [
            "write"
          ]
        },
        {
          "name": "ErrorOnlyAppender",
          "fields": [
            "buffer"
          ],
          "methods": [
            "write drops non-ERROR"
          ]
        }
      ],
      "relations": [
        "Log has Appenders",
        "MemoryAppender implements Appender",
        "ConsoleAppender implements Appender",
        "ErrorOnlyAppender implements Appender"
      ]
    },
    "sequence": {
      "kind": "sequence",
      "steps": [
        "Caller -> Log: write(DEBUG, hidden)",
        "Log --> Caller: dropped",
        "Caller -> Log: write(INFO, booked)",
        "Log -> ConsoleAppender: INFO booked",
        "Log -> ErrorOnlyAppender: dropped",
        "Caller -> Log: write(ERROR, down)",
        "Log -> ErrorOnlyAppender: ERROR down"
      ]
    },
    "mistakes": [
      "Dropping INFO inside Log.write because one appender wanted only errors.",
      "Letting each appender format its own text, so the files disagree.",
      "Claiming this class is System.Logger.",
      "Adding a queue and still describing the console as synchronous without saying so."
    ],
    "failures": [
      "Two threads whose halves of a line mix because the lock stopped before the appender.",
      "A DEBUG line that reaches disk because the floor was checked only in one appender.",
      "An error-only filter implemented by removing the console from the list, so operators lose INFO entirely."
    ],
    "tradeoffs": [
      {
        "choice": "Floor on the logger, filter on one appender",
        "use": "Most lines should skip DEBUG, and one sink still wants only ERROR.",
        "avoid": "Every sink wants a different floor. Then each appender has a floor, and the logger floor is the cheapest early drop.",
        "alternative": "A floor on each appender."
      },
      {
        "choice": "A list, not a linked chain",
        "use": "Every sink sees the line unless it filters.",
        "avoid": "A sink must be able to stop the rest. Then you want a chain that can return stop, and you say so.",
        "alternative": "The earlier Checker-style chain, which this logger does not use."
      },
      {
        "choice": "Synchronous write",
        "use": "The trace is ordered and the lock is obvious.",
        "avoid": "The console or the file is slow enough to stall the request.",
        "alternative": "A bounded queue, with a stated policy when it is full."
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "Why does hidden not appear?",
        "short": "Because DEBUG is below the INFO floor, and Log.write returns before any appender.",
        "senior": "The floor is the first filter. The error-only appender is the second, and it never sees hidden.",
        "followups": [
          {
            "q": "What levels exist?",
            "a": "DEBUG, INFO, ERROR, in that order."
          },
          {
            "q": "Who prints the console lines?",
            "a": "ConsoleAppender, for the lines that pass the floor."
          }
        ],
        "red": "Do not filter DEBUG only in the console and think the memory buffer is safe."
      },
      {
        "level": "basic",
        "q": "Why does the error-only appender miss booked?",
        "short": "Because it drops every level that is not ERROR, after the logger has already accepted the line.",
        "senior": "INFO booked is in the memory buffer and on the console. err ERROR down is the only error-only line.",
        "followups": [
          {
            "q": "Does the console miss INFO?",
            "a": "No."
          },
          {
            "q": "Where is the check?",
            "a": "Inside ErrorOnlyAppender.write, not in Log.write."
          }
        ],
        "red": "Do not put that check in the logger if the console should still see INFO."
      },
      {
        "level": "mid",
        "q": "What is the order of the sinks?",
        "short": "The order of the varargs: memory, console, error-only.",
        "senior": "The console lines appear as each INFO or ERROR is visited, before the buffers are printed at the end. That is why both console lines come before the mem line in the output.",
        "followups": [
          {
            "q": "Is the memory buffer a console?",
            "a": "No. It is printed once, at the end, by main."
          },
          {
            "q": "Can two appenders disagree on the text?",
            "a": "Not in this file. Log formats the line once."
          }
        ],
        "red": "Do not assume the buffer is flushed per line."
      },
      {
        "level": "mid",
        "q": "How is this different from System.Logger?",
        "short": "System.Logger is the JDK facade, with its own Level and its own binding. This Log class does not implement it.",
        "senior": "You mention it so the interviewer knows you have seen the platform. You still write this one when they want the floor and the appenders on the board.",
        "followups": [
          {
            "q": "Does this file call System.getLogger?",
            "a": "No."
          },
          {
            "q": "What would a binding do?",
            "a": "Choose the real sinks. That is outside this class."
          }
        ],
        "red": "Do not say Java has no logging API."
      },
      {
        "level": "senior",
        "q": "When would you switch from a list to a chain?",
        "short": "When one appender must stop the others, not merely ignore the line itself.",
        "senior": "Today the error-only appender ignores INFO and the console still prints it. A chain that returns stop would be the wrong tool for that requirement. It is the right tool for a firewall-style filter.",
        "followups": [
          {
            "q": "Where is that chain in this repo?",
            "a": "On the behavioural page, in Checker. Not in this logger."
          },
          {
            "q": "What is the cost of the list?",
            "a": "Every appender is called unless the floor already returned."
          }
        ],
        "red": "Do not call a list a chain of responsibility if nobody can stop the rest."
      },
      {
        "level": "senior",
        "q": "What does the lock cover, and what does it cost?",
        "short": "The floor check and every appender for that line. A slow appender holds the lock.",
        "senior": "The demo is one thread. proveLock prints log-lock held true. The extension, when the console is slow, is a queue. It is not in the output.",
        "followups": [
          {
            "q": "What if you lock per appender only?",
            "a": "The floor and the set of appenders can still tear, and the line order across appenders can invert."
          },
          {
            "q": "What is a full queue?",
            "a": "A policy you must state: block, drop, or drop DEBUG first. Not chosen here."
          }
        ],
        "red": "Do not say synchronous logging is free."
      },
      {
        "level": "senior",
        "q": "Where would rotation live?",
        "short": "On a file appender, beside its stream, with a size or a date. Not on Log, and not as another level.",
        "senior": "This file has no file. Adding rotation does not change the floor. The video may already show it. The printed lines do not.",
        "followups": [
          {
            "q": "What must stay deterministic?",
            "a": "The test. You inject a clock or a size, you do not depend on the real date."
          },
          {
            "q": "Does memory need rotation?",
            "a": "No. It is a teaching buffer."
          }
        ],
        "red": "Do not rotate inside write by deleting the message."
      },
      {
        "level": "scenario",
        "q": "The interviewer wants DEBUG in the memory buffer and nowhere else, during one incident. What do you change?",
        "short": "Not the global floor, if the console must stay quiet. You give the memory appender a lower floor than the logger, and you let the logger's floor drop only if you accept the cost.",
        "senior": "The smallest design change is a floor on the appender, checked after the logger floor. If the logger floor stays at INFO, DEBUG never arrives. So the logger floor has to drop, and the console filter has to reject DEBUG. Say both.",
        "followups": [
          {
            "q": "Is that the current code?",
            "a": "No. DEBUG dies for everyone."
          },
          {
            "q": "What is the trap?",
            "a": "Lowering the floor and forgetting the console now logs secrets that lived in DEBUG."
          }
        ],
        "red": "Do not lower the floor with no per-appender filter and call the console unchanged."
      },
      {
        "level": "scenario",
        "q": "write throws in the console appender. What has already happened?",
        "short": "The memory appender has already taken the line, because it is first. The error-only appender has not.",
        "senior": "You should say whether write is all-or-nothing. Today it is not. A senior either documents that or catches per appender and continues. This file lets the exception escape.",
        "followups": [
          {
            "q": "Does the lock release?",
            "a": "Yes, when the synchronized method exits, including by exception."
          },
          {
            "q": "Is that in the output?",
            "a": "No. The demo does not throw."
          }
        ],
        "red": "Do not claim every sink is transactional."
      },
      {
        "level": "scenario",
        "q": "Two requests log ERROR at once. What must be true of the memory buffer?",
        "short": "Each line is intact, and lines are not spliced. The lock gives you that for this class.",
        "senior": "You do not get a global order across processes. You get mutual exclusion inside one Log. The demo does not start the second thread. The guarantee you state is the synchronized write.",
        "followups": [
          {
            "q": "What about the console?",
            "a": "Its write is inside the same lock, so the two console lines are not spliced by this class. The console's own thread-safety is a separate question."
          },
          {
            "q": "What if two Log instances exist?",
            "a": "They do not share a lock. Their lines can interleave on System.out."
          }
        ],
        "red": "Do not promise a total order you did not code."
      }
    ],
    "revision": [
      "The floor is INFO. DEBUG hidden is dropped for every appender.",
      "INFO goes to memory and the console, not to the error-only sink.",
      "ERROR goes to all three. The error-only line is err ERROR down.",
      "The logger formats the line once.",
      "This is not java.lang.System.Logger.",
      "write is synchronized. A slow appender holds that lock. There is no queue.",
      "A list is not a chain unless a sink can stop the rest."
    ],
    "prompt": "Teach me the logger in LldLogger.java. Explain the INFO floor, the three appenders, and why ErrorOnlyAppender is not the logger's floor. Quiz me one question at a time. Do not call an API.",
    "docs": [
      {
        "title": "java.lang.System.Logger",
        "url": "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/System.Logger.html"
      },
      {
        "title": "Java Language Specification 21, chapter 17 (Threads and Locks)",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html"
      }
    ],
    "videos": [
      {
        "kind": "video",
        "source": "YouTube",
        "channel": "CodeNCode",
        "title": "L03: Logging Framework| Low Level Design",
        "url": "https://www.youtube.com/watch?v=_GdGuYpZmEg",
        "minutes": 66,
        "focus": "A logging-framework LLD. This page has an INFO floor, a memory appender, a console appender, and an error-only filter. It does not rotate files. The JDK facade is System.Logger, which this class does not implement."
      }
    ],
    "code": {
      "file": "notes/java-examples/LldLogger.java",
      "run": "java notes/java-examples/LldLogger.java",
      "text": "/**\n * A level floor drops DEBUG. INFO and ERROR go to a memory appender and a console appender.\n * An error-only appender drops INFO. write is synchronized. main is one thread and calls proveLock.\n * Run: java notes/java-examples/LldLogger.java\n * java.lang.System.Logger: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/System.Logger.html\n */\npublic class LldLogger {\n    public static void main(String[] args) {\n        MemoryAppender memory = new MemoryAppender();\n        ErrorOnlyAppender errors = new ErrorOnlyAppender();\n        Log log = new Log(Level.INFO, memory, new ConsoleAppender(), errors);\n        log.write(Level.DEBUG, \"hidden\");\n        log.write(Level.INFO, \"booked\");\n        log.write(Level.ERROR, \"down\");\n        System.out.println(memory.text());\n        System.out.println(errors.text());\n        System.out.println(log.proveLock());\n    }\n}\n\nenum Level { DEBUG, INFO, ERROR }\n\ninterface Appender { void write(Level level, String line); }\n\nfinal class MemoryAppender implements Appender {\n    private final StringBuilder out = new StringBuilder();\n    public void write(Level level, String line) {\n        if (out.length() > 0) out.append('|');\n        out.append(\"mem \").append(line);\n    }\n    String text() { return out.toString(); }\n}\n\nfinal class ConsoleAppender implements Appender {\n    public void write(Level level, String line) { System.out.println(\"console \" + line); }\n}\n\nfinal class ErrorOnlyAppender implements Appender {\n    private final StringBuilder out = new StringBuilder();\n    public void write(Level level, String line) {\n        if (level != Level.ERROR) return;\n        if (out.length() > 0) out.append('|');\n        out.append(\"err \").append(line);\n    }\n    String text() { return out.toString(); }\n}\n\nfinal class Log {\n    private final Level floor;\n    private final Appender[] appenders;\n    private final Object lock = new Object();\n\n    Log(Level floor, Appender... appenders) {\n        this.floor = floor;\n        this.appenders = appenders;\n    }\n\n    void write(Level level, String message) {\n        synchronized (lock) {\n            if (level.ordinal() < floor.ordinal()) return;\n            String line = level + \" \" + message;\n            for (Appender appender : appenders) appender.write(level, line);\n        }\n    }\n\n    String proveLock() {\n        synchronized (lock) { return \"log-lock held \" + Thread.holdsLock(lock); }\n    }\n}",
      "expected": "console INFO booked\nconsole ERROR down\nmem INFO booked|mem ERROR down\nerr ERROR down\nlog-lock held true"
    }
  },
  "lld-notification": {
    "why": "A notification round is about the channel behind the message, and what you do when the channel fails once. A senior answer has one interface, a concrete email, SMS and push, a single retry, and a failed result that does not pretend the message was sent.",
    "sections": [
      {
        "id": "clarify",
        "title": "Clarify",
        "paragraphs": [
          "Ask which channels, how many retries, and whether a failure is queued. This file has email, SMS and push. The dispatcher tries once, and if that fails it tries exactly once more. A second failure returns failed. There is no queue, no dead-letter store, and no backoff sleep.",
          "The body is the string on the notification. The channel does not know about seats. Day 8 only said a seat should not send its own mail. This file is that split."
        ]
      },
      {
        "id": "entities",
        "title": "Entities and responsibilities",
        "paragraphs": [
          "Notification owns the body and the channel it will use. Email, Sms and Push are the three types. Channel owns deliver. EmailChannel fails a fixed number of times and then succeeds. SmsChannel succeeds. PushChannel fails when it was constructed as down.",
          "Dispatcher owns the retry count. A channel does not retry itself. That keeps 'how many attempts' in one place. The channel only answers whether this attempt worked."
        ]
      },
      {
        "id": "classes",
        "title": "Class design",
        "paragraphs": [
          "Dispatcher has no list of channels. The caller passes a Notification, and the notification points at its Channel. EmailChannel, SmsChannel and PushChannel implement Channel.",
          "send is synchronized. The demo is one thread. A queue would be a new type in front of send, and this main does not have one.",
          "SmsChannel is the third implementation. It has no failure counter because it always delivers. PushChannel is down for the whole run, so both of its attempts fail."
        ]
      },
      {
        "id": "walk",
        "title": "Walk that matches the output",
        "paragraphs": [
          "Email is constructed with one failure left. The first deliver returns false and consumes that failure. The retry returns true. The line is email sent on retry.",
          "SMS delivers the first time. The line is sms sent. Push is constructed down, so both attempts return false. The line is push failed. send-lock held true follows.",
          "There is no fourth attempt and no stored failed message.",
          "There is no fourth attempt. Push stops after the single retry, and the failed message is not stored."
        ]
      },
      {
        "id": "hard",
        "title": "The hard part",
        "paragraphs": [
          "The hard part is the failure path, not the interface. A retry that calls deliver again on the same channel object is correct only if the channel remembers that the first failure was consumed. EmailChannel decrements failuresLeft. PushChannel is simply down, so the retry is also false, and the dispatcher stops.",
          "The seat, or any other caller, must not branch on email versus SMS. It builds a notification or it asks the dispatcher. The channel name is for the log line, not for a switch in the seat.",
          "One retry is the whole policy. Backoff, jitter and a dead letter are the production version. They are not hiding in this method."
        ]
      },
      {
        "id": "concurrency",
        "title": "Concurrency",
        "paragraphs": [
          "The demo is one thread. send holds the dispatcher lock across both attempts. proveLock prints send-lock held true.",
          "A slow channel holds that lock. The extension is to send outside the lock, or to enqueue. If you enqueue, the retry moves to the worker. This file keeps the retry in send so the three lines stay in order. It does not start a worker and it does not print a race.",
          "EmailChannel's failure counter moves only because send is single-threaded on one dispatcher. The counter itself has no lock."
        ]
      },
      {
        "id": "extensions",
        "title": "Extensions an interviewer often adds",
        "paragraphs": [
          "A fourth channel is a new Channel. Dispatcher.send does not change. A template for the body is a function of the domain event, applied before send. The seat still does not format email headers.",
          "A dead letter is a list the dispatcher appends to when the retry also fails. Push would be on that list. It is not coded. A queue in front is the video's likely extra. It is not in the output.",
          "Idempotency matters when the first attempt actually sent the message and the response was lost. This EmailChannel's first attempt really did fail. A channel that is unsure should not be retried blindly. Say that."
        ]
      }
    ],
    "visual": "One dispatcher, three channels. Email fails and then succeeds. SMS succeeds immediately. Push fails twice and is reported as failed.",
    "diagram": {
      "kind": "class",
      "title": "The notification points at a channel. The dispatcher retries.",
      "boxes": [
        {
          "name": "Dispatcher",
          "fields": [
            "lock"
          ],
          "methods": [
            "send(notification)"
          ]
        },
        {
          "name": "«interface» Notification",
          "fields": [],
          "methods": [
            "body()",
            "channel()"
          ]
        },
        {
          "name": "«interface» Channel",
          "fields": [],
          "methods": [
            "deliver(body)"
          ]
        },
        {
          "name": "EmailChannel",
          "fields": [
            "failuresLeft"
          ],
          "methods": [
            "deliver"
          ]
        },
        {
          "name": "PushChannel",
          "fields": [
            "down"
          ],
          "methods": [
            "deliver"
          ]
        }
      ],
      "relations": [
        "Dispatcher sends a Notification",
        "Notification has a Channel",
        "EmailChannel implements Channel",
        "SmsChannel implements Channel",
        "PushChannel implements Channel"
      ]
    },
    "sequence": {
      "kind": "sequence",
      "steps": [
        "Caller -> Dispatcher: send(email)",
        "Dispatcher -> EmailChannel: deliver",
        "EmailChannel --> Dispatcher: false",
        "Dispatcher -> EmailChannel: deliver",
        "EmailChannel --> Dispatcher: true",
        "Dispatcher --> Caller: email sent on retry",
        "Caller -> Dispatcher: send(push)",
        "Dispatcher --> Caller: push failed"
      ]
    },
    "mistakes": [
      "Switching on the channel name inside the seat.",
      "Retrying forever.",
      "Treating a failed push as sent.",
      "Adding a queue in the story and not in the code."
    ],
    "failures": [
      "A retry of a call that might have succeeded, so the user gets two messages. This email failed for real before the retry. A timeout is a different channel.",
      "A dispatcher lock held across a real network call, so SMS waits behind a slow push.",
      "A channel that resets its failure counter on every deliver, so the retry never succeeds."
    ],
    "tradeoffs": [
      {
        "choice": "One retry, immediately",
        "use": "A single blip, and a short deterministic trace.",
        "avoid": "The provider asked you to back off. Then the retry needs a delay, injected so the test does not sleep.",
        "alternative": "A scheduled second attempt, not in this file."
      },
      {
        "choice": "Retry inside send",
        "use": "The result the caller sees is final.",
        "avoid": "The caller is a request thread. Then you enqueue and the caller gets accepted, not sent.",
        "alternative": "A queue, and a different return word."
      },
      {
        "choice": "Channel remembers the failure",
        "use": "The email's first failure is consumed and the second attempt can succeed.",
        "avoid": "The failure is a property of the provider, not of one object. Then the channel asks the provider each time.",
        "alternative": "A client whose first call is scripted to throw."
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "Who retries, the channel or the dispatcher?",
        "short": "The dispatcher. It calls deliver, and on false it calls deliver one more time.",
        "senior": "EmailChannel only answers whether this attempt worked, and it decrements its remaining failures. It does not loop.",
        "followups": [
          {
            "q": "How many attempts does push get?",
            "a": "Two. Both fail. The line is push failed."
          },
          {
            "q": "How many does SMS get?",
            "a": "One. The first deliver returns true, so there is no retry."
          }
        ],
        "red": "Do not hide the loop inside every channel."
      },
      {
        "level": "basic",
        "q": "What does the seat know?",
        "short": "Not the channel. Day 8 said the seat should not send mail. This dispatcher and these channels are that split.",
        "senior": "The caller of send builds an Email, an Sms or a Push. The seat is not a class in this file.",
        "followups": [
          {
            "q": "What is the body?",
            "a": "The string A1, passed into the notification."
          },
          {
            "q": "What is the channel name for?",
            "a": "The result line. Not a switch."
          }
        ],
        "red": "Do not pass an SMTP client into the seat."
      },
      {
        "level": "mid",
        "q": "Why does email succeed on the second attempt?",
        "short": "It was constructed with one failure left. The first deliver returns false and decrements that count. The second returns true.",
        "senior": "The printed line is email sent on retry. If the count had started at 2, both attempts would fail and the line would be email failed. The dispatcher would still stop.",
        "followups": [
          {
            "q": "Does the dispatcher know about failuresLeft?",
            "a": "No. It only sees booleans."
          },
          {
            "q": "Is the first attempt a real send?",
            "a": "In this double, it is a real failure, not a lost response."
          }
        ],
        "red": "Do not retry a timeout with the same code and call it safe."
      },
      {
        "level": "mid",
        "q": "Why is push failed and not queued?",
        "short": "Because this file has no queue. Two false results are the end.",
        "senior": "A dead letter would be a list append on that path. It is not there. The video may draw a queue. The output does not.",
        "followups": [
          {
            "q": "Does SMS have a failure path?",
            "a": "The class always returns true. The dispatcher would retry if it returned false."
          },
          {
            "q": "What would a third attempt require?",
            "a": "A change in Dispatcher.send, which stops after one retry."
          }
        ],
        "red": "Do not say the failed push will be sent later."
      },
      {
        "level": "senior",
        "q": "Where is the lock, and why is it a problem if deliver hits the network?",
        "short": "send holds the dispatcher lock across both attempts. A slow push blocks SMS.",
        "senior": "The demo's deliver is instant, so the lock only proves the mutual exclusion. proveLock prints send-lock held true. The extension is to enqueue, or to send outside the lock with a per-notification status.",
        "followups": [
          {
            "q": "What must remain mutually exclusive?",
            "a": "The decision to retry, if two callers share one channel that mutates failuresLeft."
          },
          {
            "q": "Does each channel have its own lock?",
            "a": "Not in this file. The dispatcher has one."
          }
        ],
        "red": "Do not hold a request lock across SMTP and call it the design without naming the cost."
      },
      {
        "level": "senior",
        "q": "What is the interface for, if there are three classes?",
        "short": "So Dispatcher.send does not grow a branch per channel. A fourth channel is a new class.",
        "senior": "Notification is the other interface, so the dispatcher asks for a body and a channel and does not take an Email specifically. The seat depends on neither concrete class.",
        "followups": [
          {
            "q": "Is Channel a functional interface?",
            "a": "It has name and deliver, so no."
          },
          {
            "q": "What does JLS chapter 9 give you?",
            "a": "The rule that a class can implement the channel without sharing a base implementation."
          }
        ],
        "red": "Do not switch on a string channel type."
      },
      {
        "level": "senior",
        "q": "What did you leave out on purpose?",
        "short": "Backoff, a dead letter, a queue, and idempotency for a lost success.",
        "senior": "One immediate retry is the policy you can read in send. A provider timeout that might have succeeded is not EmailChannel's scripted first failure. You say you would not blindly retry that one.",
        "followups": [
          {
            "q": "Where would the dead letter go?",
            "a": "A collection the dispatcher writes when the second deliver returns false."
          },
          {
            "q": "Is that the HLD of notifications?",
            "a": "No. This is one process and three doubles."
          }
        ],
        "red": "Do not describe a broker you did not construct."
      },
      {
        "level": "scenario",
        "q": "The first email attempt timed out and the provider may have accepted it. Do you retry?",
        "short": "Not with this loop. A second deliver can send a second mail. You need an idempotency key the provider understands, or a status query.",
        "senior": "The scripted EmailChannel is a definite failure, which is why the retry is honest in this demo. You do not tell the interviewer the timeout is the same thing.",
        "followups": [
          {
            "q": "What does the current email line prove?",
            "a": "That a definite first failure can be retried once."
          },
          {
            "q": "What do you return to the caller while you are unsure?",
            "a": "Accepted, or unknown. Not sent."
          }
        ],
        "red": "Do not say retries are always safe."
      },
      {
        "level": "scenario",
        "q": "The interviewer wants three retries with a delay. What stays?",
        "short": "The channel interface and the notification types. Dispatcher.send changes, and the delay must be injected or the test will sleep.",
        "senior": "You also cap the attempts. Push would still fail if it is down, and it would do so four times instead of two. The expected output changes.",
        "followups": [
          {
            "q": "Where does the delay not belong?",
            "a": "Inside EmailChannel, if every channel must share the policy."
          },
          {
            "q": "What about SMS?",
            "a": "It still returns on the first success and does not wait."
          }
        ],
        "red": "Do not Thread.sleep in the channel."
      },
      {
        "level": "scenario",
        "q": "Two threads send on one EmailChannel that has one failure left. What is the bug?",
        "short": "Both can observe the failure and both can trigger the successful retry logic, or both can decrement, depending on the interleaving. The channel's counter is not synchronized by itself.",
        "senior": "send holds the dispatcher lock, so two sends on the same dispatcher are ordered. Two dispatchers, or a deliver called from elsewhere, are not. The demo has one dispatcher and one thread.",
        "followups": [
          {
            "q": "What is the printed result with one sender?",
            "a": "email sent on retry."
          },
          {
            "q": "What would you lock if the channel is shared?",
            "a": "The decrement, or you stop sharing one mutable channel across dispatchers."
          }
        ],
        "red": "Do not share a mutable failure counter and call the interface immutable."
      }
    ],
    "revision": [
      "One dispatcher, three channels, one retry.",
      "Email fails once and then sends. SMS sends immediately. Push fails.",
      "The channel does not retry itself.",
      "The seat does not see the channel. That was the day 8 split.",
      "There is no queue and no dead letter in the output.",
      "send is synchronized. A slow network call should not hold that lock.",
      "A timeout that might have succeeded is not retried blindly. This email's first attempt really failed."
    ],
    "prompt": "Teach me the notification dispatcher in LldNotification.java. Explain the one retry, why email succeeds the second time, and why push is failed rather than queued. Quiz me one question at a time. Do not call an API.",
    "docs": [
      {
        "title": "Java Language Specification 21, chapter 9 (Interfaces)",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-9.html"
      },
      {
        "title": "Java Language Specification 21, chapter 17 (Threads and Locks)",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html"
      }
    ],
    "videos": [
      {
        "kind": "video",
        "source": "YouTube",
        "channel": "CodeNCode",
        "title": "L02: Notification System | Low Level Design",
        "url": "https://www.youtube.com/watch?v=Ma6zG5C4KNk",
        "minutes": 49,
        "focus": "A notification-system LLD. This page is three channels and one retry, with a real failure on push. The video may add a queue. This file does not have one."
      }
    ],
    "code": {
      "file": "notes/java-examples/LldNotification.java",
      "run": "java notes/java-examples/LldNotification.java",
      "text": "/**\n * One Notification, three channels, one retry, then a failed result. send is synchronized.\n * main is one thread and calls proveLock. There is no queue in this file.\n * Run: java notes/java-examples/LldNotification.java\n * Java Language Specification 21, interfaces: https://docs.oracle.com/javase/specs/jls/se21/html/jls-9.html\n */\npublic class LldNotification {\n    public static void main(String[] args) {\n        Dispatcher dispatcher = new Dispatcher();\n        System.out.println(dispatcher.send(new Email(\"A1\", new EmailChannel(1))));\n        System.out.println(dispatcher.send(new Sms(\"A1\", new SmsChannel())));\n        System.out.println(dispatcher.send(new Push(\"A1\", new PushChannel(true))));\n        System.out.println(dispatcher.proveLock());\n    }\n}\n\ninterface Notification {\n    String body();\n    Channel channel();\n}\n\ninterface Channel {\n    String name();\n    boolean deliver(String body);\n}\n\nfinal class Email implements Notification {\n    private final String body;\n    private final Channel channel;\n    Email(String body, Channel channel) { this.body = body; this.channel = channel; }\n    public String body() { return body; }\n    public Channel channel() { return channel; }\n}\n\nfinal class Sms implements Notification {\n    private final String body;\n    private final Channel channel;\n    Sms(String body, Channel channel) { this.body = body; this.channel = channel; }\n    public String body() { return body; }\n    public Channel channel() { return channel; }\n}\n\nfinal class Push implements Notification {\n    private final String body;\n    private final Channel channel;\n    Push(String body, Channel channel) { this.body = body; this.channel = channel; }\n    public String body() { return body; }\n    public Channel channel() { return channel; }\n}\n\nfinal class EmailChannel implements Channel {\n    private int failuresLeft;\n    EmailChannel(int failuresLeft) { this.failuresLeft = failuresLeft; }\n    public String name() { return \"email\"; }\n    public boolean deliver(String body) {\n        if (failuresLeft > 0) { failuresLeft--; return false; }\n        return true;\n    }\n}\n\nfinal class SmsChannel implements Channel {\n    public String name() { return \"sms\"; }\n    public boolean deliver(String body) { return true; }\n}\n\nfinal class PushChannel implements Channel {\n    private final boolean down;\n    PushChannel(boolean down) { this.down = down; }\n    public String name() { return \"push\"; }\n    public boolean deliver(String body) { return !down; }\n}\n\nfinal class Dispatcher {\n    private final Object lock = new Object();\n\n    String send(Notification note) {\n        synchronized (lock) {\n            Channel channel = note.channel();\n            if (channel.deliver(note.body())) return channel.name() + \" sent\";\n            if (channel.deliver(note.body())) return channel.name() + \" sent on retry\";\n            return channel.name() + \" failed\";\n        }\n    }\n\n    String proveLock() {\n        synchronized (lock) { return \"send-lock held \" + Thread.holdsLock(lock); }\n    }\n}",
      "expected": "email sent on retry\nsms sent\npush failed\nsend-lock held true"
    }
  }
};
