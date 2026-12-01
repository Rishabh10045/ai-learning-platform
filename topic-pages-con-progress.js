export const progressPages = {
  "con-deadlock": {
    "sections": [
      {
        "id": "con-deadlock-cycle",
        "title": "Build the cycle from ownership",
        "paragraphs": [
          "Deadlock is a permanent waiting dependency under the existing protocol. T1 holds monitor A and blocks acquiring B. T2 holds B and blocks acquiring A. Neither can finish and execute the release needed by the other. Mutual exclusion, hold-and-wait, no forced preemption and circular wait are the classic four conditions. Removing circular wait is often practical when resource identities can be ranked consistently.",
          "Day 46’s diagnosis packet demonstrates a wait-for cycle and discusses prevention by lock ordering. Distinguish its earlier example of a single monitor with a slow owner. There, releasing the owner’s latch allows progress, so a BLOCKED thread by itself does not establish a cycle. Record exact ownership rather than just measuring elapsed wait time."
        ]
      },
      {
        "id": "con-deadlock-ordering",
        "title": "Enforce a common order on every entry point",
        "paragraphs": [
          "Give the seats stable unique ranks and acquire the lower rank first whenever a booking or refund takes both. If T1 locks A first, T2 must wait at A before it can obtain B, so it cannot block T1 while holding B. Sort and de-duplicate inputs. A tie in an ordering key requires a deterministic tie-breaker. Order by immutable resource identity rather than a field that changes during the operation.",
          "Keep acquisition and release nested in try/finally. For timed ReentrantLock acquisition, if B times out, release A and apply the caller’s documented retry or conflict policy. Do not return a failure after mutating only A unless your operation explicitly permits partial effects. Removing a classic lock cycle also requires checking callbacks and dependencies that might acquire locks across your function boundary."
        ]
      },
      {
        "id": "con-deadlock-diagnose",
        "title": "Distinguish cycles from resource starvation",
        "paragraphs": [
          "Inspect a thread dump or ThreadMXBean for supported ownership cycles. Use repeated snapshots to see whether the same locks and owners remain. Some waits involve connection pools, queue capacity or Future dependencies with no concrete monitor cycle for a detector to report. Correlate worker states with executor usage and the business operation that can release each dependency.",
          "For example, a single-thread executor runs an outer job that submits an inner job to the same pool and waits on its result. The inner job can never start while the only worker waits, although the code might hold no Java mutex. Use nonblocking composition or change task ownership. To test the repair, stage the dependencies with gates and timeouts and assert that both useful outcomes complete.",
          "Build a two-column trace that names each held lock before recording each requested lock. For the repair, assert a bounded completion for booking and refund and confirm the expected final counts. A timed failure that leaves A changed and B unchanged is a correctness failure even if no threads remain blocked."
        ]
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What is a deadlock?",
        "short": "Participants cannot advance because each waits for a dependency held by another.",
        "senior": "I map each wait to the owner of the resource needed to progress. A closed cycle with no release path is a deadlock, unlike a long wait behind work that can finish.",
        "followups": [
          {
            "q": "What evidence names owners?",
            "a": "A thread dump or lock instrumentation."
          },
          {
            "q": "Can waiting on resources other than monitors deadlock?",
            "a": "Yes, queues, connection pools and task dependencies can also form cycles."
          }
        ],
        "red": "Diagnose from duration alone."
      },
      {
        "level": "basic",
        "q": "Which condition does lock ordering remove?",
        "short": "Circular wait.",
        "senior": "I require every acquisition path to go from a lower to a higher stable rank. A cycle would require a strictly increasing rank to return to its starting value, which the order rules out.",
        "followups": [
          {
            "q": "What about two equal ranks?",
            "a": "Define a consistent tie-breaker or one common guard."
          },
          {
            "q": "Does order eliminate contention?",
            "a": "Threads can still wait behind a slow owner."
          }
        ],
        "red": "Sort only in the booking path while refunds take the reverse order."
      },
      {
        "level": "mid",
        "q": "Why can a Future wait deadlock a pool?",
        "short": "A waiting worker can occupy the slot needed by the awaited task.",
        "senior": "I trace the future back to the executor that must run it. If every worker waits for work queued in that same pool, a decongested dependency or nonblocking composition is necessary.",
        "followups": [
          {
            "q": "Does an unbounded queue help?",
            "a": "It can retain the inner tasks without supplying execution slots."
          },
          {
            "q": "Would a larger pool prove the design safe?",
            "a": "Higher load can reproduce the same dependency."
          }
        ],
        "red": "Increase queue capacity and pronounce the cycle fixed."
      },
      {
        "level": "mid",
        "q": "How do timed locks help?",
        "short": "They give the waiter an explicit failure path.",
        "senior": "I acquire within a deadline and release every acquired lock when another acquisition fails. That bounds a single wait, but aligned retries can still livelock unless the retry policy makes progress.",
        "followups": [
          {
            "q": "When is it safe to retry?",
            "a": "After unwinding owned locks and any provisional state."
          },
          {
            "q": "Which acquire cannot be timed directly?",
            "a": "Entry into an intrinsic synchronized monitor."
          }
        ],
        "red": "Forget to release the first lock after timing out on the second."
      },
      {
        "level": "senior",
        "q": "What is the role of ThreadMXBean?",
        "short": "It can reveal supported Java lock ownership cycles.",
        "senior": "I inspect a reported cycle for the exact acquisition paths and confirm it in thread stacks. An empty result does not eliminate starvation deadlocks involving Future relationships or external resources.",
        "followups": [
          {
            "q": "What should be collected beside owners?",
            "a": "Stack traces and timestamps across several observations."
          },
          {
            "q": "How does JDK 21 virtual-thread diagnosis differ?",
            "a": "Use tooling that includes virtual-thread stacks and know management API scope."
          }
        ],
        "red": "Take one clean MXBean result as proof that no task is stuck."
      },
      {
        "level": "senior",
        "q": "Why avoid invoking callbacks under a lock?",
        "short": "Unknown code can obtain another resource or reenter unexpectedly.",
        "senior": "I snapshot the necessary state and invoke external code after release, then revalidate if a subsequent write depends on the snapshot. This lowers hold time and avoids silently giving a callback a lock-order dependency.",
        "followups": [
          {
            "q": "What if revalidation fails?",
            "a": "Discard the result or retry according to the domain contract."
          },
          {
            "q": "Can a callback block without acquiring a lock?",
            "a": "Yes, for example on network I/O or an executor result."
          }
        ],
        "red": "Run arbitrary user callbacks inside every guarded section."
      },
      {
        "level": "senior",
        "q": "What properties should a deadlock regression test verify?",
        "short": "Termination under adversarial ordering and correct final state.",
        "senior": "I start both paths concurrently with a gate before acquisition and impose a timeout on the test. I also verify both invariant outcomes, because cancelling one worker can hide a liveness fix that broke the business operation.",
        "followups": [
          {
            "q": "Should both parties wait at a barrier while holding the same lock?",
            "a": "No. Only one can reach that point."
          },
          {
            "q": "What does repeated testing fail to prove alone?",
            "a": "The absence of cycles on all paths."
          }
        ],
        "red": "Assert only that no exception was printed."
      },
      {
        "level": "scenario",
        "q": "A worker is BLOCKED while the owner waits for network I/O. Is that deadlock?",
        "short": "Only if the dependencies close a cycle with no release path.",
        "senior": "I trace what completes the I/O and whether its completion depends on the blocked worker. Even without a cycle, I would shrink the hold scope or bound the I/O to reduce service stalls.",
        "followups": [
          {
            "q": "What points to lock convoy rather than a cycle?",
            "a": "The owner changes and waiters eventually advance."
          },
          {
            "q": "What keeps late I/O from committing stale state?",
            "a": "Revalidate the guarded version."
          }
        ],
        "red": "Call every slow owner a deadlock."
      },
      {
        "level": "scenario",
        "q": "Booking acquires A then B, refund acquires B then A. What changes?",
        "short": "Apply the same stable ordering to both paths.",
        "senior": "I centralize pair acquisition so the caller’s input order cannot select the resource order. I release in reverse order and check whether any callback acquires a lower-ranked lock indirectly.",
        "followups": [
          {
            "q": "What if both operands refer to A?",
            "a": "De-duplicate the resource for this operation."
          },
          {
            "q": "Which mutation must follow both acquisitions?",
            "a": "Any state change that relies on the pair invariant."
          }
        ],
        "red": "Reverse just one test’s inputs."
      },
      {
        "level": "scenario",
        "q": "The pool has no runnable tasks but requests hang. What evidence do you collect?",
        "short": "Executor, queue, resource and thread ownership together.",
        "senior": "I look at who owns slots and who can produce each blocked result. This exposes cycles outside lock detection and helps separate a permanent dependency from slow external work.",
        "followups": [
          {
            "q": "What pool metrics are useful?",
            "a": "Active workers, queue age and rejected submissions."
          },
          {
            "q": "Which dependency can parking hide?",
            "a": "A waiting worker holding the slot needed by queued work."
          }
        ],
        "red": "Restart without collecting the wait dependencies."
      }
    ],
    "why": "Deadlock questions reveal whether you can identify the exact owner and waited-for resource, then design an ordering rule the whole codebase can follow.",
    "visual": "Draw a directed edge from each waiting thread to the thread that owns its requested lock. In the two-lock example the arrows close a cycle and neither owner can return.",
    "steps": [
      "T1 holds A and requests B",
      "T2 holds B and requests A",
      "Build the wait-for cycle",
      "Fix every acquire path to take A before B"
    ],
    "mistakes": [
      "Relying on reentrancy to remove a cycle across locks",
      "Calling slow external code while holding an internal lock",
      "Alerting on one blocked thread and assuming deadlock"
    ],
    "failures": [
      "A request worker waits indefinitely and consumes a pool slot",
      "Partial updates become visible when timeout code releases a lock before compensation"
    ],
    "tradeoffs": [
      {
        "choice": "Global lock ordering",
        "use": "Several known locks can be ranked stably",
        "avoid": "External dependencies make a shared ordering impossible",
        "alternative": "Avoid nested ownership or define a bounded acquire-and-rollback protocol"
      }
    ],
    "revision": [
      "Identify resource, owner and waiter",
      "Circular wait can be prevented by a global order",
      "Inspect several thread snapshots",
      "Timed acquisition needs full unwinding",
      "Separate intrinsic monitor deadlocks from other stalls"
    ],
    "prompt": "Draw a wait-for graph for booking A then B and refund B then A. Repair the code paths and describe how to test one exception inside the guarded operation."
  },
  "con-livelock": {
    "sections": [
      {
        "id": "con-livelock-trace",
        "title": "Follow a cooperative retry that never commits",
        "paragraphs": [
          "Livelock occurs when participants repeatedly change state or respond to one another yet the desired operation makes no useful progress. T1 acquires A and T2 acquires B. Both try the second lock, fail, release their first lock and try again. If the retry schedules stay in phase, the pair repeats those actions without updating the booking state. A trace containing releases and fresh acquisitions is active but still stuck at the same committed version.",
          "A conventional mutex deadlock leaves both participants parked while each holds a needed resource. Starvation can leave only one caller without progress while others succeed. In the livelock example, both contenders retry and the completion count stays flat. Check several observation windows and separate a short normal burst of retries from a sustained failure to commit."
        ]
      },
      {
        "id": "con-livelock-remedy",
        "title": "Break symmetry deliberately",
        "paragraphs": [
          "A global acquisition order removes the symmetric contest over disjoint first locks. If both agents need A before B, one owns A and can obtain B while the other waits at A. In a retry-based approach, use bounded attempts, random jitter and distinct retry deadlines so independent callers are less likely to collide again. Randomization reduces coupling but does not prove a finite completion bound.",
          "Trace a fixed attempt budget of three. On each miss, release any held resource, revalidate state and retry only if the deadline permits. After the last miss, return a retryable failure with enough information for the caller to manage its own retry budget. Waiting on a single lock may use less CPU than busy attempts. Choose the tactic by the contention pattern and the customer-facing failure policy."
        ]
      },
      {
        "id": "con-livelock-evidence",
        "title": "Measure useful work and keep retries safe",
        "paragraphs": [
          "Track successful state transitions alongside attempts and failures per key. If 200 attempts occur and the booked-seat count or version never changes, sample stacks and retry events to see whether the same pair is yielding the same resources. A sudden burst of conflicts may be legitimate when many users compete for a unique seat, so distinguish completed conflicts from requests that never finish.",
          "This is standalone Java concurrency material. Build a test gate that forces each worker to attempt the second lock after the other has retained its first. Count three scripted no-progress rounds in the broken policy. For the ordered repair, move the start gate before lock acquisition and assert finite termination plus consistent outcomes. Keep provider calls outside any retry that might run more than once."
        ]
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What is livelock?",
        "short": "Repeated activity without useful completion.",
        "senior": "I compare changes in thread activity with committed state transitions. A pair can release and reacquire locks endlessly, so successful lock calls alone do not prove business progress.",
        "followups": [
          {
            "q": "Can CPU remain low?",
            "a": "Yes, if retries sleep or use timed waits."
          },
          {
            "q": "What should a trace show?",
            "a": "Repeated attempts and a stable uncommitted state."
          }
        ],
        "red": "Call every busy thread productive."
      },
      {
        "level": "basic",
        "q": "Is a livelock the same as deadlock?",
        "short": "One keeps acting, the other is stalled by dependencies.",
        "senior": "I inspect how the wait graph and state evolve across snapshots. A stable waiting cycle suggests deadlock, while moving owners with a flat commit count can signal livelock.",
        "followups": [
          {
            "q": "What distinguishes starvation?",
            "a": "Other callers continue making useful progress."
          },
          {
            "q": "Can one service exhibit both?",
            "a": "Yes, different paths can fail differently."
          }
        ],
        "red": "Diagnose from a single thread status."
      },
      {
        "level": "mid",
        "q": "Why do fixed retries collide again?",
        "short": "Symmetric retry cadence preserves the original collision.",
        "senior": "I follow the same two workers through several retry rounds. If both give way and restart on identical timing, they can recreate the failure without any accumulated progress.",
        "followups": [
          {
            "q": "What does jitter change?",
            "a": "It desynchronizes future attempts probabilistically."
          },
          {
            "q": "Does one random delay prove termination?",
            "a": "No. Keep a bounded failure policy."
          }
        ],
        "red": "Set a universal immediate retry timer."
      },
      {
        "level": "mid",
        "q": "How can ordering help?",
        "short": "Both contenders seek the same first resource.",
        "senior": "I choose a stable order shared across all paths so one caller can finish the pair without the other taking the opposite lock first. It may increase waiting on the first guard, but waiting can consume less CPU than repeated collisions.",
        "followups": [
          {
            "q": "How should ranks be chosen?",
            "a": "Use stable unique resource identity."
          },
          {
            "q": "What if calls need only B?",
            "a": "They can acquire B alone if they never acquire lower-ranked A while holding it."
          }
        ],
        "red": "Acquire according to client argument order."
      },
      {
        "level": "senior",
        "q": "When is exponential backoff insufficient?",
        "short": "Synchronized clients can still collide and long waits can exceed their budgets.",
        "senior": "I combine backoff with jitter, caps and the caller’s deadline. For strict progress I change arbitration, since randomized waiting cannot guarantee who succeeds or when.",
        "followups": [
          {
            "q": "What is important across layered retries?",
            "a": "Budget end to end to avoid multiplicative attempts."
          },
          {
            "q": "Which metric detects delayed degradation?",
            "a": "Request age and tail latency, not just CPU."
          }
        ],
        "red": "Add backoff with no limit on attempts."
      },
      {
        "level": "senior",
        "q": "How do you separate retries from duplicate effects?",
        "short": "Retry only safe local work or use stable identities at effect boundaries.",
        "senior": "I mark the point when an operation commits and allow repeated calculation before it only if it is side-effect-free. An unknown external outcome requires reconciliation because another attempt could perform the action twice.",
        "followups": [
          {
            "q": "Can a released lock undo a payment?",
            "a": "No. See the provider’s recorded outcome."
          },
          {
            "q": "Where can a retryable result help?",
            "a": "Give the caller a definite no-effect result when that is true."
          }
        ],
        "red": "Repeat an external charge on every failed tryLock."
      },
      {
        "level": "senior",
        "q": "What is a useful liveness SLI?",
        "short": "Completion or bounded rejection within a deadline.",
        "senior": "I track actual outcomes by request age and contention key along with attempt counts. High throughput elsewhere can hide a broken hot key, so I inspect the completion distribution where contention occurs.",
        "followups": [
          {
            "q": "What separates a legitimate conflict from a stuck retry?",
            "a": "A conflict completes with a terminal, auditable result."
          },
          {
            "q": "What would you alert on?",
            "a": "Sustained attempts with a falling completion ratio or aging in-flight work."
          }
        ],
        "red": "Count successful acquires as successful requests."
      },
      {
        "level": "scenario",
        "q": "Two workers politely roll back whenever the other arrives. What would you change?",
        "short": "Give one deterministic priority or ownership.",
        "senior": "I elect a stable winner for each conflict round or enforce lock order. Fixed priority can starve others under repeat traffic, so I pair it with rotation or bounded admission when fairness matters.",
        "followups": [
          {
            "q": "What if priorities are tied?",
            "a": "Choose a deterministic secondary key."
          },
          {
            "q": "What test proves the repair on the same schedule?",
            "a": "Force the conflict and verify at least one valid completion."
          }
        ],
        "red": "Make the workers yield earlier in identical ways."
      },
      {
        "level": "scenario",
        "q": "CPU increases and completions stall on one seat. What do you inspect?",
        "short": "Sample retry counts and ownership changes on that key.",
        "senior": "I compare attempt and commit traces to identify whether contention or provider latency is responsible. I bound new work against that key and avoid scaling retry loops while the progress protocol remains unresolved.",
        "followups": [
          {
            "q": "Can adding threads make it worse?",
            "a": "Yes, more contenders can increase failed work."
          },
          {
            "q": "When can per-key arbitration help?",
            "a": "When independent keys should proceed while one hot key serializes."
          }
        ],
        "red": "Treat higher attempt throughput as recovery."
      },
      {
        "level": "scenario",
        "q": "A test checks only that every contender stops after three retries. Is that enough?",
        "short": "It proves a bounded failure path but does not prove useful progress.",
        "senior": "I test both that the original schedule reaches controlled rejection and that the repaired policy completes a valid transition. Otherwise an implementation that rejects every request would look healthy under the test.",
        "followups": [
          {
            "q": "What final state complements the outcome?",
            "a": "The actual committed owner or version."
          },
          {
            "q": "Where do you place a test gate?",
            "a": "At the contested boundary without invalidating the lock policy."
          }
        ],
        "red": "Equate no hangs with successful work."
      }
    ],
    "why": "A thread can stay active without ever finishing useful work. Livelock questions test whether you can turn observed activity into a measurable progress contract.",
    "visual": "Put two retrying threads on parallel lanes. Mark each attempt and release, then highlight the missing commit marker after a repeated round.",
    "steps": [
      "Both workers acquire different first resources",
      "Both attempts to acquire the second fail",
      "Both release and retry in lockstep",
      "Change arbitration and measure completed transitions"
    ],
    "mistakes": [
      "Assuming retry means progress",
      "Using the same unconditional retry cadence for competing workers",
      "Tracking attempts without committed outcomes"
    ],
    "failures": [
      "A hot key generates thousands of retries with no accepted request",
      "Retry storms spend CPU and crowd healthy work"
    ],
    "tradeoffs": [
      {
        "choice": "Ordered ownership",
        "use": "Resource identities can be ranked and the invariant spans them",
        "avoid": "Work must shed load instead of waiting indefinitely",
        "alternative": "Bound the attempt budget and use jitter or arbitration"
      }
    ],
    "revision": [
      "Livelock means activity without useful progress",
      "Distinguish it from a deadlock cycle and individual starvation",
      "Break symmetric retries",
      "Measure completed operations",
      "Make timeout and rollback part of the protocol"
    ],
    "prompt": "Sketch three rounds of symmetric tryLock for two resources. Propose one deterministic change and one retry-based mitigation, then state what each guarantees."
  },
  "con-starvation": {
    "sections": [
      {
        "id": "con-starvation-symptom",
        "title": "Reason about individual progress",
        "paragraphs": [
          "Starvation means an eligible participant waits indefinitely, or beyond the required service objective, because other participants continue getting the resources it needs. Deadlock prevents all participants in a dependency cycle from progressing. Livelock keeps a protocol active without completing its intended work. In a starvation trace, aggregate completions increase while one caller’s useful progress remains flat.",
          "T1 waits for an inventory lock. Each time an owner releases it, a new running caller acquires ahead of T1. T1 eventually times out while the later callers finish. A hot executor pool can show a similar symptom when high-volume jobs monopolize workers. Inspect per-request age and per-workload completion instead of assuming a healthy average describes every participant."
        ]
      },
      {
        "id": "con-starvation-admission",
        "title": "Choose the fairness boundary",
        "paragraphs": [
          "A fair ReentrantLock favors longest-waiting threads under contention for its fairness-respecting acquire paths. Untimed tryLock can barge and thread scheduling itself is outside the lock’s contract. For user-visible fairness, an explicit queue at admission plus finite work and wait budgets is more informative than toggling one lock. Separate latency-sensitive work from continuous maintenance when sharing would cause starvation.",
          "One design permits backfills on two workers separately from customer requests. Each caller carries a deadline and queues have fixed capacity, so an overloaded worker cannot collect an endless backlog. The trade-off is potential under-utilization in one partition while another is busy. Decide whether to lend spare capacity without violating the higher-priority work’s service promise."
        ]
      },
      {
        "id": "con-starvation-verify",
        "title": "Measure fairness under a competing workload",
        "paragraphs": [
          "Track p95 and oldest wait age by bounded work class, successes and expirations, and how long the guarded section holds the resource. A permanently waiting thread may never reach an end-of-request histogram, so also track queued or in-flight age. Look at several samples to separate a temporarily descheduled runnable thread from sustained unfairness.",
          "This is standalone Java concurrency material. Give a test one continuously arriving fast class and one older request. Compare a documented ordered queue or a fair acquire path with the unconstrained baseline. Assert that the old request completes within the defined test window or receives the prescribed bounded rejection, and record throughput as well. A non-reproduction in one run cannot establish an OS scheduling guarantee.",
          "Choose test input that exercises the relevant fairness policy. One long-running job can delay everybody, which differs from a stream of newcomers repeatedly bypassing an older queued job. Record acquisition order, the oldest wait age and run time separately before changing the scheduler."
        ]
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What is starvation?",
        "short": "One participant is denied progress while others advance.",
        "senior": "I check whether old work keeps waiting while new work still completes. That pattern can be hidden by an aggregate throughput graph, so I measure progress by work class and by age.",
        "followups": [
          {
            "q": "Must it run forever to matter?",
            "a": "A service can violate its bounded-wait requirement first."
          },
          {
            "q": "Can CPU scheduling cause it?",
            "a": "Yes, a runnable thread can receive too little execution time."
          }
        ],
        "red": "Describe a wait-for cycle as the definition."
      },
      {
        "level": "basic",
        "q": "Does a fair lock guarantee fair request scheduling?",
        "short": "It governs eligible lock admission, not the whole request.",
        "senior": "I distinguish the lock queue from execution slots and other resources. Fair admission can reduce barging but cannot control which runnable thread the scheduler runs or how long a caller takes elsewhere.",
        "followups": [
          {
            "q": "Which ReentrantLock method may barge?",
            "a": "Untimed tryLock(). It ignores the fairness setting and grabs the lock if it is free at that moment, even when other threads are waiting."
          },
          {
            "q": "Can a holder create long waits anyway?",
            "a": "Yes, by holding the lock for a long critical section."
          }
        ],
        "red": "Promise end-to-end FIFO after setting fair=true."
      },
      {
        "level": "mid",
        "q": "Which metrics reveal starvation?",
        "short": "Oldest wait, tail latency by work class and outcomes.",
        "senior": "I instrument age while requests are still queued and compare it to completed work. Completed-only histograms miss precisely the callers that never get service.",
        "followups": [
          {
            "q": "Why avoid raw user IDs as metric labels?",
            "a": "High cardinality can overwhelm instrumentation."
          },
          {
            "q": "How can one specific victim be inspected?",
            "a": "Use sampled traces and structured logs."
          }
        ],
        "red": "Rely on average latency for the whole fleet."
      },
      {
        "level": "mid",
        "q": "How can priority scheduling cause starvation?",
        "short": "Continuous high-priority arrivals can leave lower work unserved.",
        "senior": "I define capacity or aging rules for work that must eventually run. Strict priority is defensible for expendable work but can otherwise leave an ever-growing low-priority backlog.",
        "followups": [
          {
            "q": "What is aging?",
            "a": "Raise effective priority as queued wait grows."
          },
          {
            "q": "What if old work no longer has value?",
            "a": "Expire it explicitly under the job contract."
          }
        ],
        "red": "Give all cleanup the lowest priority forever."
      },
      {
        "level": "senior",
        "q": "When should a fair lock be avoided?",
        "short": "When measurable cost exceeds its fairness benefit.",
        "senior": "I benchmark unbiased throughput and wait-age distributions against the requirement. Fair acquisition can add scheduling overhead and variation, so I use it where starvation risk or fairness promises justify the trade-off.",
        "followups": [
          {
            "q": "What changes fairness measurement?",
            "a": "Include a steady flow of fresh contenders."
          },
          {
            "q": "What design might avoid that lock entirely?",
            "a": "Partition independent state or publish immutable snapshots."
          }
        ],
        "red": "Assume fair is always faster or always correct."
      },
      {
        "level": "senior",
        "q": "How can executor isolation improve progress?",
        "short": "Separate work classes stop one from consuming every slot.",
        "senior": "I assign independent worker or resource limits to competing workloads, with bounded queues and deadlines. Capacity segregation can leave idle slots, but it makes the customer path’s budget reviewable under a noisy batch workload.",
        "followups": [
          {
            "q": "Should all tasks share the same connection pool anyway?",
            "a": "If contention persists there, allocate or limit that resource too."
          },
          {
            "q": "What happens on queue overflow?",
            "a": "Apply explicit rejection or backpressure policy."
          }
        ],
        "red": "Isolate executors while letting them compete unchecked for the bottleneck."
      },
      {
        "level": "senior",
        "q": "How do you distinguish starvation from slow critical sections?",
        "short": "Inspect who actually acquires across repeated releases.",
        "senior": "I track acquisition order and hold times. If owners finish and new contenders repeatedly bypass one waiter, the issue is different from everyone waiting behind one slow operation.",
        "followups": [
          {
            "q": "What reports a convoy?",
            "a": "Many contenders proceed one by one after a long holder releases."
          },
          {
            "q": "How would you validate the diagnosis?",
            "a": "Compare per-request ages with lock event history."
          }
        ],
        "red": "Classify every long wait as lock unfairness."
      },
      {
        "level": "scenario",
        "q": "A maintenance job never runs while bookings stay healthy. Fix it.",
        "short": "Reserve bounded capacity or age the job into service.",
        "senior": "I determine the maintenance deadline and isolate the job from the endless request stream, including shared downstream resources. An unbounded backlog would still fail the maintenance objective even with a new scheduler.",
        "followups": [
          {
            "q": "Can you simply raise its priority above all bookings?",
            "a": "That can reverse the starvation without meeting both promises."
          },
          {
            "q": "Which test workload matters?",
            "a": "Continuous peak booking arrivals with the maintenance backlog."
          }
        ],
        "red": "Add infinite retries to the maintenance worker."
      },
      {
        "level": "scenario",
        "q": "One fair-lock caller still waits while others advance. What next?",
        "short": "Inspect acquire methods, scheduler and downstream waits.",
        "senior": "I check whether the other callers use untimed tryLock and whether the delayed caller is waiting on that guard at all. If the bottleneck is an executor or resource further downstream, fair lock admission cannot repair it.",
        "followups": [
          {
            "q": "What shows the request reached the lock?",
            "a": "Stack or trace timing for the acquire."
          },
          {
            "q": "What might a scheduling pause look like?",
            "a": "A gap between becoming eligible and actually running."
          }
        ],
        "red": "Assume all waits must match the fair queue’s order."
      },
      {
        "level": "scenario",
        "q": "A timed caller expires but retains its queued task. What changes?",
        "short": "Cancel or remove obsolete work under the ownership policy.",
        "senior": "I propagate the deadline to the executor and check before expensive work starts. This frees capacity for live callers while preserving a separate reconciliation path if the expired task already committed.",
        "followups": [
          {
            "q": "What should active work release?",
            "a": "Its permits and other resources in cleanup."
          },
          {
            "q": "Can a client timeout undo a started write?",
            "a": "No. Report or look up the actual operation outcome."
          }
        ],
        "red": "Let expired queued work run normally."
      }
    ],
    "why": "Starvation shows up when aggregate throughput looks fine but some callers never get a turn. It tests fairness, scheduling and overload reasoning.",
    "visual": "Draw one old task waiting while newer tasks repeatedly pass it. Put per-caller wait age next to overall throughput to show how either measure alone can mislead.",
    "steps": [
      "Admit a long-waiting caller",
      "Repeated new arrivals take the resource",
      "Observe per-caller age despite healthy aggregate throughput",
      "Apply a fairness or isolation policy and remeasure"
    ],
    "mistakes": [
      "Assuming a fair Java lock promises FIFO for end-to-end requests",
      "Giving the hottest tenant the only executor or lock",
      "Looking only at average wait time"
    ],
    "failures": [
      "One tenant misses deadlines while global throughput stays high",
      "Cancellation leaks queued work and delays other callers"
    ],
    "tradeoffs": [
      {
        "choice": "Fair lock or ordered admission",
        "use": "Work classes need bounded wait under contention",
        "avoid": "Fast acquisition matters more and measured skew is acceptable",
        "alternative": "Keep unfair entry with bounded queues, deadlines and workload isolation"
      }
    ],
    "revision": [
      "Starvation can affect one worker while others finish",
      "Unfair lock paths can barge",
      "Fair acquisition and OS scheduling differ",
      "Monitor aged in-flight work",
      "Use workload isolation or explicit admission to enforce policy"
    ],
    "prompt": "Analyze a worker that has waited 2 seconds while hundreds of later requests finish. Propose a measurement, an admission policy and a test for progress and throughput."
  },
  "con-executors": {
    "sections": [
      {
        "id": "con-executors-admission",
        "title": "Separate task count, worker count and queue length",
        "paragraphs": [
          "Executor accepts work and lets an execution policy decide where to run it. ExecutorService adds lifecycle and Future submission. A fixed pool factory has a fixed number of workers but an unbounded work queue. If producers outpace workers, queue age and allocation grow. Define the queue capacity, expected workload, deadlines and rejection policy together. A task with an expired deadline should avoid expensive work even if execution finally begins.",
          "Day 7’s Executors and bounded work session J-EXECUTORS-01 submits a fixed set of bookings to ExecutorService, collects outcomes and shuts down. It illustrates task count versus worker count. The new Java example keeps one worker busy with a latch, fills one queue slot then tests overflow. The bounded setup proves behavior for an in-process executor, not throughput or production pool sizing."
        ]
      },
      {
        "id": "con-executors-policy",
        "title": "Trace what the ThreadPoolExecutor accepts",
        "paragraphs": [
          "When a task arrives, ThreadPoolExecutor first tries to add workers up to core size. After that it offers work to the queue. If the queue cannot accept it, the executor can grow up to maximum size or reject it. In a one-worker, one-slot configuration, the first task starts and waits, the second queues and the third triggers AbortPolicy. Queueing capacity changes which paths can ever reach maximum worker count.",
          "CallerRunsPolicy can slow an eligible submitting thread under saturation. That behavior can also block a request thread, a UI loop or a caller holding a lock. Decide if backpressure belongs there or whether fast rejection with an explicit contract is better. Discarding without tracking outcomes makes failures difficult to distinguish from slow work and can leave submitted Future results incomplete."
        ]
      },
      {
        "id": "con-executors-lifecycle",
        "title": "Bound and observe failure",
        "paragraphs": [
          "submit returns a Future, so exceptions must be inspected through its result or another explicit reporting path. shutdown rejects fresh submissions and supports draining accepted work. Use awaitTermination and a bounded escalation path. shutdownNow requests interruption and returns tasks it did not start, so an uncooperative blocking call still needs its own deadline. Preserve cancellation and reconciliation for tasks whose effect may already have occurred.",
          "A parent task in a single-worker pool submits a child to the same pool and waits on child.get(). The child cannot start because the parent owns the only slot. Use composition without a blocking nested wait or move ownership to a suitable executor. To choose pool capacity, measure CPU saturation, queue age, dependency concurrency and rejection together rather than reading active-thread counts alone."
        ]
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What does ExecutorService add to Executor?",
        "short": "Submission with results and lifecycle controls.",
        "senior": "I use it to make task ownership and shutdown explicit. A submitted task’s exception lives in its Future, so unobserved results require deliberate reporting.",
        "followups": [
          {
            "q": "When do new tasks fail after shutdown?",
            "a": "Once shutdown begins, submissions are rejected."
          },
          {
            "q": "What tracks a submitted result?",
            "a": "Future or an explicit completion handler."
          }
        ],
        "red": "Assume a submitted exception always reaches an uncaught exception handler."
      },
      {
        "level": "basic",
        "q": "Is a fixed worker pool bounded?",
        "short": "Worker count is bounded and its factory queue is unbounded.",
        "senior": "I distinguish a fixed worker count from admission capacity. A workload can keep workers fully occupied while accumulating an arbitrarily large backlog, so I configure a bounded queue where latency matters.",
        "followups": [
          {
            "q": "Which saturation signal starts before OOM?",
            "a": "Oldest queue age and deadline expiry."
          },
          {
            "q": "Does a bigger queue improve processing rate?",
            "a": "It stores more work without increasing service capacity."
          }
        ],
        "red": "Interpret fixed worker count as bounded backlog."
      },
      {
        "level": "mid",
        "q": "How does a full queue affect maximum pool size?",
        "short": "The executor may add a worker up to maximum before rejecting.",
        "senior": "I trace core, queue and maximum in that order. An unbounded queue can absorb every overflow after core size, making maximumPoolSize ineffective for ordinary admission.",
        "followups": [
          {
            "q": "How do you make overflow reproducible?",
            "a": "Hold one worker with a latch and fill a small bounded queue."
          },
          {
            "q": "What if shutdown starts during submission?",
            "a": "The executor rechecks state and may reject."
          }
        ],
        "red": "Expect the executor to grow to maximum before queueing."
      },
      {
        "level": "mid",
        "q": "How do you choose rejection policy?",
        "short": "Match overload response to the caller and completion contract.",
        "senior": "I prefer observable rejection for request work with deadlines. Caller-runs can provide backpressure for suitable producers but can block a latency-sensitive caller or keep its lock held.",
        "followups": [
          {
            "q": "Should a rejected task report a successful receipt?",
            "a": "No. Surface an explicit admission failure."
          },
          {
            "q": "What could silent discard do to a submitted Future?",
            "a": "Leave it waiting for completion indefinitely."
          }
        ],
        "red": "Discard accepted work invisibly."
      },
      {
        "level": "senior",
        "q": "How would you size an executor?",
        "short": "Measure runnable CPU demand and downstream capacity under realistic load.",
        "senior": "I start from the workload mix rather than request count and bound queued work by its latency budget. I cap database or HTTP concurrency independently, because more workers can increase waiting at the resource.",
        "followups": [
          {
            "q": "What utilization does a blocking task contribute?",
            "a": "A worker slot even while not doing CPU work."
          },
          {
            "q": "Why measure waiting per dependency?",
            "a": "The constrained resource may be outside the executor."
          }
        ],
        "red": "Make pool size equal to peak request count."
      },
      {
        "level": "senior",
        "q": "Why avoid nested get on the same executor?",
        "short": "A worker waiting for queued work can exhaust the required capacity.",
        "senior": "I model the child’s execution as a dependency of the occupied slot. I compose results asynchronously or use separate ownership when justified, since increasing size merely delays saturation under enough concurrent parents.",
        "followups": [
          {
            "q": "Can this occur without any lock?",
            "a": "Yes. The dependency is a worker slot."
          },
          {
            "q": "What trace exposes it?",
            "a": "All active parents await futures whose children are queued."
          }
        ],
        "red": "Keep nested blocking and double the backlog."
      },
      {
        "level": "senior",
        "q": "How do you shut down safely?",
        "short": "Stop admission, drain to a deadline and handle outstanding work.",
        "senior": "I use shutdown and bounded await, then request interruption where the contract permits. A task that ignores interruption still needs resource timeouts and a decision about unstarted work.",
        "followups": [
          {
            "q": "What does shutdownNow return?",
            "a": "Tasks that were waiting and never commenced."
          },
          {
            "q": "What happens to an established external commit?",
            "a": "Reconcile it independently of task shutdown."
          }
        ],
        "red": "Promise shutdownNow has completed all interruption."
      },
      {
        "level": "scenario",
        "q": "One worker runs, one job queues and another submit throws. Why?",
        "short": "The pool reached both execution and queue capacity.",
        "senior": "I confirm active workers, queued work and the configured policy before increasing capacity. If queuing more would only miss deadlines, rejecting early is the intended outcome.",
        "followups": [
          {
            "q": "What should a test observe after release?",
            "a": "Both accepted futures finish and overflow stays rejected."
          },
          {
            "q": "Does order of completion require a FIFO queue?",
            "a": "Queue order concerns dispatch, while different workers can finish differently."
          }
        ],
        "red": "Catch rejection and pretend the job was accepted."
      },
      {
        "level": "scenario",
        "q": "A thread is idle but submissions still fail. What next?",
        "short": "Inspect lifecycle and rejection state.",
        "senior": "I check whether the owner has already shut down the executor and whether the state changed during submit. Idle worker observations do not override a lifecycle policy that rejects all new work.",
        "followups": [
          {
            "q": "Can an executor restart after termination?",
            "a": "Create a new executor under its owner."
          },
          {
            "q": "What evidence should logs retain?",
            "a": "Pool identity, shutdown state and rejected operation."
          }
        ],
        "red": "Treat every rejection as a request to add threads."
      },
      {
        "level": "scenario",
        "q": "Backlog grows while CPU is quiet. What's the first investigation?",
        "short": "Identify what the occupied workers are waiting for.",
        "senior": "I look for I/O waits, resource pool contention and nested task dependencies, then compare deadlines and queue age. Increasing workers without fixing the service bottleneck can add load and worsen tail delay.",
        "followups": [
          {
            "q": "What if workers block on the same DB pool?",
            "a": "Limit DB admissions and measure checkout wait."
          },
          {
            "q": "Should expired queued tasks still call the DB?",
            "a": "Check the deadline first and skip obsolete work."
          }
        ],
        "red": "Use CPU alone to decide the pool is healthy."
      }
    ],
    "why": "Pools separate submission from execution. Interviewers expect you to explain queueing, overload and task ownership as well as worker counts.",
    "visual": "Draw a worker slot and one queue slot. Keep the first task at a gate, place the second in the queue and show the third taking the rejection path.",
    "steps": [
      "Submit first booking to the only worker",
      "Hold it at a latch while second waits in the bounded queue",
      "Reject the third submission",
      "Release the worker and observe both accepted outcomes",
      "Shut down owned resources"
    ],
    "mistakes": [
      "Using newFixedThreadPool to imply a bounded queue",
      "Forgetting that submit captures exceptions in Future",
      "Calling shutdownNow as if it guarantees immediate termination"
    ],
    "failures": [
      "Unbounded queue age grows beyond the request budget",
      "Workers wait for child futures on their own saturated pool"
    ],
    "tradeoffs": [
      {
        "choice": "Bounded ThreadPoolExecutor",
        "use": "Work needs predictable admission and isolation",
        "avoid": "Independent tasks spend most time blocked and the environment supports cheaper virtual threads",
        "alternative": "Use virtual threads with a separate downstream limit"
      }
    ],
    "revision": [
      "Size workers and queue separately",
      "Understand rejection policy and caller context",
      "Track task deadlines",
      "Observe future exceptions",
      "Shutdown cancels or drains according to policy"
    ],
    "prompt": "Compare a fixed pool factory with a bounded ThreadPoolExecutor. Trace one running task, one queued task and an overflow, then add a safe shutdown."
  },
  "con-cf": {
    "sections": [
      {
        "id": "con-cf-composition",
        "title": "Map, flatten and combine the right values",
        "paragraphs": [
          "CompletableFuture represents a result and a graph of dependent stages. Use thenApply for a synchronous transformation from T to U. If the callback returns CompletableFuture<U>, thenApply produces a nested future. Use thenCompose for a dependent asynchronous call when one outer result should represent both operations. thenCombine combines two independent successful stages and is not a mechanism for starting another dependency in order.",
          "For example lookup() yields seat A1. thenCompose(seat -> claimAsync(seat)) yields a future of the booking, while thenApply(seat -> claimAsync(seat)) gives a future whose value is another future. The outer nested future might complete while the claim is pending. Independent price and policy lookups can combine after both succeed. Keep failure semantics explicit for each required and optional dependency."
        ]
      },
      {
        "id": "con-cf-context",
        "title": "Choose where stages execute and errors recover",
        "paragraphs": [
          "A non-async action can run on a thread that completes the stage or another completion caller. An async action without an explicit executor uses the default asynchronous facility, typically the common pool. Supply an executor for blocking operations or CPU work needing its own policy. Blocking in a small shared executor can prevent the attempt you are awaiting from running.",
          "Use whenComplete for observation, exceptionally to recover from failures using a replacement value, and handle for one transformation of both outcomes. Keep failures typed enough to distinguish timeout, invalid payload and application error. Recovery should return an explicit fallback outcome rather than an invented booking receipt. If join throws CompletionException, inspect its cause at the boundary."
        ]
      },
      {
        "id": "con-cf-day",
        "title": "Day 37 timeout versus underlying work",
        "paragraphs": [
          "Day 37’s Java model API adapter uses orTimeout around a model call and maps an exceptional completion to fallback. It has no composition lesson on thenCompose or exception handling stages. orTimeout returns and completes that very future exceptionally if it is still incomplete at the deadline. A worker producing it can continue unless a separate mechanism actually stops the task or I/O.",
          "The new Java example parks a worker on a latch until the result future times out, then releases it and verifies the worker still finishes. It models an in-process task, not a real HTTP abort. Use a transport deadline, explicit ownership of the task and cooperative cancellation for real resources. A completion after timeout cannot turn an already failed CompletableFuture into success, while its external effects may still need reconciliation."
        ]
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "When do you use thenApply?",
        "short": "For a synchronous transformation of a successful value.",
        "senior": "I use it for short computations that need only the completed value. Returning another future from it nests the work, so I flatten with composition when the downstream result should decide completion.",
        "followups": [
          {
            "q": "What if the upstream fails?",
            "a": "The dependent success mapping is skipped."
          },
          {
            "q": "Where might the mapper run?",
            "a": "On a completing caller unless an async variant is specified."
          }
        ],
        "red": "Use thenApply indiscriminately for calls returning futures."
      },
      {
        "level": "basic",
        "q": "Why use thenCompose?",
        "short": "It flattens a dependent asynchronous operation.",
        "senior": "I use it when the second service call needs the first value and the final result should represent both. It keeps failure propagation explicit without blocking a worker on join.",
        "followups": [
          {
            "q": "What is its conceptual result type?",
            "a": "A single future of the final value."
          },
          {
            "q": "Does it start before its predecessor succeeds?",
            "a": "No, the success dependency controls entry."
          }
        ],
        "red": "Join the nested future inside a busy executor worker."
      },
      {
        "level": "mid",
        "q": "How is thenCombine different?",
        "short": "It combines the successful results of two stages.",
        "senior": "I launch independent work under resource limits and combine only after both results are ready. If one value is required to start the other call, I express that sequence with compose rather than pretending they are independent.",
        "followups": [
          {
            "q": "What if one stage fails?",
            "a": "The combined result is exceptional unless explicitly recovered."
          },
          {
            "q": "What can bound independent fan-out?",
            "a": "Admission limits and per-operation deadlines."
          }
        ],
        "red": "Start unbounded parallel calls for every field."
      },
      {
        "level": "mid",
        "q": "What does orTimeout actually change?",
        "short": "It exceptionally completes the same future if still incomplete.",
        "senior": "I set it at the result boundary and arrange a separate timeout on the underlying transport or owned task. Otherwise the application reports fallback while the original operation still uses resources or commits later.",
        "followups": [
          {
            "q": "What reason is propagated?",
            "a": "TimeoutException, typically wrapped by join."
          },
          {
            "q": "Is a shared input future affected?",
            "a": "Yes if orTimeout is called on that instance."
          }
        ],
        "red": "Promise automatic interruption and socket closure."
      },
      {
        "level": "senior",
        "q": "How do you decide which executor runs a stage?",
        "short": "Match callback cost and ownership to synchronous or explicit async execution.",
        "senior": "I keep tiny mappings on non-async stages and use an explicit executor for blocking or expensive work. Running significant work in completion threads can stall unrelated operations that share those threads.",
        "followups": [
          {
            "q": "Is async by itself a resource policy?",
            "a": "No. Its default facility still has finite shared capacity."
          },
          {
            "q": "Where do you record queueing time?",
            "a": "From submission to callback start."
          }
        ],
        "red": "Put blocking HTTP in every default async callback."
      },
      {
        "level": "senior",
        "q": "When does exceptionally belong in a pipeline?",
        "short": "At a defined boundary where failure can legitimately become a replacement value.",
        "senior": "I recover to a typed fallback only for expected failure classes and preserve other errors for operators. Swallowing every exception can label a failed operation as committed or conceal a coding bug.",
        "followups": [
          {
            "q": "Which stage can observe without replacing the successful value?",
            "a": "whenComplete, provided the observer returns normally."
          },
          {
            "q": "Which method handles success and failure in one transform?",
            "a": "handle. It receives both the result and the exception, so one function can map success and recover from failure in the same step."
          }
        ],
        "red": "Catch everything and return a fake successful receipt."
      },
      {
        "level": "senior",
        "q": "What does cancel mean for CompletableFuture?",
        "short": "Cancellation is exceptional completion and does not guarantee interruption.",
        "senior": "I separately own the task or transport so cancellation has an execution-level mechanism. A result flag alone cannot prove already running work stopped, so I track the side effect and resource release.",
        "followups": [
          {
            "q": "Does mayInterruptIfRunning drive interruption here?",
            "a": "CompletableFuture does not use it to control processing."
          },
          {
            "q": "What observation confirms abort?",
            "a": "Evidence from the owned task or the I/O client."
          }
        ],
        "red": "Use cancel(true) as proof the provider call ended."
      },
      {
        "level": "scenario",
        "q": "Day 37 falls back but provider traffic stays high. What changes?",
        "short": "Bound actual I/O and in-flight admissions.",
        "senior": "I apply the remaining deadline to the HTTP request and track the operation until its resources are released. Fallback improves response latency but can hide accumulation of work, so I instrument outstanding calls beyond response completion.",
        "followups": [
          {
            "q": "Can retries worsen it?",
            "a": "Yes, additional attempts can overlap unfinished calls."
          },
          {
            "q": "What should a retry reuse if applicable?",
            "a": "The same operation identity."
          }
        ],
        "red": "Lower only the response timer and assume capacity has improved."
      },
      {
        "level": "scenario",
        "q": "Two consumers share a future but need different time budgets. What now?",
        "short": "Give each an independent dependent result to time out.",
        "senior": "I keep the shared computation’s lifecycle separate from each subscriber’s deadline. Applying orTimeout to the original can fail it for all consumers, so I time out a per-caller dependent copy without changing global ownership.",
        "followups": [
          {
            "q": "Does a copy cancel shared work on timeout?",
            "a": "No. Shared cancellation needs a separate policy."
          },
          {
            "q": "Who controls provider deadlines?",
            "a": "The owner of the common computation."
          }
        ],
        "red": "Chain separate orTimeout calls onto the shared object."
      },
      {
        "level": "scenario",
        "q": "A tiny non-async handler unexpectedly blocks a callback thread. How do you debug?",
        "short": "Trace the thread completing its predecessor and the handler’s duration.",
        "senior": "I inspect whether the handler now performs hidden blocking work or runs under locks. Moving it to an explicitly sized executor can isolate the completion path, but a new queue still needs saturation and deadline handling.",
        "followups": [
          {
            "q": "What evidence matters?",
            "a": "Thread name, queue age, handler span and dependency latency."
          },
          {
            "q": "Is calling join inside it safe?",
            "a": "Only if the awaited result cannot depend on this occupied execution path."
          }
        ],
        "red": "Add async everywhere without an executor or measurements."
      }
    ],
    "why": "CompletableFuture questions test dependency composition, execution context and the difference between timing out a result and cancelling the work.",
    "visual": "Draw a stage graph from seat lookup to a dependent claim. Put a separate line to the underlying worker so a completed timeout cannot be mistaken for cancelling the worker.",
    "steps": [
      "Produce a seat ID",
      "Compose its dependent asynchronous claim",
      "Combine independent data only when required",
      "Propagate or translate an exception at the boundary",
      "Bound the real downstream work separately"
    ],
    "mistakes": [
      "Nesting futures with thenApply unintentionally",
      "Blocking a common-pool worker waiting for a child",
      "Treating orTimeout or cancel as proof that the underlying work ended"
    ],
    "failures": [
      "An application returns a fallback while abandoned provider work still uses sockets",
      "A broad exceptionally handler silently converts a corrupted response into apparent success"
    ],
    "tradeoffs": [
      {
        "choice": "Composition with explicit executor",
        "use": "Dependencies are asynchronous and resources need predictable ownership",
        "avoid": "A direct sequential flow is easier and its blocking can be bounded safely",
        "alternative": "Use structured task ownership or clear synchronous calls with deadlines"
      }
    ],
    "revision": [
      "thenApply maps a value",
      "thenCompose flattens an asynchronous dependency",
      "thenCombine joins independent successful stages",
      "Exception recovery must preserve the contract",
      "orTimeout completes a future exceptionally but does not cancel its work"
    ],
    "prompt": "Write a seat lookup followed by an async booking with thenCompose. Add timeout handling and trace what happens to both the returned result and an already running worker."
  },
  "con-virtual": {
    "sections": [
      {
        "id": "con-virtual-model",
        "title": "Understand the task and the carrier",
        "paragraphs": [
          "Java 21 finalizes virtual threads in JEP 444. The JVM schedules many virtual threads on carrier platform threads. On many supported blocking operations, a virtual thread can unmount, allowing its carrier to execute another virtual thread. An independent virtual thread per task is easier to reason about than reusing a pool of them. A CPU-bound task still occupies compute capacity while it runs.",
          "A service creates four virtual tasks and owns two permits. The first two enter the simulated resource. The others wait until a permit returns. While a virtual caller parks, scheduler behavior and permit availability are separate questions. The supplied Java example uses latches to assert exactly two simultaneous resource users and four completed virtual tasks. It does not measure actual JDBC, HTTP, pinning or production throughput."
        ]
      },
      {
        "id": "con-virtual-day",
        "title": "Use a budget at the resource",
        "paragraphs": [
          "Day 46’s J-JVM-02 and J-EXECUTORS-02 material shows why virtual threads cannot enlarge a JDBC pool and covers pinning on JDK 21. BoundedFanOut compares resource use with and without a semaphore around a simulated scarce operation. Put admission near each downstream dependency. A pool with eight actual connections can serve at most eight independent holders regardless of the number of waiting threads.",
          "Give the acquire path and real operation deadlines. Failing early can preserve work for later arrivals instead of storing thousands of virtual threads waiting on the same connection. Keep bounded queues or overload rejection where demand outruns capacity. Monitor in-flight work, oldest wait and resource timeouts. Use workload-specific limits for CPU jobs and external calls instead of treating a large runnable population as free."
        ]
      },
      {
        "id": "con-virtual-pin",
        "title": "Diagnose monitor pinning honestly",
        "paragraphs": [
          "On JDK 21, blocking while holding an intrinsic monitor or in certain native or foreign frames may pin the virtual thread to its carrier. If many tasks do this for long periods, other virtual threads have fewer carriers available. Reduce the lock scope before changing types. For long blocking paths that must be guarded, ReentrantLock can avoid the JDK 21 monitor-specific cause, while native blocking still deserves investigation.",
          "Use JFR virtual thread events or the JDK 21 pinned-thread trace to find the actual stack and time. JEP 491 changed synchronized pinning in JDK 24, so verify the deployed release before diagnosing. A large ThreadLocal cache also multiplies by thread count when using per-task threads. Prefer small request context and explicit resource owners. None of these changes makes CPU instructions or remote dependencies run faster."
        ]
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What is a virtual thread?",
        "short": "A JVM-managed Java thread scheduled on carrier threads.",
        "senior": "I use one for each eligible blocking task and keep task ownership explicit. The scheduling model reduces the cost of many waits, while runnable work and heap usage still consume capacity.",
        "followups": [
          {
            "q": "Which JDK finalized virtual threads?",
            "a": "Java 21, with JEP 444."
          },
          {
            "q": "Does a virtual thread have its own logical stack?",
            "a": "Yes. Its stack need not be a dedicated native thread stack."
          }
        ],
        "red": "Equate one virtual thread with one operating-system thread."
      },
      {
        "level": "basic",
        "q": "What is a carrier?",
        "short": "A platform thread on which a virtual thread executes.",
        "senior": "I distinguish scheduling slots from database slots before diagnosing slow requests. A virtual thread can relinquish its carrier for supported waits and resume later, but that changes no external connection limit.",
        "followups": [
          {
            "q": "Can a task resume on another carrier?",
            "a": "Yes. Do not use carrier identity as task identity."
          },
          {
            "q": "Does park always unmount?",
            "a": "Runtime and blocking circumstances can prevent unmounting."
          }
        ],
        "red": "Assume a virtual task stays on one carrier for its lifetime."
      },
      {
        "level": "mid",
        "q": "Why avoid pooling virtual threads?",
        "short": "Per-task virtual threads are cheap and resource admission belongs elsewhere.",
        "senior": "I submit one virtual thread per task and separately cap each downstream dependency. Pooling virtual threads to protect the database conflates an execution policy with the actual connection budget.",
        "followups": [
          {
            "q": "Where does a semaphore belong?",
            "a": "Close to the scarce resource use."
          },
          {
            "q": "Can work still queue without a thread pool?",
            "a": "Yes, waiting can accumulate at admission. Bound it."
          }
        ],
        "red": "Replace a connection quota with a virtual thread count."
      },
      {
        "level": "mid",
        "q": "What does JDK 21 pinning mean?",
        "short": "Some blocked virtual threads remain mounted to their carrier.",
        "senior": "I inspect blocking stacks for long waits inside synchronized or native frames on JDK 21. Pinning matters when it ties up carrier capacity under load rather than simply because a monitor exists.",
        "followups": [
          {
            "q": "What diagnostic can show a JDK 21 pinned stack?",
            "a": "JFR or the pinned-thread trace property."
          },
          {
            "q": "Does a brief CPU-only monitor block necessarily hurt throughput?",
            "a": "Measure it. Pinning concern is prolonged blocking."
          }
        ],
        "red": "Say all synchronized usage breaks virtual threads."
      },
      {
        "level": "senior",
        "q": "How would you repair a pinned path?",
        "short": "Move avoidable blocking outside the guard or choose a suitable lock.",
        "senior": "I shorten ownership first and revalidate any state after the I/O. If a JDK 21 monitor must span blocking, I consider ReentrantLock and retest the actual stack, including any remaining native causes.",
        "followups": [
          {
            "q": "What version changed most monitor pinning?",
            "a": "JDK 24 with JEP 491."
          },
          {
            "q": "Can lock replacement increase correctness risk?",
            "a": "Yes, explicit release and exception paths need review."
          }
        ],
        "red": "Rewrite every guard based only on a thread count."
      },
      {
        "level": "senior",
        "q": "How do you cap virtual-thread downstream use?",
        "short": "Use resource-specific admission, deadlines and safe release.",
        "senior": "I retain the real connection or HTTP limit and optionally reject before a long wait under pressure. A permit must span actual use and return in finally, since caller timeout can otherwise free capacity while work still runs.",
        "followups": [
          {
            "q": "What should a wait budget consider?",
            "a": "Remaining request time before useful completion is impossible."
          },
          {
            "q": "Does interrupt imply a DB action rolled back?",
            "a": "Check the actual driver and transaction outcome."
          }
        ],
        "red": "Count the client response rather than the actual resource release."
      },
      {
        "level": "senior",
        "q": "How do ThreadLocals affect the design?",
        "short": "Their values belong to each virtual thread and can multiply memory.",
        "senior": "I use small task-scoped context and avoid expensive per-thread caches. Many live requests holding large values can exhaust heap despite cheap scheduling, so I measure retained memory under realistic concurrency.",
        "followups": [
          {
            "q": "Can a global cache be a replacement?",
            "a": "It needs its own safe sharing and eviction policy."
          },
          {
            "q": "Does a ThreadLocal follow arbitrary async callbacks?",
            "a": "No. The callback may run on a different Java thread."
          }
        ],
        "red": "Put a heavy database client cache in each virtual thread."
      },
      {
        "level": "scenario",
        "q": "A thousand requests target eight JDBC connections. What happens?",
        "short": "Only eight holders can use those connections concurrently.",
        "senior": "I bound admission and observe queue age and database utilization before changing the thread model. More blocked requests can increase timeouts and retained memory without raising successful database throughput.",
        "followups": [
          {
            "q": "What should the load test assert?",
            "a": "Peak resource use stays within budget and overload has a bounded response."
          },
          {
            "q": "How do CPU-heavy requests differ?",
            "a": "They still contend for cores while runnable."
          }
        ],
        "red": "Set virtual concurrency to a thousand and expect a thousand active queries."
      },
      {
        "level": "scenario",
        "q": "Throughput collapses only on JDK 21 with synchronized I/O. How do you verify?",
        "short": "Correlate pinned stacks with blocked duration and carrier saturation.",
        "senior": "I reproduce with the production runtime and identify which blocking call holds the monitor. Then I move or change that guard and compare tails, checking the original invariant under the new acquisition path.",
        "followups": [
          {
            "q": "Could the DB pool still dominate afterward?",
            "a": "Yes. Check pool wait separately."
          },
          {
            "q": "Will JDK 24 fix all native blocking?",
            "a": "Monitor improvements do not remove every native pinning cause."
          }
        ],
        "red": "Declare success because the thread count fell."
      },
      {
        "level": "scenario",
        "q": "Virtual tasks are cheap, but heap grows on a timeout burst. Why?",
        "short": "Queued tasks, payloads and per-thread context still retain memory.",
        "senior": "I trace live request age and retained objects and cap both admission and actual downstream work. Timing out responses without aborting or draining owned work leaves those objects alive beyond the request deadline.",
        "followups": [
          {
            "q": "What metric would identify abandonment?",
            "a": "In-flight tasks past their caller deadline."
          },
          {
            "q": "Where can an early rejection help?",
            "a": "Before allocating large request state or queuing I/O."
          }
        ],
        "red": "Size heap by carrier count alone."
      }
    ],
    "why": "Virtual threads make high-concurrency blocking code easier to write. Interviews check whether you can identify which bottleneck still controls throughput.",
    "visual": "Draw many virtual request threads on a few carrier threads and a separate gate with two database permits. Waiting tasks can leave the carrier while the database limit remains fixed.",
    "steps": [
      "Create a virtual thread for each request",
      "Wait at an explicit downstream permit gate",
      "Unmount when supported by the runtime and blocking operation",
      "Release the permit in finally",
      "Diagnose pinned blocking using the deployed JDK"
    ],
    "mistakes": [
      "Pooling virtual threads as a resource quota",
      "Claiming more virtual threads increase connection count",
      "Treating all blocking as pinning on every JDK"
    ],
    "failures": [
      "Unlimited fan-out overloads an eight-connection pool",
      "JDK 21 pinning ties up carrier threads during blocking work"
    ],
    "tradeoffs": [
      {
        "choice": "Virtual-thread-per-task",
        "use": "A natural blocking flow has many waiting I/O tasks",
        "avoid": "Work is CPU-bound or must queue within a hard admission cap",
        "alternative": "Bound CPU work and enforce downstream limits independently of the thread model"
      }
    ],
    "revision": [
      "A virtual thread is still a Java thread",
      "Carriers are platform threads",
      "Waiting and throughput are separate dimensions",
      "Keep JDBC HTTP and CPU budgets",
      "Check JDK 21 pinning and ThreadLocal costs"
    ],
    "prompt": "Sketch a virtual-thread booking service with two connection permits. Explain why only two calls may proceed, then explain what a JDK 21 pinned stack would show."
  }
};
