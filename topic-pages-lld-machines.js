export const topicPagesLldMachines = {
  "lld-parking": {
    "why": "Interviewers ask for a parking lot to see who owns the invariant 'this spot is taken by this vehicle'. A senior answer names the spot types, refuses a nearest-spot rule the prompt did not state, and says the structure is not thread-safe until a lock wraps the check and the take.",
    "sections": [
      {
        "id": "requirements",
        "title": "What this slice decided",
        "paragraphs": [
          "One floor. One compact spot C1 and one large spot L1. A bike fits any free spot. A car fits only a large spot. The first fitting free spot wins. There is no nearest-to-gate rule, no ticket, and no fee. Those were not in the slice, so they were not invented.",
          "The spot owns its occupant. The lot walks the spots. A vehicle does not pick its spot."
        ]
      },
      {
        "id": "walk",
        "title": "Walk that matches the output",
        "paragraphs": [
          "car-1 takes L1 because C1 is compact. bike-1 takes C1. car-2 is rejected because L1 is full. leave L1 frees it. car-2 then parks on L1.",
          "Two threads can both see L1 free and both set vehicleId. The file has no lock. The fix is one lock around the scan and the write, or a structure that reserves the spot in one atomic step. Do not print a race and call one interleaving the expected output."
        ]
      }
    ],
    "visual": "A car skips the compact spot, a bike takes it, a second car waits until the large spot is left.",
    "diagram": {
      "kind": "class",
      "boxes": [
        {
          "name": "Lot",
          "fields": [
            "spots"
          ],
          "methods": [
            "park(vehicle)",
            "leave(spotId)"
          ]
        },
        {
          "name": "Spot",
          "fields": [
            "id",
            "size",
            "vehicleId"
          ],
          "methods": [
            "fits(type)"
          ]
        },
        {
          "name": "Vehicle",
          "fields": [
            "id",
            "type"
          ],
          "methods": []
        }
      ]
    },
    "sequence": {
      "kind": "sequence",
      "steps": [
        "Caller -> Lot: park(car-1)",
        "Lot -> Spot L1: fits(car)",
        "Lot --> Caller: parked car-1 L1",
        "Caller -> Lot: park(car-2)",
        "Lot --> Caller: rejected car-2"
      ]
    },
    "mistakes": [
      "Letting a car take a compact spot because it was first.",
      "A singleton lot, when the caller can own the Lot.",
      "Claiming the unsynchronized scan is safe under two gates."
    ],
    "failures": [
      "Two gates parking the last large spot both succeed if the check and the write are separate. One car is then lost.",
      "A leave that clears the wrong spot id, if the id is typed by a human, frees a car that is still inside."
    ],
    "tradeoffs": [
      {
        "choice": "First fitting spot",
        "use": "The prompt did not rank spots.",
        "avoid": "The prompt says nearest to the gate. Then the spots need an order and the scan must follow it.",
        "alternative": "A strategy for allocation, only when a second policy is real."
      },
      {
        "choice": "Spot.fits",
        "use": "The spot knows its size. A new size is a new rule in one method.",
        "avoid": "The vehicle starts knowing every spot size. The dependency points the wrong way.",
        "alternative": "A table of allowed pairs, if the rules are data."
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "Who owns 'this spot is taken'?",
        "short": "The spot's vehicleId. The lot only searches.",
        "senior": "park writes it after fits returns true. leave clears it. A vehicle does not store its spot in this slice. That keeps one field as the source of truth.",
        "followups": [
          {
            "q": "What if two spots stored the same car?",
            "a": "leave would not know which one is real. The id lives on one spot."
          },
          {
            "q": "Where is the size rule?",
            "a": "Spot.fits. A bike is always true. A car needs large."
          }
        ],
        "red": "Do not put the occupant on both the car and the spot without saying which one wins."
      },
      {
        "level": "basic",
        "q": "Why is car-1 not on C1?",
        "short": "C1 is compact and a car does not fit. The scan reaches L1.",
        "senior": "The output is parked car-1 L1, then parked bike-1 C1, then rejected car-2. That is the whole allocation story.",
        "followups": [
          {
            "q": "What does rejected mean?",
            "a": "No free fitting spot. The call does not throw."
          },
          {
            "q": "Does order of spots matter?",
            "a": "Yes. The first fitting spot wins. The list order is the policy."
          }
        ],
        "red": "Do not say the lot picks the nearest spot. It does not."
      },
      {
        "level": "mid",
        "q": "What would a new vehicle type change?",
        "short": "Spot.fits, and a test. The lot's loop stays.",
        "senior": "A truck that needs large is one more branch, or a set of allowed sizes on the vehicle. Open/closed holds if the new rule is in the spot or in a policy object, not copied into every caller.",
        "followups": [
          {
            "q": "Would you add a factory?",
            "a": "Only if constructing the vehicle from a string is a real choice. new Vehicle is enough here."
          },
          {
            "q": "What did you refuse?",
            "a": "Fees, floors, and electric-charging decorators."
          }
        ],
        "red": "Do not add a class per vehicle so the diagram looks larger."
      },
      {
        "level": "mid",
        "q": "Is the lot thread-safe?",
        "short": "No. park reads vehicleId and then writes it, with no lock.",
        "senior": "Two threads can both pass the null check. A lock around park and leave on the lot makes the scan and the write one decision. A concurrent list does not fix the check-then-act.",
        "followups": [
          {
            "q": "What would you lock?",
            "a": "The lot, for this small slice. A lock per spot is right only if you never scan without a protocol."
          },
          {
            "q": "Does the demo show the race?",
            "a": "No. The output would not be deterministic."
          }
        ],
        "red": "Do not say ArrayList makes it thread-safe."
      },
      {
        "level": "senior",
        "q": "Where does a fee belong?",
        "short": "Not in this file. A fee is a policy asked at leave time, with a clock you inject.",
        "senior": "If you add it, Spot should not print the price. A Fare strategy reads entry time and vehicle type. The slice refused the fee because the prompt for this page did not include money.",
        "followups": [
          {
            "q": "What is the invariant then?",
            "a": "A spot is empty or it holds one vehicle id."
          },
          {
            "q": "What is a ticket?",
            "a": "A record of the park, if you need to leave without remembering the spot id. This slice uses the spot id."
          }
        ],
        "red": "Do not invent an hourly rate and treat it as given."
      },
      {
        "level": "senior",
        "q": "Why is a strategy for allocation premature here?",
        "short": "There is one policy: first fitting spot. A strategy with one implementation adds a type and no decision.",
        "senior": "The moment a second policy exists (nearest, or lowest floor), the scan moves behind an interface and the lot keeps the bookkeeping. Say that threshold out loud.",
        "followups": [
          {
            "q": "What is the single-implementation test?",
            "a": "If deleting the interface does not lose a decision, it was early."
          },
          {
            "q": "Where is the policy today?",
            "a": "The order of the list and Spot.fits."
          }
        ],
        "red": "Do not start the answer with Strategy, Factory and Singleton."
      },
      {
        "level": "senior",
        "q": "What does leave return if the spot is already empty?",
        "short": "empty and the spot id. It does not throw.",
        "senior": "The program leaves L1 only when car-1 is there, so the happy path prints left car-1 L1. The empty path is in the method.",
        "followups": [
          {
            "q": "Can you leave by vehicle id?",
            "a": "Not in this slice. You leave by spot id."
          },
          {
            "q": "What if the id is unknown?",
            "a": "The same empty result. The loop does not find it."
          }
        ],
        "red": "Do not throw three exception types for an empty spot unless the caller must distinguish them."
      },
      {
        "level": "scenario",
        "q": "Two gates, one large spot, two cars. What do you add?",
        "short": "One lock that covers the search and the assignment, so only one car gets L1.",
        "senior": "The other gets rejected. You do not need a distributed lock: this is one process. You also do not make Spot.vehicleId volatile and call it done. Volatile does not make check-then-act atomic.",
        "followups": [
          {
            "q": "What test would you write?",
            "a": "Two threads, one spot, and an assertion on the set of results, not on which thread won."
          },
          {
            "q": "What stays the same?",
            "a": "fits. The size rule is not a concurrency problem."
          }
        ],
        "red": "Do not assert a specific thread won the race."
      },
      {
        "level": "scenario",
        "q": "A bike arrives and both spots are free. Which one does it get?",
        "short": "C1, because it is first in the list and a bike fits a compact spot.",
        "senior": "That may waste the compact spot if you wanted bikes to prefer compact and cars to keep large. The slice does not have that preference. If the interviewer adds it, the scan becomes 'prefer the smallest fitting spot', which is a stated policy.",
        "followups": [
          {
            "q": "Does the code do that today?",
            "a": "No. First fitting, list order."
          },
          {
            "q": "How do you test the new policy?",
            "a": "One bike, both spots free, and the compact id in the result."
          }
        ],
        "red": "Do not pretend the current loop already prefers the smallest spot."
      },
      {
        "level": "scenario",
        "q": "The diagram has no ParkingAttendant. Did you forget a class?",
        "short": "No. There is no human role in the slice. An attendant would only call park and leave.",
        "senior": "Extra classes that forward one method hide the ownership. The spot owns the occupant. The lot owns the search. A vehicle is a value.",
        "followups": [
          {
            "q": "What class would you add for a fee?",
            "a": "A Fare, used at leave, with an injected clock."
          },
          {
            "q": "What class would you not add?",
            "a": "A singleton holder for the lot."
          }
        ],
        "red": "Do not add a class because a template had one."
      }
    ],
    "revision": [
      "A car needs a large spot. A bike fits either.",
      "First free fitting spot wins. There is no nearest-gate rule.",
      "leave frees by spot id.",
      "park is check-then-act. It is not thread-safe.",
      "A new size rule belongs in fits, not in a new diagram full of patterns.",
      "No fee was invented."
    ],
    "prompt": "Teach me the parking-lot slice in LldParkingLot.java. Start from the fit rule and the printed lines, then who owns the occupant, then what a second allocation policy would change, then the lock you would add for two threads. Do not turn it into a distributed parking HLD. Quiz me one question at a time. Do not call an API.",
    "docs": [
      {
        "title": "Java Language Specification 21, Chapter 8 (Classes)",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html"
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
        "channel": "CodeNCode",
        "title": "L04: Parking Lot LLD | Low Level Design",
        "url": "https://www.youtube.com/watch?v=wIo7igW3sW4",
        "minutes": 39,
        "focus": "A full parking-lot LLD in Java. This page is the smaller core: one compact spot, one large spot, and no fee. The video will draw more classes than the file has."
      }
    ],
    "code": {
      "file": "notes/java-examples/LldParkingLot.java",
      "run": "java notes/java-examples/LldParkingLot.java",
      "text": "/**\n * Parking lot core: one floor, spots that accept a vehicle only when the spot type allows it.\n * Not thread-safe. Two threads can both see a free spot. A real fix is one lock around park/leave.\n * Run: java notes/java-examples/LldParkingLot.java\n * Java Language Specification 21: https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html\n */\npublic class LldParkingLot {\n    public static void main(String[] args) {\n        Lot lot = new Lot();\n        lot.add(new Spot(\"C1\", \"compact\"));\n        lot.add(new Spot(\"L1\", \"large\"));\n        System.out.println(lot.park(new Vehicle(\"car-1\", \"car\")));\n        System.out.println(lot.park(new Vehicle(\"bike-1\", \"bike\")));\n        System.out.println(lot.park(new Vehicle(\"car-2\", \"car\")));\n        System.out.println(lot.leave(\"L1\"));\n        System.out.println(lot.park(new Vehicle(\"car-2\", \"car\")));\n    }\n}\n\nfinal class Vehicle {\n    final String id;\n    final String type;\n    Vehicle(String id, String type) { this.id = id; this.type = type; }\n}\n\nfinal class Spot {\n    final String id;\n    final String size;\n    String vehicleId;\n    Spot(String id, String size) { this.id = id; this.size = size; }\n    boolean fits(String type) {\n        if (\"bike\".equals(type)) return true;\n        if (\"car\".equals(type)) return \"large\".equals(size);\n        return false;\n    }\n}\n\nfinal class Lot {\n    private final java.util.List<Spot> spots = new java.util.ArrayList<>();\n    void add(Spot spot) { spots.add(spot); }\n    String park(Vehicle vehicle) {\n        for (Spot spot : spots) {\n            if (spot.vehicleId == null && spot.fits(vehicle.type)) {\n                spot.vehicleId = vehicle.id;\n                return \"parked \" + vehicle.id + \" \" + spot.id;\n            }\n        }\n        return \"rejected \" + vehicle.id;\n    }\n    String leave(String spotId) {\n        for (Spot spot : spots) {\n            if (spot.id.equals(spotId) && spot.vehicleId != null) {\n                String id = spot.vehicleId;\n                spot.vehicleId = null;\n                return \"left \" + id + \" \" + spotId;\n            }\n        }\n        return \"empty \" + spotId;\n    }\n}\n",
      "expected": "parked car-1 L1\nparked bike-1 C1\nrejected car-2\nleft car-1 L1\nparked car-2 L1"
    }
  },
  "lld-elevator": {
    "why": "An elevator question is a scheduling question wearing classes. A senior answer says how many cars, which direction finishes first, and which requests were not invented (no door timer, no capacity, no second car).",
    "sections": [
      {
        "id": "requirements",
        "title": "What this slice decided",
        "paragraphs": [
          "One car. It starts at floor 1. Requests are floors, not people with destinations. The car finishes the current direction, then reverses. There is no door, no weight limit, and no second car.",
          "A request for the floor the car is already on is ignored. That is why request(1) at the start does not create a stop."
        ]
      },
      {
        "id": "walk",
        "title": "Walk that matches the output",
        "paragraphs": [
          "Requests 3, then 1, then 5. 1 is the current floor, so it is dropped. 3 and 5 go into the up set. The car stops at 3 going up, then 5 going up, then idles at 5.",
          "The sets are TreeSets so the next floor in this direction is deterministic. Two threads calling request and step with no lock can lose a floor. The file does not lock, and it does not claim to."
        ]
      }
    ],
    "visual": "One car goes up through 3 and then 5, and the request for the floor it is already on never becomes a stop.",
    "diagram": {
      "kind": "class",
      "boxes": [
        {
          "name": "Car",
          "fields": [
            "floor",
            "direction",
            "up",
            "down"
          ],
          "methods": [
            "request(floor)",
            "step()"
          ]
        }
      ]
    },
    "sequence": {
      "kind": "sequence",
      "steps": [
        "Caller -> Car: request(3)",
        "Caller -> Car: request(1)",
        "Caller -> Car: request(5)",
        "Caller -> Car: step()",
        "Car --> Caller: stop 3 up",
        "Caller -> Car: step()",
        "Car --> Caller: stop 5 up"
      ]
    },
    "mistakes": [
      "Reversing on every new request so the car thrashes.",
      "A second car added as a comment and described as if the code scheduled it.",
      "A race printed as a fixed sequence."
    ],
    "failures": [
      "A request accepted and then forgotten because the set is updated without a lock while step removes a floor.",
      "A direction that flips twice in one step, so a passenger going up is carried down. This step() flips at most once, when the current direction is empty."
    ],
    "tradeoffs": [
      {
        "choice": "Finish the direction",
        "use": "Passengers already on the way should not reverse early. This is the SCAN idea, in one car.",
        "avoid": "The prompt wants the oldest request first, even if it reverses.",
        "alternative": "A queue of requests, if fairness beats direction."
      },
      {
        "choice": "TreeSet of floors",
        "use": "The next stop in one direction is ceiling or floor, and duplicates collapse.",
        "avoid": "You must remember two passengers for the same floor as different jobs. A set cannot.",
        "alternative": "A list of requests with identity."
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What does step() refuse to do?",
        "short": "It will not reverse until the current direction has no more stops.",
        "senior": "From 1, with 3 and 5 waiting up, the stops are 3 then 5. The ignored request is 1, because the car is already there.",
        "followups": [
          {
            "q": "Why a TreeSet?",
            "a": "ceiling and floor give the next stop in order, and a repeated floor is one stop."
          },
          {
            "q": "Where is the second car?",
            "a": "Nowhere. The slice is one car."
          }
        ],
        "red": "Do not describe a dispatch algorithm you did not write."
      },
      {
        "level": "basic",
        "q": "Why is request(1) not a stop?",
        "short": "The car is on 1. A request for the current floor returns immediately.",
        "senior": "If you need to open the door for that person, the slice does not model doors. Say that, and do not add a door in the same breath as if it were already there.",
        "followups": [
          {
            "q": "What would a door add?",
            "a": "A state between moving and ready, and a timer. Not in this file."
          },
          {
            "q": "What does idle 5 mean?",
            "a": "Both sets are empty and the car is on 5."
          }
        ],
        "red": "Do not say the car visited floor 1 because someone pressed 1."
      },
      {
        "level": "mid",
        "q": "SCAN or a FIFO queue?",
        "short": "This car is closer to SCAN: it keeps going up while up has floors.",
        "senior": "A FIFO queue would serve 3, then whatever was next in time, and might reverse. The prompt for this page did not ask for waiting time. Direction is the stated policy.",
        "followups": [
          {
            "q": "What is LOOK versus SCAN?",
            "a": "LOOK reverses at the last request. SCAN goes to the end of the shaft. This car reverses when the set is empty, so it is LOOK-like."
          },
          {
            "q": "Does the code name the algorithm?",
            "a": "The comment says it finishes the direction. The sets are the implementation."
          }
        ],
        "red": "Do not say it is the elevator algorithm from the disk scheduler without saying what you dropped."
      },
      {
        "level": "mid",
        "q": "Is step thread-safe?",
        "short": "No. request and step both touch the sets with no lock.",
        "senior": "A lock around request and step on the car is the in-process fix. A concurrent set does not make ceiling-plus-remove one action. Do not demo two threads and assert one schedule.",
        "followups": [
          {
            "q": "What would you assert?",
            "a": "That every requested floor except the current one is eventually stopped at, not which thread won."
          },
          {
            "q": "Is volatile enough?",
            "a": "No. The sets need mutual exclusion, not just visibility."
          }
        ],
        "red": "Do not say TreeSet is synchronized."
      },
      {
        "level": "senior",
        "q": "A new scheduling strategy: where does it go?",
        "short": "Behind the choice of the next floor, not inside request().",
        "senior": "request only records a floor. step asks 'what is next?'. A strategy replaces that question when a second policy is real. One policy does not need an interface yet.",
        "followups": [
          {
            "q": "What is the extension the interviewer will name?",
            "a": "A second car, or 'serve the oldest first'."
          },
          {
            "q": "What stays?",
            "a": "The car still has one floor and one direction."
          }
        ],
        "red": "Do not add a strategy interface before the second policy exists."
      },
      {
        "level": "senior",
        "q": "What did you refuse to invent?",
        "short": "Capacity, doors, weight, and a lobby call versus a car call.",
        "senior": "Those change the model. A car call is a destination. A lobby call is a direction from a floor. This file only has destination floors.",
        "followups": [
          {
            "q": "How would a lobby call differ?",
            "a": "It would store a direction at a floor, and the car would stop and then still need a destination."
          },
          {
            "q": "Why does that matter?",
            "a": "Because the class fields would change. Do not pretend the TreeSet already stores it."
          }
        ],
        "red": "Do not draw an ElevatorController for a fleet of one and call it complete."
      },
      {
        "level": "senior",
        "q": "Why can the car not pass a floor and forget it?",
        "short": "The floor stays in the set until step removes it at the stop.",
        "senior": "If step removed it when the request arrived, a floor behind the car would be lost or served immediately. The set is the memory.",
        "followups": [
          {
            "q": "What if the same floor is requested twice?",
            "a": "One stop. The set collapses duplicates. Say so if the prompt cares about two passengers."
          },
          {
            "q": "What prints at 3?",
            "a": "stop 3 up."
          }
        ],
        "red": "Do not remove the request in request()."
      },
      {
        "level": "scenario",
        "q": "Two threads call request(4) and step. What is the invariant you want?",
        "short": "If 4 was requested before step decided there was nothing left, the car eventually stops at 4, or the request is still in a set.",
        "senior": "Without a lock that invariant is not held. With one lock around both methods it is. The expected output of the single-threaded main stays stop 3 up, stop 5 up, idle 5.",
        "followups": [
          {
            "q": "Do you lock the sets separately?",
            "a": "Not if step must move a floor from up to the car in one decision."
          },
          {
            "q": "What about a fair queue of people?",
            "a": "Out of scope. Floors, not people."
          }
        ],
        "red": "Do not claim the current sets are wait-free."
      },
      {
        "level": "scenario",
        "q": "The interviewer adds a second car. What do you say first?",
        "short": "Who chooses the car? Until there is a rule, a second Car object does nothing.",
        "senior": "A dispatcher would own the cars and the unassigned requests. Each car can keep the same step. The slice stops before that, on purpose.",
        "followups": [
          {
            "q": "Does Car change?",
            "a": "request might move to the dispatcher. step can stay."
          },
          {
            "q": "What is the trap?",
            "a": "A static list of cars inside Car, which is a hidden global."
          }
        ],
        "red": "Do not construct two cars in main and say you solved dispatch."
      },
      {
        "level": "scenario",
        "q": "Where is the state of the doors?",
        "short": "It is not in the model. The car only has a floor, a direction, and two sets.",
        "senior": "If the interviewer insists on doors, add a state with closed and open, and do not move while open. That is a state pattern only because the legal actions change. Say that when you add it, not before.",
        "followups": [
          {
            "q": "What does the file print instead?",
            "a": "stop lines and idle 5."
          },
          {
            "q": "Is idle a state?",
            "a": "It is the result of empty sets, not a third enum."
          }
        ],
        "red": "Do not describe door timing as if the program waited."
      }
    ],
    "revision": [
      "One car, floors as requests, no doors.",
      "Finish the current direction, then reverse once.",
      "A request for the current floor is ignored.",
      "Stops are 3 up, then 5 up, then idle at 5.",
      "TreeSet collapses duplicate floors.",
      "No lock. Do not claim thread safety."
    ],
    "prompt": "Teach me the one-car elevator in LldElevator.java. Explain the direction rule, why floor 1 is not a stop, and the lock you would add. Do not invent a second car. Quiz me one question at a time. Do not call an API.",
    "docs": [
      {
        "title": "Java Language Specification 21, Chapter 8 (Classes)",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html"
      },
      {
        "title": "java.util.TreeSet",
        "url": "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/TreeSet.html"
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
        "focus": "An elevator LLD walk-through. This page is one car and a direction set, not a fleet. Use the video for the larger picture and the file for the printed stops."
      }
    ],
    "code": {
      "file": "notes/java-examples/LldElevator.java",
      "run": "java notes/java-examples/LldElevator.java",
      "text": "/**\n * One elevator. It finishes the current direction before reversing. Not a fleet and not thread-safe.\n * Run: java notes/java-examples/LldElevator.java\n * Java Language Specification 21: https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html\n */\nimport java.util.TreeSet;\n\npublic class LldElevator {\n    public static void main(String[] args) {\n        Car car = new Car();\n        car.request(3);\n        car.request(1);\n        car.request(5);\n        while (car.step()) System.out.println(car.trace());\n        System.out.println(\"idle \" + car.floor());\n    }\n}\n\nfinal class Car {\n    private int floor = 1;\n    private int direction = 1;\n    private final TreeSet<Integer> up = new TreeSet<>();\n    private final TreeSet<Integer> down = new TreeSet<>();\n    private String last = \"start 1\";\n\n    void request(int floor) {\n        if (floor == this.floor) return;\n        if (floor > this.floor) up.add(floor);\n        else down.add(floor);\n    }\n\n    boolean step() {\n        Integer next = direction > 0 ? up.ceiling(floor) : down.floor(floor);\n        if (next == null) {\n            direction = -direction;\n            next = direction > 0 ? up.ceiling(floor) : down.floor(floor);\n        }\n        if (next == null) return false;\n        if (direction > 0) up.remove(next);\n        else down.remove(next);\n        floor = next;\n        last = \"stop \" + floor + \" \" + (direction > 0 ? \"up\" : \"down\");\n        return true;\n    }\n\n    String trace() { return last; }\n    int floor() { return floor; }\n}\n",
      "expected": "stop 3 up\nstop 5 up\nidle 5"
    }
  },
  "lld-vending": {
    "why": "A vending machine is a state machine with money. Interviewers listen for who owns the credit, what happens when the slot is empty, and whether you invented a change-making algorithm you did not write.",
    "sections": [
      {
        "id": "requirements",
        "title": "What this slice decided",
        "paragraphs": [
          "One slot, A1, price 10, stock 1. Credit accumulates. A select with too little credit does not dispense. A select of an empty slot refunds whatever credit is left and does not dispense. Unknown codes are rejected. No card network and no multi-coin change algorithm."
        ]
      },
      {
        "id": "walk",
        "title": "Walk that matches the output",
        "paragraphs": [
          "insert 5 leaves credit 5. select A1 prints need 5. insert 10 makes credit 15. select dispenses A1 and returns change 5, and stock is now 0. The next select refunds 0 because credit was already returned. The machine ends at credit 0.",
          "The machine is not thread-safe. Two selects can both see stock 1. A lock around select is the fix. The demo is one thread."
        ]
      }
    ],
    "visual": "Credit climbs to 15, one bar comes out with 5 back, and the next select finds an empty slot.",
    "diagram": {
      "kind": "class",
      "boxes": [
        {
          "name": "Machine",
          "fields": [
            "code",
            "price",
            "stock",
            "credit"
          ],
          "methods": [
            "insert(coins)",
            "select(want)"
          ]
        }
      ]
    },
    "sequence": {
      "kind": "sequence",
      "steps": [
        "Caller -> Machine: insert(5)",
        "Caller -> Machine: select(A1)",
        "Machine --> Caller: need 5",
        "Caller -> Machine: insert(10)",
        "Caller -> Machine: select(A1)",
        "Machine --> Caller: dispense A1 change 5"
      ]
    },
    "mistakes": [
      "Dispensing when credit is short.",
      "Refunding only sometimes, so coins get stuck.",
      "A state enum drawn on the board and a pile of booleans in the code."
    ],
    "failures": [
      "Stock decremented before the dispense is known to have happened, so a jam loses a paid item. This slice decrements only after the credit check, and it still cannot see a physical jam.",
      "Two buttons on one slot both passing the stock check."
    ],
    "tradeoffs": [
      {
        "choice": "Credit on the machine",
        "use": "One customer, one slot, and the money is in the machine until select.",
        "avoid": "Several customers can insert at once. Then credit needs an owner.",
        "alternative": "A session object per customer."
      },
      {
        "choice": "Refund on empty",
        "use": "The customer should not lose coins because the slot was empty.",
        "avoid": "You want the credit to stay for a different slot. This slice has one slot.",
        "alternative": "Keep the credit and print empty, if a second slot exists."
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "Who owns the credit?",
        "short": "The machine. insert adds. select either spends it or refunds it.",
        "senior": "There is no wallet object. That is enough for one customer. A second simultaneous customer would need a session, which this slice refuses.",
        "followups": [
          {
            "q": "What does need 5 mean?",
            "a": "Price 10, credit 5, nothing dispensed, credit kept."
          },
          {
            "q": "What is change 5?",
            "a": "15 was inserted in two steps, 10 was the price, 5 was returned, credit set to 0."
          }
        ],
        "red": "Do not invent a coin-by-coin change maker."
      },
      {
        "level": "basic",
        "q": "What happens when the slot is empty?",
        "short": "select refunds the current credit and prints empty refund. It does not dispense.",
        "senior": "After the successful dispense, credit is 0, so the following select prints empty refund 0. Stock stays 0.",
        "followups": [
          {
            "q": "Does insert after that work?",
            "a": "insert still adds credit. The program does not do that second insert."
          },
          {
            "q": "Is the refund a strategy?",
            "a": "No. It is the empty rule. One rule does not need a pattern."
          }
        ],
        "red": "Do not say the machine keeps the money when the slot is empty."
      },
      {
        "level": "mid",
        "q": "Where would a state object help?",
        "short": "When the legal buttons change: idle, collecting, dispensing. This file encodes that as checks inside select.",
        "senior": "A state object is worth it when the interviewer adds 'cannot insert while dispensing'. The checks are already the lifecycle. Naming State before the second state-dependent action is optional.",
        "followups": [
          {
            "q": "What is illegal today?",
            "a": "A non-positive insert, an unknown code, a short credit, an empty slot."
          },
          {
            "q": "What prints for unknown?",
            "a": "unknown and the code. The program does not call it."
          }
        ],
        "red": "Do not draw five states for two methods and stop."
      },
      {
        "level": "mid",
        "q": "Is select thread-safe?",
        "short": "No. It reads stock and then decrements it.",
        "senior": "Two threads can both dispense the last item. A lock around select and insert on the machine is the in-process fix. The printed output is the single-threaded one.",
        "followups": [
          {
            "q": "Would AtomicInteger fix stock alone?",
            "a": "Not if credit and stock must change together."
          },
          {
            "q": "What do you assert under threads?",
            "a": "That stock never goes negative, and that dispensed plus remaining equals the original stock."
          }
        ],
        "red": "Do not claim the int increment is atomic. It is not the whole decision."
      },
      {
        "level": "senior",
        "q": "A new slot is the extension. What changes?",
        "short": "The single code, price and stock become a map of slots. select looks up the code.",
        "senior": "insert can stay, if one credit is shared. If each slot has its own price, the need message uses that price. The empty rule stays.",
        "followups": [
          {
            "q": "Does OCP hold today?",
            "a": "No. The fields are single. Say that, then say the map is the change."
          },
          {
            "q": "What do you not copy?",
            "a": "The credit rules, into every slot."
          }
        ],
        "red": "Do not say the one-slot machine is already open for a second code."
      },
      {
        "level": "senior",
        "q": "What did you refuse?",
        "short": "Card payment, exact change algorithms, and a sold-out light as a class.",
        "senior": "Payment as an interface belongs on the BookMyShow page. Here the money is coins already in credit.",
        "followups": [
          {
            "q": "Why no Payment here?",
            "a": "insert is the payment. A card would be a different source of credit."
          },
          {
            "q": "What is the invariant?",
            "a": "Credit is never negative, and stock is never negative."
          }
        ],
        "red": "Do not add a payment gateway class to a coin slot."
      },
      {
        "level": "senior",
        "q": "Why does the successful select zero the credit?",
        "short": "The change is returned immediately. Leaving it as credit would let the next person buy with it.",
        "senior": "The program then shows empty refund 0, which is the consequence. If the product owner wants credit to stick, that is a different rule and the output changes.",
        "followups": [
          {
            "q": "Where is the change computed?",
            "a": "credit minus price, after the spend."
          },
          {
            "q": "What if price does not divide the coins?",
            "a": "This slice uses ints and does not model coin denominations."
          }
        ],
        "red": "Do not leave the change in the machine and also say you returned it."
      },
      {
        "level": "scenario",
        "q": "Two people press A1 with stock 1. What do you want?",
        "short": "One dispense, one refund or one rejection, and stock 0.",
        "senior": "The lock has to cover the stock check, the credit check, and both writes. This file does not have that lock. Do not invent which person won.",
        "followups": [
          {
            "q": "What stays outside the lock?",
            "a": "Formatting the string, if you want the lock small. The numbers must be decided inside."
          },
          {
            "q": "Is the UI the owner?",
            "a": "No. The machine is."
          }
        ],
        "red": "Do not synchronize only the print."
      },
      {
        "level": "scenario",
        "q": "The interviewer asks for a strategy per product price. Do you?",
        "short": "Not while the price is a field on the slot. A strategy is for a rule that changes shape, such as a happy-hour price.",
        "senior": "A happy-hour rule can be a Price policy. A constant 10 does not need one. Say the threshold.",
        "followups": [
          {
            "q": "What would the policy see?",
            "a": "The slot and an injected clock, not System.currentTimeMillis hidden inside."
          },
          {
            "q": "What does this file use?",
            "a": "A final-looking int price set by stock()."
          }
        ],
        "red": "Do not wrap the number 10 in a class."
      },
      {
        "level": "scenario",
        "q": "Trace the credit after every line.",
        "short": "5 after the first insert, still 5 on need 5, 15 after the second insert, 0 after dispense, 0 after the empty refund.",
        "senior": "That trace is the interview. If you cannot say it, you do not own the invariant. The last line of the program prints credit 0.",
        "followups": [
          {
            "q": "Which line dispenses?",
            "a": "The select after credit 15."
          },
          {
            "q": "Which line refunds?",
            "a": "The select after stock is 0."
          }
        ],
        "red": "Do not describe a path the program does not print."
      }
    ],
    "revision": [
      "One slot, price 10, stock 1.",
      "Short credit prints need and keeps the coins.",
      "Enough credit dispenses and returns the change.",
      "An empty slot refunds.",
      "Credit ends at 0.",
      "No lock around select."
    ],
    "prompt": "Teach me the vending slice in LldVending.java using the printed credit trace. Cover the empty refund, the change, and the lock you would add. Do not invent card payments. Quiz me one question at a time. Do not call an API.",
    "docs": [
      {
        "title": "Java Language Specification 21, Chapter 8 (Classes)",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html"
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
        "focus": "A longer vending-machine LLD. This page is one slot and the credit trace. The video's extra states are the comparison, not extra behaviour in the file."
      }
    ],
    "code": {
      "file": "notes/java-examples/LldVending.java",
      "run": "java notes/java-examples/LldVending.java",
      "text": "/**\n * Vending machine: cash in, select, dispense or refund. Inventory and price live on the machine, not the UI.\n * Not thread-safe.\n * Run: java notes/java-examples/LldVending.java\n * Java Language Specification 21: https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html\n */\npublic class LldVending {\n    public static void main(String[] args) {\n        Machine machine = new Machine();\n        machine.stock(\"A1\", 10, 1);\n        System.out.println(machine.insert(5));\n        System.out.println(machine.select(\"A1\"));\n        System.out.println(machine.insert(10));\n        System.out.println(machine.select(\"A1\"));\n        System.out.println(machine.select(\"A1\"));\n        System.out.println(\"credit \" + machine.credit());\n    }\n}\n\nfinal class Machine {\n    private String code;\n    private int price;\n    private int stock;\n    private int credit;\n\n    void stock(String code, int price, int stock) {\n        this.code = code;\n        this.price = price;\n        this.stock = stock;\n    }\n\n    String insert(int coins) {\n        if (coins <= 0) return \"rejected coins\";\n        credit += coins;\n        return \"credit \" + credit;\n    }\n\n    String select(String want) {\n        if (!want.equals(code)) return \"unknown \" + want;\n        if (stock <= 0) {\n            int back = credit;\n            credit = 0;\n            return \"empty refund \" + back;\n        }\n        if (credit < price) return \"need \" + (price - credit);\n        credit -= price;\n        stock--;\n        int change = credit;\n        credit = 0;\n        return \"dispense \" + want + \" change \" + change;\n    }\n\n    int credit() { return credit; }\n}\n",
      "expected": "credit 5\nneed 5\ncredit 15\ndispense A1 change 5\nempty refund 0\ncredit 0"
    }
  },
  "lld-lru": {
    "why": "LRU is the machine-coding question that checks O(1) get and put, and whether you know what 'least recently used' means after an update. Day 29 already has LruCache.java. This page is the same map-plus-list design in a new file, plus the follow-ups. The day file is not edited.",
    "sections": [
      {
        "id": "requirements",
        "title": "What this slice decided",
        "paragraphs": [
          "Capacity 2. get of a missing key prints miss. put of an existing key updates the value and moves the node to most-recent. A new key at capacity evicts the least-recent. Capacity below 1 throws. There is no expiry and no loader.",
          "The structure is a HashMap plus a doubly linked list with sentinel head and tail, the same idea as Day 29. It is not LinkedHashMap, though LinkedHashMap(accessOrder=true) is the JDK cousin."
        ]
      },
      {
        "id": "walk",
        "title": "Walk that matches the output",
        "paragraphs": [
          "put 1, put 2, get 1 moves 1 to the front. put 3 evicts 2. get 2 is miss. get 3 is c. put 1 updates the value to A and the order is 1 then 3. capacity 0 throws.",
          "Two threads can corrupt the links. The file has no lock. A lock around get and put, or a concurrent design you can explain, is the follow-up. Do not print a race."
        ]
      }
    ],
    "visual": "After get 1, the next insert evicts 2, not 1. Updating 1 keeps it and changes the value to A.",
    "diagram": {
      "kind": "class",
      "boxes": [
        {
          "name": "Lru",
          "fields": [
            "capacity",
            "index",
            "head",
            "tail"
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
      ]
    },
    "sequence": {
      "kind": "sequence",
      "steps": [
        "Caller -> Lru: get(1)",
        "Lru --> Caller: a",
        "Caller -> Lru: put(3, c)",
        "Caller -> Lru: get(2)",
        "Lru --> Caller: miss"
      ]
    },
    "mistakes": [
      "Evicting the most recently used because the list direction is backwards.",
      "A capacity of 0 that stores nothing and returns misses, instead of rejecting the cache.",
      "Saying Day 29 is a different design. It is the same map and list."
    ],
    "failures": [
      "A get that updates the map and not the list, so eviction removes a hot key.",
      "A concurrent get and put that unlink the same node twice and lose the sentinel links. The cache then loops or drops keys."
    ],
    "tradeoffs": [
      {
        "choice": "HashMap plus doubly linked list",
        "use": "You need O(1) move-to-front and O(1) eviction, and you want the links visible in an interview.",
        "avoid": "You just need a cache and may use the JDK.",
        "alternative": "LinkedHashMap with accessOrder true, and removeEldestEntry."
      },
      {
        "choice": "Reject capacity below 1",
        "use": "A cache that cannot hold an entry is a programming error.",
        "avoid": "The caller wants a switchable disabled cache. Then a no-op implementation is clearer than capacity 0.",
        "alternative": "A NullCache that never stores."
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "Why is get 2 a miss?",
        "short": "put 3 happened after get 1, so 1 was most recent and 2 was least recent. 2 was evicted.",
        "senior": "Order at the end is 1,3 because put 1 updated the existing key and moved it to the front. The value is A, not a.",
        "followups": [
          {
            "q": "What is O(1)?",
            "a": "Map lookup, unlink, and insert-after-head are all constant time."
          },
          {
            "q": "What does capacity 0 do?",
            "a": "The constructor throws. The program prints capacity 0 rejected."
          }
        ],
        "red": "Do not say the list is optional."
      },
      {
        "level": "basic",
        "q": "How does this relate to Day 29?",
        "short": "Day 29's LruCache.java is the same design: HashMap, doubly linked list, sentinels, get moves to most recent, put evicts the tail side.",
        "senior": "This file is LldLruPage.java so the lesson file stays untouched. If your answer differs from Day 29, say why.",
        "followups": [
          {
            "q": "Did you change LruCache.java?",
            "a": "No."
          },
          {
            "q": "What is the JDK shortcut?",
            "a": "LinkedHashMap access-order and removeEldestEntry. Say the trade-off: less code, less to draw."
          }
        ],
        "red": "Do not claim you wrote the Day 29 file on this page."
      },
      {
        "level": "mid",
        "q": "What does put of an existing key do?",
        "short": "It changes the value and moves the node to most recent. It does not evict.",
        "senior": "put 1 the second time sets A. If you evict on update you will drop a hot key. That is the usual bug.",
        "followups": [
          {
            "q": "What if the new value is null?",
            "a": "This slice uses strings and does not store null. Say so."
          },
          {
            "q": "Where is the node found?",
            "a": "The map. The list is not scanned."
          }
        ],
        "red": "Do not scan the list to find the key."
      },
      {
        "level": "mid",
        "q": "Is it thread-safe?",
        "short": "No. The map and the links are updated with no lock.",
        "senior": "A single lock around get and put keeps the map and the list in agreement. ConcurrentHashMap alone does not, because the list is a second structure. Do not demo a torn list.",
        "followups": [
          {
            "q": "What would you lock?",
            "a": "The cache, for this size. A lock per key is the wrong granularity because eviction touches another key."
          },
          {
            "q": "Is volatile on head enough?",
            "a": "No."
          }
        ],
        "red": "Do not say HashMap is concurrent."
      },
      {
        "level": "senior",
        "q": "Why sentinels?",
        "short": "head and tail never hold a key, so insert and unlink do not special-case an empty list.",
        "senior": "The least recent real node is tail.prev. Eviction unlinks that node and removes its key. Forgetting to remove the map entry leaves a ghost.",
        "followups": [
          {
            "q": "What does order() skip?",
            "a": "The sentinels. It prints only real keys."
          },
          {
            "q": "Can the list contain a key the map does not?",
            "a": "Not after a correct put or get. That split is a bug."
          }
        ],
        "red": "Do not unlink a sentinel."
      },
      {
        "level": "senior",
        "q": "When would you not hand-roll this?",
        "short": "When the interview allows LinkedHashMap, or when you need expiry, weighing, or a loader. Those are a different cache.",
        "senior": "This page is the interview core. A loading cache that calls a database inside get is a product decision, not this file.",
        "followups": [
          {
            "q": "What did you refuse?",
            "a": "TTL, refresh, and a bounded weigher."
          },
          {
            "q": "What is the invariant?",
            "a": "Size is at most capacity, and the front is the most recently used."
          }
        ],
        "red": "Do not add a database loader in get."
      },
      {
        "level": "senior",
        "q": "Capacity 1. put a, put b. What is in the cache?",
        "short": "Only b. a was evicted. The file uses capacity 2, but the rule is the same.",
        "senior": "get of a is miss. get of b returns the value and keeps b. You should be able to say this without running it.",
        "followups": [
          {
            "q": "What about capacity 2 and a get of a before put b?",
            "a": "a becomes most recent, so b is evicted. That is the program's first half."
          },
          {
            "q": "What if get misses?",
            "a": "The list does not change. The program's get 2 is that case."
          }
        ],
        "red": "Do not move a missing key onto the list."
      },
      {
        "level": "scenario",
        "q": "Two threads put different keys at capacity. What do you promise?",
        "short": "The size never exceeds capacity, and every surviving key is reachable from both the map and the list.",
        "senior": "The current code promises that only in one thread. With a lock, a failed assertion is a bug. Without a lock, the links can cycle. The single-thread output stays the printed one.",
        "followups": [
          {
            "q": "Do you use ConcurrentHashMap.compute?",
            "a": "Only if the list update is inside the same atomic action, which it is not for two nodes."
          },
          {
            "q": "What test avoids a fixed interleaving?",
            "a": "Assert size and that order() keys equal the map keys."
          }
        ],
        "red": "Do not assert which of the two puts was evicted."
      },
      {
        "level": "scenario",
        "q": "The interviewer says use one LinkedList and a map. What is wrong?",
        "short": "Removing a node from the middle of a LinkedList is O(n) unless you already hold the node and it is a doubly linked node you can unlink.",
        "senior": "The map must store the node, not the value alone, so get can unlink in O(1). A value-only map forces a scan.",
        "followups": [
          {
            "q": "What does this map store?",
            "a": "Node, which has the value and the links."
          },
          {
            "q": "Is the list Java's LinkedList?",
            "a": "No. It is the Node chain, so unlink is local."
          }
        ],
        "red": "Do not say any list is O(1) to reorder."
      },
      {
        "level": "scenario",
        "q": "Update moves to MRU. When would you not want that?",
        "short": "When the policy is 'least frequently used', or when a read should not refresh the entry. Then get must not move the node.",
        "senior": "Say the policy before you draw the list. This file's policy is least recently used, so get 1 saves key 1 from the next eviction.",
        "followups": [
          {
            "q": "What is the opposite bug?",
            "a": "put of a new key that does not evict, so the size exceeds capacity."
          },
          {
            "q": "How do you see it in the output?",
            "a": "order has two keys after a third distinct put, and get 2 is miss."
          }
        ],
        "red": "Do not refresh on get if you claimed LFU."
      }
    ],
    "revision": [
      "Map plus doubly linked list, sentinels, same idea as Day 29.",
      "get miss does not change the list. get hit moves to MRU.",
      "put update changes the value and moves to MRU. It does not evict.",
      "put of a new key at capacity evicts the tail side.",
      "capacity below 1 throws.",
      "Not thread-safe. LinkedHashMap is the JDK cousin."
    ],
    "prompt": "Teach me the LRU in LldLruPage.java and how it relates to Day 29's LruCache.java without editing that file. Use the printed gets. Cover capacity 0, an update, and concurrent access. Quiz me one question at a time. Do not call an API.",
    "docs": [
      {
        "title": "Java Language Specification 21, Chapter 8 (Classes)",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html"
      },
      {
        "title": "LinkedHashMap",
        "url": "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedHashMap.html"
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
        "focus": "An LRU LLD walk-through. This page's file is the map and sentinel list, and it is not a change to the Day 29 source."
      }
    ],
    "code": {
      "file": "notes/java-examples/LldLruPage.java",
      "run": "java notes/java-examples/LldLruPage.java",
      "text": "/**\n * LRU for the topic page. Same idea as Day 29's LruCache.java (map + doubly linked list, sentinels).\n * This file is separate and does not change that lesson. Not thread-safe: two threads can corrupt the links.\n * Run: java notes/java-examples/LldLruPage.java\n * LinkedHashMap access-order is the JDK cousin: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedHashMap.html\n */\nimport java.util.HashMap;\nimport java.util.Map;\n\npublic class LldLruPage {\n    public static void main(String[] args) {\n        Lru cache = new Lru(2);\n        cache.put(1, \"a\");\n        cache.put(2, \"b\");\n        System.out.println(\"get1 \" + cache.get(1));\n        cache.put(3, \"c\");\n        System.out.println(\"get2 \" + cache.get(2));\n        System.out.println(\"get3 \" + cache.get(3));\n        cache.put(1, \"A\");\n        System.out.println(\"get1 \" + cache.get(1));\n        System.out.println(\"order \" + cache.order());\n        try {\n            new Lru(0);\n            System.out.println(\"capacity 0 accepted\");\n        } catch (IllegalArgumentException ex) {\n            System.out.println(\"capacity 0 rejected\");\n        }\n    }\n}\n\nfinal class Lru {\n    private final int capacity;\n    private final Map<Integer, Node> index = new HashMap<>();\n    private final Node head = new Node(0, \"\");\n    private final Node tail = new Node(0, \"\");\n\n    Lru(int capacity) {\n        if (capacity < 1) throw new IllegalArgumentException(\"capacity\");\n        this.capacity = capacity;\n        head.next = tail;\n        tail.prev = head;\n    }\n\n    String get(int key) {\n        Node node = index.get(key);\n        if (node == null) return \"miss\";\n        moveToFront(node);\n        return node.value;\n    }\n\n    void put(int key, String value) {\n        Node node = index.get(key);\n        if (node != null) {\n            node.value = value;\n            moveToFront(node);\n            return;\n        }\n        if (index.size() == capacity) {\n            Node victim = tail.prev;\n            unlink(victim);\n            index.remove(victim.key);\n        }\n        Node created = new Node(key, value);\n        index.put(key, created);\n        insertAfterHead(created);\n    }\n\n    String order() {\n        StringBuilder out = new StringBuilder();\n        for (Node node = head.next; node != tail; node = node.next) {\n            if (out.length() > 0) out.append(',');\n            out.append(node.key);\n        }\n        return out.toString();\n    }\n\n    private void moveToFront(Node node) { unlink(node); insertAfterHead(node); }\n    private void insertAfterHead(Node node) {\n        node.next = head.next;\n        node.prev = head;\n        head.next.prev = node;\n        head.next = node;\n    }\n    private void unlink(Node node) {\n        node.prev.next = node.next;\n        node.next.prev = node.prev;\n    }\n\n    static final class Node {\n        final int key;\n        String value;\n        Node prev;\n        Node next;\n        Node(int key, String value) { this.key = key; this.value = value; }\n    }\n}\n",
      "expected": "get1 a\nget2 miss\nget3 c\nget1 A\norder 1,3\ncapacity 0 rejected"
    }
  },
  "lld-splitwise": {
    "why": "Splitwise is about money invariants: the shares must add up, and the simplified payments must settle the same nets. A senior answer uses integers, says what ExpenseSplit.java is not, and does not claim a minimal graph beyond what the code does.",
    "sections": [
      {
        "id": "requirements",
        "title": "What this slice decided",
        "paragraphs": [
          "Amounts are integer paise so the demo does not depend on binary floating point. Equal requires an even split or it throws. Exact requires the shares to sum to the amount. Percent requires the percents to sum to 100 and the integer shares to sum to the amount.",
          "ExpenseSplit.java exists in the repo and is not this design. It is not a scheduled lesson. This page does not edit it."
        ]
      },
      {
        "id": "walk",
        "title": "Walk that matches the output",
        "paragraphs": [
          "A pays 90 equally across A, B and C. B pays 50 exact, 20 from A and 30 from C. C pays 100, 25 percent A and 75 percent B. Nets are A=15, B=-55, C=40. Simplify pays the debtors against the creditors in name order: B pays 15 to A, then B pays 40 to C.",
          "The simplify step is greedy on two sorted lists. It settles the nets. It does not claim the fewest payments in every graph; with these numbers the two payments are the settlement."
        ]
      }
    ],
    "visual": "Three expenses become nets A=15, B=-55, C=40, settled by two payments from B.",
    "diagram": {
      "kind": "class",
      "boxes": [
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
        },
        {
          "name": "Ledger",
          "fields": [
            "net"
          ],
          "methods": [
            "add(split)",
            "simplify()"
          ]
        }
      ]
    },
    "sequence": {
      "kind": "sequence",
      "steps": [
        "Caller -> Ledger: equal A 90",
        "Caller -> Ledger: exact B 50",
        "Caller -> Ledger: percent C 100",
        "Ledger --> Caller: net A=15 B=-55 C=40",
        "Ledger --> Caller: B pays 15 to A"
      ]
    },
    "mistakes": [
      "Using double for money and then comparing for equality.",
      "Saying ExpenseSplit.java already is this ledger.",
      "A simplify that changes the nets."
    ],
    "failures": [
      "A percent that rounds each share down and loses a paise, so the group never settles. This file throws if the integer shares do not add up.",
      "A payment recorded twice because add was not idempotent and the caller retried. The ledger trusts the caller."
    ],
    "tradeoffs": [
      {
        "choice": "Integer paise",
        "use": "The sum must be exact.",
        "avoid": "You are showing a UI that already speaks in rupees with a formatter. Convert at the edge.",
        "alternative": "BigDecimal with a scale, if you must. The JDK page is in the sources."
      },
      {
        "choice": "Greedy simplify",
        "use": "You want some settlement that matches the nets, deterministically.",
        "avoid": "You promised the minimum number of payments for a general graph. That is a harder algorithm. Do not claim it.",
        "alternative": "Leave the pairwise debts, if the product shows them."
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "Why integers?",
        "short": "So 90 split three ways is 30, and the nets sum to 0 without a binary fraction.",
        "senior": "Equal throws if the amount does not divide. Percent throws if the rounded shares do not add up. That is stricter than silently dropping a paise.",
        "followups": [
          {
            "q": "What is BigDecimal for?",
            "a": "A scale and a rounding mode, when you leave integers. The source link is the JDK page."
          },
          {
            "q": "Do the nets sum to 0?",
            "a": "15 + -55 + 40 = 0."
          }
        ],
        "red": "Do not use double and ==."
      },
      {
        "level": "basic",
        "q": "What is ExpenseSplit.java?",
        "short": "A file that already existed. It is not this ledger and it is not a scheduled lesson.",
        "senior": "This page's design is equal, exact, percent, and a simplify step. Do not describe that older file as if you had read it into this output.",
        "followups": [
          {
            "q": "Did you edit it?",
            "a": "No."
          },
          {
            "q": "What does this file print?",
            "a": "The net line and two payments."
          }
        ],
        "red": "Do not say the old file is the full Simplify-debts system."
      },
      {
        "level": "mid",
        "q": "Who checks the shares?",
        "short": "The factory methods. exact sums the shares. percent sums the percents and the computed shares.",
        "senior": "A bad split never reaches the ledger. That is the invariant boundary.",
        "followups": [
          {
            "q": "What if someone is not in the group?",
            "a": "add throws on the name."
          },
          {
            "q": "What if the payer is not a participant?",
            "a": "Allowed. C pays and is not in the percent pair. C's net still rises by 100."
          }
        ],
        "red": "Do not fix shares inside simplify."
      },
      {
        "level": "mid",
        "q": "Is simplify the minimum number of payments?",
        "short": "For this input it produces two payments and the nets settle. The algorithm is greedy, not a proof of minimum for every graph.",
        "senior": "Creditors and debtors are sorted by name so the output is stable. A different order would still settle, with different pairs. Say that.",
        "followups": [
          {
            "q": "Does it mutate the stored nets?",
            "a": "No. It copies the amounts into arrays."
          },
          {
            "q": "What if someone is at 0?",
            "a": "They are in neither list."
          }
        ],
        "red": "Do not claim a general minimum-cash-flow theorem you did not implement."
      },
      {
        "level": "senior",
        "q": "A new split type, shares by weight. Where does it go?",
        "short": "A new factory that turns weights into integer shares and checks the sum, then the same ledger.",
        "senior": "The ledger only sees payer, amount, and shares. OCP holds at the ledger. The factory is the extension.",
        "followups": [
          {
            "q": "What test do you add?",
            "a": "The shares sum to the amount, and a bad weight throws."
          },
          {
            "q": "What do you not change?",
            "a": "simplify, if the nets are still integers."
          }
        ],
        "red": "Do not put weight math inside the ledger loop."
      },
      {
        "level": "senior",
        "q": "Is the ledger thread-safe?",
        "short": "No. add reads and writes the net array with no lock.",
        "senior": "Two expenses at once can lose an update. A lock around add is enough for this array. The printed demo is one thread.",
        "followups": [
          {
            "q": "What about simplify during add?",
            "a": "It could observe a torn net. The same lock should cover both, or simplify should be a read under the lock."
          },
          {
            "q": "Is the output deterministic?",
            "a": "Yes, in one thread, because of the name sort."
          }
        ],
        "red": "Do not say the sort makes it thread-safe."
      },
      {
        "level": "senior",
        "q": "Trace A's net.",
        "short": "Equal: +90 -30 = 60. Exact: A owes 20, so 40. Percent: A owes 25, so 15.",
        "senior": "B ends at -55 and C at 40. If you cannot walk that, do not talk about graphs yet.",
        "followups": [
          {
            "q": "Who pays whom?",
            "a": "B pays 15 to A, then 40 to C."
          },
          {
            "q": "Why A first?",
            "a": "Creditors are sorted by name. A before C."
          }
        ],
        "red": "Do not skip the arithmetic."
      },
      {
        "level": "scenario",
        "q": "Two threads add expenses. What do you want?",
        "short": "Each participant's net equal to the sum of their shares, and the nets still summing to 0.",
        "senior": "Without a lock a lost update breaks the sum. The assertion is on the nets, not on a thread schedule.",
        "followups": [
          {
            "q": "Do you lock per person?",
            "a": "You can, if every expense locks people in a fixed order. One ledger lock is simpler and enough here."
          },
          {
            "q": "What did you refuse?",
            "a": "A server, a login, and a currency-exchange rate."
          }
        ],
        "red": "Do not assert the print order of two threads."
      },
      {
        "level": "scenario",
        "q": "Percent 50/50 of an odd amount. What happens?",
        "short": "The integer shares will not sum to the amount, and the factory throws.",
        "senior": "That is a choice. Another product would give the remainder to the payer. This file refuses the split so the loss is visible. Say which choice you made.",
        "followups": [
          {
            "q": "Why throw instead of dropping a paise?",
            "a": "A dropped paise never settles."
          },
          {
            "q": "What would you change?",
            "a": "A documented remainder policy, and a test for the odd amount."
          }
        ],
        "red": "Do not round and hope."
      },
      {
        "level": "scenario",
        "q": "The interviewer asks for the smallest number of payments. What do you say?",
        "short": "The greedy pairing settles the debt. I will not call it minimum for every graph unless I am ready to explain the algorithm I actually wrote.",
        "senior": "With one debtor the two payments are obviously enough. With a denser graph, minimum payments is a different problem. Offer to state the greedy rule.",
        "followups": [
          {
            "q": "What is the rule?",
            "a": "Repeatedly pay the minimum of the first remaining creditor and debtor, in name order."
          },
          {
            "q": "What is a red flag?",
            "a": "A picture of a flow network and no code that matches it."
          }
        ],
        "red": "Do not name a paper you did not implement."
      }
    ],
    "revision": [
      "Integer amounts. Equal, exact and percent check their sums.",
      "ExpenseSplit.java is not this ledger and was not edited.",
      "Nets are A=15, B=-55, C=40.",
      "B pays 15 to A and 40 to C. Name order makes it stable.",
      "Greedy simplify settles the nets. It is not a general minimum-cash-flow proof.",
      "No lock around add."
    ],
    "prompt": "Teach me the splitwise slice in LldSplitwise.java. Walk the three expenses to the nets, then the two payments. Say what ExpenseSplit.java is not. Quiz me one question at a time. Do not call an API.",
    "docs": [
      {
        "title": "Java Language Specification 21, Chapter 8 (Classes)",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html"
      },
      {
        "title": "BigDecimal",
        "url": "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/math/BigDecimal.html"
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
        "focus": "A Splitwise LLD. This page is the integer ledger and the two printed payments. Compare the video's model with the nets, and do not treat ExpenseSplit.java as the video."
      }
    ],
    "code": {
      "file": "notes/java-examples/LldSplitwise.java",
      "run": "java notes/java-examples/LldSplitwise.java",
      "text": "/**\n * Equal, exact and percent splits, then simplify debts. Not ExpenseSplit.java and not a scheduled lesson.\n * Amounts are integer paise so the demo does not depend on binary floating point.\n * Run: java notes/java-examples/LldSplitwise.java\n * BigDecimal guidance, if you leave integers: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/math/BigDecimal.html\n */\nimport java.util.Arrays;\nimport java.util.Comparator;\n\npublic class LldSplitwise {\n    public static void main(String[] args) {\n        Ledger ledger = new Ledger(\"A\", \"B\", \"C\");\n        ledger.add(Split.equal(\"A\", 90, \"A\", \"B\", \"C\"));\n        ledger.add(Split.exact(\"B\", 50, new String[] {\"A\", \"C\"}, new int[] {20, 30}));\n        ledger.add(Split.percent(\"C\", 100, new String[] {\"A\", \"B\"}, new int[] {25, 75}));\n        System.out.println(\"net \" + ledger.netLine());\n        for (String line : ledger.simplify()) System.out.println(line);\n    }\n}\n\nfinal class Split {\n    final String payer;\n    final int amount;\n    final String[] people;\n    final int[] shares;\n\n    private Split(String payer, int amount, String[] people, int[] shares) {\n        this.payer = payer;\n        this.amount = amount;\n        this.people = people;\n        this.shares = shares;\n    }\n\n    static Split equal(String payer, int amount, String... people) {\n        if (amount % people.length != 0) throw new IllegalArgumentException(\"equal split remainder\");\n        int each = amount / people.length;\n        int[] shares = new int[people.length];\n        Arrays.fill(shares, each);\n        return new Split(payer, amount, people, shares);\n    }\n\n    static Split exact(String payer, int amount, String[] people, int[] shares) {\n        int sum = 0;\n        for (int share : shares) sum += share;\n        if (sum != amount) throw new IllegalArgumentException(\"exact shares\");\n        return new Split(payer, amount, people, shares);\n    }\n\n    static Split percent(String payer, int amount, String[] people, int[] percents) {\n        int sum = 0;\n        for (int percent : percents) sum += percent;\n        if (sum != 100) throw new IllegalArgumentException(\"percent\");\n        int[] shares = new int[people.length];\n        int used = 0;\n        for (int i = 0; i < people.length; i++) {\n            shares[i] = amount * percents[i] / 100;\n            used += shares[i];\n        }\n        if (used != amount) throw new IllegalArgumentException(\"percent remainder\");\n        return new Split(payer, amount, people, shares);\n    }\n}\n\nfinal class Ledger {\n    private final String[] names;\n    private final int[] net;\n\n    Ledger(String... names) {\n        this.names = names;\n        this.net = new int[names.length];\n    }\n\n    void add(Split split) {\n        add(split.payer, split.amount);\n        for (int i = 0; i < split.people.length; i++) add(split.people[i], -split.shares[i]);\n    }\n\n    private void add(String name, int delta) {\n        for (int i = 0; i < names.length; i++) if (names[i].equals(name)) { net[i] += delta; return; }\n        throw new IllegalArgumentException(name);\n    }\n\n    String netLine() {\n        StringBuilder out = new StringBuilder();\n        for (int i = 0; i < names.length; i++) {\n            if (i > 0) out.append(' ');\n            out.append(names[i]).append('=').append(net[i]);\n        }\n        return out.toString();\n    }\n\n    java.util.List<String> simplify() {\n        record Party(String name, int amount) {}\n        java.util.List<Party> creditors = new java.util.ArrayList<>();\n        java.util.List<Party> debtors = new java.util.ArrayList<>();\n        for (int i = 0; i < names.length; i++) {\n            if (net[i] > 0) creditors.add(new Party(names[i], net[i]));\n            else if (net[i] < 0) debtors.add(new Party(names[i], -net[i]));\n        }\n        creditors.sort(Comparator.comparing(Party::name));\n        debtors.sort(Comparator.comparing(Party::name));\n        java.util.List<String> lines = new java.util.ArrayList<>();\n        int i = 0, j = 0;\n        int[] credit = creditors.stream().mapToInt(Party::amount).toArray();\n        int[] debt = debtors.stream().mapToInt(Party::amount).toArray();\n        while (i < creditors.size() && j < debtors.size()) {\n            int pay = Math.min(credit[i], debt[j]);\n            lines.add(debtors.get(j).name + \" pays \" + pay + \" to \" + creditors.get(i).name);\n            credit[i] -= pay;\n            debt[j] -= pay;\n            if (credit[i] == 0) i++;\n            if (debt[j] == 0) j++;\n        }\n        return lines;\n    }\n}\n",
      "expected": "net A=15 B=-55 C=40\nB pays 15 to A\nB pays 40 to C"
    }
  },
  "lld-bookmyshow": {
    "why": "BookMyShow in an LLD round is seats, a hold, and a payment boundary. It is not the HLD (no cities, no search, no CDN). A senior answer says who may confirm a hold, when it expires, and that two threads can both pass the free check until you lock.",
    "sections": [
      {
        "id": "requirements",
        "title": "What this slice decided",
        "paragraphs": [
          "One show, two seats, a hold of 10 time units, and a Payment interface that returns a receipt. The clock is an int the caller passes, so the demo does not read the wall clock. Days 1, 19 and 44 are a single-seat lab. They are not this design.",
          "No seat map search, no city, and no distributed lock. A second hold of a held seat is rejected. Only the holder can confirm."
        ]
      },
      {
        "id": "walk",
        "title": "Walk that matches the output",
        "paragraphs": [
          "U1 holds A1 at t=0. U2 is rejected while it is held. U1 confirms at t=2 and the payment charges 200. U3 holds A2 at t=0 until t=10. expire(11) frees A2. U4 holds it at t=12.",
          "confirm and hold read the state and then write it. Two threads can both see free. The file has no lock. Do not print that race."
        ]
      }
    ],
    "visual": "A1 is held, a second user is rejected, the holder pays, and A2 expires so someone else can hold it.",
    "diagram": {
      "kind": "class",
      "boxes": [
        {
          "name": "Show",
          "fields": [
            "id",
            "holdFor",
            "seats"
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
          "name": "Payment",
          "fields": [],
          "methods": [
            "charge(amount)"
          ]
        }
      ]
    },
    "sequence": {
      "kind": "sequence",
      "steps": [
        "U1 -> Show: hold(A1)",
        "Show --> U1: held",
        "U2 -> Show: hold(A1)",
        "Show --> U2: reject hold A1 held",
        "U1 -> Show: confirm(A1)",
        "Show -> Payment: charge(200)",
        "Payment --> Show: paid 200"
      ]
    },
    "mistakes": [
      "Confirming a seat another user holds.",
      "Using the wall clock so the test depends on the minute.",
      "Turning this into the HLD with cities and recommendations."
    ],
    "failures": [
      "A hold that expires in the database after the user has already been charged, because expire and confirm are not one decision.",
      "Two confirms of the same free seat both charging the card."
    ],
    "tradeoffs": [
      {
        "choice": "Injected clock",
        "use": "Expiry must be testable.",
        "avoid": "You are writing a UI clock. Then pass the same clock in.",
        "alternative": "Clock interface, if more than one class needs it."
      },
      {
        "choice": "Payment as an interface",
        "use": "The show should not know the provider.",
        "avoid": "The slice has no payment. Then do not invent a charge.",
        "alternative": "A method the test fakes, which is what main does."
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "Who can confirm A1?",
        "short": "The user who holds it, and only while the hold has not expired.",
        "senior": "U2 cannot hold it in the meantime. The charge runs only after that check. The receipt is paid 200.",
        "followups": [
          {
            "q": "What if the holder is late?",
            "a": "expire or the next hold/confirm calls Seat.expire and the seat is free."
          },
          {
            "q": "What is the hold length?",
            "a": "10 time units, passed into the show."
          }
        ],
        "red": "Do not confirm a seat because the user clicked twice."
      },
      {
        "level": "basic",
        "q": "How is this not days 1, 19 and 44?",
        "short": "Those days are one seat and book(). This slice has a show, two seats, hold, confirm, expire, and a payment interface.",
        "senior": "It is also not the HLD. There is one process and no search.",
        "followups": [
          {
            "q": "Did you reuse OopSeat?",
            "a": "No. This is LldBookMyShow.java."
          },
          {
            "q": "What does expire(11) print?",
            "a": "expired 1, which is A2."
          }
        ],
        "red": "Do not say the single-seat lab is a ticket system."
      },
      {
        "level": "mid",
        "q": "Where is the invariant?",
        "short": "A seat is free, held by one user until a time, or booked.",
        "senior": "hold from held or booked is rejected. confirm from a different user is rejected. The seat object owns the fields.",
        "followups": [
          {
            "q": "What does a missing seat id do on confirm?",
            "a": "missing and the id. hold creates the seat."
          },
          {
            "q": "Is booked expirable?",
            "a": "No. expire only clears held seats past until."
          }
        ],
        "red": "Do not store the holder on the show and on the seat."
      },
      {
        "level": "mid",
        "q": "Is it thread-safe?",
        "short": "No.",
        "senior": "Two holds can both see free. A lock around hold, confirm and expire on the show makes the check and the write one decision. Payment should be called only after you have decided this thread owns the seat, and a failed charge must not leave it booked. This file charges then marks booked, in one thread.",
        "followups": [
          {
            "q": "What if charge throws?",
            "a": "The slice's payment does not throw. A real one must not mark booked, or must release the hold."
          },
          {
            "q": "What do you assert with two threads?",
            "a": "One booked user, not which thread won."
          }
        ],
        "red": "Do not say the HashMap is concurrent."
      },
      {
        "level": "senior",
        "q": "A new seat type, recliner, with a different price. Where does it go?",
        "short": "On the seat or on a price policy the show asks. confirm should not grow a switch on a string if the price is data.",
        "senior": "The payment interface stays. OCP holds if the new type is data or a strategy, not a copy of confirm.",
        "followups": [
          {
            "q": "What is the price today?",
            "a": "200, inside confirm. Say that it is a constant, not a strategy yet."
          },
          {
            "q": "What did you refuse?",
            "a": "A city, a movie search, and a chart of seats."
          }
        ],
        "red": "Do not price the seat inside the payment provider."
      },
      {
        "level": "senior",
        "q": "Why is the clock a parameter?",
        "short": "So expire(11) is deterministic. The test does not sleep.",
        "senior": "A hidden Instant.now() would make the expected output a lie. The same idea belongs in any hold.",
        "followups": [
          {
            "q": "Where is the hold deadline stored?",
            "a": "Seat.until, set to now + holdFor."
          },
          {
            "q": "What prints for U4?",
            "a": "held S1 A2 U4."
          }
        ],
        "red": "Do not call System.currentTimeMillis in the domain rule."
      },
      {
        "level": "senior",
        "q": "Payment fails after you marked the seat booked. What should happen?",
        "short": "The seat should not stay booked if the money did not move. This file never fails the payment, so it does not show the rollback.",
        "senior": "The order in a stricter design is: decide the seat is yours, charge, then mark booked, and release the hold if the charge fails. Say the current order: charge then set booked, and the payment cannot fail in this demo.",
        "followups": [
          {
            "q": "What does the demo payment do?",
            "a": "Returns paid and the amount."
          },
          {
            "q": "What is the red flag?",
            "a": "Marking booked and then charging, with no undo."
          }
        ],
        "red": "Do not say the interface makes the charge atomic."
      },
      {
        "level": "scenario",
        "q": "Two users click A1 at the same time. What do you want?",
        "short": "One hold. The other gets reject.",
        "senior": "The lock covers the read of state and the write of holder and until. The single-thread trace stays the printed one.",
        "followups": [
          {
            "q": "Does expire need the same lock?",
            "a": "Yes, if it can run alongside hold."
          },
          {
            "q": "Is a distributed lock required?",
            "a": "No. One process."
          }
        ],
        "red": "Do not introduce Redis. That is the HLD conversation."
      },
      {
        "level": "scenario",
        "q": "The interviewer says add a strategy for pricing. Do you?",
        "short": "When a second price rule exists. Today the amount is 200 in confirm.",
        "senior": "A strategy for one number is noise. A weekend price is a real second rule, and it should be asked before charge.",
        "followups": [
          {
            "q": "What does the strategy return?",
            "a": "An amount, given the seat and the injected time."
          },
          {
            "q": "What must not change?",
            "a": "Who is allowed to confirm."
          }
        ],
        "red": "Do not wrap 200 in a class to look prepared."
      },
      {
        "level": "scenario",
        "q": "Walk A2.",
        "short": "Held by U3 at t=0 until t=10. expire(11) frees it. U4 holds it at t=12.",
        "senior": "A1 is booked by then and is not the seat that expires. The count is 1.",
        "followups": [
          {
            "q": "Why not U2 on A1?",
            "a": "A1 was held by U1."
          },
          {
            "q": "What is the show id in the hold line?",
            "a": "S1."
          }
        ],
        "red": "Do not expire a booked seat."
      }
    ],
    "revision": [
      "One show, hold, confirm, expire. Payment is an interface.",
      "The clock is injected. The output does not use the wall clock.",
      "A second hold is rejected. Only the holder confirms.",
      "A2 expires at t=11 and can be held again.",
      "Days 1, 19 and 44 are not this design. This is not the HLD.",
      "No lock. Two threads can both see free."
    ],
    "prompt": "Teach me the BookMyShow slice in LldBookMyShow.java. Walk the hold, the rejected second user, the payment, and the expiry. Keep it one process. Quiz me one question at a time. Do not call an API.",
    "docs": [
      {
        "title": "Java Language Specification 21, Chapter 8 (Classes)",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html"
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
        "focus": "A short BookMyShow LLD. This page is the single-process hold and expire. Ignore any move toward cities, search, or Redis; that is not this file."
      }
    ],
    "code": {
      "file": "notes/java-examples/LldBookMyShow.java",
      "run": "java notes/java-examples/LldBookMyShow.java",
      "text": "/**\n * Single-process show booking: hold, confirm, expire. Payment is an interface. Not the HLD design.\n * The clock is injected so the output does not depend on the wall clock. Not thread-safe.\n * Run: java notes/java-examples/LldBookMyShow.java\n * Java Language Specification 21: https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html\n */\npublic class LldBookMyShow {\n    public static void main(String[] args) {\n        Show show = new Show(\"S1\", 10);\n        Payment payment = amount -> \"paid \" + amount;\n        System.out.println(show.hold(\"A1\", \"U1\", 0));\n        System.out.println(show.hold(\"A1\", \"U2\", 1));\n        System.out.println(show.confirm(\"A1\", \"U1\", 2, payment));\n        System.out.println(show.hold(\"A2\", \"U3\", 0));\n        System.out.println(show.expire(11));\n        System.out.println(show.hold(\"A2\", \"U4\", 12));\n    }\n}\n\ninterface Payment { String charge(int amount); }\n\nfinal class Show {\n    private final String id;\n    private final int holdFor;\n    private final java.util.Map<String, Seat> seats = new java.util.HashMap<>();\n\n    Show(String id, int holdFor) { this.id = id; this.holdFor = holdFor; }\n\n    String hold(String seatId, String user, int now) {\n        Seat seat = seats.computeIfAbsent(seatId, Seat::new);\n        seat.expire(now);\n        if (!\"free\".equals(seat.state)) return \"reject hold \" + seatId + \" \" + seat.state;\n        seat.state = \"held\";\n        seat.user = user;\n        seat.until = now + holdFor;\n        return \"held \" + id + \" \" + seatId + \" \" + user;\n    }\n\n    String confirm(String seatId, String user, int now, Payment payment) {\n        Seat seat = seats.get(seatId);\n        if (seat == null) return \"missing \" + seatId;\n        seat.expire(now);\n        if (!\"held\".equals(seat.state) || !user.equals(seat.user)) return \"reject confirm \" + seatId;\n        String receipt = payment.charge(200);\n        seat.state = \"booked\";\n        seat.until = 0;\n        return \"booked \" + seatId + \" \" + receipt;\n    }\n\n    String expire(int now) {\n        int n = 0;\n        for (Seat seat : seats.values()) if (seat.expire(now)) n++;\n        return \"expired \" + n;\n    }\n\n    static final class Seat {\n        final String id;\n        String state = \"free\";\n        String user;\n        int until;\n        Seat(String id) { this.id = id; }\n        boolean expire(int now) {\n            if (\"held\".equals(state) && now >= until) {\n                state = \"free\";\n                user = null;\n                until = 0;\n                return true;\n            }\n            return false;\n        }\n    }\n}\n",
      "expected": "held S1 A1 U1\nreject hold A1 held\nbooked A1 paid 200\nheld S1 A2 U3\nexpired 1\nheld S1 A2 U4"
    }
  },
  "lld-rate-limiter": {
    "why": "A rate-limiter LLD is three policies behind one allow(now) and a clear story about bursts. Day 42 is a sliding-window queue in the DSA lane, not this class design. The distributed Redis version is the HLD, and it is not this page.",
    "sections": [
      {
        "id": "requirements",
        "title": "What this slice decided",
        "paragraphs": [
          "Three classes: fixed window of 2 per 10 time units, sliding window of 2 per 10, and a token bucket of capacity 2 that refills 1 token per time unit. The clock is the int passed to allow. No Redis, no HTTP 429, no per-user map.",
          "Day 42's queue is the sliding-window algorithm alone. This page is the class split and the trade-off."
        ]
      },
      {
        "id": "walk",
        "title": "Walk that matches the output",
        "paragraphs": [
          "Fixed: t=0 and t=1 allowed, t=2 rejected, t=10 allowed because the window id changed. Sliding: t=0 and t=5 allowed, t=9 rejected, t=10 allowed because the hit at 0 fell out of the window. Bucket: two immediate allows, a third reject, then t=2 refills two tokens and allows one.",
          "allow is check-then-act. Two threads can both pass. A lock around allow is the fix. The demo is one thread so the booleans are exact."
        ]
      }
    ],
    "visual": "The same limit of 2 prints a different pattern of true and false for a fixed window, a sliding window, and a token bucket.",
    "diagram": {
      "kind": "class",
      "boxes": [
        {
          "name": "FixedWindow",
          "fields": [
            "limit",
            "width",
            "used"
          ],
          "methods": [
            "allow(now)"
          ]
        },
        {
          "name": "SlidingWindow",
          "fields": [
            "hits"
          ],
          "methods": [
            "allow(now)"
          ]
        },
        {
          "name": "TokenBucket",
          "fields": [
            "tokens",
            "last"
          ],
          "methods": [
            "allow(now)"
          ]
        }
      ]
    },
    "sequence": {
      "kind": "sequence",
      "steps": [
        "Caller -> FixedWindow: allow(0)",
        "FixedWindow --> Caller: true",
        "Caller -> FixedWindow: allow(2)",
        "FixedWindow --> Caller: false",
        "Caller -> TokenBucket: allow(0)",
        "TokenBucket --> Caller: true"
      ]
    },
    "mistakes": [
      "Calling Day 42 this design.",
      "A fixed window described as smooth. It allows a burst at the boundary.",
      "A token bucket that uses floating point and then asserts an exact fraction."
    ],
    "failures": [
      "A fixed window that lets almost 2 times the limit through at the boundary: the last moment of one window and the first of the next.",
      "A bucket updated by two threads that both read the same token count and both allow, so the limit is exceeded."
    ],
    "tradeoffs": [
      {
        "choice": "Fixed window",
        "use": "You want a cheap counter and can tolerate a boundary burst.",
        "avoid": "The burst is the incident you are trying to prevent.",
        "alternative": "Sliding window, or a token bucket."
      },
      {
        "choice": "Token bucket",
        "use": "You want a burst up to a capacity and a steady refill.",
        "avoid": "You need a hard count of the last N milliseconds with no burst credit.",
        "alternative": "Sliding window."
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What does the fixed window allow at the boundary?",
        "short": "The last requests of one window and the first of the next, so the limit can be exceeded across the line.",
        "senior": "In the file the width is 10 and the limit is 2. t=1 is the second allow, t=2 is rejected, t=10 starts a new window and is allowed. The burst across the boundary is the reason people move to a sliding window.",
        "followups": [
          {
            "q": "What is the window id?",
            "a": "floorDiv(now, width)."
          },
          {
            "q": "Is that Day 42?",
            "a": "No. Day 42 is a DSA queue, not these classes."
          }
        ],
        "red": "Do not say the fixed window is smooth."
      },
      {
        "level": "basic",
        "q": "Why does the sliding window reject t=9 and allow t=10?",
        "short": "At t=9 the hits at 0 and 5 are still inside the width. At t=10 the hit at 0 is at the edge and is removed, so one slot is free.",
        "senior": "The rule is timestamps inside (now - width, now]. The printed line is slide true true false true.",
        "followups": [
          {
            "q": "Where are the timestamps?",
            "a": "An ArrayDeque."
          },
          {
            "q": "What did you refuse?",
            "a": "A Redis key and a Lua script. That is the HLD."
          }
        ],
        "red": "Do not describe Day 42's queue as this class."
      },
      {
        "level": "mid",
        "q": "What is the bucket's burst?",
        "short": "The capacity, 2. After that it refills perUnit per time unit, capped at capacity.",
        "senior": "Two allows at t=0, a reject, then at t=2 the refill is 2 and one token is spent. The line is bucket true true false true.",
        "followups": [
          {
            "q": "Why not a double?",
            "a": "The demo stays in ints so the output is exact."
          },
          {
            "q": "What is a leaky bucket?",
            "a": "A queue that drains at a fixed rate. This file does not implement it. Do not pretend it does."
          }
        ],
        "red": "Do not claim a leaky bucket you did not code."
      },
      {
        "level": "mid",
        "q": "Is allow thread-safe?",
        "short": "No.",
        "senior": "A lock around allow on that limiter makes the read and the write one decision. ConcurrentHashMap is irrelevant until there is a map of keys. This file is one limiter, one thread.",
        "followups": [
          {
            "q": "What would you assert?",
            "a": "That a burst of calls never returns more trues than the policy allows, without pinning which call won."
          },
          {
            "q": "Does volatile fix the counter?",
            "a": "No. The increment is check-then-act."
          }
        ],
        "red": "Do not say the deque is concurrent."
      },
      {
        "level": "senior",
        "q": "A new policy. Where does it go?",
        "short": "A new class that implements Limiter. The caller already depends on allow(now).",
        "senior": "OCP holds at the interface. Fixed, sliding and bucket are the three you can defend today.",
        "followups": [
          {
            "q": "What is the clock?",
            "a": "The argument. Not System.nanoTime inside the policy."
          },
          {
            "q": "What is a per-user limiter?",
            "a": "A map from user to a Limiter, which this slice does not build."
          }
        ],
        "red": "Do not put all three algorithms in one switch and also claim the design is open."
      },
      {
        "level": "senior",
        "q": "Day 42 versus this page versus the HLD.",
        "short": "Day 42 is a sliding-window queue exercise. This page is three classes in one process. The HLD is a shared store so many servers agree.",
        "senior": "Say which one you are in. A gateway diagram does not answer the class question.",
        "followups": [
          {
            "q": "Which line is the boundary burst?",
            "a": "The fixed window's t=10 after two allows at the start of the previous window. The file's own numbers are t=0, t=1, reject t=2, allow t=10."
          },
          {
            "q": "What do you not cite?",
            "a": "A Redis video as if it were this code."
          }
        ],
        "red": "Do not mix the three answers together."
      },
      {
        "level": "senior",
        "q": "Why pass now into allow?",
        "short": "So the test chooses the time and the booleans stay exact.",
        "senior": "A hidden clock would make t=10 a race against the test machine. The same habit as the show's injected time.",
        "followups": [
          {
            "q": "What if now goes backwards?",
            "a": "The file does not define that. Fixed window would jump ids. Say you would reject a backwards clock."
          },
          {
            "q": "What does the bucket do if now equals last?",
            "a": "It does not refill."
          }
        ],
        "red": "Do not call currentTimeMillis in the policy."
      },
      {
        "level": "scenario",
        "q": "Two threads, limit 2, both call allow. What do you want?",
        "short": "At most 2 trues for that window, or at most the bucket's tokens.",
        "senior": "Without a lock you can get 3. The fix is one lock per limiter. The printed booleans are the single-thread contract.",
        "followups": [
          {
            "q": "Is the lock per user or global?",
            "a": "Per limiter object. A global lock is only a problem when you have many keys."
          },
          {
            "q": "What did you refuse to demo?",
            "a": "An interleaving."
          }
        ],
        "red": "Do not assert which thread got the true."
      },
      {
        "level": "scenario",
        "q": "The interviewer asks for a leaky bucket. What do you add?",
        "short": "A queue of timestamps or a water level that drains at a constant rate, as its own class.",
        "senior": "You do not rename the token bucket. They are different: the token bucket allows a burst immediately, the leaky bucket smooths the output.",
        "followups": [
          {
            "q": "Does this file have it?",
            "a": "No."
          },
          {
            "q": "What do you keep?",
            "a": "The Limiter interface and the injected clock."
          }
        ],
        "red": "Do not say the token bucket is a leaky bucket."
      },
      {
        "level": "scenario",
        "q": "Which policy do you pick for an API that can take a short burst but not a sustained flood?",
        "short": "The token bucket. Capacity is the burst. The refill is the sustained rate.",
        "senior": "A fixed window is cheaper and worse at the boundary. A sliding window is a hard count and no saved-up burst. Say the requirement before the class.",
        "followups": [
          {
            "q": "What are this file's numbers?",
            "a": "Capacity 2, one token per time unit."
          },
          {
            "q": "What is the red flag?",
            "a": "Picking a policy because the lecture used it."
          }
        ],
        "red": "Do not pick the fixed window and call the burst a feature you did not mention."
      }
    ],
    "revision": [
      "Three classes, one allow(now), an injected clock.",
      "Fixed window can burst at the boundary.",
      "Sliding window drops timestamps older than the width.",
      "Token bucket bursts up to capacity and refills.",
      "Day 42 is not this design. The Redis HLD is not this design.",
      "No lock around allow."
    ],
    "prompt": "Teach me the three limiters in LldRateLimiter.java. Contrast the boundary burst, the sliding window, and the token bucket using the printed booleans. Separate this from Day 42 and from the HLD. Quiz me one question at a time. Do not call an API.",
    "docs": [
      {
        "title": "Java Language Specification 21, Chapter 8 (Classes)",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html"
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
        "channel": "Devaraj Umapathi",
        "title": "Rate Limiter Design (LLD) | Token, Leaky, Fixed & Sliding Window | Code Implementation | Part 2",
        "url": "https://www.youtube.com/watch?v=7rjVcUqsJWM",
        "minutes": 37,
        "focus": "A code walk-through of token, fixed and sliding windows. This page does not implement a leaky bucket and does not use Redis. Day 42 is still only the DSA queue."
      }
    ],
    "code": {
      "file": "notes/java-examples/LldRateLimiter.java",
      "run": "java notes/java-examples/LldRateLimiter.java",
      "text": "/**\n * Three in-process limiter policies. Day 42's queue is only the sliding-window algorithm, not this class design.\n * The clock is a counter the test advances. Not safe for two threads without a lock around allow().\n * Run: java notes/java-examples/LldRateLimiter.java\n * Java Language Specification 21: https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html\n */\nimport java.util.ArrayDeque;\nimport java.util.Deque;\n\npublic class LldRateLimiter {\n    public static void main(String[] args) {\n        Limiter fixed = new FixedWindow(2, 10);\n        System.out.println(\"fixed \" + fixed.allow(0) + \" \" + fixed.allow(1) + \" \" + fixed.allow(2) + \" \" + fixed.allow(10));\n        Limiter sliding = new SlidingWindow(2, 10);\n        System.out.println(\"slide \" + sliding.allow(0) + \" \" + sliding.allow(5) + \" \" + sliding.allow(9) + \" \" + sliding.allow(10));\n        Limiter bucket = new TokenBucket(2, 1);\n        System.out.println(\"bucket \" + bucket.allow(0) + \" \" + bucket.allow(0) + \" \" + bucket.allow(0) + \" \" + bucket.allow(2));\n    }\n}\n\ninterface Limiter { boolean allow(int now); }\n\n/** Count resets when the window id changes. A burst at the boundary can be 2x the limit. */\nfinal class FixedWindow implements Limiter {\n    private final int limit;\n    private final int width;\n    private int window = Integer.MIN_VALUE;\n    private int used;\n    FixedWindow(int limit, int width) { this.limit = limit; this.width = width; }\n    public boolean allow(int now) {\n        int id = Math.floorDiv(now, width);\n        if (id != window) { window = id; used = 0; }\n        if (used >= limit) return false;\n        used++;\n        return true;\n    }\n}\n\n/** Keeps timestamps inside (now - width, now]. */\nfinal class SlidingWindow implements Limiter {\n    private final int limit;\n    private final int width;\n    private final Deque<Integer> hits = new ArrayDeque<>();\n    SlidingWindow(int limit, int width) { this.limit = limit; this.width = width; }\n    public boolean allow(int now) {\n        while (!hits.isEmpty() && hits.peekFirst() <= now - width) hits.removeFirst();\n        if (hits.size() >= limit) return false;\n        hits.addLast(now);\n        return true;\n    }\n}\n\n/** Capacity is the burst. One token arrives per time unit, up to capacity. */\nfinal class TokenBucket implements Limiter {\n    private final int capacity;\n    private final int perUnit;\n    private int tokens;\n    private int last;\n    private boolean started;\n    TokenBucket(int capacity, int perUnit) { this.capacity = capacity; this.perUnit = perUnit; }\n    public boolean allow(int now) {\n        if (!started) { tokens = capacity; last = now; started = true; }\n        else if (now > last) {\n            tokens = Math.min(capacity, tokens + (now - last) * perUnit);\n            last = now;\n        }\n        if (tokens <= 0) return false;\n        tokens--;\n        return true;\n    }\n}\n",
      "expected": "fixed true true false true\nslide true true false true\nbucket true true false true"
    }
  },
  "lld-chess": {
    "why": "Chess in an LLD round is move legality and who owns the board, not a search engine. A senior answer codes the pieces that were asked for, rejects illegal moves without mutating, and does not claim checkmate.",
    "sections": [
      {
        "id": "requirements",
        "title": "What this slice decided",
        "paragraphs": [
          "An empty board except a white king on e1, a white rook on a1, and a white pawn on e2. No capture, no check, no castling, no black pieces. A move onto an occupied square is rejected. The piece itself answers whether the geometry is legal.",
          "King: one step. Rook: same file or same rank, not both, and not the same square. Pawn: one step forward. No double step."
        ]
      },
      {
        "id": "walk",
        "title": "Walk that matches the output",
        "paragraphs": [
          "e1 to e2 is occupied by the pawn. e1 to e3 is an illegal king. a1 to a4 moves the rook. a1 to b2 is empty because the rook already left. e2 to e4 is an illegal pawn. e2 to e3 moves the pawn.",
          "The board is not thread-safe. Two moves can both see a square empty. A lock around move is the fix."
        ]
      }
    ],
    "visual": "The king is blocked by his own pawn, the rook moves along the file, and the pawn only steps one square.",
    "diagram": {
      "kind": "class",
      "boxes": [
        {
          "name": "Board",
          "fields": [
            "squares"
          ],
          "methods": [
            "move(from, to)"
          ]
        },
        {
          "name": "King",
          "fields": [
            "colour"
          ],
          "methods": [
            "tryMove"
          ]
        },
        {
          "name": "Rook",
          "fields": [
            "colour"
          ],
          "methods": [
            "tryMove"
          ]
        },
        {
          "name": "Pawn",
          "fields": [
            "colour"
          ],
          "methods": [
            "tryMove"
          ]
        }
      ]
    },
    "sequence": {
      "kind": "sequence",
      "steps": [
        "Caller -> Board: move(e1, e2)",
        "Board --> Caller: occupied e2",
        "Caller -> Board: move(a1, a4)",
        "Board --> Caller: ok rook a1 a4",
        "Caller -> Board: move(e2, e3)",
        "Board --> Caller: ok pawn e2 e3"
      ]
    },
    "mistakes": [
      "A king that moves two squares.",
      "Applying the move before you know it is legal, then undoing.",
      "A search for checkmate described as if this file had one."
    ],
    "failures": [
      "A rook that jumps in this file, because nothing checks the squares in between. Say that limit. A real rook walk must reject a blocked path.",
      "Two moves writing the same destination."
    ],
    "tradeoffs": [
      {
        "choice": "Piece.tryMove",
        "use": "Each piece owns its geometry. A new piece is a new class.",
        "avoid": "The board grows a switch on letters.",
        "alternative": "A table of deltas, for the simple pieces."
      },
      {
        "choice": "Reject before write",
        "use": "An illegal move must leave the board as it was.",
        "avoid": "You move, then notice, then move back. A throw in between loses the piece.",
        "alternative": "A copy of the board, which is extra for this slice."
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "Why is e1-e2 rejected?",
        "short": "The pawn is on e2. The board refuses an occupied destination before it asks the king to move.",
        "senior": "The king stays on e1. The next check, e1-e3, is the king's geometry and is illegal. Two different reasons. Say both.",
        "followups": [
          {
            "q": "What would a capture change?",
            "a": "A destination with an opponent could be legal. This slice has no opponent, so occupied is always rejected."
          },
          {
            "q": "Where is the king after the file runs?",
            "a": "Still on e1."
          }
        ],
        "red": "Do not move the king onto the pawn."
      },
      {
        "level": "basic",
        "q": "What is a legal rook move here?",
        "short": "Same file or same rank, and the square is empty. a1-a4 prints ok rook a1 a4.",
        "senior": "a1-b2 is then empty, because the rook has left. The file does not check pieces in between. That is a stated limit, not a hidden feature.",
        "followups": [
          {
            "q": "How would you add the path check?",
            "a": "Walk the squares between from and to and reject the first occupied one."
          },
          {
            "q": "Does the king use the same method?",
            "a": "No. The king checks a one-square delta."
          }
        ],
        "red": "Do not say the rook already sees blockers."
      },
      {
        "level": "mid",
        "q": "Where does a new piece go?",
        "short": "A new class with tryMove. The board's move method stays.",
        "senior": "A knight is a fixed set of deltas. OCP holds at the board. The board still owns occupancy.",
        "followups": [
          {
            "q": "What did you refuse?",
            "a": "Check, checkmate, castling, and promotion."
          },
          {
            "q": "Is colour used?",
            "a": "It is stored. The pawn uses it for direction. The king and rook do not yet."
          }
        ],
        "red": "Do not put knight deltas in the board."
      },
      {
        "level": "mid",
        "q": "Is move thread-safe?",
        "short": "No. It reads the destination and then writes both squares.",
        "senior": "A lock around move is the in-process fix. Two threads can both pass the empty check. Do not assert which move wins.",
        "followups": [
          {
            "q": "What is the invariant?",
            "a": "A piece is on at most one square, and a square holds at most one piece."
          },
          {
            "q": "Does the map guarantee that?",
            "a": "Not under two writers."
          }
        ],
        "red": "Do not say HashMap makes chess thread-safe."
      },
      {
        "level": "senior",
        "q": "Why does the pawn reject e4?",
        "short": "A white pawn in this slice moves one rank, not two. e2-e4 is a delta of 2.",
        "senior": "e2-e3 is the legal step and prints ok pawn e2 e3. There is no en passant and no capture.",
        "followups": [
          {
            "q": "Where is the direction?",
            "a": "White requires a positive rank delta. Black is not on the board."
          },
          {
            "q": "What if the pawn tries a diagonal?",
            "a": "illegal pawn, because the file must match."
          }
        ],
        "red": "Do not give the pawn a double step you did not code."
      },
      {
        "level": "senior",
        "q": "Who owns the invariant?",
        "short": "The board owns occupancy. The piece owns geometry.",
        "senior": "move asks the piece only after the destination is empty, and only then updates the map. An illegal geometry returns before the write.",
        "followups": [
          {
            "q": "What does empty a1 mean?",
            "a": "The rook is no longer there, so the second rook move has no piece."
          },
          {
            "q": "What does occupied mean?",
            "a": "The destination already has a piece. The mover stays."
          }
        ],
        "red": "Do not let the piece edit the map."
      },
      {
        "level": "senior",
        "q": "The interviewer asks for check. What do you add?",
        "short": "A scan, after a geometrically legal move, that asks whether the mover's king is attacked. Not before you can generate the opponent's moves.",
        "senior": "This file cannot answer check. Say that, then say which piece rules you would need. Do not pretend the king method is check.",
        "followups": [
          {
            "q": "Would you still reject occupied friendly squares?",
            "a": "Yes. That rule stays."
          },
          {
            "q": "What is the red flag?",
            "a": "A minimax dumped into the class diagram."
          }
        ],
        "red": "Do not claim the file detects check."
      },
      {
        "level": "scenario",
        "q": "Two threads move different pieces onto e4. What do you want?",
        "short": "One piece on e4, and the other move rejected as occupied.",
        "senior": "The lock must cover the empty check and both map updates. The single-thread output stays the printed lines.",
        "followups": [
          {
            "q": "Can you lock per square?",
            "a": "Only with a fixed order, or you deadlock on a swap. One board lock is the honest answer here."
          },
          {
            "q": "What did you refuse?",
            "a": "A networked clock and a matchmaking service."
          }
        ],
        "red": "Do not assert which piece arrived."
      },
      {
        "level": "scenario",
        "q": "Why is tryMove not applied by the piece?",
        "short": "So a rejected move cannot half-update the board. The piece is a pure question.",
        "senior": "The board is the only writer. That is the ownership story. A piece that also removes itself will do it twice under two callers.",
        "followups": [
          {
            "q": "What does the king return for one step?",
            "a": "ok king, and the board appends the squares."
          },
          {
            "q": "What does it return for two steps?",
            "a": "illegal king, and the board does not append squares or move."
          }
        ],
        "red": "Do not let the piece be the writer."
      },
      {
        "level": "scenario",
        "q": "Trace the rook and the pawn.",
        "short": "Rook a1 to a4 succeeds. A later move from a1 fails empty. Pawn e2 to e4 fails. Pawn e2 to e3 succeeds.",
        "senior": "The king never leaves e1. If you tell this story with a capture, you have left the file.",
        "followups": [
          {
            "q": "What is on e3 at the end?",
            "a": "The white pawn."
          },
          {
            "q": "What is on a4?",
            "a": "The white rook."
          }
        ],
        "red": "Do not invent a capture in the trace."
      }
    ],
    "revision": [
      "King, rook, and pawn on an otherwise empty board.",
      "Occupied is rejected before geometry. Illegal geometry does not write.",
      "The rook does not yet see blockers in between. Say that.",
      "No check and no capture.",
      "A new piece is a new class. The board stays the writer.",
      "No lock around move."
    ],
    "prompt": "Teach me the chess slice in LldChess.java. Use the printed rejects and the two successful moves. Be honest about the missing path check and the missing check detector. Quiz me one question at a time. Do not call an API.",
    "docs": [
      {
        "title": "Java Language Specification 21, Chapter 8 (Classes)",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html"
      }
    ],
    "videos": [
      {
        "kind": "video",
        "source": "YouTube",
        "channel": "Shubh Patel",
        "title": "Chess Game LLD in Java | UML, Move Strategies & Code Explained \u265f\ufe0f",
        "url": "https://www.youtube.com/watch?v=Fx6Z9Jfvk0o",
        "minutes": 50,
        "focus": "A fuller chess LLD. This page is three pieces and no check. Use the video for the wider model and the file for the exact moves."
      }
    ],
    "code": {
      "file": "notes/java-examples/LldChess.java",
      "run": "java notes/java-examples/LldChess.java",
      "text": "/**\n * Chess slice: king, rook and pawn on an empty board. Illegal moves are rejected. Not a full game and not checkmate search.\n * Run: java notes/java-examples/LldChess.java\n * Java Language Specification 21: https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html\n */\npublic class LldChess {\n    public static void main(String[] args) {\n        Board board = new Board();\n        board.put(\"e1\", new King(\"white\"));\n        board.put(\"a1\", new Rook(\"white\"));\n        board.put(\"e2\", new Pawn(\"white\"));\n        System.out.println(board.move(\"e1\", \"e2\"));\n        System.out.println(board.move(\"e1\", \"e3\"));\n        System.out.println(board.move(\"a1\", \"a4\"));\n        System.out.println(board.move(\"a1\", \"b2\"));\n        System.out.println(board.move(\"e2\", \"e4\"));\n        System.out.println(board.move(\"e2\", \"e3\"));\n    }\n}\n\ninterface Piece { String tryMove(String from, String to); }\n\nfinal class King implements Piece {\n    private final String colour;\n    King(String colour) { this.colour = colour; }\n    public String tryMove(String from, String to) {\n        int file = Math.abs(to.charAt(0) - from.charAt(0));\n        int rank = Math.abs(to.charAt(1) - from.charAt(1));\n        return file <= 1 && rank <= 1 && (file + rank) > 0 ? \"ok king\" : \"illegal king\";\n    }\n    public String toString() { return colour + \" king\"; }\n}\n\nfinal class Rook implements Piece {\n    private final String colour;\n    Rook(String colour) { this.colour = colour; }\n    public String tryMove(String from, String to) {\n        boolean sameFile = from.charAt(0) == to.charAt(0);\n        boolean sameRank = from.charAt(1) == to.charAt(1);\n        return sameFile ^ sameRank ? \"ok rook\" : \"illegal rook\";\n    }\n    public String toString() { return colour + \" rook\"; }\n}\n\nfinal class Pawn implements Piece {\n    private final String colour;\n    Pawn(String colour) { this.colour = colour; }\n    public String tryMove(String from, String to) {\n        if (from.charAt(0) != to.charAt(0)) return \"illegal pawn\";\n        int delta = to.charAt(1) - from.charAt(1);\n        if (\"white\".equals(colour) && delta == 1) return \"ok pawn\";\n        return \"illegal pawn\";\n    }\n    public String toString() { return colour + \" pawn\"; }\n}\n\nfinal class Board {\n    private final java.util.Map<String, Piece> squares = new java.util.HashMap<>();\n    void put(String square, Piece piece) { squares.put(square, piece); }\n    String move(String from, String to) {\n        Piece piece = squares.get(from);\n        if (piece == null) return \"empty \" + from;\n        if (squares.containsKey(to)) return \"occupied \" + to;\n        String verdict = piece.tryMove(from, to);\n        if (!verdict.startsWith(\"ok\")) return verdict;\n        squares.remove(from);\n        squares.put(to, piece);\n        return verdict + \" \" + from + \" \" + to;\n    }\n}\n",
      "expected": "occupied e2\nillegal king\nok rook a1 a4\nempty a1\nillegal pawn\nok pawn e2 e3"
    }
  },
  "lld-snake": {
    "why": "Snake is a small simulation with a fatal boundary. A senior answer names the board, what eating does to the length, and the fact that ladders are not in this slice even though the Index title says Snake and Ladder.",
    "sections": [
      {
        "id": "requirements",
        "title": "What this slice decided",
        "paragraphs": [
          "A 4 by 4 board, the snake starts at 0,0, and the only food is at 1,1. There are no ladders, no second player, and no dice. The caller passes the step. Hitting the wall ends the game. Eating grows the snake and does not move the tail.",
          "The title on the Index is Snake and Ladder. This file is the snake. A ladder would be a teleport after a step, and it was not added."
        ]
      },
      {
        "id": "walk",
        "title": "Walk that matches the output",
        "paragraphs": [
          "Right to 1,0. Right to 2,0. Down to 2,1. Left onto 1,1, which is the food, so the length becomes 2.",
          "The body is a deque. The occupied set is updated when the tail leaves, before the head arrives, so the snake can follow itself. The file is one thread."
        ]
      }
    ],
    "visual": "Three steps of length 1, then the food at 1,1 makes the length 2.",
    "diagram": {
      "kind": "class",
      "boxes": [
        {
          "name": "Game",
          "fields": [
            "body",
            "occupied",
            "food",
            "alive"
          ],
          "methods": [
            "step(dx, dy)"
          ]
        }
      ]
    },
    "sequence": {
      "kind": "sequence",
      "steps": [
        "Caller -> Game: step(1, 0)",
        "Game --> Caller: move 1,0 length 1",
        "Caller -> Game: step(-1, 0)",
        "Game --> Caller: eat length 2"
      ]
    },
    "mistakes": [
      "Growing on every move.",
      "A ladder described as if the file had one.",
      "A wall that wraps, when the file says the snake dies."
    ],
    "failures": [
      "Forgetting to free the tail before testing the new head, so the snake dies by touching its own tail on a straight move.",
      "Two threads stepping one game and corrupting the deque."
    ],
    "tradeoffs": [
      {
        "choice": "Deque plus a set",
        "use": "The head is O(1) to add and the tail is O(1) to drop, and the self-hit check is O(1).",
        "avoid": "The board is tiny and you would rather scan. Still say the cost.",
        "alternative": "A grid of cells, if you want the whole board visible."
      },
      {
        "choice": "Die on the wall",
        "use": "The prompt is the classic game.",
        "avoid": "The prompt says the board wraps. Then the coordinate is modulo the size.",
        "alternative": "A rule object, only if both rules exist."
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What does eating change?",
        "short": "The tail stays, so the length grows by one. The food is then cleared.",
        "senior": "The first three steps are not food, so the length stays 1 and the tail moves. The fourth step prints eat length 2.",
        "followups": [
          {
            "q": "Where was the food?",
            "a": "1,1."
          },
          {
            "q": "What are the first three lines?",
            "a": "move 1,0 length 1; move 2,0 length 1; move 2,1 length 1."
          }
        ],
        "red": "Do not grow on a normal move."
      },
      {
        "level": "basic",
        "q": "Where are the ladders?",
        "short": "Not in this file. The Index name is Snake and Ladder. A ladder would move the head again after a legal step.",
        "senior": "Say that you refused it. Do not draw a ladder and a snake as if both were coded.",
        "followups": [
          {
            "q": "What kills the snake?",
            "a": "A step off the board, or into its own body."
          },
          {
            "q": "Does the demo hit a wall?",
            "a": "No. The four steps stay inside."
          }
        ],
        "red": "Do not describe a dice."
      },
      {
        "level": "mid",
        "q": "Why remove the tail before testing the new head?",
        "short": "So the snake can move into the square it is leaving.",
        "senior": "If you test first, a length-2 snake dies on a straight line by touching its own tail. The file removes the tail only when it is not eating.",
        "followups": [
          {
            "q": "What does the set store?",
            "a": "The occupied coordinates, as strings."
          },
          {
            "q": "What if the new head is the food?",
            "a": "The tail stays, the head is added, the length grows."
          }
        ],
        "red": "Do not check the body and then forget the tail square."
      },
      {
        "level": "mid",
        "q": "Is step thread-safe?",
        "short": "No. One game, one deque, no lock.",
        "senior": "A lock around step is enough. Two threads on one snake is not a feature. The printed lines are one thread.",
        "followups": [
          {
            "q": "What is the invariant?",
            "a": "The set and the deque describe the same cells, and the head is the front."
          },
          {
            "q": "What did you refuse?",
            "a": "A scoreboard service."
          }
        ],
        "red": "Do not share one deque across threads and hope."
      },
      {
        "level": "senior",
        "q": "A new rule: wrap at the edge. Where does it go?",
        "short": "In the coordinate update, before the wall check, or instead of it.",
        "senior": "The wall check is the current rule. OCP is weak here because the rule is an if. If a second rule is required, that if becomes a policy. One rule does not need an interface yet.",
        "followups": [
          {
            "q": "What prints today on a wall?",
            "a": "wall, and alive becomes false. Later steps print dead."
          },
          {
            "q": "Does the demo call that?",
            "a": "No."
          }
        ],
        "red": "Do not add a strategy for one if and call the design open."
      },
      {
        "level": "senior",
        "q": "Who owns the body?",
        "short": "The game. The caller only sends a direction.",
        "senior": "The deque's front is the head. The set is a cache of membership. If they disagree, the self-hit check is wrong.",
        "followups": [
          {
            "q": "What is the board size?",
            "a": "4."
          },
          {
            "q": "What is the start?",
            "a": "0,0, length 1, food at 1,1."
          }
        ],
        "red": "Do not let the caller edit the deque."
      },
      {
        "level": "senior",
        "q": "The interviewer adds a ladder from 2,0 to 0,3. What do you say?",
        "short": "After a legal step onto 2,0, the head moves again to 0,3, and you re-check the wall and the body.",
        "senior": "The current trace never needs it. If you add it, the third step's line changes. Do not describe today's output as if the ladder ran.",
        "followups": [
          {
            "q": "Where is the ladder stored?",
            "a": "A map from a square to a square. Not in this file."
          },
          {
            "q": "What is the red flag?",
            "a": "A second snake inside the ladder code."
          }
        ],
        "red": "Do not rewrite the printed trace."
      },
      {
        "level": "scenario",
        "q": "Two threads call step. What do you want?",
        "short": "One step at a time, a body that matches the set, and no lost cell.",
        "senior": "Without a lock the deque can tear. The assertion is the invariant, not an interleaving. The demo does not start a second thread.",
        "followups": [
          {
            "q": "Is the game the lock?",
            "a": "Yes, for this size."
          },
          {
            "q": "What about two games?",
            "a": "They do not share state. No lock across games."
          }
        ],
        "red": "Do not assert a merged path."
      },
      {
        "level": "scenario",
        "q": "Why is the food cleared to -1?",
        "short": "So a later step cannot eat the same square again.",
        "senior": "There is no second food. A real game would place a new square that is not on the body. This slice stops after one meal.",
        "followups": [
          {
            "q": "What is the length after the meal?",
            "a": "2."
          },
          {
            "q": "What would a second food need?",
            "a": "A square not in the occupied set, chosen deterministically in a test."
          }
        ],
        "red": "Do not leave the food in place and grow forever."
      },
      {
        "level": "scenario",
        "q": "Trace the head.",
        "short": "0,0 then 1,0 then 2,0 then 2,1 then 1,1.",
        "senior": "The length is 1 until the last square. If you say the snake was already length 2, you have a different game.",
        "followups": [
          {
            "q": "Which step eats?",
            "a": "The fourth, dx=-1, dy=0."
          },
          {
            "q": "What does a fifth step print if it hits a wall?",
            "a": "The file would print wall. The demo does not take it."
          }
        ],
        "red": "Do not skip the coordinates."
      }
    ],
    "revision": [
      "Board 4, start 0,0, one food at 1,1. No ladder and no dice.",
      "A normal step moves the tail. Eating keeps the tail.",
      "The tail is freed before the self-hit check.",
      "A wall sets the game dead. The demo does not hit one.",
      "One thread. No lock.",
      "The Index says Snake and Ladder. This file is the snake."
    ],
    "prompt": "Teach me the snake slice in LldSnake.java. Trace the four steps and the length. Say clearly that ladders are not implemented. Quiz me one question at a time. Do not call an API.",
    "docs": [
      {
        "title": "Java Language Specification 21, Chapter 8 (Classes)",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html"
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
        "focus": "A snakes-and-ladders LLD, which includes ladders. This page's file has the snake only. Do not describe the video's ladders as if they were in the output."
      }
    ],
    "code": {
      "file": "notes/java-examples/LldSnake.java",
      "run": "java notes/java-examples/LldSnake.java",
      "text": "/**\n * Snake on a fixed board. Food, growth and a wall are deterministic. Ladders are not in this slice.\n * Not thread-safe; the game is one turn at a time.\n * Run: java notes/java-examples/LldSnake.java\n * Java Language Specification 21: https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html\n */\nimport java.util.ArrayDeque;\nimport java.util.Deque;\nimport java.util.HashSet;\nimport java.util.Set;\n\npublic class LldSnake {\n    public static void main(String[] args) {\n        Game game = new Game(4, 1, 1);\n        System.out.println(game.step(1, 0));\n        System.out.println(game.step(1, 0));\n        System.out.println(game.step(0, 1));\n        System.out.println(game.step(-1, 0));\n    }\n}\n\nfinal class Game {\n    private final int size;\n    private final Deque<int[]> body = new ArrayDeque<>();\n    private final Set<String> occupied = new HashSet<>();\n    private int foodX;\n    private int foodY;\n    private boolean alive = true;\n\n    Game(int size, int foodX, int foodY) {\n        this.size = size;\n        this.foodX = foodX;\n        this.foodY = foodY;\n        body.addFirst(new int[] {0, 0});\n        occupied.add(\"0,0\");\n    }\n\n    String step(int dx, int dy) {\n        if (!alive) return \"dead\";\n        int[] head = body.peekFirst();\n        int x = head[0] + dx;\n        int y = head[1] + dy;\n        if (x < 0 || y < 0 || x >= size || y >= size) {\n            alive = false;\n            return \"wall\";\n        }\n        boolean eat = x == foodX && y == foodY;\n        if (!eat) {\n            int[] tail = body.removeLast();\n            occupied.remove(tail[0] + \",\" + tail[1]);\n        }\n        if (occupied.contains(x + \",\" + y)) {\n            alive = false;\n            return \"self\";\n        }\n        body.addFirst(new int[] {x, y});\n        occupied.add(x + \",\" + y);\n        if (eat) {\n            foodX = -1;\n            return \"eat length \" + body.size();\n        }\n        return \"move \" + x + \",\" + y + \" length \" + body.size();\n    }\n}\n",
      "expected": "move 1,0 length 1\nmove 2,0 length 1\nmove 2,1 length 1\neat length 2"
    }
  },
  "lld-library": {
    "why": "A library LLD is who has the only copy, and what the fine is when it comes back. A senior answer separates the catalogue from the loan and does not invent a hold queue this file does not have.",
    "sections": [
      {
        "id": "requirements",
        "title": "What this slice decided",
        "paragraphs": [
          "One book B1, one member M1, a loan of 7 days. A second borrow while it is out is rejected. Returning on or before the due date costs 0. Returning later costs the number of days late. No reservations and no second copy.",
          "The loan stores the member and the due day. The library owns the map of loans."
        ]
      },
      {
        "id": "walk",
        "title": "Walk that matches the output",
        "paragraphs": [
          "Borrow on day 1 is due on day 8. A second borrow is rejected. Return on day 5 is fine 0. Borrow on day 6 is due on day 13. Return on day 20 is fine 7.",
          "borrow and giveBack are check-then-act. Two threads can both see the book in. The file has no lock."
        ]
      }
    ],
    "visual": "The copy goes out, cannot go out twice, comes back free, and the late return costs 7.",
    "diagram": {
      "kind": "class",
      "boxes": [
        {
          "name": "Library",
          "fields": [
            "books",
            "members",
            "loans"
          ],
          "methods": [
            "borrow",
            "giveBack"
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
      ]
    },
    "sequence": {
      "kind": "sequence",
      "steps": [
        "M1 -> Library: borrow(B1, day 1)",
        "Library --> M1: borrowed B1 due 8",
        "M1 -> Library: borrow(B1, day 2)",
        "Library --> M1: already out B1",
        "M1 -> Library: giveBack(B1, day 20)",
        "Library --> M1: returned B1 fine 7"
      ]
    },
    "mistakes": [
      "Two copies implied by borrowing the same id twice.",
      "A fine that uses floating days.",
      "A reservation queue drawn and not coded."
    ],
    "failures": [
      "A return that clears the loan before the fine is computed, and then a retry that says the book was not borrowed and the fine is lost.",
      "Two members both passing the in-stock check."
    ],
    "tradeoffs": [
      {
        "choice": "One loan map keyed by book",
        "use": "There is one copy, so the book id is the loan.",
        "avoid": "The prompt has many copies. Then the key is the copy barcode, not the title.",
        "alternative": "A copy object, when a second copy exists."
      },
      {
        "choice": "Fine as days late",
        "use": "The rule is one number per day and the clock is the day argument.",
        "avoid": "The fine is a table or a cap. Then it is a policy.",
        "alternative": "A Fine strategy, only for a second rule."
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "Why is the second borrow rejected?",
        "short": "The loan map already has B1. One copy, one loan.",
        "senior": "The first borrow on day 1 is due on day 8. The return on day 5 clears it, so the later borrow works.",
        "followups": [
          {
            "q": "What is the fine on day 5?",
            "a": "0, because 5 is before 8."
          },
          {
            "q": "What is the fine on day 20?",
            "a": "7, because the second due date is 13."
          }
        ],
        "red": "Do not lend the same copy twice."
      },
      {
        "level": "basic",
        "q": "Who owns the due date?",
        "short": "The loan, created at borrow time as day + 7.",
        "senior": "The book does not store the member. The member does not store the book. The map is the source of truth.",
        "followups": [
          {
            "q": "What if the member id is unknown?",
            "a": "borrow returns unknown."
          },
          {
            "q": "What if the wrong member returns it?",
            "a": "not borrowed. The loan stays."
          }
        ],
        "red": "Do not store the loan on three objects."
      },
      {
        "level": "mid",
        "q": "Where does a second copy go?",
        "short": "A copy id, and the loan map moves from the title to the copy.",
        "senior": "The title can stay as a name. This file has one id and uses it as the copy. Say that limit before you draw a catalogue.",
        "followups": [
          {
            "q": "Does OCP hold?",
            "a": "The loan rule can stay. The key of the map changes. That is an edit, and you should say so."
          },
          {
            "q": "What did you refuse?",
            "a": "Holds, fines beyond a daily count, and a search screen."
          }
        ],
        "red": "Do not pretend one id is already many copies."
      },
      {
        "level": "mid",
        "q": "Is borrow thread-safe?",
        "short": "No.",
        "senior": "Two threads can both see the book absent from the map and both put a loan. A lock around borrow and giveBack fixes it. Do not assert which member won.",
        "followups": [
          {
            "q": "What is the invariant?",
            "a": "A book has at most one loan, and the fine is computed from that loan's due date."
          },
          {
            "q": "Is the set of books enough?",
            "a": "No. The loan map is the occupancy."
          }
        ],
        "red": "Do not say HashMap makes the loan safe."
      },
      {
        "level": "senior",
        "q": "A capped fine is the new rule. Where does it go?",
        "short": "In giveBack, or in a Fine policy if you expect more than one formula.",
        "senior": "Today the formula is max(0, day - due). A cap is a one-line change. A strategy is justified when the interviewer wants two formulas side by side.",
        "followups": [
          {
            "q": "What does the file print for the late return?",
            "a": "returned B1 fine 7."
          },
          {
            "q": "What is an on-time return?",
            "a": "fine 0."
          }
        ],
        "red": "Do not build a strategy for a single max."
      },
      {
        "level": "senior",
        "q": "What did days 1 to 56 not teach?",
        "short": "This loan. There is no library session. The page is the design.",
        "senior": "The clock is the day argument, so the fine is deterministic. A hidden current date would make fine 7 a fluke.",
        "followups": [
          {
            "q": "What is the first due date?",
            "a": "8."
          },
          {
            "q": "What is the second?",
            "a": "13."
          }
        ],
        "red": "Do not read the system clock."
      },
      {
        "level": "senior",
        "q": "Return computes the fine and then removes the loan. Why that order?",
        "short": "If you remove first and then throw, the book is in and the fine is gone.",
        "senior": "The file computes fine, then removes, then returns the line. It does not persist the fine. Say that. A ledger of fines would be the next class, and it is not here.",
        "followups": [
          {
            "q": "What if giveBack is retried?",
            "a": "The second call says not borrowed. The caller must not double-charge from this method."
          },
          {
            "q": "Who stores the money?",
            "a": "Nobody. The return value is the fine."
          }
        ],
        "red": "Do not charge twice on a retry."
      },
      {
        "level": "scenario",
        "q": "Two members borrow B1 together. What do you want?",
        "short": "One loan. The other gets already out.",
        "senior": "The lock covers the contains-check and the put. The printed demo is one member, one thread.",
        "followups": [
          {
            "q": "Does a lock per book work?",
            "a": "Yes, if giveBack uses the same lock."
          },
          {
            "q": "What did you refuse?",
            "a": "A branch network."
          }
        ],
        "red": "Do not assert which member got the copy."
      },
      {
        "level": "scenario",
        "q": "The interviewer asks for a hold queue. What do you say?",
        "short": "It is not in the file. A queue of members on the title is the next design, and a returned copy would serve the queue before it becomes borrowable.",
        "senior": "If you add it, the day-20 return no longer leaves the book simply in. Do not describe today's fine line as if a waiting member was notified.",
        "followups": [
          {
            "q": "Where would the queue live?",
            "a": "On the title, not on the loan."
          },
          {
            "q": "What is the red flag?",
            "a": "A notification service drawn beside a file that only returns a string."
          }
        ],
        "red": "Do not claim the queue."
      },
      {
        "level": "scenario",
        "q": "Trace the two loans.",
        "short": "Day 1 to day 8, returned day 5, fine 0. Day 6 to day 13, returned day 20, fine 7.",
        "senior": "The rejected borrow is the line between them. If the fine is 7 on the first return, you used the wrong due date.",
        "followups": [
          {
            "q": "Which line is already out?",
            "a": "The second call, on day 2."
          },
          {
            "q": "Which line is fine 0?",
            "a": "The return on day 5."
          }
        ],
        "red": "Do not merge the two loans into one."
      }
    ],
    "revision": [
      "One copy, one member, a 7-day loan.",
      "A second borrow is rejected until the return.",
      "Fine is max(0, day - due). The late one is 7.",
      "The day is an argument, not the wall clock.",
      "No hold queue and no second copy.",
      "No lock around borrow."
    ],
    "prompt": "Teach me the library slice in LldLibrary.java. Trace both loans and both fines. Say what a hold queue would change and that it is not in the file. Quiz me one question at a time. Do not call an API.",
    "docs": [
      {
        "title": "Java Language Specification 21, Chapter 8 (Classes)",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html"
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
        "focus": "A library LLD with a class diagram. This page is one copy and a daily fine. If the video adds a hold queue or many copies, that is beyond the file."
      }
    ],
    "code": {
      "file": "notes/java-examples/LldLibrary.java",
      "run": "java notes/java-examples/LldLibrary.java",
      "text": "/**\n * Library: one copy, one member, borrow and return. A second borrow is rejected. Fine is zero when returned on time.\n * Not thread-safe.\n * Run: java notes/java-examples/LldLibrary.java\n * Java Language Specification 21: https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html\n */\npublic class LldLibrary {\n    public static void main(String[] args) {\n        Library library = new Library();\n        library.addBook(\"B1\");\n        library.addMember(\"M1\");\n        System.out.println(library.borrow(\"B1\", \"M1\", 1));\n        System.out.println(library.borrow(\"B1\", \"M1\", 2));\n        System.out.println(library.giveBack(\"B1\", \"M1\", 5));\n        System.out.println(library.borrow(\"B1\", \"M1\", 6));\n        System.out.println(library.giveBack(\"B1\", \"M1\", 20));\n    }\n}\n\nfinal class Library {\n    private final java.util.Set<String> books = new java.util.HashSet<>();\n    private final java.util.Set<String> members = new java.util.HashSet<>();\n    private final java.util.Map<String, Loan> loans = new java.util.HashMap<>();\n\n    void addBook(String id) { books.add(id); }\n    void addMember(String id) { members.add(id); }\n\n    String borrow(String book, String member, int day) {\n        if (!books.contains(book) || !members.contains(member)) return \"unknown\";\n        if (loans.containsKey(book)) return \"already out \" + book;\n        loans.put(book, new Loan(member, day + 7));\n        return \"borrowed \" + book + \" due \" + (day + 7);\n    }\n\n    String giveBack(String book, String member, int day) {\n        Loan loan = loans.get(book);\n        if (loan == null || !loan.member.equals(member)) return \"not borrowed \" + book;\n        int fine = Math.max(0, day - loan.due);\n        loans.remove(book);\n        return \"returned \" + book + \" fine \" + fine;\n    }\n\n    static final class Loan {\n        final String member;\n        final int due;\n        Loan(String member, int due) { this.member = member; this.due = due; }\n    }\n}\n",
      "expected": "borrowed B1 due 8\nalready out B1\nreturned B1 fine 0\nborrowed B1 due 13\nreturned B1 fine 7"
    }
  },
  "lld-logger": {
    "why": "A logger LLD is a level gate and a chain of appenders. A senior answer says which line is dropped before any appender runs, and does not claim the appenders are thread-safe.",
    "sections": [
      {
        "id": "requirements",
        "title": "What this slice decided",
        "paragraphs": [
          "The floor is INFO. DEBUG is dropped. INFO and ERROR are written. The chain is a memory appender and then a console appender. There is no file, no rotation, and no network.",
          "The level test happens once, in Log.write, before the chain. Appenders do not re-check the level."
        ]
      },
      {
        "id": "walk",
        "title": "Walk that matches the output",
        "paragraphs": [
          "hidden is not printed. booked prints a console line and is stored. down prints a console line and is stored. The last line is the memory buffer: mem INFO booked|mem ERROR down.",
          "Two threads can interleave the buffer and the console. The file has no lock. The demo is one thread so the lines are exact."
        ]
      }
    ],
    "visual": "DEBUG is dropped. INFO and ERROR hit the console and then show up together in the memory buffer.",
    "diagram": {
      "kind": "class",
      "boxes": [
        {
          "name": "Log",
          "fields": [
            "floor",
            "appender"
          ],
          "methods": [
            "write(level, message)"
          ]
        },
        {
          "name": "MemoryAppender",
          "fields": [
            "buffer",
            "next"
          ],
          "methods": [
            "write(line)"
          ]
        },
        {
          "name": "ConsoleAppender",
          "fields": [
            "next"
          ],
          "methods": [
            "write(line)"
          ]
        }
      ]
    },
    "sequence": {
      "kind": "sequence",
      "steps": [
        "Caller -> Log: write(DEBUG, hidden)",
        "Caller -> Log: write(INFO, booked)",
        "Log -> MemoryAppender: INFO booked",
        "MemoryAppender -> ConsoleAppender: INFO booked",
        "ConsoleAppender --> Caller: console INFO booked"
      ]
    },
    "mistakes": [
      "Filtering inside every appender, so they can disagree.",
      "A logger called a singleton when the file constructs one and passes it.",
      "A claim that the console and the buffer cannot tear."
    ],
    "failures": [
      "A DEBUG line that still reaches a remote appender because the filter was only on the console one.",
      "Two threads appending to the StringBuilder without a lock, so the buffer tears."
    ],
    "tradeoffs": [
      {
        "choice": "Filter at the logger",
        "use": "Every appender sees the same decision.",
        "avoid": "One appender must store DEBUG while another shows INFO. Then the filter is per appender, and you say so.",
        "alternative": "A threshold on the appender."
      },
      {
        "choice": "Chain of appenders",
        "use": "You add a destination without editing the logger.",
        "avoid": "There is one destination. A single appender is enough.",
        "alternative": "One MemoryAppender, if you have no console."
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "Why is hidden missing?",
        "short": "DEBUG is below INFO, so write returns before the chain.",
        "senior": "booked and down pass. The console lines come first, then the memory line, because each append prints before the next write returns, and the buffer is printed at the end.",
        "followups": [
          {
            "q": "What is the order rule?",
            "a": "ordinal of the enum. DEBUG, then INFO, then ERROR."
          },
          {
            "q": "Who filters?",
            "a": "Log.write, not the appender."
          }
        ],
        "red": "Do not filter in one appender and not the other unless that is the requirement."
      },
      {
        "level": "basic",
        "q": "What is the chain?",
        "short": "MemoryAppender holds a ConsoleAppender. Both write the line.",
        "senior": "The memory text is mem INFO booked|mem ERROR down. The console printed the same two lines as they happened.",
        "followups": [
          {
            "q": "Is this a Chain of Responsibility that stops?",
            "a": "No. Every appender in this chain writes, then forwards. A stopping chain would be a different requirement."
          },
          {
            "q": "What did you refuse?",
            "a": "Files, rotation, and a network shipper."
          }
        ],
        "red": "Do not say the first appender consumes the event."
      },
      {
        "level": "mid",
        "q": "Where does a new appender go?",
        "short": "A new class, linked as next. Log.write does not change.",
        "senior": "That is the extension. A filter change is a different edit, on the floor.",
        "followups": [
          {
            "q": "What is the floor today?",
            "a": "INFO."
          },
          {
            "q": "Can you construct the logger without a singleton?",
            "a": "Yes. main does. A singleton logger is optional and usually a bad global."
          }
        ],
        "red": "Do not make the logger a singleton to look official."
      },
      {
        "level": "mid",
        "q": "Is write thread-safe?",
        "short": "No. The StringBuilder and the console can interleave.",
        "senior": "A lock around append, or a queue to one writer thread, is the production shape. This file does neither. The printed lines are one thread.",
        "followups": [
          {
            "q": "Does the level check need the lock?",
            "a": "The floor does not change. The buffer does."
          },
          {
            "q": "What would you assert?",
            "a": "That the buffer, under one lock, contains both lines, not a character-level schedule."
          }
        ],
        "red": "Do not say StringBuilder is thread-safe."
      },
      {
        "level": "senior",
        "q": "Why is the enum order the level?",
        "short": "ordinal is the severity in this file. A bigger ordinal is a more severe line.",
        "senior": "If you reorder the enum you change the filter. A serious logger uses an explicit number. Say that the file relies on declaration order.",
        "followups": [
          {
            "q": "What is dropped?",
            "a": "DEBUG hidden."
          },
          {
            "q": "What is kept?",
            "a": "INFO booked and ERROR down."
          }
        ],
        "red": "Do not sort the enum and assume the filter survived."
      },
      {
        "level": "senior",
        "q": "How is this not the behavioural chain page?",
        "short": "That chain stops at the first failure. This chain always forwards after writing.",
        "senior": "The structure is similar. The rule is different. Say which one you are in.",
        "followups": [
          {
            "q": "What would a stopping logger mean?",
            "a": "An appender that handles the line and does not pass it on. This file does not."
          },
          {
            "q": "What is the JDK cousin?",
            "a": "java.lang.System.Logger. This class is not that API."
          }
        ],
        "red": "Do not cite System.Logger as if these methods were it."
      },
      {
        "level": "senior",
        "q": "The memory appender is also the head. Why does the console still run?",
        "short": "MemoryAppender.write stores the line and then calls the next appender.",
        "senior": "If you forget the forward, the console lines disappear and the test fails. The program prints both.",
        "followups": [
          {
            "q": "What is the separator?",
            "a": "A vertical bar between memory records."
          },
          {
            "q": "What is not in the buffer?",
            "a": "The DEBUG line, and the word console."
          }
        ],
        "red": "Do not drop the next pointer."
      },
      {
        "level": "scenario",
        "q": "Two threads log INFO. What do you want?",
        "short": "Both messages present, and no torn characters, if you promised a lock.",
        "senior": "Without a lock you cannot promise the bar-separated text. Do not assert an interleaving. The single-thread buffer is the contract of this file.",
        "followups": [
          {
            "q": "Where is the lock?",
            "a": "Not in the file. Around Appender.append, or on a queue."
          },
          {
            "q": "What did you refuse?",
            "a": "A disk and a rotation policy."
          }
        ],
        "red": "Do not print a race as the expected output."
      },
      {
        "level": "scenario",
        "q": "The interviewer wants DEBUG in the buffer and INFO on the console. What changes?",
        "short": "The floor moves onto the appender. The logger would pass DEBUG through, and each appender would decide.",
        "senior": "That is a different design. Today's floor is on the logger, so the buffer and the console agree.",
        "followups": [
          {
            "q": "Is that OCP?",
            "a": "A threshold field on the appender is the extension. The current file does not have it."
          },
          {
            "q": "What is the red flag?",
            "a": "Two filters that you cannot describe."
          }
        ],
        "red": "Do not claim per-appender filters."
      },
      {
        "level": "scenario",
        "q": "Trace one INFO write.",
        "short": "Log.write sees INFO is at least INFO. Memory stores mem INFO booked. Console prints console INFO booked. Later the buffer is printed.",
        "senior": "ERROR does the same with down. DEBUG never enters. If you say the console prints hidden, you missed the floor.",
        "followups": [
          {
            "q": "How many console lines?",
            "a": "Two."
          },
          {
            "q": "What is the last line?",
            "a": "mem INFO booked|mem ERROR down."
          }
        ],
        "red": "Do not reorder the filter and the chain."
      }
    ],
    "revision": [
      "Floor INFO. DEBUG is dropped before the chain.",
      "INFO and ERROR go to memory and then the console.",
      "The chain always forwards. It does not stop at the first appender.",
      "The buffer is mem INFO booked|mem ERROR down.",
      "Not a singleton and not System.Logger.",
      "No lock. The demo is one thread."
    ],
    "prompt": "Teach me the logger in LldLogger.java. Explain the floor, the two console lines, and the memory buffer. Separate it from a chain that stops. Quiz me one question at a time. Do not call an API.",
    "docs": [
      {
        "title": "Java Language Specification 21, Chapter 8 (Classes)",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html"
      },
      {
        "title": "System.Logger",
        "url": "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/System.Logger.html"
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
        "focus": "A logging-framework LLD. This page is the INFO floor and two appenders. The video may add files and rotation; those are not in the output."
      }
    ],
    "code": {
      "file": "notes/java-examples/LldLogger.java",
      "run": "java notes/java-examples/LldLogger.java",
      "text": "/**\n * Logger: level gate, then a chain of appenders. DEBUG is dropped before any appender runs.\n * Not thread-safe. Two threads can interleave lines. A real logger locks the append or uses a queue.\n * Run: java notes/java-examples/LldLogger.java\n * java.lang.System.Logger is the JDK cousin, not this class: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/System.Logger.html\n */\npublic class LldLogger {\n    public static void main(String[] args) {\n        MemoryAppender memory = new MemoryAppender(new ConsoleAppender(null));\n        Log log = new Log(Level.INFO, memory);\n        log.write(Level.DEBUG, \"hidden\");\n        log.write(Level.INFO, \"booked\");\n        log.write(Level.ERROR, \"down\");\n        System.out.println(memory.text());\n    }\n}\n\nenum Level { DEBUG, INFO, ERROR }\n\nabstract class Appender {\n    private final Appender next;\n    Appender(Appender next) { this.next = next; }\n    final void append(String line) {\n        write(line);\n        if (next != null) next.append(line);\n    }\n    abstract void write(String line);\n}\n\nfinal class MemoryAppender extends Appender {\n    private final StringBuilder out = new StringBuilder();\n    MemoryAppender(Appender next) { super(next); }\n    void write(String line) {\n        if (out.length() > 0) out.append('|');\n        out.append(\"mem \").append(line);\n    }\n    String text() { return out.toString(); }\n}\n\nfinal class ConsoleAppender extends Appender {\n    ConsoleAppender(Appender next) { super(next); }\n    void write(String line) { System.out.println(\"console \" + line); }\n}\n\nfinal class Log {\n    private final Level floor;\n    private final Appender appender;\n    Log(Level floor, Appender appender) { this.floor = floor; this.appender = appender; }\n    void write(Level level, String message) {\n        if (level.ordinal() < floor.ordinal()) return;\n        appender.append(level + \" \" + message);\n    }\n}\n",
      "expected": "console INFO booked\nconsole ERROR down\nmem INFO booked|mem ERROR down"
    }
  },
  "lld-notification": {
    "why": "A notification LLD is a channel interface and a retry policy. The seat does not send mail. Day 8 only said that. A senior answer shows one failure that a retry saves, one success, and one channel that stays down.",
    "sections": [
      {
        "id": "requirements",
        "title": "What this slice decided",
        "paragraphs": [
          "Three channels: email that fails once then succeeds, sms that succeeds, and push that always fails. The dispatcher tries, and if that fails it tries once more. There is no queue, no template engine, and no seat object.",
          "Day 8 said the seat should not know how mail is sent. This file is that split. The seat is not in the program."
        ]
      },
      {
        "id": "walk",
        "title": "Walk that matches the output",
        "paragraphs": [
          "Email fails the first deliver and succeeds the second, so the line is email sent on retry. SMS succeeds the first time. Push fails both times.",
          "deliver is not thread-safe on the email channel, because the remaining failure count is a plain int. The demo is one thread."
        ]
      }
    ],
    "visual": "Email needs one retry, SMS goes out immediately, and push fails twice.",
    "diagram": {
      "kind": "class",
      "boxes": [
        {
          "name": "Channel",
          "fields": [],
          "methods": [
            "name()",
            "deliver(body)"
          ]
        },
        {
          "name": "Dispatcher",
          "fields": [],
          "methods": [
            "send(channel, body)"
          ]
        },
        {
          "name": "EmailChannel",
          "fields": [
            "failuresLeft"
          ],
          "methods": [
            "deliver(body)"
          ]
        }
      ]
    },
    "sequence": {
      "kind": "sequence",
      "steps": [
        "Caller -> Dispatcher: send(email, A1)",
        "Dispatcher -> EmailChannel: deliver",
        "EmailChannel --> Dispatcher: false",
        "Dispatcher -> EmailChannel: deliver",
        "EmailChannel --> Dispatcher: true",
        "Dispatcher --> Caller: email sent on retry"
      ]
    },
    "mistakes": [
      "A Seat method that calls the email API.",
      "An infinite retry.",
      "A queue described as if this dispatcher had one."
    ],
    "failures": [
      "A retry that repeats a charge, because the first attempt actually sent and the false was a timeout. This file's email failure is a real false before any send. A real channel needs an idempotency key.",
      "Two threads sharing an EmailChannel and both decrementing failuresLeft."
    ],
    "tradeoffs": [
      {
        "choice": "Channel interface",
        "use": "The dispatcher should not know email versus SMS.",
        "avoid": "There is one channel and no expected second. Then a method is enough. Here there are three.",
        "alternative": "A switch on a string, which you would have to edit for push."
      },
      {
        "choice": "One retry",
        "use": "A single blip should not page a human.",
        "avoid": "The failure is permanent, or the operation is not safe to repeat. Then one try, or an idempotency key.",
        "alternative": "A scheduled retry, which this slice does not build."
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "Why is the seat absent?",
        "short": "The seat should not know the channel. Day 8 said that and did not design the sender. This file is the sender.",
        "senior": "The dispatcher depends on Channel. Email, SMS and push are the implementations.",
        "followups": [
          {
            "q": "What does email print?",
            "a": "email sent on retry."
          },
          {
            "q": "What does push print?",
            "a": "push failed."
          }
        ],
        "red": "Do not put SMTP inside Seat."
      },
      {
        "level": "basic",
        "q": "What is the retry rule?",
        "short": "Try deliver. If it returns false, try once more. Then stop.",
        "senior": "Email fails once because failuresLeft starts at 1. SMS has no failure. Push is constructed as down, so both tries fail.",
        "followups": [
          {
            "q": "Is the retry a loop over channels?",
            "a": "No. It retries the same channel."
          },
          {
            "q": "What did you refuse?",
            "a": "A backoff schedule and a dead-letter queue."
          }
        ],
        "red": "Do not retry forever."
      },
      {
        "level": "mid",
        "q": "Where does a new channel go?",
        "short": "A new class that implements Channel. The dispatcher stays.",
        "senior": "That is the extension. A channel that needs a different retry count is a constructor argument, like EmailChannel's failure count, or a policy if the rules diverge.",
        "followups": [
          {
            "q": "What is the body today?",
            "a": "The seat id string A1. There is no template."
          },
          {
            "q": "What is the red flag?",
            "a": "A switch in the dispatcher for every vendor."
          }
        ],
        "red": "Do not edit send() to add push. Push is already a channel."
      },
      {
        "level": "mid",
        "q": "Is send thread-safe?",
        "short": "No. EmailChannel's counter is a plain int.",
        "senior": "Two threads can both see the same remaining failures. A lock on that channel, or a channel that is not shared, is the fix. The printed three lines are one thread.",
        "followups": [
          {
            "q": "What is safe to share?",
            "a": "A stateless SmsChannel, in this file, because deliver does not write."
          },
          {
            "q": "What is not?",
            "a": "The email counter and the push flag if you ever change it."
          }
        ],
        "red": "Do not share the email channel and call it safe."
      },
      {
        "level": "senior",
        "q": "How is this not the observer?",
        "short": "The observer fans out inside the booking call. This dispatcher is told to send one channel.",
        "senior": "You can put a dispatcher behind a listener later. The listener must not do the network on the booking thread. This page does not wire that. Say so.",
        "followups": [
          {
            "q": "What would the listener call?",
            "a": "Dispatcher.send, after the booking is saved."
          },
          {
            "q": "What is the red flag?",
            "a": "One class that is the seat, the listener, and the SMTP client."
          }
        ],
        "red": "Do not merge the two pages into one class."
      },
      {
        "level": "senior",
        "q": "What does a false return mean?",
        "short": "This attempt did not deliver. The dispatcher may try once more.",
        "senior": "It does not mean the provider timed out after sending. That ambiguity is the production failure. The file's false is a local counter, so the retry is safe in the demo and not a proof about a real provider.",
        "followups": [
          {
            "q": "What would an idempotency key change?",
            "a": "The provider can ignore the second attempt if the first landed."
          },
          {
            "q": "Does the file have one?",
            "a": "No."
          }
        ],
        "red": "Do not say the retry cannot double-send in production."
      },
      {
        "level": "senior",
        "q": "Why is push not retried into success?",
        "short": "The channel is down for both calls. Retry does not fix a permanent failure.",
        "senior": "The line is push failed. A senior answer says when you would stop sooner: a permanent error code, if the channel returned one. This channel returns only a boolean.",
        "followups": [
          {
            "q": "What would you add?",
            "a": "A result with permanent versus temporary, and no second try on permanent."
          },
          {
            "q": "What does SMS do?",
            "a": "Succeeds on the first try."
          }
        ],
        "red": "Do not retry a permanent error just because the loop exists."
      },
      {
        "level": "scenario",
        "q": "Two threads send on one email channel. What do you want?",
        "short": "Each message delivered or failed without corrupting the failure counter.",
        "senior": "Without a lock the counter can go negative or skip. The demo does not start those threads. The expected lines stay the three printed ones.",
        "followups": [
          {
            "q": "Where is the lock?",
            "a": "Not in the file. On the channel, around deliver, if the channel has mutable fields."
          },
          {
            "q": "What did you refuse?",
            "a": "A broker."
          }
        ],
        "red": "Do not assert an interleaving."
      },
      {
        "level": "scenario",
        "q": "The interviewer asks for a template per channel. Do you?",
        "short": "When the body differs. Today every channel gets the same string.",
        "senior": "A template strategy is real if email is HTML and SMS is 160 characters. It is noise while the body is A1.",
        "followups": [
          {
            "q": "Where would it sit?",
            "a": "In front of deliver, inside the channel or in a renderer the dispatcher calls."
          },
          {
            "q": "What stays?",
            "a": "The retry rule."
          }
        ],
        "red": "Do not build a template engine for one string."
      },
      {
        "level": "scenario",
        "q": "Trace the three calls.",
        "short": "Email: false then true, so sent on retry. SMS: true, so sent. Push: false then false, so failed.",
        "senior": "The seat id is only the body. If you say the seat called these, you walked back the day 8 mistake.",
        "followups": [
          {
            "q": "Which class loops?",
            "a": "Dispatcher.send."
          },
          {
            "q": "Which class counts failures?",
            "a": "EmailChannel."
          }
        ],
        "red": "Do not put the loop in the seat."
      }
    ],
    "revision": [
      "Channel is the interface. The dispatcher retries once.",
      "Email fails once and then sends. SMS sends. Push fails.",
      "The seat is not in the file. Day 8 only hinted at that split.",
      "There is no queue and no template.",
      "A false retry can double-send on a real provider. This demo's false is local.",
      "The email counter is not thread-safe."
    ],
    "prompt": "Teach me the notification slice in LldNotification.java. Explain the three printed lines and why the seat is absent. Mention the idempotency hole in a real retry. Quiz me one question at a time. Do not call an API.",
    "docs": [
      {
        "title": "Java Language Specification 21, Chapter 9 (Interfaces)",
        "url": "https://docs.oracle.com/javase/specs/jls/se21/html/jls-9.html"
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
        "focus": "A notification-system LLD. This page is three channels and one retry. The video may add a queue; this file does not have one."
      }
    ],
    "code": {
      "file": "notes/java-examples/LldNotification.java",
      "run": "java notes/java-examples/LldNotification.java",
      "text": "/**\n * Notification channels behind one interface, with one retry. The seat does not send mail.\n * Day 8 only said the seat should not know the channel. This file is that design.\n * Run: java notes/java-examples/LldNotification.java\n * Java Language Specification 21, interfaces: https://docs.oracle.com/javase/specs/jls/se21/html/jls-9.html\n */\npublic class LldNotification {\n    public static void main(String[] args) {\n        Dispatcher dispatcher = new Dispatcher();\n        System.out.println(dispatcher.send(new EmailChannel(1), \"A1\"));\n        System.out.println(dispatcher.send(new SmsChannel(), \"A1\"));\n        System.out.println(dispatcher.send(new PushChannel(true), \"A1\"));\n    }\n}\n\ninterface Channel {\n    String name();\n    boolean deliver(String body);\n}\n\nfinal class EmailChannel implements Channel {\n    private int failuresLeft;\n    EmailChannel(int failuresLeft) { this.failuresLeft = failuresLeft; }\n    public String name() { return \"email\"; }\n    public boolean deliver(String body) {\n        if (failuresLeft > 0) { failuresLeft--; return false; }\n        return true;\n    }\n}\n\nfinal class SmsChannel implements Channel {\n    public String name() { return \"sms\"; }\n    public boolean deliver(String body) { return true; }\n}\n\nfinal class PushChannel implements Channel {\n    private final boolean down;\n    PushChannel(boolean down) { this.down = down; }\n    public String name() { return \"push\"; }\n    public boolean deliver(String body) { return !down; }\n}\n\nfinal class Dispatcher {\n    String send(Channel channel, String body) {\n        if (channel.deliver(body)) return channel.name() + \" sent\";\n        if (channel.deliver(body)) return channel.name() + \" sent on retry\";\n        return channel.name() + \" failed\";\n    }\n}\n",
      "expected": "email sent on retry\nsms sent\npush failed"
    }
  }
};
