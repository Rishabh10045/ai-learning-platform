export const foundationsPages = {
  "con-threads": {
    "sections": [
      {
        "id": "con-threads-create",
        "title": "Create, start and observe a worker",
        "paragraphs": [
          "A Thread has its own execution stack. Two local variables on different stacks can still refer to one heap object. Start a worker with start() to schedule its Runnable independently. A direct run() call on an ordinary platform Thread executes the body on the caller's stack. Construction produces NEW. After start it can be RUNNABLE while executing or ready to run. A contended intrinsic monitor can put it in BLOCKED. An indefinite join or latch wait often puts a thread in WAITING, while a timed wait can report TIMED_WAITING.",
          "Suppose main constructs Seat A1 and initializes its capacity, then calls start() on workers T1 and T2 that both hold a reference to it. Those pre-start writes are visible to each worker through the start edge. The two start calls provide no ordering from T1's later booking actions to T2's booking actions. Sampling their states can help with a diagnosis, but neither the order of the start calls nor the state snapshot guarantees the order of their future claims."
        ]
      },
      {
        "id": "con-threads-day",
        "title": "Follow the forced Day 2 race",
        "paragraphs": [
          "Day 2’s Java thread interleavings packet J-CONCURRENCY-01 uses RaceTrace with one shared seat. T1 and T2 each load owner=null and decrement the same latch before waiting. Once both have arrived, each can continue using the earlier read. The final owner might be either caller, and even an apparent final owner of U1 tells you nothing about whether U2 also received success. Check the reported success count and its agreement with the stored owner.",
          "The latch constructs a repeatable failing schedule. A real service has natural preemption between read and update even without a latch. Remove the test gate from production, and put the entire read, decision and update behind a shared monitor or a single atomic transition. A latch inside a monitor would be a bad replacement because the second worker needs the same monitor to reach the latch."
        ]
      },
      {
        "id": "con-threads-finish",
        "title": "Stop cooperatively and inspect the result",
        "paragraphs": [
          "An interruption is a cancellation request. If a worker waits in an interruptible method, it can receive InterruptedException and should either propagate cancellation or restore the interrupt flag after handling it. A CPU loop can poll the flag at a sensible boundary. Resource cleanup belongs in finally. An interrupt request does not decide whether a commit already happened, so the caller must distinguish cancelled-before-commit from a completed action whose result was missed.",
          "Main can use join before reading the workers’ results, creating visibility of their preceding actions. Join does not serialize the workers with each other. If a timed join returns, confirm termination before asserting success. For an asynchronous service, keep per-task ownership and deadlines in an executor so a request can finish without leaving untracked work or unreported exceptions behind."
        ]
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What does start do?",
        "short": "It schedules a new execution of the thread.",
        "senior": "I initialize the shared inputs and call start to create the publication edge. Calling run directly on a platform thread invokes the body on my stack, so it cannot reproduce the concurrent schedule.",
        "followups": [
          {
            "q": "Can a Thread restart after completion?",
            "a": "Create a new Thread or submit a new task."
          },
          {
            "q": "Is calling start twice safe?",
            "a": "The second call throws IllegalThreadStateException."
          }
        ],
        "red": "Call run when scheduling a parallel worker."
      },
      {
        "level": "basic",
        "q": "What is shared between two Java threads?",
        "short": "They can hold references to the same heap objects.",
        "senior": "I identify objects by identity, including captured references used by both tasks. Per-thread stacks isolate local slots, but both slots can name one mutable object whose invariants still need protection.",
        "followups": [
          {
            "q": "Can captured effectively final data be mutable?",
            "a": "The referenced object can still mutate."
          },
          {
            "q": "How can I avoid sharing a list?",
            "a": "Copy it or use an immutable snapshot."
          }
        ],
        "red": "Classify a heap object by the location of a variable pointing to it."
      },
      {
        "level": "mid",
        "q": "How is BLOCKED different from WAITING?",
        "short": "BLOCKED means waiting to enter an intrinsic monitor.",
        "senior": "I inspect both the state and the stack. Monitor-entry contention reports BLOCKED, while join, wait or park can appear as WAITING, so counting one state alone misses other causes of stalled work.",
        "followups": [
          {
            "q": "Where would await with a timeout appear?",
            "a": "Often TIMED_WAITING while parked."
          },
          {
            "q": "Does RUNNABLE prove CPU use right now?",
            "a": "It includes threads that are eligible to run."
          }
        ],
        "red": "Diagnose every wait as a monitor conflict."
      },
      {
        "level": "mid",
        "q": "How do you check Day 2's invariant?",
        "short": "Inspect both reported winners and the final owner.",
        "senior": "I force both reads before either update, then join both workers before asserting results. A final owner alone can mask a double confirmation, so I require exactly one successful reply and the matching owner.",
        "followups": [
          {
            "q": "Does the winning identity need to be fixed?",
            "a": "Only if the test controls the winner’s schedule."
          },
          {
            "q": "Why avoid sleep to stage the race?",
            "a": "It supplies neither ordering nor a reliable arrival guarantee."
          }
        ],
        "red": "Check that owner is non-null."
      },
      {
        "level": "senior",
        "q": "What visibility does join provide?",
        "short": "The joined thread’s actions are visible after successful termination detection.",
        "senior": "I read plain result fields after the worker terminates and join returns. Using this edge costs the caller a wait and does nothing to order independent workers’ writes during their race.",
        "followups": [
          {
            "q": "Does a timed join prove the worker ended?",
            "a": "Check isAlive or use a successful termination result."
          },
          {
            "q": "What if main checks the result first?",
            "a": "The join cannot fix an earlier unsynchronized read."
          }
        ],
        "red": "Join the contenders after the fact and call the claim atomic."
      },
      {
        "level": "senior",
        "q": "How do you cancel a worker?",
        "short": "Request interruption and design a cooperative exit.",
        "senior": "I give the owner a cancellation path and ensure blocking calls or loops observe it. I still check the operation’s commit status, since a request arriving during a commit cannot rewind its effects.",
        "followups": [
          {
            "q": "What should cleanup cover?",
            "a": "Release acquired resources and announce cancellation to dependents."
          },
          {
            "q": "When would you restore the interrupt flag?",
            "a": "When catching it at a layer that cannot propagate the exception."
          }
        ],
        "red": "Expect interrupt to kill arbitrary Java code."
      },
      {
        "level": "senior",
        "q": "When do platform threads become a bad fit?",
        "short": "Large numbers of blocked per-request platform threads consume resources.",
        "senior": "I measure the mix of waiting and CPU work before choosing the execution model. A bounded pool controls admission and virtual threads make many waits cheaper, but neither substitutes for limiting downstream capacity.",
        "followups": [
          {
            "q": "What resource often limits a booking service first?",
            "a": "Its DB connections or downstream concurrency."
          },
          {
            "q": "Does adding threads improve CPU-bound throughput indefinitely?",
            "a": "No. CPU capacity and scheduling overhead limit it."
          }
        ],
        "red": "Start a new platform thread for each request without a bound."
      },
      {
        "level": "scenario",
        "q": "T1 starts first but T2 wins A1. Is it wrong?",
        "short": "Either may win if both requests overlap.",
        "senior": "I verify the application promises uniqueness rather than start order. If product requires FIFO, I introduce an explicit admission order and test it instead of inferring fairness from thread creation.",
        "followups": [
          {
            "q": "When would ordering be observable?",
            "a": "When T1 completes before T2 begins."
          },
          {
            "q": "Does fair locking give complete request FIFO?",
            "a": "It governs lock acquisition under its policy, not every stage of the request."
          }
        ],
        "red": "Treat creation order as a business guarantee."
      },
      {
        "level": "scenario",
        "q": "Both traces show success and only U2 remains recorded. Why?",
        "short": "Both workers passed a stale check and then wrote.",
        "senior": "I replay the two reads before any write, which explains the duplicate promises. I guard the whole transition and rerun the schedule, since replacing the last write alone may still allow two successful replies.",
        "followups": [
          {
            "q": "Which result must a failed claimant leave unchanged?",
            "a": "The winner’s ownership record."
          },
          {
            "q": "What supplies the boundary for one JVM?",
            "a": "A common monitor or one conditional atomic state update."
          }
        ],
        "red": "Say the final non-null owner proves success."
      },
      {
        "level": "scenario",
        "q": "A worker stays alive after the caller returns timeout. What next?",
        "short": "Check which cancellation or resource boundary it is waiting at.",
        "senior": "I inspect its stack and cancellation path and bound the actual blocking operation. I treat already-committed work separately, since merely returning a timeout can leave the worker holding a slot or producing a late result.",
        "followups": [
          {
            "q": "What measures the leak?",
            "a": "In-flight work and age after caller timeout."
          },
          {
            "q": "What result contract helps with a late commit?",
            "a": "A stable request identity and a way to look up the outcome."
          }
        ],
        "red": "Assume the timeout ended the worker."
      }
    ],
    "why": "A thread trace separates the order each worker observes from the outcome the booking contract promises. Interviewers often start there before introducing locks.",
    "visual": "Draw one column per worker and a horizontal line where a shared action constrains both columns. Keep the seat owner in one box so the shared object never disappears into either stack.",
    "steps": [
      "Main creates two workers with one shared Seat",
      "Start schedules both workers",
      "Both read free and park at the test latch",
      "Both attempt the write",
      "Main joins both and checks the result and stored owner"
    ],
    "mistakes": [
      "Calling run when the intention is a new thread",
      "Assuming a reference in a local variable makes its object thread-confined",
      "Using thread names or creation order as scheduling guarantees"
    ],
    "failures": [
      "A suspended old worker resumes with stale authorization",
      "Ignored interruption keeps a worker alive after a request deadline"
    ],
    "tradeoffs": [
      {
        "choice": "Dedicated Thread",
        "use": "A small experiment needs an explicit lifecycle",
        "avoid": "A service has a changing request load",
        "alternative": "Own tasks through a bounded executor or a per-task virtual-thread executor with resource limits"
      }
    ],
    "revision": [
      "start and run have different execution paths",
      "Thread state is a JVM snapshot",
      "The heap object may be shared through separate local references",
      "Interrupt is cooperative",
      "A successful join establishes visibility of the worker’s actions"
    ],
    "prompt": "Draw two workers reading A1 and a main thread checking the final owner. Identify the exact missing ordering edge, then explain one change to enforce the claim rule."
  },
  "con-jmm": {
    "sections": [
      {
        "id": "con-jmm-edges",
        "title": "Prove a read with documented edges",
        "paragraphs": [
          "The Java Memory Model assigns rules to shared-memory actions. Program order gives a happens-before edge within one thread. A synchronizes-with action can connect two threads. Examples include an unlock followed by a subsequent lock on the same monitor, and a volatile write followed by a subsequent read of that same field. Transitivity ties these edges to ordinary field accesses before the release and after the acquire.",
          "Suppose T1 creates a settings snapshot, writes it under monitor M and unlocks. T2 then locks M and reads. The snapshot write precedes the unlock in T1, the unlock connects to T2's acquire, and T2 reads after it, so the write is ordered before the read. If T2 synchronizes on a different object, its use of synchronized does not establish this edge. The documentation and code must agree on the identity of the guard."
        ]
      },
      {
        "id": "con-jmm-publication",
        "title": "Separate safe publication from atomicity",
        "paragraphs": [
          "A data race involves conflicting shared accesses, with at least one write, that are not ordered by happens-before. You can avoid a race by using immutable values, thread confinement or correct synchronization. Safe publication exposes initialized state through an appropriate edge. To support continued mutable access after publication, guard the mutations too, or publish a new immutable snapshot instead of updating the old one in place.",
          "U1 writes fields user=\"U1\" and seat=\"A1\", then hands the immutable value off through a BlockingQueue. Work performed before placing the object in the queue happens-before the receiver accesses it after removal. If the sender then mutates a field without coordination, queue handoff does not order that later write. Similarly, a visible owner field does not turn a check followed by a distinct assignment into one atomic operation."
        ]
      },
      {
        "id": "con-jmm-scope",
        "title": "Start, join and the Day 3 boundary",
        "paragraphs": [
          "Java specifies that a start action happens-before actions in the started thread, and that a thread’s actions happen-before another thread successfully detects its termination through join. Future.get and the concurrency tools also document their own memory-consistency effects. Use the documented edge that matches the handoff. Reading a field after waiting for a fixed duration is not a publication protocol.",
          "Day 3 teaches the monitor edge on one shared booking object. It does not teach all Java Memory Model edges. In the separate example here, main initializes a plain settings array after the reader starts, and countDown publishes it to the awaiting reader. Then main joins before checking the result array. The two synchronizers connect different writes and reads. Neither test proves that unrelated later mutations, a database write or another JVM use the same order."
        ]
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What does happens-before describe?",
        "short": "A specified ordering and visibility relationship between actions.",
        "senior": "I prove the visibility of a write by tracing a program-order and synchronization path to the read. Timestamp order may look convincing in a log but does not create a JMM guarantee.",
        "followups": [
          {
            "q": "Can a later write supersede what the reader sees?",
            "a": "Yes. Reason about other writes and the operation’s synchronization policy."
          },
          {
            "q": "Does this force every physical instruction order?",
            "a": "No. The implementation must preserve legal observable behavior."
          }
        ],
        "red": "Treat happens-before as a chronological timestamp only."
      },
      {
        "level": "basic",
        "q": "What is safe publication?",
        "short": "Handing off initialized state with a valid ordering edge.",
        "senior": "I construct the value before publishing it through a documented release, such as a volatile assignment or queue insertion. This protects the initial view, while later mutable updates need their own coordination.",
        "followups": [
          {
            "q": "Why prefer an immutable snapshot?",
            "a": "No subsequent shared field updates need to be coordinated."
          },
          {
            "q": "What if a constructor leaks this?",
            "a": "A consumer can access it before initialization and publication are complete."
          }
        ],
        "red": "Assume consumers always see a completely initialized object because assignment is atomic."
      },
      {
        "level": "mid",
        "q": "Which monitor operations create the edge?",
        "short": "An unlock and subsequent lock on the same monitor.",
        "senior": "I find the actual object used by both participants and connect the release to a later successful acquire. Independent locks can each be correct in isolation, but they supply no cross-thread guarantee for the field in question.",
        "followups": [
          {
            "q": "Does a failed tryLock establish that same acquire edge?",
            "a": "Do not rely on a failed acquisition for publication."
          },
          {
            "q": "Does changing a lock reference preserve the protocol?",
            "a": "It can split readers and writers across different guards."
          }
        ],
        "red": "Use any synchronized block near the read."
      },
      {
        "level": "mid",
        "q": "How does a queue publish an item?",
        "short": "Actions before insertion become visible to the consumer after removal or access.",
        "senior": "I build the item completely before insertion and give the consumer ownership through the queue. A post-insertion mutation races unless the payload has its own protocol, so I prefer immutable messages.",
        "followups": [
          {
            "q": "Does checking queue size publish the payload?",
            "a": "Use documented access or removal for the element itself."
          },
          {
            "q": "What does take do on empty?",
            "a": "It waits until an element is available or interruption occurs."
          }
        ],
        "red": "Enqueue a mutable shell and populate it afterwards without coordination."
      },
      {
        "level": "senior",
        "q": "What does data-race-free reasoning buy?",
        "short": "Correctly synchronized code has sequentially consistent behavior in the JMM sense.",
        "senior": "I first prove conflicting ordinary accesses are ordered, then trace a legal interleaving as a reasoning tool. Even ordered individual reads and writes can violate a business invariant if the compound operation spans separate synchronization boundaries.",
        "followups": [
          {
            "q": "Is every race condition a data race?",
            "a": "No. Ordered individual operations can still form an incorrect transaction."
          },
          {
            "q": "Where does volatile increment fit?",
            "a": "Its reads and writes are visible, but the compound increment can lose updates."
          }
        ],
        "red": "Assume data-race freedom makes every protocol atomic."
      },
      {
        "level": "senior",
        "q": "How would you prove a release-acquire chain?",
        "short": "Compose program order on both sides with a synchronizes-with edge.",
        "senior": "I label the exact release and acquire first and then trace the writes and reads they cover. Expanding the proof to a field changed after release would be invalid, so I keep mutation and handoff boundaries explicit.",
        "followups": [
          {
            "q": "Is publication transitive through another correct handoff?",
            "a": "Yes, if both documented edges connect."
          },
          {
            "q": "Could the read occur before acquisition?",
            "a": "Then the proof has no edge to that earlier read."
          }
        ],
        "red": "Credit a release for writes that have not happened yet."
      },
      {
        "level": "senior",
        "q": "How do final fields help?",
        "short": "Proper construction provides special initialization guarantees for final fields.",
        "senior": "I use immutable final state and avoid letting this escape during construction. A final reference cannot be reassigned, but mutable objects reached through it still need safe access after initialization.",
        "followups": [
          {
            "q": "Does final make ArrayList operations thread-safe?",
            "a": "No. It fixes the field reference."
          },
          {
            "q": "Which design sidesteps later shared writes?",
            "a": "Build a complete immutable copy per update."
          }
        ],
        "red": "Make a mutable collection field final and remove its lock."
      },
      {
        "level": "scenario",
        "q": "Configuration is ready but the reader sees missing fields. Where do you look?",
        "short": "Check the handoff edge from initialization to use.",
        "senior": "I locate the write of the payload and the exact read that observes readiness. I publish readiness after initialization through a volatile or latch, since preexisting observations of a plain flag do not prove payload visibility.",
        "followups": [
          {
            "q": "What if readiness is set before initialization?",
            "a": "Its release cannot publish the later writes."
          },
          {
            "q": "What about resetting readiness repeatedly?",
            "a": "Use an immutable versioned snapshot or a defined multi-round protocol."
          }
        ],
        "red": "Add diagnostic printing and assume any disappearance proves it fixed."
      },
      {
        "level": "scenario",
        "q": "Main joins T1 and T2, yet both claims succeed. Why?",
        "short": "Join makes outcomes observable and leaves worker ordering unchanged.",
        "senior": "I use join as the evidence boundary, then inspect the two worker traces separately. Both can read free before updating, so the invariant needs a shared atomic decision across those actions.",
        "followups": [
          {
            "q": "What must a regression test assert?",
            "a": "One successful response and the corresponding owner."
          },
          {
            "q": "Can joining T1 before starting T2 eliminate concurrency?",
            "a": "Yes, but it tests a sequential schedule instead."
          }
        ],
        "red": "Add another join after both threads are done."
      },
      {
        "level": "scenario",
        "q": "A later refresh mutates a shared snapshot. Is the original handoff enough?",
        "short": "Initialization is visible, but later writes require another ordering protocol.",
        "senior": "I replace the reference with a fully constructed new snapshot or guard the mutable refresh and reads. Otherwise a reader can assemble values from different refreshes even though the first publication was correct.",
        "followups": [
          {
            "q": "What should one read capture before inspecting fields?",
            "a": "One immutable snapshot reference."
          },
          {
            "q": "What if two refreshers compete?",
            "a": "Pick and enforce a version or update ordering rule."
          }
        ],
        "red": "Let mutation inherit the original publication indefinitely."
      }
    ],
    "why": "The memory model is how a Java developer proves that state written by one worker is available to another. This comes before tuning the lock or replacing it.",
    "visual": "Mark each synchronizes-with edge in a thread timeline. Follow program order to carry a plain field write across the edge and into a later read.",
    "steps": [
      "Publisher writes ordinary payload",
      "Publisher releases monitor or signals handoff",
      "Reader acquires the same monitor or awaits the handoff",
      "Reader reads the published payload"
    ],
    "mistakes": [
      "Calling visibility a guarantee that every read gets the latest wall-clock write",
      "Treating a reference assignment as safe publication of later mutable writes",
      "Building a proof from coincidental scheduling"
    ],
    "failures": [
      "A worker reads readiness but cannot rely on the associated payload",
      "A detached monitor leaves two groups using different synchronization boundaries"
    ],
    "tradeoffs": [
      {
        "choice": "Monitor publication",
        "use": "Readers and writers already guard the same mutable state",
        "avoid": "Consumers need one-shot handoff and do not share mutable state thereafter",
        "alternative": "Publish an immutable snapshot through a latch, queue or volatile reference as appropriate"
      }
    ],
    "revision": [
      "Happens-before is transitive",
      "Unlock and subsequent lock must use the same monitor",
      "Volatile write and read must use the same field",
      "Start and termination detection provide edges",
      "Safe publication and later mutation require separate reasoning"
    ],
    "prompt": "Draw a graph for write payload, publish, observe readiness and consume payload. Remove the publication edge and explain which guarantee vanishes."
  },
  "con-volatile": {
    "sections": [
      {
        "id": "con-volatile-publication",
        "title": "Visibility through a volatile field",
        "paragraphs": [
          "Declaring a field volatile gives its accesses specified visibility and ordering semantics. A volatile write synchronizes with a subsequent read of the same field in the synchronization order. The writer’s ordinary writes before publication become visible to the reader after the relevant acquire. A plain stop flag in a long-running worker has no such guarantee, but a volatile stop flag can supply the visibility if the worker rereads it.",
          "For a read-only configuration initialized once, write the endpoint and timeout values and then set volatile ready=true. A reader that observes true may safely read the preceding initialization. If ready is set first and the payload fills later, observing the flag does not establish visibility of those subsequent mutations. Prefer publishing one immutable config reference when several versions can exist at the same time."
        ]
      },
      {
        "id": "con-volatile-interleave",
        "title": "Day 3 and the check-then-act race",
        "paragraphs": [
          "Day 3 discusses how a volatile field can publish the seat owner while leaving the reservation operation open to a race. T1 reads owner=null. T2 reads owner=null before either writes. T1 sets U1 and T2 then sets U2. Both returns can claim success. Neither read needed to see a stale value at the time it ran. The failure comes from two separately legal decisions based on the same prior state.",
          "A volatile counter has a similar gap. At clicks=7 both workers read 7, compute 8 and write 8. The value changes visibly, but one increment is lost. Use AtomicInteger for a scalar counted update, AtomicReference when an immutable state object supports a conditional replacement, or a monitor when the operation validates and modifies several fields and needs one critical section."
        ]
      },
      {
        "id": "con-volatile-contract",
        "title": "State, publication and failure recovery",
        "paragraphs": [
          "Use a volatile field for a simple flag, a mode setting, or immutable snapshot replacement with a defined writer policy. Prefer a blocking handoff to unbounded spinning when the worker actually needs to wait. Interrupt and task ownership address blocked work. Toggling a volatile flag is not a substitute for closing a socket, releasing a lock or interrupting an interruptible wait.",
          "If two writers both derive a new catalogue version from the same snapshot, publishing their computed replacements through one volatile reference still permits lost updates. Use CAS with a retry against the new state, or serialize the calculation under a lock. Where delay or side effects matter, keep the repeated calculation pure and test whether the caller observed the exact committed version it expected."
        ]
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What does volatile guarantee here?",
        "short": "Access ordering and visibility through the same field.",
        "senior": "I use the volatile access as a publication boundary and read associated state after observing it. I do not infer mutual exclusion, so competing writers still need an explicit update protocol.",
        "followups": [
          {
            "q": "Should readers use a cached local copy of a changing flag?",
            "a": "They must reread the volatile field to observe later updates."
          },
          {
            "q": "Can a volatile field hold a reference?",
            "a": "Yes. It can publish an initialized object reference."
          }
        ],
        "red": "Treat volatile as a lock."
      },
      {
        "level": "basic",
        "q": "Does volatile make x++ atomic?",
        "short": "No, read, compute and write can overlap.",
        "senior": "I trace both workers loading the same value before either writes the increment. An atomic get-and-increment can serialize that scalar transition without using a larger critical section.",
        "followups": [
          {
            "q": "What does getAndIncrement return?",
            "a": "The previous value. getAndIncrement atomically adds one and returns what the variable held before the increment; incrementAndGet returns the new value."
          },
          {
            "q": "What if two fields move together?",
            "a": "Protect their invariant with a lock or one immutable atomic state."
          }
        ],
        "red": "Assume one operator means one memory action."
      },
      {
        "level": "mid",
        "q": "How can a volatile readiness flag publish a payload?",
        "short": "Fill the payload first, then release the flag.",
        "senior": "I acquire by reading the same flag and only then consume the initialized data. Reversing this order makes ready observable while the payload is still being built, so I would make the publication sequence explicit in tests.",
        "followups": [
          {
            "q": "Does a read of false permit payload access?",
            "a": "The readiness contract says to wait or return."
          },
          {
            "q": "How would you publish repeated versions cleanly?",
            "a": "Replace a single immutable snapshot reference."
          }
        ],
        "red": "Set ready and then write fields."
      },
      {
        "level": "mid",
        "q": "How does declaring an array reference volatile affect its elements?",
        "short": "It orders access to the reference, with no automatic protocol for later element writes.",
        "senior": "I fill the array before publishing the new reference so that initial contents follow the publication edge. For subsequent writes I choose immutable replacement or a concurrent array type because ordinary element assignments do not acquire volatile semantics.",
        "followups": [
          {
            "q": "Can two consumers share an unchanged published array?",
            "a": "Yes if no participant mutates it."
          },
          {
            "q": "When is AtomicIntegerArray useful?",
            "a": "For independently atomic element operations."
          }
        ],
        "red": "Treat every operation reachable from a volatile reference as atomic."
      },
      {
        "level": "senior",
        "q": "Why prefer immutable snapshots for multiple fields?",
        "short": "A reader can use all fields from one version.",
        "senior": "I construct the full state and publish it through one reference, which avoids mixed-version reads across separate fields. If competing writers build from the same prior version, I still need compare-and-set or serialization to avoid dropping changes.",
        "followups": [
          {
            "q": "Can the reader load the volatile reference separately for each field?",
            "a": "That could combine different versions. Capture it once."
          },
          {
            "q": "What if a snapshot contains a mutable map?",
            "a": "Freeze or copy the contents before publication."
          }
        ],
        "red": "Use independent field updates with no version boundary."
      },
      {
        "level": "senior",
        "q": "Where is volatile insufficient even for cancellation?",
        "short": "A waiting worker must have a path to observe the request.",
        "senior": "I use interruption or resource-specific cancellation when the worker can block indefinitely. A flag gives visibility when read, but it cannot wake an unrelated blocking operation or undo work already committed.",
        "followups": [
          {
            "q": "What if a loop is CPU-bound?",
            "a": "Poll interruption or the cancellation flag at a reasonable boundary."
          },
          {
            "q": "Should a timed remote call still have a deadline?",
            "a": "Yes, apply it at the client that owns the I/O."
          }
        ],
        "red": "Expect the field assignment to close a socket."
      },
      {
        "level": "senior",
        "q": "How do you decide between a lock and CAS?",
        "short": "Match the operation boundary and contention.",
        "senior": "I use CAS for one conditionally replaceable state with a pure retry calculation. A lock is often clearer for large invariants or side effects, because repeated CAS retries can waste work and repeat uncontrolled effects.",
        "followups": [
          {
            "q": "What happens after a failed CAS?",
            "a": "Reread current state and recompute, or return conflict."
          },
          {
            "q": "Where should an external side effect happen?",
            "a": "Outside the retry loop under a separate validated workflow."
          }
        ],
        "red": "Wrap a provider call inside a CAS retry function."
      },
      {
        "level": "scenario",
        "q": "Both volatile claimants saw null. Were their reads stale?",
        "short": "They may both have read the current value at their respective times.",
        "senior": "I draw the two reads before the first store. Stronger visibility would allow the same trace, so the repair is a single guarded decision rather than another read.",
        "followups": [
          {
            "q": "What check prevents two successes?",
            "a": "CAS from null or rechecking under the shared guard."
          },
          {
            "q": "What must be stored at the winning return?",
            "a": "The owner's committed state matching the result."
          }
        ],
        "red": "Attribute all contention bugs to stale cache."
      },
      {
        "level": "scenario",
        "q": "Your stop signal is visible but scrolling logs show high CPU. What changes?",
        "short": "Replace a busy wait with a blocking handoff or timed wait.",
        "senior": "I profile the wait path and choose a latch or queue when there is no useful work between checks. That trades a little wake-up overhead for stable CPU use and makes cancellation a clear part of the protocol.",
        "followups": [
          {
            "q": "When would a spin be reasonable?",
            "a": "A measured, very short wait with a strict bound."
          },
          {
            "q": "Can sleep guarantee observation of an ordinary nonvolatile flag?",
            "a": "It does not create the necessary publication edge."
          }
        ],
        "red": "Add an endless volatile spin in a web worker."
      },
      {
        "level": "scenario",
        "q": "Two readers disagree after a settings refresh. What should they read?",
        "short": "A complete snapshot, captured once per operation.",
        "senior": "I update one immutable reference and make each operation stick with the version it captured. Requests can legitimately see different versions, while late snapshot mutation or multiple captures inside one request can create a result the publisher never produced.",
        "followups": [
          {
            "q": "How can diagnostics show versions?",
            "a": "Carry a version identifier on the snapshot."
          },
          {
            "q": "What if consistency requires all requests see the new value at once?",
            "a": "Specify the boundary and coordinate in-flight requests accordingly."
          }
        ],
        "red": "Require asynchronous readers to agree in wall-clock time."
      }
    ],
    "why": "This topic checks whether you can separate publication of a value from atomic transitions on a shared business state.",
    "visual": "Put the read, decision and write on three separate lines in each worker. Volatile gives meaning to the arrows between matching field actions. Only a compound protocol can keep the two claims from overlapping.",
    "steps": [
      "Writer initializes payload",
      "Writer publishes via the volatile ready field",
      "Reader observes ready and reads payload",
      "Independent claimant still needs one atomic transition"
    ],
    "mistakes": [
      "Using volatile increment as an exact counter",
      "Publishing the flag before filling the payload",
      "Making an array reference volatile and relying on it for later element mutations"
    ],
    "failures": [
      "Two callers confirm the same seat after reading the same visible empty owner",
      "A busy polling loop burns CPU while waiting for progress"
    ],
    "tradeoffs": [
      {
        "choice": "Volatile snapshot",
        "use": "Readers need a coherent immutable version and writers publish replacements",
        "avoid": "The update derives from the current value or changes several correlated fields",
        "alternative": "Use a CAS over immutable state or guard a transaction with one lock"
      }
    ],
    "revision": [
      "A volatile write publishes preceding writes",
      "Match the same field on the acquire side",
      "Volatile increment is a compound action",
      "Choose immutable snapshots for read-heavy state",
      "Put ownership behind a conditional atomic update"
    ],
    "prompt": "Compare a readiness flag with a seat claim. Draw each memory action and explain exactly why making owner volatile leaves the booking race."
  },
  "con-synchronized": {
    "sections": [
      {
        "id": "con-synchronized-guard",
        "title": "Guard the complete transition",
        "paragraphs": [
          "A synchronized instance method takes the receiver’s monitor. A static synchronized method takes the defining Class object's monitor. An explicit synchronized block can use a private final lock object. Document which guard protects each mutable field, and use the same guard for every conflicting access. A synchronized block automatically releases its monitor on both normal and exceptional exit.",
          "Day 3 puts one availability check and update under one shared monitor. T1 takes the seat’s monitor, sees owner=null and writes U1. T2 cannot enter until the first thread releases. T2 then reads U1 inside its own critical section and leaves ownership untouched. Moving only owner=U1 inside the monitor would serialize the assignments while still allowing both checks to pass."
        ]
      },
      {
        "id": "con-synchronized-visibility",
        "title": "Follow the monitor from writer to reader",
        "paragraphs": [
          "Unlocking a monitor happens-before a subsequent acquisition of that same monitor. If another worker reads the owner under the same monitor, the reader can rely on publication as well as mutual exclusion. The same lock can safely protect several related fields. Keep a stable ownership protocol for all reads and writes, and return immutable copies rather than exposing mutable structures outside the lock.",
          "Consider a SeatService that synchronizes claims on a repository singleton but synchronizes reads on a request-scoped service instance. The second monitor does not see the first monitor’s release through the specified edge. The apparent safety of synchronized in both methods is misleading. Put both under the repository guard, or change the data model to publish an immutable state for readers."
        ]
      },
      {
        "id": "con-synchronized-costs",
        "title": "Manage contention and nested locking",
        "paragraphs": [
          "Intrinsic monitors are reentrant. A thread holding a monitor can enter another method guarded by the same monitor without waiting for itself. Other callers still wait, and a thread acquiring an intrinsic monitor cannot use timed or interruptible entry. When those features matter, an explicit lock can support a more appropriate waiting policy.",
          "If T1 holds a map-wide monitor while calling a slow provider, even requests for different seats wait. Move unrelated blocking work outside the guard, recheck any state relied upon when returning, and use per-seat guards only when the invariant is per seat. Separate JVMs have separate monitors. A shared database invariant still needs its own database transaction or conditional write.",
          "Test the complete transition by using two start-gated tasks and giving their return outcomes to a single observer after join. If one thread sees a conflict, assert that it leaves the previous owner untouched. This catches accidental mutation on a failure path even when the success count is correct."
        ]
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "Which lock does an instance synchronized method acquire?",
        "short": "The receiver’s intrinsic monitor.",
        "senior": "I compare object identities at each call site. Two different Seat instances have different monitors even when their fields compare equal, so I use one stable guard for the logical state.",
        "followups": [
          {
            "q": "Which lock protects a static synchronized method?",
            "a": "The declaring class’s Class object."
          },
          {
            "q": "Can a static and instance method race on one variable?",
            "a": "Yes if they use different monitors."
          }
        ],
        "red": "Assume the keyword creates a global lock."
      },
      {
        "level": "basic",
        "q": "What does reentrancy allow?",
        "short": "The current owner can acquire the same monitor again.",
        "senior": "I allow a guarded method to call another guarded method on the same lock. Other threads still wait until the owner exits every nested acquisition, and reentrancy does nothing for a cycle between different locks.",
        "followups": [
          {
            "q": "Does reentrancy skip visibility checks for other threads?",
            "a": "Other threads still acquire after release."
          },
          {
            "q": "Can two workers both reenter?",
            "a": "Reentry belongs to the existing owner only."
          }
        ],
        "red": "Use reentrancy as protection against lock-order deadlock."
      },
      {
        "level": "mid",
        "q": "Why guard reads as well as writes?",
        "short": "Readers need the same ordering and consistency policy.",
        "senior": "I put reads on the same monitor or publish a separate immutable snapshot through a documented edge. An unguarded read of two mutable fields can observe a mixture and misses the monitor acquisition guarantee.",
        "followups": [
          {
            "q": "Can a read return the protected List?",
            "a": "Return a defensive snapshot or immutable value."
          },
          {
            "q": "Does final on the List field fix concurrent mutations?",
            "a": "No. The reference is final, not its contents."
          }
        ],
        "red": "Synchronize write methods and assume plain read methods are safe."
      },
      {
        "level": "mid",
        "q": "Where is the booking critical section?",
        "short": "From the availability check through the owner update.",
        "senior": "I name the atomic decision before choosing the lock, then protect every predicate and mutation it depends on. A brief guard around only the final write still lets both callers report success.",
        "followups": [
          {
            "q": "What does a losing claim return?",
            "a": "Conflict with unchanged state."
          },
          {
            "q": "Can prevalidation run outside?",
            "a": "It can if it does not rely on mutable guarded state."
          }
        ],
        "red": "Lock the setter and leave the decision out."
      },
      {
        "level": "senior",
        "q": "How do you pick lock granularity?",
        "short": "Match the guard to the invariant and measured contention.",
        "senior": "I start with one clear guard and inspect hold time and contention. A per-seat guard can improve independent calls but creates a new coordination problem for multi-seat holds, so I order locks before splitting.",
        "followups": [
          {
            "q": "What shows hot lock contention?",
            "a": "Thread dumps, JFR contention or lock wait metrics."
          },
          {
            "q": "What if a job touches several guards?",
            "a": "Acquire them in a shared stable order."
          }
        ],
        "red": "Split the lock before listing the invariants."
      },
      {
        "level": "senior",
        "q": "What happens if the guarded body throws?",
        "short": "Java releases the intrinsic monitor while unwinding.",
        "senior": "I rely on automatic release for the lock but design the operation to leave a valid state on failures. Automatic release cannot reverse an owner write performed before a later validation throws.",
        "followups": [
          {
            "q": "Can an exception expose a partially updated record?",
            "a": "Yes if the code changed fields before establishing the invariant."
          },
          {
            "q": "What can reduce partial writes?",
            "a": "Validate first and commit one immutable replacement."
          }
        ],
        "red": "Expect synchronized to roll back mutations."
      },
      {
        "level": "senior",
        "q": "When would you switch to ReentrantLock?",
        "short": "When explicit acquisition features justify it.",
        "senior": "I use it when a thread needs a deadline, interruptible acquisition or isolated condition queues. The cost is an explicit ownership protocol with unlock in finally, and an unlocked timeout path should leave the guarded state unchanged.",
        "followups": [
          {
            "q": "Should unlock run after failed tryLock?",
            "a": "No. Release only an acquisition you own."
          },
          {
            "q": "Is a fair lock automatically better?",
            "a": "Measure the trade-off in latency and throughput."
          }
        ],
        "red": "Switch all monitors because explicit locks are always faster."
      },
      {
        "level": "scenario",
        "q": "One worker calls the provider under a seat monitor. Where is the risk?",
        "short": "Every claimant waits for slow work unrelated to mutual exclusion.",
        "senior": "I move provider I/O outside the critical section and confirm the version or hold identity after returning. Reducing the hold time helps tails, but skipping revalidation would let a late response overwrite newer ownership.",
        "followups": [
          {
            "q": "How do you identify the blocking span?",
            "a": "Inspect the owner’s stack and correlate its provider deadline."
          },
          {
            "q": "What if the claim expires during I/O?",
            "a": "Reject the stale completion and reconcile the provider effect."
          }
        ],
        "red": "Release the monitor and keep using the old state blindly."
      },
      {
        "level": "scenario",
        "q": "Two JVMs each have a synchronized booking method. Does one exclude the other?",
        "short": "The monitors belong to separate JVMs.",
        "senior": "I guard local fields with the monitor and enforce seat uniqueness at the shared store with a conditional write or transaction. A local test can otherwise pass while separate application instances both accept the same seat.",
        "followups": [
          {
            "q": "Which database signal can determine the loser?",
            "a": "A zero-row conditional update or constraint conflict."
          },
          {
            "q": "What should the multi-instance test compare?",
            "a": "Both responses and the authoritative stored result."
          }
        ],
        "red": "Set the local method static to share a monitor among JVMs."
      },
      {
        "level": "scenario",
        "q": "A load test always passes after adding synchronized prints. Is that evidence?",
        "short": "Printing can perturb the schedule.",
        "senior": "I use a controlled gate before the claim and assert winners and owner after join. Logging neither verifies the critical-section invariant nor supplies a repeatable failing case for the original version.",
        "followups": [
          {
            "q": "Where should a two-party start gate sit?",
            "a": "Before entering the contested monitor."
          },
          {
            "q": "Why keep the broken test fixture?",
            "a": "It establishes that the schedule can expose the old race."
          }
        ],
        "red": "Treat absence of failures under logging as a proof."
      }
    ],
    "why": "An interviewer wants to see that you identify the invariant, the monitor’s identity and the smallest complete critical section.",
    "visual": "Put the availability check and owner update inside one box labelled with the actual monitor identity. Draw the unsuccessful thread's acquire after the successful thread's release.",
    "steps": [
      "T1 locks the shared seat",
      "T1 rechecks owner and writes U1",
      "T1 releases the monitor",
      "T2 acquires, observes U1 and returns conflict"
    ],
    "mistakes": [
      "Locking only the assignment after an unguarded check",
      "Using different lock objects for accesses to the same seat",
      "Holding a monitor during avoidable blocking I/O"
    ],
    "failures": [
      "A lookup returns mutable protected state that callers can modify outside the guard",
      "A coarse monitor serializes unrelated keys and raises tail latency"
    ],
    "tradeoffs": [
      {
        "choice": "One private monitor",
        "use": "A local invariant spans several fields",
        "avoid": "Time-bounded or interruptible lock entry is required",
        "alternative": "Use ReentrantLock with carefully paired acquisition and release"
      }
    ],
    "revision": [
      "Guard the full read-decide-write transition",
      "Static and instance methods can lock different objects",
      "Lock on a stable identity",
      "Reentrancy is per owning thread",
      "Unlock orders subsequent acquisitions of the same monitor"
    ],
    "prompt": "Show a check outside the monitor and then repair it. Describe how you would prove the repair with a forced schedule without parking two contenders inside the same monitor."
  },
  "con-locks": {
    "sections": [
      {
        "id": "con-intrinsic",
        "title": "Intrinsic monitor",
        "paragraphs": [
          "Every Java object can act as an intrinsic monitor. synchronized acquires it on entry and releases it on exit, including exceptions. The owning thread can reenter the same monitor. This keeps a short read-check-write operation easy to audit. Entry has no built-in timeout, and callers using Object.wait must hold the monitor and loop on the condition after waking.",
          "Trace the Day 3 claim. T1 acquires the same seat guard that T2 uses, sees null and records U1. After T1 exits, T2 enters and reads U1 rather than checking a stale pre-lock copy. The guard protects this shared object in one process. A private final lock avoids accidental replacement and limits who can contend for the monitor."
        ]
      },
      {
        "id": "con-reentrant",
        "title": "ReentrantLock",
        "paragraphs": [
          "ReentrantLock is an explicit, reentrant Lock with interruptible and timed acquisition and multiple Condition wait sets. Release in finally after a successful acquisition. With lockInterruptibly, avoid entering the protected scope when acquire throws. Fairness is configurable, and untimed tryLock can barge even on a fair lock, so specify the acquire method as part of any fairness argument.",
          "T1 holds the inventory lock while T2 has five milliseconds left in its request budget. T2’s timed tryLock returns false and it leaves without reading protected fields or unlocking. If it acquires, it rechecks owner and releases in finally. Day 46 names ReentrantLock to mitigate monitor pinning on JDK 21. It does not run a coded ReentrantLock lab. First shorten the critical section when possible."
        ]
      },
      {
        "id": "con-rw",
        "title": "ReadWriteLock",
        "paragraphs": [
          "Not in the 56-day plan as a dedicated lesson. Several readers may coexist when no writer owns the write lock. The write lock excludes other writers and readers. For a read-heavy structure, compare reduced contention with extra locking overhead. Keep snapshots short and avoid attempting to upgrade from a held read lock to a write lock on ReentrantReadWriteLock.",
          "T1 and T2 read inventory under the read lock. T3 waits for write access, then changes both the owner and availability summary after both readers exit. If T1 decides it needs to write, it releases its read lock, takes the write lock and rechecks the state because T3 might have won the gap. For a supported downgrade, acquire the read lock while holding the write lock and then release the write lock."
        ]
      },
      {
        "id": "con-stamped",
        "title": "StampedLock",
        "paragraphs": [
          "Not in the 56-day plan as a dedicated lesson. An optimistic read obtains a stamp, copies only safely readable fields and validates before using the copy. A writer may already hold the lock, in which case the optimistic stamp can be zero. On validation failure, acquire a read lock and reread. StampedLock is not reentrant, and a stamp represents its specific acquire mode.",
          "T1 copies capacity=1. T2 acquires the write lock, updates owner and capacity, and releases. T1 copies owner=U1 but validate fails, so it discards the mixed pair and rereads under a read lock. Do not traverse a concurrently mutated unsafe data structure or act on a copied reference before validation. If optimistic retries often fail, the simpler consistent read may have a lower cost."
        ]
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "How does an intrinsic monitor release on exceptions?",
        "short": "synchronized exits by releasing its monitor automatically.",
        "senior": "I rely on that scope for a small guarded mutation and design explicit validation before committing fields. Lock release still leaves partially changed state if the body threw after a write.",
        "followups": [
          {
            "q": "Which object is the implicit guard of an instance method?",
            "a": "The receiver, which is this. A synchronized instance method locks the object it was called on; a static synchronized method locks the Class object."
          },
          {
            "q": "Can a different reader monitor see the release edge?",
            "a": "Synchronize on the same monitor."
          }
        ],
        "red": "Rely on automatic release for transactional rollback."
      },
      {
        "level": "basic",
        "q": "What makes ReentrantLock reentrant?",
        "short": "Its current owning thread can acquire it again.",
        "senior": "I count successful acquisitions and pair every one with an unlock. Recursive entry can be useful, but another thread waits until the outermost owner releases, and hold times still affect latency.",
        "followups": [
          {
            "q": "Who may unlock?",
            "a": "Only the owning thread. If another thread calls unlock on a ReentrantLock, it throws IllegalMonitorStateException."
          },
          {
            "q": "What happens after only one release of two acquisitions?",
            "a": "The outer ownership still holds."
          }
        ],
        "red": "Let another executor thread release the lock for you."
      },
      {
        "level": "mid",
        "q": "Why use lockInterruptibly?",
        "short": "It provides a cancellation path while waiting for acquisition.",
        "senior": "I choose it when request interruption must stop lock waiting rather than merely waiting until entry. A cancelled caller must skip any guarded work and only release if it actually acquired the lock.",
        "followups": [
          {
            "q": "Where does the try/finally start?",
            "a": "After successful acquisition. You call lock or lockInterruptibly first, then start try, and unlock in finally, so you never unlock a lock you did not get."
          },
          {
            "q": "Can a timed tryLock report interruption?",
            "a": "Yes. tryLock(timeout, unit) throws InterruptedException if the waiting thread is interrupted, so the caller can stop waiting and clean up."
          }
        ],
        "red": "Always unlock in an outer finally even if acquire fails."
      },
      {
        "level": "mid",
        "q": "Can two readers enter a read-write guard?",
        "short": "Yes if its policy permits and no writer owns it.",
        "senior": "I take a read lock around the whole snapshot so its fields agree, and serialize mutation under the write lock. The extra bookkeeping may cost more than a simple lock for tiny critical sections or write-heavy traffic.",
        "followups": [
          {
            "q": "Does a read lock allow mutation?",
            "a": "The protocol reserves mutation for the write lock."
          },
          {
            "q": "What does release-then-reacquire require?",
            "a": "Revalidation on the newly acquired lock."
          }
        ],
        "red": "Assume a read lock can always be upgraded."
      },
      {
        "level": "senior",
        "q": "When is a StampedLock optimistic read justified?",
        "short": "Read-heavy state with short, safe copies and cheap validation.",
        "senior": "I copy the required scalar values and validate the stamp before using them. If a write could have interleaved, I discard the copy and repeat under a real read lock, which keeps failed optimism from corrupting the result.",
        "followups": [
          {
            "q": "What role has a zero stamp?",
            "a": "It signals an optimistic attempt could not start as expected."
          },
          {
            "q": "Can a method reacquire the same StampedLock normally?",
            "a": "It is not reentrant. Avoid nested acquisition without a protocol."
          }
        ],
        "red": "Call arbitrary callbacks using an unvalidated snapshot."
      },
      {
        "level": "senior",
        "q": "What does fair lock admission trade off?",
        "short": "Reduced barging can come at a throughput cost.",
        "senior": "I choose fairness only when measured wait skew matters and check the methods callers use. Untimed tryLock bypasses the fairness queue, and fair admission still cannot control thread scheduling.",
        "followups": [
          {
            "q": "What do you measure?",
            "a": "Per-caller wait distributions and total throughput."
          },
          {
            "q": "Can a long owner still delay everyone?",
            "a": "Yes. Queue policy does not shorten the critical section."
          }
        ],
        "red": "Promise complete FIFO service because the lock is fair."
      },
      {
        "level": "senior",
        "q": "Why does JDK version matter for pinning?",
        "short": "JDK 21 monitor pinning differs from newer runtime behavior.",
        "senior": "I reproduce the issue under the deployed runtime and look for blocking while holding a monitor. Shorter critical sections are the first fix, while ReentrantLock can avoid that JDK 21 monitor-specific cause when the lock must span a wait.",
        "followups": [
          {
            "q": "Does that fix native pinning?",
            "a": "It does not remove unrelated native-frame causes."
          },
          {
            "q": "Which later JEP changes monitor behavior?",
            "a": "JEP 491 in JDK 24."
          }
        ],
        "red": "Treat every synchronized block as a permanent virtual-thread problem across all JDKs."
      },
      {
        "level": "scenario",
        "q": "A read-lock holder decides to update inventory. What now?",
        "short": "Release the read lock, acquire the write lock and recheck.",
        "senior": "I keep the predicate read in the initial snapshot only as a hint, then verify it once I own write access. Waiting to upgrade while retaining a read lock can prevent the writer from ever acquiring.",
        "followups": [
          {
            "q": "What happened if someone already claimed the seat?",
            "a": "Return conflict based on the new state."
          },
          {
            "q": "Can conversion be supported elsewhere?",
            "a": "StampedLock has tryConvertToWriteLock, whose success must be checked."
          }
        ],
        "red": "Wait for write while holding a ReentrantReadWriteLock read lock."
      },
      {
        "level": "scenario",
        "q": "A timed lock request expires. Which state is safe to read?",
        "short": "Use data published through a separate safe protocol, or return timeout.",
        "senior": "I treat the timeout as failed entry and leave the guarded state untouched. If a degraded response is needed, I serve an immutable published snapshot and document its freshness trade-off.",
        "followups": [
          {
            "q": "Is unlock appropriate?",
            "a": "Only after successful acquisition."
          },
          {
            "q": "What does the caller need to know?",
            "a": "Whether the guarded operation ran or never started."
          }
        ],
        "red": "Use protected fields because the timeout was short."
      },
      {
        "level": "scenario",
        "q": "An optimistic read copies two fields while a write occurs. What next?",
        "short": "Validate and reread under a read lock if the stamp fails.",
        "senior": "I discard any values from the failed attempt before computing an externally visible answer. With frequent concurrent writes, I would measure the fallback rate and consider a simpler read path rather than repeatedly paying both costs.",
        "followups": [
          {
            "q": "Can validation justify actions already performed?",
            "a": "External effects cannot be undone by validation."
          },
          {
            "q": "What fields make a sensible first example?",
            "a": "Two scalars with a clear shared invariant."
          }
        ],
        "red": "Log or publish the copied values before checking validate."
      }
    ],
    "why": "A Java engineer should choose a lock from its ownership, acquire behavior and data invariant, then explain which failure modes remain.",
    "visual": "Imagine four versions of one seat map. Shade the shared critical section, show whether readers can overlap, and invalidate an optimistic read when a writer enters.",
    "steps": [
      "Name the fields and stable guard",
      "Choose the acquisition policy",
      "Inspect or update under the chosen ownership rule",
      "Release or validate before publishing the result"
    ],
    "mistakes": [
      "Calling unlock after a failed timed acquisition",
      "Upgrading a read lock to a write lock without a protocol",
      "Using optimistic data before validation"
    ],
    "failures": [
      "Long I/O under a lock queues otherwise independent workers",
      "A leaked stamp or misplaced release prevents progress"
    ],
    "tradeoffs": [
      {
        "choice": "One simple guard",
        "use": "Operations are short and mutations frequent",
        "avoid": "Readers dominate and measured contention remains high",
        "alternative": "Benchmark a read-write guard or immutable snapshots before adopting optimistic reads"
      }
    ],
    "revision": [
      "Own release paths explicitly for Lock implementations",
      "Fairness affects admission under a policy and cannot force CPU scheduling",
      "Write locks exclude readers and writers",
      "StampedLock optimistic reads must validate",
      "Day 46 discusses ReentrantLock for JDK 21 pinning"
    ],
    "prompt": "Compare all four lock choices for a seat map with a read-heavy dashboard. Trace two readers and one writer, including interruption and a failed optimistic read."
  },
  "con-cas": {
    "sections": [
      {
        "id": "con-cas-compare",
        "title": "Decide and replace in one operation",
        "paragraphs": [
          "compareAndSet(expected, update) atomically checks the current value and conditionally installs the replacement. AtomicReference uses reference identity. In a one-time seat claim, both workers can propose CAS from null. T1 wins and installs U1. While U1 remains installed, T2’s comparison against null fails. The successful CAS is the linearization point for the claim because competing operations can be ordered around it.",
          "Day 3’s SafeSeat contains CasSeat and compareAndSet as a comparison to LockedSeat. The topic itself is Not in the 56-day plan as a scheduled CAS lesson. The additional Java example here checks a deterministic invariant rather than promising which worker wins. It joins both workers and asserts one success and the corresponding owner. It runs within one JVM and does not act as a database constraint."
        ]
      },
      {
        "id": "con-cas-retries",
        "title": "Design the retry policy before writing the loop",
        "paragraphs": [
          "A one-time claim can return conflict on CAS failure. A counter or immutable inventory update may reread, derive a replacement from the latest value and retry. Keep that calculation free of side effects. Functions passed to updateAndGet can be reapplied under contention. Put external effects after the successful local transition and handle their reliability with an explicit workflow.",
          "Trace a state with version 7 and freeCount=5. T1 proposes 4 from its snapshot. T2 succeeds first and installs a new version with 4. T1's old expectation fails. If it can still perform its own update, it rereads the new version and proposes 3. A separate AtomicInteger counter and AtomicReference owner field would not automatically commit together. Prefer one immutable state or one lock around the complete invariant."
        ]
      },
      {
        "id": "con-cas-aba",
        "title": "Notice when the same value hides a different history",
        "paragraphs": [
          "ABA means a delayed worker sees A, another worker changes A to B and then back to A, and the delayed comparison accepts it. This is harmless for some contracts, such as claiming a currently free seat after a previous hold finishes. It is unsafe when that worker acts on an earlier ownership epoch or a node that was removed and reused. A stamp or immutable versioned state makes the history observable.",
          "Under heavy contention, retries can waste CPU or leave a particular caller repeating forever. A nonblocking operation does not prove per-thread progress of an algorithm. Compare failed attempts and latency under a hot key against a lock. For a bounded retry policy, count exhausted attempts separately from genuine booking conflicts so the caller can distinguish overload from an occupied seat. The proof covers the local state protected by the atomic. Claims across JVMs require coordination at the shared authority."
        ]
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What does CAS do?",
        "short": "Replace a value only if it matches the expected value.",
        "senior": "I use a single CAS as the commit point for a condition and replacement on one state. Concurrent attempts can fail cleanly, but a separate counter or database row lies outside that commit.",
        "followups": [
          {
            "q": "What is returned by compareAndSet?",
            "a": "A boolean telling whether replacement occurred."
          },
          {
            "q": "What if the update must recompute a value?",
            "a": "Reread after a failure according to the contract."
          }
        ],
        "red": "Split comparison and update into plain get and set."
      },
      {
        "level": "basic",
        "q": "How does AtomicReference compare?",
        "short": "It compares references by identity.",
        "senior": "I retain the actual snapshot I read as the expected reference. An equal newly constructed object can fail comparison, which matters when the snapshot is the version token for the attempt.",
        "followups": [
          {
            "q": "Does an equal String necessarily match by reference?",
            "a": "No. Equal text can have distinct String objects."
          },
          {
            "q": "How can version be checked explicitly?",
            "a": "Use a stamped pair or versioned immutable snapshot."
          }
        ],
        "red": "Pass a new equals-equivalent expected object."
      },
      {
        "level": "mid",
        "q": "When should a CAS failure be retried?",
        "short": "Retry if the operation can be recalculated from current state.",
        "senior": "I retry pure transformations and return conflict for a one-shot reservation that requires the original condition. Blindly retrying the same expected value can spin or accept an unrelated later epoch.",
        "followups": [
          {
            "q": "What change does a rebased update need?",
            "a": "A fresh read and a newly computed replacement."
          },
          {
            "q": "Can a deadline bound the retries?",
            "a": "Yes, if the API defines a timeout or fallback result."
          }
        ],
        "red": "Loop forever with the same expected reference."
      },
      {
        "level": "mid",
        "q": "Why must updateAndGet functions be side-effect-free?",
        "short": "Contention can apply the function more than once.",
        "senior": "I compute a replacement in isolation and execute irreversible work only under an explicit successful outcome. A retry can otherwise bill twice despite exactly one atomic update committing.",
        "followups": [
          {
            "q": "Can logging also repeat?",
            "a": "Yes. Distinguish attempts from confirmed effects."
          },
          {
            "q": "Where does an event reliably belong?",
            "a": "In a durable transaction or workflow appropriate to the effect."
          }
        ],
        "red": "Send email inside the retrying function."
      },
      {
        "level": "senior",
        "q": "What is ABA?",
        "short": "A value changes away and back before an old comparison.",
        "senior": "I decide whether intervening history matters, then add a version when it does. For example a reopened seat can accept a fresh claim, while a stale hold must fail even if the visible owner text is the same.",
        "followups": [
          {
            "q": "What records the epoch?",
            "a": "An immutable version field or AtomicStampedReference stamp."
          },
          {
            "q": "Can version counters eventually wrap?",
            "a": "Yes. Pick a sufficient range or a protocol that handles reuse."
          }
        ],
        "red": "Say CAS always detects every intervening write."
      },
      {
        "level": "senior",
        "q": "Does lock-free imply each caller finishes quickly?",
        "short": "System-wide progress and individual progress differ.",
        "senior": "I separate the atomic primitive from the algorithm’s liveness proof. A successful competing update may demonstrate progress while one unlucky worker retries, so I measure fairness and latency independently.",
        "followups": [
          {
            "q": "Which stronger property describes per-thread bounded progress?",
            "a": "Wait-freedom. Lock-free only promises that some thread makes progress; wait-free promises every thread finishes in a bounded number of its own steps."
          },
          {
            "q": "What signals hot contention?",
            "a": "Retry rate, CPU use and tail latency per key."
          }
        ],
        "red": "Use CAS alone as proof of wait-freedom."
      },
      {
        "level": "senior",
        "q": "When would you choose a lock over CAS?",
        "short": "Multiple mutable resources or costly repeated work can favor a lock.",
        "senior": "I choose a guard when it makes one broad invariant easier to review and a retry would repeat costly work. For a single immutable state a CAS can be clear, provided the expected ownership and failure behavior are explicit.",
        "followups": [
          {
            "q": "Can the lock use different guards for related fields?",
            "a": "Only if the invariant has a matching combined protocol."
          },
          {
            "q": "How do you compare implementations?",
            "a": "Use the same workload, including highly contended cases."
          }
        ],
        "red": "Assume atomics always reduce overhead."
      },
      {
        "level": "scenario",
        "q": "CAS reports false after a free read. What response is correct?",
        "short": "Read current state or return a contract-defined conflict.",
        "senior": "I treat the failed comparison as evidence that my proposed transition did not occur. For a one-shot claim I return a conflict rather than overwriting the current owner, and retries carry a new evaluation of the state.",
        "followups": [
          {
            "q": "Could another claim already have been released?",
            "a": "Yes. Any retry must follow the booking policy for the new epoch."
          },
          {
            "q": "Does failure install the update anyway?",
            "a": "No. Do not perform success-side effects."
          }
        ],
        "red": "Call set after false to finish the claim."
      },
      {
        "level": "scenario",
        "q": "Two fields are each atomic yet their sum is inconsistent. Why?",
        "short": "The updates are individually atomic but not one combined transition.",
        "senior": "I model the pair in an immutable record and replace that reference atomically, or protect the pair with one lock. Otherwise a reader can see the new left value with the old right value.",
        "followups": [
          {
            "q": "How should readers use the pair?",
            "a": "Capture one snapshot and read both values from it."
          },
          {
            "q": "Can two independent CAS calls partially succeed?",
            "a": "Yes. The first may commit while the second fails."
          }
        ],
        "red": "Make each field atomic and assume a multi-field invariant."
      },
      {
        "level": "scenario",
        "q": "Throughput falls after converting one hot counter to CAS. What would you check?",
        "short": "Measure retries and the user-visible cost of contention.",
        "senior": "I profile failed attempts under representative load and compare a simpler guarded update. If only approximate statistics are needed, I can evaluate a striped counter, but a unique booking owner still needs a single authoritative conditional transition.",
        "followups": [
          {
            "q": "What does LongAdder.sum trade away?",
            "a": "It is not an atomic snapshot during concurrent updates."
          },
          {
            "q": "Does striping fit a unique ownership check?",
            "a": "No, unless the contract has a separate authority."
          }
        ],
        "red": "Use more retry threads to fix a single saturated update point."
      }
    ],
    "why": "Atomics fit a small conditional state transition. Interviewers look for what the comparison means, what can be retried, and how to recognize its limits.",
    "visual": "Put one atomic owner next to two expected references. Mark the successful compare-and-set as the point when the claim takes effect, and cross out the loser’s proposed write.",
    "steps": [
      "Both claimants propose replacing null",
      "First successful CAS installs its owner",
      "The other CAS observes a mismatch",
      "The result and stored owner identify one winner"
    ],
    "mistakes": [
      "Using equals as the comparison rule for AtomicReference.compareAndSet",
      "Repeating a side effect in a retry loop",
      "Assuming every CAS algorithm is wait-free"
    ],
    "failures": [
      "A recycled state looks unchanged to a delayed thread because of ABA",
      "A hot state causes repeated retries and increases CPU use"
    ],
    "tradeoffs": [
      {
        "choice": "CAS on immutable state",
        "use": "One reference can represent the full condition and update",
        "avoid": "Retries repeat expensive work or coordination spans several resources",
        "alternative": "Use a clear lock or the appropriate authoritative transaction"
      }
    ],
    "revision": [
      "CAS compares one expected value",
      "Reference CAS compares identity",
      "Failed attempts can reread and retry by contract",
      "Version a recycled state when ABA matters",
      "Keep externally visible work outside a retrying calculation"
    ],
    "prompt": "Trace a one-time claim and an ABA case using immutable versions. State when to return conflict and when to recompute. Explain how you would verify both outcomes."
  }
};
