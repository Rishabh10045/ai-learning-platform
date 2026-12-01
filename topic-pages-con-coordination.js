export const coordinationPages = {
  "con-latch": {
    "sections": [
      {
        "id": "con-latch-contract",
        "title": "One-shot release and visibility",
        "paragraphs": [
          "CountDownLatch starts with a nonnegative count. Calls to countDown reduce it until zero. await waits for zero, a timeout or interruption, depending on the overload. Once open, it stays open and further countdowns have no effect. Signalling threads do not need to wait themselves, and the number of waiters can differ from the initial count.",
          "Actions before countDown happen-before actions following a successful await once zero is reached. In a publication example, a loader assigns an ordinary settings field before signalling. A reader waits successfully, then reads the field through that ordering edge. Signalling first and assigning afterward would allow the reader to run before the payload is ready. A timeout does not supply the successful handoff contract."
        ]
      },
      {
        "id": "con-latch-trace",
        "title": "Stage the Day 2 interleaving",
        "paragraphs": [
          "Day 2 J-CONCURRENCY-01 parks both race workers after the seat read. Count two expected arrivals. T1 reads null and decrements to one, then waits. T2 reads null, decrements to zero and can also pass await. Both now act on null. The latch deliberately produced the double-read schedule. The claim itself needs a separate guard.",
          "For a fixed version, keep a gate before the critical section and check one winner after join. If T1 instead acquires the monitor then waits for T2’s countdown under that monitor, T2 cannot reach it. That is a harness deadlock, obscuring the behavior under test. The separate publication sample uses one latch for handoff and join for the main thread's observation, all in one JVM."
        ]
      },
      {
        "id": "con-latch-completion",
        "title": "Separate attempted work from successful work",
        "paragraphs": [
          "If countDown means “worker finished,” use finally to prevent a thrown exception stranding the caller, and capture exceptions independently. If it means “resource initialized,” countdown is a success event and the coordinator needs an alternate failure path. Await with a diagnostic deadline and include the unfinished workers and remaining count when it expires.",
          "For example one warm-up succeeds and the second fails, while both count down in finally. await returns because both attempts completed. Before opening traffic, inspect their results. Do not reuse the same latch for a second warm-up generation. Create a fresh latch with participants scoped to that round, or choose a coordination tool designed for repeating phases.",
          "Build a failure case with two warm-up attempts and make one throw before publishing. Count both attempt completions so the coordinator wakes, then obtain their Future results and keep traffic closed if either failed. This tests the intended gate contract instead of letting the harness hang on a missing success event."
        ]
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What does await do?",
        "short": "Waits for the count to reach zero or exits through its timeout or interruption contract.",
        "senior": "I treat successful await as a one-way handoff and check the timeout result before reading dependent state. Returning false means the required events may still be outstanding.",
        "followups": [
          {
            "q": "Does await count as an arrival?",
            "a": "No, only countDown decrements."
          },
          {
            "q": "What if the count already reached zero?",
            "a": "A normal await can return immediately."
          }
        ],
        "red": "Decrement simply by waiting."
      },
      {
        "level": "basic",
        "q": "Can you reset a CountDownLatch?",
        "short": "A new round needs a new latch.",
        "senior": "I scope each latch to one batch so an old open gate cannot release the next round. Repeated rendezvous with fixed participants fits a barrier more directly.",
        "followups": [
          {
            "q": "What happens after an extra countDown at zero?",
            "a": "It has no effect."
          },
          {
            "q": "What can handle dynamic registered parties?",
            "a": "Consider Phaser. It lets parties register and deregister while running and can be reused across phases, which a CountDownLatch cannot do."
          }
        ],
        "red": "Reuse an already open latch as a fresh gate."
      },
      {
        "level": "mid",
        "q": "How does the Day 2 fixture stage the race?",
        "short": "Both workers decrement after reading and await both arrivals before writing.",
        "senior": "I place the hook at the exact read/write gap and verify both workers share one seat. This reliably exercises a broken execution without claiming a reliable winner identity.",
        "followups": [
          {
            "q": "Why assert the success count?",
            "a": "The last owner alone hides duplicate confirmations."
          },
          {
            "q": "Where should the gate move in a locked fix?",
            "a": "Before monitor entry. The gate should release the threads before they enter the locked section, so the test still creates a real race on the lock."
          }
        ],
        "red": "Park two workers inside the same exclusive block."
      },
      {
        "level": "mid",
        "q": "What is a useful ready and start pattern?",
        "short": "Workers signal readiness and wait at a separate release gate.",
        "senior": "I use one count for arrivals and a second latch opened by the coordinator. Separating them lets the coordinator validate setup while preserving the same release event for every worker.",
        "followups": [
          {
            "q": "What if a worker fails setup?",
            "a": "Record it and let the coordinator fail the test with a deadline."
          },
          {
            "q": "Should the start gate count every worker?",
            "a": "The coordinator’s one release can open it."
          }
        ],
        "red": "Mix readiness and permission to start in one ambiguous event."
      },
      {
        "level": "senior",
        "q": "Which writes does a latch publish?",
        "short": "Those preceding countdown to readers after successful await.",
        "senior": "I initialize shared data before announcing the event. If a thread mutates that data afterward, I use a separate protocol because the latch covers the initial handoff only.",
        "followups": [
          {
            "q": "Can the published data be a plain field?",
            "a": "Yes when every dependent reader uses the edge correctly."
          },
          {
            "q": "What helps later reads remain coherent?",
            "a": "Use an immutable published snapshot."
          }
        ],
        "red": "Count down, fill data afterward and assume readers will wait."
      },
      {
        "level": "senior",
        "q": "Where should exception handling decrement?",
        "short": "Where it matches the meaning of the counted event.",
        "senior": "I count completion in finally when the gate measures finished attempts and store failures separately. If success is required, the design needs a failure outcome that can reach the coordinator instead of a silent hang.",
        "followups": [
          {
            "q": "How might a Future simplify this?",
            "a": "It carries completion and its exception together."
          },
          {
            "q": "What should the timeout identify?",
            "a": "Which expected participants never reported."
          }
        ],
        "red": "Equate a latch reaching zero with successful work by every participant."
      },
      {
        "level": "senior",
        "q": "Why avoid waiting under a lock?",
        "short": "Another party may need that lock to signal.",
        "senior": "I map the resources required for each countdown before introducing await. Waiting outside the guard allows other participants to arrive, while the actual shared transition can still be checked under the guard.",
        "followups": [
          {
            "q": "Does await release an arbitrary held monitor?",
            "a": "No. await only waits on the latch; it does not release any monitor or lock you hold. That is why waiting while holding a lock can block everyone else."
          },
          {
            "q": "Can both participants safely await outside the monitor?",
            "a": "Yes after recording their arrivals as required by the test."
          }
        ],
        "red": "Assume every blocking method releases all held locks."
      },
      {
        "level": "scenario",
        "q": "The harness hangs with count one. Where do you look?",
        "short": "Find the unreported arrival or missing event.",
        "senior": "I collect worker states and look for an exception, a lock dependency or an incorrect initial count. A bounded await gives diagnostic evidence without letting an incorrect test freeze the suite.",
        "followups": [
          {
            "q": "What change is unsafe as a quick fix?",
            "a": "Decrementing extra times without completing the event."
          },
          {
            "q": "Which design surfaces worker failure promptly?",
            "a": "Observe task futures or use a separate failure signal."
          }
        ],
        "red": "Replace the diagnostic timeout with an infinite wait."
      },
      {
        "level": "scenario",
        "q": "Can a count of two represent two reads by one worker?",
        "short": "Only if that is the protocol’s intended event count.",
        "senior": "I distinguish two events from two distinct participants. When the proof requires one read per worker, duplicate countdowns can falsely open the gate, so I track the logical arrivals.",
        "followups": [
          {
            "q": "What might detect duplicates?",
            "a": "One controlled report per worker ID."
          },
          {
            "q": "Can the latch provide the identity itself?",
            "a": "It stores a count, not participant identities."
          }
        ],
        "red": "Assume every decrement comes from a different thread."
      },
      {
        "level": "scenario",
        "q": "Reader reports an empty snapshot despite await returning. What do you check?",
        "short": "Verify which field write preceded which countdown and how await ended.",
        "senior": "I trace the exact latch instance and its obligation, and verify the reader took the successful path. Publishing late or mutating after the gate opens leaves the original ordering too weak.",
        "followups": [
          {
            "q": "What if it was a timed await returning false?",
            "a": "The promised handoff did not complete."
          },
          {
            "q": "What if multiple producers share one mutable list?",
            "a": "Protect the list’s concurrent mutations independently."
          }
        ],
        "red": "Replace ordinary fields indiscriminately without locating the edge."
      }
    ],
    "why": "A latch gives a test a decisive ordering point and gives production code a one-time rendezvous. You need to say which action each count represents.",
    "visual": "Think of a one-way counter beside an open-or-closed gate. Draw each decrement after its promised event and mark all observers after the gate opens.",
    "steps": [
      "Start two seat workers",
      "Each reads owner then decrements the count",
      "Workers await zero before writing",
      "Join and check both responses and owner"
    ],
    "mistakes": [
      "Decrementing before publishing required state",
      "Expecting a latch to reset",
      "Keeping a needed lock while waiting for another participant"
    ],
    "failures": [
      "One worker throws before counting down and strands the coordinator",
      "Cleanup counts down even though the operation failed, and the caller mistakes completion for success"
    ],
    "tradeoffs": [
      {
        "choice": "CountDownLatch",
        "use": "A known number of one-time events gates dependent work",
        "avoid": "The same group needs repeated phases or dynamic registration",
        "alternative": "Use CyclicBarrier or Phaser"
      }
    ],
    "revision": [
      "Countdowns are one-way",
      "Waiting does not decrement the count",
      "Publish before countDown",
      "Carry failures separately",
      "Use timeouts and count in proper scope"
    ],
    "prompt": "Build a two-worker test that signals after both reads and before either write, then show why a latch is a test tool here rather than the booking fix."
  },
  "con-barrier": {
    "sections": [
      {
        "id": "con-barrier-phases",
        "title": "Arrive together and iterate",
        "paragraphs": [
          "CyclicBarrier collects a fixed number of parties at await. Every participant waits until enough parties arrive. The last arrival may run one barrier action before the group advances. After a successful trip the barrier can accept the same number of arrivals in another generation. The returned arrival index can identify the last arrival, but explicit ownership remains clearer for scheduling follow-on work.",
          "Trace three workers collecting disjoint partial counts. Two reach await and block. The third records its count, arrives and runs a short barrier action that reads the completed phase. Documented happens-before guarantees connect work before await to the action and then to post-barrier work in peers. Workers can continue concurrently in the next phase. The barrier is not mutual exclusion for arbitrary writes within a phase."
        ]
      },
      {
        "id": "con-barrier-day",
        "title": "Keep the Day 17 and Day 3 cues precise",
        "paragraphs": [
          "Day 17 is “Run two application instances.” The later testing notes use a start gate so many rounds begin together and do not make Day 17 a CyclicBarrier lesson. Day 3’s SafeSeat example also uses a CyclicBarrier as a start gate while comparing claims. In those uses the gate aligns the experiment, and a lock or atomic operation still controls the booking rule.",
          "A test might set await at a point immediately before two workers attempt a claim so both become eligible close together. If a different test requires both reads before writes, place that phase boundary at the actual read/write gap in the unguarded fixture. The test still needs to assert results and final owner. Scheduling after the gate is deliberately unspecified."
        ]
      },
      {
        "id": "con-barrier-recovery",
        "title": "Handle missing parties as generation failure",
        "paragraphs": [
          "A timeout, interruption or failed barrier action can break a generation. The caller sees its particular error and peers may receive BrokenBarrierException. Declare a policy for whether incomplete work is discarded or retried. Coordinate cancellation and ensure the old workers exited before using a fresh generation. Reset is not an automatic repair for tasks still arriving from a broken one.",
          "Submitting three waiting tasks to a pool of two illustrates starvation deadlock. Two workers occupy the slots at await and the third never runs. A timeout helps detect the problem but never increases capacity. Use sufficient actual participants, an appropriate executor or an alternative design where work completes independently and an owner gathers the results.",
          "To make a broken generation visible, give two of three parties a bounded await and let the third choose cancellation before arrival. Record one initiating timeout and the peer failure without relying on which of the two times out first. A fresh barrier then handles a clean retry with all three present."
        ]
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What is a cyclic barrier?",
        "short": "A repeated rendezvous for a fixed number of parties.",
        "senior": "I use it when each worker must reach the end of a phase before any proceeds. A fixed participant count makes progress easy to reason about until a worker disappears, so the plan needs failure handling.",
        "followups": [
          {
            "q": "Can non-waiting workers signal it like a latch?",
            "a": "Each party arrives through await."
          },
          {
            "q": "Does it serialize work after release?",
            "a": "No, released workers can run concurrently."
          }
        ],
        "red": "Treat it as a shared mutex."
      },
      {
        "level": "basic",
        "q": "What is a barrier action?",
        "short": "Work the last arriving thread runs before releasing the group.",
        "senior": "I keep the action short and use it to combine completed per-party results. Slow action code delays every participant, and an exception can break the generation.",
        "followups": [
          {
            "q": "When can peers see its results?",
            "a": "After successful return from await under the documented edge."
          },
          {
            "q": "Is the last party always the same thread?",
            "a": "No. Arrival order can vary."
          }
        ],
        "red": "Run a slow downstream RPC as the barrier action."
      },
      {
        "level": "mid",
        "q": "How does it differ from a latch?",
        "short": "Its participants rendezvous and can repeat successful phases.",
        "senior": "I use a latch for one-time notification where signallers may continue independently. Barrier participants all await their peers, which makes executor capacity part of correctness.",
        "followups": [
          {
            "q": "Can another generation open after a successful trip?",
            "a": "Yes, when the configured number arrives again."
          },
          {
            "q": "Which tool fits variable membership?",
            "a": "Phaser. It supports a changing number of registered parties, while CyclicBarrier is fixed to the count given in its constructor."
          }
        ],
        "red": "Expect one latch to reset after all observers proceed."
      },
      {
        "level": "mid",
        "q": "What happens if one party times out?",
        "short": "The current generation can break and release peers with errors.",
        "senior": "I treat the entire phase as failed and coordinate cancellation or a safe restart. Retrying just the timed-out caller can mix an old generation with new work.",
        "followups": [
          {
            "q": "What do peers commonly receive?",
            "a": "BrokenBarrierException. When one party times out or is interrupted, the barrier is broken and every other waiting party gets this exception."
          },
          {
            "q": "What can the timed caller receive?",
            "a": "TimeoutException from the timed await."
          }
        ],
        "red": "Let unaffected workers continue as if results were complete."
      },
      {
        "level": "senior",
        "q": "Which happens-before path matters?",
        "short": "Pre-await actions connect through the barrier action to post-await actions.",
        "senior": "I publish each worker’s phase data before arrival and read aggregated results after release. Membership and action order alone do not protect overlapping writes by workers during that same phase.",
        "followups": [
          {
            "q": "Can two workers update the same plain counter before arrival safely?",
            "a": "Use a thread-safe update or separate partials."
          },
          {
            "q": "Where should partial aggregation run?",
            "a": "In a bounded barrier action or after the documented handoff."
          }
        ],
        "red": "Assume arriving eventually makes earlier races safe."
      },
      {
        "level": "senior",
        "q": "How do you choose a safe executor for three parties?",
        "short": "All three must have a path to run while peers wait.",
        "senior": "I check that the group can reach await without occupying all slots needed by missing workers. A pool of two for three waiting participants has an unsatisfied execution dependency.",
        "followups": [
          {
            "q": "Can a larger queue solve it?",
            "a": "Queuing the last participant does not run it."
          },
          {
            "q": "What simpler option avoids peer waiting?",
            "a": "Have workers return results and let the coordinator gather them."
          }
        ],
        "red": "Increase queue size while leaving all workers blocked."
      },
      {
        "level": "senior",
        "q": "How does a start barrier improve a booking test?",
        "short": "It makes contenders eligible together at a defined boundary.",
        "senior": "I use it to expose realistic competition and assert the invariant separately. Post-barrier scheduling still has multiple legal orders, so I do not hard-code a winning thread without additional staging.",
        "followups": [
          {
            "q": "What else must the assertion check?",
            "a": "Success count and stored state."
          },
          {
            "q": "Where might a barrier be dangerous?",
            "a": "Inside one monitor both parties must enter."
          }
        ],
        "red": "Assume start alignment proves a race can never occur."
      },
      {
        "level": "scenario",
        "q": "A task dies before calling await. What should the others do?",
        "short": "Fail within a deadline and surface the missing party.",
        "senior": "I retain worker futures and cancel remaining work when one fails. Timed waits keep a lost participant from freezing the batch, and a new barrier should only serve the intended next workers.",
        "followups": [
          {
            "q": "What data helps identify the party?",
            "a": "Phase IDs and per-worker completion or failure."
          },
          {
            "q": "Does the barrier detect every earlier exception itself?",
            "a": "It only detects what reaches its own protocol."
          }
        ],
        "red": "Silently replace an absent worker without owning the generation."
      },
      {
        "level": "scenario",
        "q": "A test runs Day 17 start-gated requests. What can you claim?",
        "short": "It exercised synchronized start, not a complete barrier lesson.",
        "senior": "I describe the gate as harness coordination and check the claim rule at the shared authority. The test does not prove repeatable barrier generations or the semantics of a broken phase.",
        "followups": [
          {
            "q": "What is Day 17 actually about?",
            "a": "Running two application instances."
          },
          {
            "q": "What extra test would teach the barrier itself?",
            "a": "Run repeated rounds and deliberately fail a party."
          }
        ],
        "red": "Label Day 17 a dedicated CyclicBarrier class."
      },
      {
        "level": "scenario",
        "q": "Two rounds share a mutable results array and output mixes phases. What changes?",
        "short": "Separate phase snapshots or add a consumption boundary.",
        "senior": "I capture an immutable result before releasing a generation or arrange another handoff before overwriting its data. A later phase can modify shared cells before a slower peer finishes reading the previous one.",
        "followups": [
          {
            "q": "Does await preserve the old array automatically?",
            "a": "No. The shared object remains mutable."
          },
          {
            "q": "What version is useful?",
            "a": "A monotonically increasing phase ID carried with each snapshot."
          }
        ],
        "red": "Rely on all post-await tasks reading at the same instant."
      }
    ],
    "why": "CyclicBarrier is useful when a fixed group repeatedly completes phases together. Backend interviews test what breaks when an expected party disappears or waits on the wrong execution path.",
    "visual": "Draw a gate at the end of each phase. The last worker opens that generation. A broken generation sends every participant down an explicit recovery path.",
    "steps": [
      "Each worker completes its current phase",
      "Workers arrive using await",
      "Last arrival runs the optional barrier action",
      "All released workers proceed to the next generation"
    ],
    "mistakes": [
      "Configuring more parties than available workers",
      "Assuming the barrier makes their later writes serial",
      "Resetting after failure while old participants are still running"
    ],
    "failures": [
      "One interruption or timeout breaks the generation for its peers",
      "Another lock stops the last party reaching the gate"
    ],
    "tradeoffs": [
      {
        "choice": "CyclicBarrier",
        "use": "A fixed group has repeated shared phase boundaries",
        "avoid": "Membership changes dynamically or a producer only needs a one-time signal",
        "alternative": "Use Phaser for changing participation or CountDownLatch for a one-time handoff"
      }
    ],
    "revision": [
      "A barrier is a fixed-party rendezvous",
      "The last arrival can run a barrier action",
      "A broken round affects all peers",
      "Bound waits and pool size",
      "A start gate aligns a test and does not implement the booking invariant"
    ],
    "prompt": "Trace two rounds of a three-party barrier, then stop the second party in round two. Explain the other callers’ errors and how to restart safely."
  },
  "con-semaphore": {
    "sections": [
      {
        "id": "con-semaphore-contract",
        "title": "Account for capacity explicitly",
        "paragraphs": [
          "Semaphore tracks permits. acquire waits interruptibly for available capacity. tryAcquire can fail immediately or wait within a timeout. Once acquisition succeeds, the program owes one matching release, typically in finally. A semaphore does not track a single owning thread and cannot prevent an erroneous extra release. Treat the acquire result as evidence that one resource slot was actually reserved.",
          "In a two-permit gate T1 and T2 each acquire and start I/O. T3’s timed attempt expires. T3 must skip the resource and must not release a permit. When T1’s operation genuinely ends, T1 returns its permit and a later caller can enter. Checking availablePermits then calling the dependency would race with another admission because the read reserves nothing."
        ]
      },
      {
        "id": "con-semaphore-day",
        "title": "Understand the purpose of the Day 46 semaphore",
        "paragraphs": [
          "Day 46 uses a semaphore to cap concurrent use of a scarce resource with virtual threads. It is not a permit-handoff lab. The runnable example here forces two tasks inside a simulated operation before releasing them, then checks peak concurrency and restored capacity after four tasks finish. It demonstrates in-process accounting rather than testing an actual JDBC driver or pool.",
          "A semaphore around a real JDBC operation can bound waiters or isolate traffic by workload class, but it cannot enlarge the pool. Hold the permit while work still consumes the underlying resource, including cleanup. A driver can continue after the response times out. Releasing the permit when the response ends can oversubscribe the real resource. Apply acquisition and call deadlines separately."
        ]
      },
      {
        "id": "con-semaphore-fairness",
        "title": "Compare permits with nearby tools",
        "paragraphs": [
          "A one-permit semaphore can enforce mutual exclusion if the program keeps accounting correct. A lock exposes ownership and reentrancy when those matter. An n-permit semaphore represents concurrency, not arrivals per second. Two fast callers might cycle through a one-permit resource indefinitely at a high request rate. A rate limiter covers the separate time-based policy.",
          "Fair mode can reduce barging for fairness-respecting acquire methods, while untimed tryAcquire can still barge. Acquiring multiple permits may wait behind a larger pending request or let small arrivals bypass it, depending on policy. Measure wait age and usage by work class. If no amount of wait can satisfy the deadline, use timed rejection instead of accumulating a hidden queue.",
          "When comparing a fair gate and a nonfair gate, use the same downstream workload and identify where a request first joins the wait policy. Measure p95 acquire time and timeout counts separately from the call duration. This distinguishes unfair admission from a long holder that would delay either policy."
        ]
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What does a semaphore represent?",
        "short": "A count of available permits for admitted work.",
        "senior": "I use permits to represent occupancy of a concrete resource. The count constrains entry while held, but it cannot create connections or cap a request rate by itself.",
        "followups": [
          {
            "q": "What can one permit model?",
            "a": "One at-a-time access with correct accounting."
          },
          {
            "q": "Who enforces the configured upper bound on releases?",
            "a": "The application must release only what it acquired."
          }
        ],
        "red": "Assume a semaphore manages the underlying resource pool."
      },
      {
        "level": "basic",
        "q": "When do you release?",
        "short": "After successful acquire and completion of the guarded use.",
        "senior": "I pair a successful acquire with cleanup in finally. Releasing after a failed acquire or before I/O actually stops produces false capacity and can let too many calls through.",
        "followups": [
          {
            "q": "What if acquire is interrupted?",
            "a": "Do not enter resource use or release a permit."
          },
          {
            "q": "What if the guarded operation throws?",
            "a": "Release once through finally after cleanup."
          }
        ],
        "red": "Release once for every attempted acquire."
      },
      {
        "level": "mid",
        "q": "Why use timed tryAcquire?",
        "short": "It gives excess demand a bounded wait.",
        "senior": "I derive the wait budget from the time left to do the actual work. If no permit arrives in time I return overload, since an admitted task that can no longer meet its deadline wastes capacity.",
        "followups": [
          {
            "q": "Does timed acquire time-limit I/O too?",
            "a": "Set the downstream deadline independently."
          },
          {
            "q": "What metric helps tune the wait?",
            "a": "Acquire wait time and outcomes under pressure."
          }
        ],
        "red": "Wait indefinitely to keep all incoming requests."
      },
      {
        "level": "mid",
        "q": "Is availablePermits enough to admit?",
        "short": "A snapshot does not reserve a permit.",
        "senior": "I acquire atomically rather than check a counter and then act. Two callers can observe the last permit before either reserves it, so only the acquire outcome authorizes resource use.",
        "followups": [
          {
            "q": "Should the value be used for metrics?",
            "a": "Yes as a transient observation."
          },
          {
            "q": "Where should the permit be released?",
            "a": "At the actual resource boundary."
          }
        ],
        "red": "Use check-then-call based on the count."
      },
      {
        "level": "senior",
        "q": "Is a semaphore the same as a lock?",
        "short": "A semaphore counts permits and generally does not enforce owner-only release.",
        "senior": "I choose a lock for a mutable invariant with explicit owner semantics. A semaphore fits capacity greater than one, and a mistaken release by another participant can corrupt the application’s capacity accounting.",
        "followups": [
          {
            "q": "Can a different thread legitimately release a permit?",
            "a": "Yes under an explicit handoff protocol."
          },
          {
            "q": "Is the standard semaphore reentrant by owner?",
            "a": "It does not track an owner or reentrancy."
          }
        ],
        "red": "Use a permit purely as evidence of lock ownership."
      },
      {
        "level": "senior",
        "q": "What does fair mode change?",
        "short": "It favors queued callers on fairness-respecting acquisition paths.",
        "senior": "I test its acquire methods and workload mix before promising improved wait skew. Untimed tryAcquire may still barge, and fair admission cannot eliminate slow service by permit owners.",
        "followups": [
          {
            "q": "What if callers require several permits at once?",
            "a": "Model the queue and possible head-of-line blocking."
          },
          {
            "q": "Which stats identify the trade-off?",
            "a": "Oldest wait, throughput and timeout distribution."
          }
        ],
        "red": "Promise FIFO across every method and every service phase."
      },
      {
        "level": "senior",
        "q": "What visibility accompanies a handoff?",
        "short": "Actions before release happen-before actions after a successful acquire of that semaphore.",
        "senior": "I use the documented acquire/release edge for publication where its protocol fits. If several permits coexist, they still do not serialize arbitrary mutable state across holders, so I introduce a separate guard for that invariant.",
        "followups": [
          {
            "q": "Can a failed acquire publish protected data for a caller?",
            "a": "Do not rely on it for that handoff."
          },
          {
            "q": "How do you share independent work safely?",
            "a": "Keep each admitted operation’s mutable state confined."
          }
        ],
        "red": "Use multiple permits as exclusive access to one unsafe structure."
      },
      {
        "level": "scenario",
        "q": "A caller timed out but the DB query continues. Is the permit returned?",
        "short": "Hold it until actual resource use ends.",
        "senior": "I separate request-result timing from query ownership and cancel through the driver where supported. Returning the permit earlier admits additional users while the original query still consumes the slot.",
        "followups": [
          {
            "q": "What should be observed after timeout?",
            "a": "Actual in-flight query count and resource release time."
          },
          {
            "q": "Is a timeout proof a transaction was cancelled?",
            "a": "Verify its actual outcome."
          }
        ],
        "red": "Release capacity at HTTP response time regardless of the query."
      },
      {
        "level": "scenario",
        "q": "Tasks begin hanging after exceptions. What do you inspect?",
        "short": "Check successful acquires against releases and live holders.",
        "senior": "I examine failure paths for skipped finally blocks or releases following interrupted acquisition. A fixture that throws inside resource use should restore permits and let a fresh task proceed.",
        "followups": [
          {
            "q": "What pattern structures the code?",
            "a": "Acquire first, then enter try/finally."
          },
          {
            "q": "Could permit values exceed the intended limit?",
            "a": "Yes after release without ownership under the application protocol."
          }
        ],
        "red": "Reset the count without identifying leaked live calls."
      },
      {
        "level": "scenario",
        "q": "Peak concurrency is two but a vendor still sends 429. Why?",
        "short": "The dependency may also enforce an arrival rate.",
        "senior": "I compare the downstream contract with both in-flight work and requests per time window. A permit limits concurrency while a token bucket or provider quota addresses one source of rate failure.",
        "followups": [
          {
            "q": "Can very fast operations exceed requests per second with two permits?",
            "a": "Yes, they release and reuse permits rapidly."
          },
          {
            "q": "Where should retry budgets live?",
            "a": "Near the call owner and within the original deadline."
          }
        ],
        "red": "Treat every quota violation as a missing semaphore."
      }
    ],
    "why": "Admission control often protects a resource with several simultaneous users. Interviewers check the acquire/release accounting and whether the cap covers the actual work.",
    "visual": "Picture two permit tickets at the resource. A task owns one until I/O completes or cleanup confirms it stopped, even after the caller has returned.",
    "steps": [
      "Request a permit within the deadline",
      "Enter the resource after successful acquisition",
      "Complete or cancel the operation",
      "Release exactly one acquired permit in finally"
    ],
    "mistakes": [
      "Releasing after a failed acquisition",
      "Treating availablePermits as a safe pre-check",
      "Assuming a semaphore creates actual database connections"
    ],
    "failures": [
      "A missed release slowly reduces capacity to zero",
      "Premature release allows more real work than the resource can serve"
    ],
    "tradeoffs": [
      {
        "choice": "Semaphore aligned to dependency",
        "use": "A finite resource needs an explicit per-process cap",
        "avoid": "Waiters must fail immediately or already have an equivalent admission queue",
        "alternative": "Use bounded tryAcquire or enforce the existing resource pool policy"
      }
    ],
    "revision": [
      "A permit controls admission",
      "A failed acquire owns nothing",
      "Release belongs to the actual work lifecycle",
      "Semaphores have no owner restriction",
      "Capacity and rate limits differ"
    ],
    "prompt": "Implement a two-permit resource gate with timed acquire. Trace a third caller’s timeout and a worker that fails after a successful acquire."
  },
  "con-threadlocal": {
    "sections": [
      {
        "id": "con-threadlocal-scope",
        "title": "Separate the thread from the request",
        "paragraphs": [
          "A ThreadLocal field provides a value slot associated with the thread accessing it. A static ThreadLocal object can be shared while each thread has its own entry. It can support context along a synchronous call stack without threading an argument through all callers. The same logical request can later run on another thread, where get observes that thread's value or initializes a fresh one.",
          "Trace U1 on worker W setting tenant=A. The request throws before cleanup. W returns to the pool and starts U2. If U2 reads before setting its own context, it sees A. Wrap work in try/finally and remove a top-level task’s value after use. For nested context, save the old value and restore it according to the application’s absent-value policy rather than clearing its caller’s context."
        ]
      },
      {
        "id": "con-threadlocal-retention",
        "title": "Diagnose scope leaks and costs",
        "paragraphs": [
          "Pool workers often live much longer than requests. Retained ThreadLocal entries can hold values while their threads remain alive. In typical JDK implementations weak references to keys do not mean values are immediately cleared when a key is collected. Avoid relying on eventual map housekeeping. Look for heap retention paths from long-lived threads and lifecycle or error paths that skip cleanup.",
          "Day 46 warns that a per-thread cache becomes per virtual thread. It does not teach ThreadLocal leak diagnosis. At high concurrency, attaching a large parser or request graph to each live virtual thread can grow heap sharply even though carrier count stays small. Prefer explicit small immutable task context, reusable thread-safe resources and bounded shared caches where appropriate."
        ]
      },
      {
        "id": "con-threadlocal-hops",
        "title": "Propagate intentionally across execution boundaries",
        "paragraphs": [
          "A CompletableFuture callback can run on a completing pool thread that has no relationship to its submitter’s ThreadLocal. Capture the minimum immutable values at submission and pass them explicitly. A framework may provide a supported context wrapper. Verify that it restores any prior state after completion and keeps secrets from later tasks. InheritableThreadLocal copies values at thread creation and is not a per-task propagation mechanism for existing pools.",
          "A regression test can use an executor with one worker. Request A stores a marker then throws. Run request B on the same worker and assert it sees no marker. Add an explicit async hop to a second executor and check that only the context deliberately passed to that task is observed. Never use a stale or ambient tenant context in place of authorization at the resource boundary."
        ]
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What does a ThreadLocal store?",
        "short": "One value per accessing thread for that key.",
        "senior": "I use it to scope small context to a known synchronous execution path. Req-to-thread assignment can change across async boundaries, so a ThreadLocal cannot represent the request identity by itself.",
        "followups": [
          {
            "q": "Do static keys make values global?",
            "a": "The key can be global and values remain per thread."
          },
          {
            "q": "What can initialValue do?",
            "a": "Supply a value when a thread first accesses the key."
          }
        ],
        "red": "Assume all request stages share the same thread."
      },
      {
        "level": "basic",
        "q": "Why call remove?",
        "short": "Clear the current thread’s value when its work ends.",
        "senior": "I clear at the task boundary even on failure so long-lived workers cannot retain payloads or expose old context. Nested scopes may need to restore the caller’s previous value instead.",
        "followups": [
          {
            "q": "Where does cleanup go?",
            "a": "In finally around the scoped use."
          },
          {
            "q": "Can one thread remove another worker’s value directly?",
            "a": "ThreadLocal.remove acts on the calling thread."
          }
        ],
        "red": "Clean up on success only."
      },
      {
        "level": "mid",
        "q": "How does pooled reuse expose a leak?",
        "short": "Later tasks can read state left by earlier tasks on the same worker.",
        "senior": "I reproduce the issue with one worker and a failure after the first set. Deterministic reuse distinguishes a lifecycle problem from benign behavior witnessed on two separate workers.",
        "followups": [
          {
            "q": "What should the second task see?",
            "a": "No first-task marker unless explicitly passed."
          },
          {
            "q": "Where can a security error arise?",
            "a": "Using stale context to select a tenant or authorization boundary."
          }
        ],
        "red": "Test only with different threads."
      },
      {
        "level": "mid",
        "q": "Does InheritableThreadLocal propagate to executor tasks?",
        "short": "It inherits at thread creation, not per submission to an existing pool.",
        "senior": "I use immutable explicit context for jobs submitted to reusable workers. Inheriting once can capture the wrong request and has no reliable relationship with later tasks.",
        "followups": [
          {
            "q": "What if a child shares a mutable value with its parent?",
            "a": "Guard mutation or pass a copy."
          },
          {
            "q": "Does virtual-thread-per-task justify copying every ambient value?",
            "a": "Copy only authorized, necessary context."
          }
        ],
        "red": "Use thread creation inheritance as a request propagation strategy for pooled work."
      },
      {
        "level": "senior",
        "q": "How do you handle async logging context?",
        "short": "Capture bounded context and install and restore it at the execution boundary.",
        "senior": "I use supported wrappers or arguments and preserve the worker’s prior context in finally. An arbitrary callback may execute on a shared completion thread, so leaving a changed context behind can misattribute later logs.",
        "followups": [
          {
            "q": "What is safe to propagate?",
            "a": "Minimal correlation values, without secrets."
          },
          {
            "q": "What if the action throws?",
            "a": "Restore the context on that path too."
          }
        ],
        "red": "Store an entire request graph for tracing."
      },
      {
        "level": "senior",
        "q": "Why can ThreadLocal values affect heap on virtual threads?",
        "short": "Each live task may own a separate value.",
        "senior": "I estimate retained data by live virtual thread count rather than carrier count. Replacing one cache per platform worker with one per request can erase throughput gains through allocation and retention.",
        "followups": [
          {
            "q": "What might replace a large thread-local cache?",
            "a": "A bounded thread-safe cache or a scoped shared resource."
          },
          {
            "q": "What measurement confirms the issue?",
            "a": "Allocation, retained heap and live request counts."
          }
        ],
        "red": "Treat thread-local memory as bounded by carriers."
      },
      {
        "level": "senior",
        "q": "How should nested scopes restore context?",
        "short": "Capture the previous value and restore it, including the absent case.",
        "senior": "I define which layer owns the context and always unwind changes in reverse order. Calling remove unconditionally in a nested utility can erase a caller’s valid context and break the rest of its work.",
        "followups": [
          {
            "q": "What if null and absence differ in your wrapper?",
            "a": "Record presence explicitly. Save whether a value was set, not only the value, so restoring can tell 'was null' apart from 'was never set' and call remove when needed."
          },
          {
            "q": "How can explicit parameters help?",
            "a": "They make nested ownership visible in a call signature."
          }
        ],
        "red": "Let nested operations permanently replace their caller’s context."
      },
      {
        "level": "scenario",
        "q": "Request B logs tenant A after A threw. What changes?",
        "short": "Fix the worker’s error-path cleanup and test reuse.",
        "senior": "I add finally around request-scoped installation and verify the failing path on the same executor worker. If that stale context was used for access checks, I separate trusted request identity from logging context.",
        "followups": [
          {
            "q": "What evidence should be checked beyond logs?",
            "a": "Which authorization decisions observed the stale value."
          },
          {
            "q": "How do you force reuse?",
            "a": "A single-worker executor and ordered Future results."
          }
        ],
        "red": "Overwrite only in happy-path middleware."
      },
      {
        "level": "scenario",
        "q": "An async callback sees no context. Why?",
        "short": "It can run on a thread that never set that value.",
        "senior": "I trace submission and completion execution, then pass the needed data explicitly. Even callbacks observed on the original thread in testing cannot rely on it across asynchronous completion policies.",
        "followups": [
          {
            "q": "Could an inline completion behave differently?",
            "a": "Yes, which makes accidental testing success misleading."
          },
          {
            "q": "What regression setup helps?",
            "a": "Deliberately complete on a second executor."
          }
        ],
        "red": "Add another ThreadLocal and expect it to cross the hop."
      },
      {
        "level": "scenario",
        "q": "A heap dump shows large values reachable from idle workers. Where do you look?",
        "short": "Inspect retained thread-local entries and the task lifetime.",
        "senior": "I locate the context owner and verify removal on normal, error and cancellation paths. Replacing the ThreadLocal key cannot guarantee cleanup of its old values on long-lived workers.",
        "followups": [
          {
            "q": "What if the key has been collected already?",
            "a": "Its value may still await map cleanup."
          },
          {
            "q": "What metric measures the repair?",
            "a": "Retained values and idle-worker heap paths under repeat tasks."
          }
        ],
        "red": "Depend solely on weak key references to free values immediately."
      }
    ],
    "why": "ThreadLocal questions test whether you can follow request context across pooled workers, async hops and virtual threads.",
    "visual": "Draw one map per executing thread. Request A leaves a context value in worker W. If cleanup fails, request B can read that earlier value.",
    "steps": [
      "A task sets context on its worker",
      "Work reads it while executing on that thread",
      "Finally clears or restores the previous context",
      "A later task sees only its own context"
    ],
    "mistakes": [
      "Using ThreadLocal as a request context shared across arbitrary async stages",
      "Allocating heavy per-thread caches on virtual threads",
      "Forgetting cleanup on exceptions and cancellation"
    ],
    "failures": [
      "A reused worker exposes the previous request’s tenant context",
      "Long-lived workers retain large values and prevent reclamation"
    ],
    "tradeoffs": [
      {
        "choice": "Small, carefully scoped ThreadLocal",
        "use": "Legacy APIs need per-thread context for a synchronous call stack",
        "avoid": "Work crosses thread boundaries or many live threads hold large data",
        "alternative": "Pass immutable context explicitly or use a documented context propagation mechanism"
      }
    ],
    "revision": [
      "A value belongs to one executing thread",
      "Pool reuse can outlive a request",
      "Remove or restore in finally",
      "Async hops require explicit propagation",
      "Day 46 discusses virtual-thread cost and leaves leaks for this page"
    ],
    "prompt": "Follow one pooled worker through request A throwing and request B starting. Show the leak and repair, then explain how you would handle a different thread executing the callback."
  }
};
