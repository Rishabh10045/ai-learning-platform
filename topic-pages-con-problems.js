export const problemsPages = {
  "con-buffer": {
    "sections": [
      {
        "id": "con-buffer-invariant",
        "title": "Guard a deque and its two predicates",
        "paragraphs": [
          "A bounded buffer holds at most capacity items and normally preserves FIFO. In an interview implementation, guard the deque and size predicates with one lock. put waits for space when the buffer is full. take waits for data when it is empty. Condition.await atomically releases the associated lock and reacquires it before returning. Reacquisition is why another scheduled worker can alter the state between signal and useful action.",
          "In a capacity-one buffer, start with 7. The producer for 8 cannot append until 7 leaves. A consumer removes 7 and signals notFull under the guard. The producer reacquires, checks the new state and puts 8, signalling notEmpty. The consumer eventually removes 8. The runnable model checks order and termination under this invariant with two executor tasks. It does not guarantee that a particular waiter was scheduled or benchmark a production queue."
        ]
      },
      {
        "id": "con-buffer-conditions",
        "title": "Recheck even after a genuine wake-up",
        "paragraphs": [
          "A wait may return spuriously. Even with a genuine signal, someone else may acquire the lock first and consume the condition. For example, C1 waits for data, P inserts an element and signals C1, and C2 reaches take before C1 obtains the lock. An if would let C1 remove from an empty deque. A while makes it wait again. This argument is independent of whether the condition is notEmpty or notFull.",
          "With separate conditions, one successful put can signal a consumer and one successful take can signal a producer. If one shared monitor wait set holds both roles, notifyAll can be simpler for correctness, with extra wake-up cost. Batch changes may need multiple signals or a broadcast. Check exactly how many waiters a state transition could enable."
        ]
      },
      {
        "id": "con-buffer-cancellation",
        "title": "Define termination and verify both edges",
        "paragraphs": [
          "lockInterruptibly lets a cancelled caller exit before entry. Once locked, release in finally. Interrupted waiting should not change the queue unless the operation actually removed or inserted an item. For a closeable buffer, define close under the same lock, wake both wait sets, and include closed in both wait predicates. Decide whether close drains remaining work or discards it, then test the producer and consumer sides.",
          "This is standalone material. Test empty and full branches, FIFO order, interruption and cancellation using small controlled workloads. Use library BlockingQueue for standard production FIFO when its contract fits. A custom condition algorithm requires implementation review and stress testing beyond the demonstration.",
          "A useful interrupt test fills the buffer to capacity, parks a producer at notFull, cancels it and then drains the existing item. The original item must survive, the cancelled item must remain absent, and the restored slot must admit a fresh put. That checks state preservation along the cancellation path."
        ]
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What invariant defines a bounded buffer?",
        "short": "Size stays between zero and capacity.",
        "senior": "I keep the deque and capacity checks under one guard and define FIFO at the removal boundary. Using a separate size field without coherent locking can admit too many items or let a take pass on empty.",
        "followups": [
          {
            "q": "Is capacity checked only when a producer starts?",
            "a": "Recheck under the lock after every wait."
          },
          {
            "q": "Should one consumer mutate the queue outside the lock?",
            "a": "Every conflicting operation follows the same rule."
          }
        ],
        "red": "Check size outside the guard and enqueue afterward."
      },
      {
        "level": "basic",
        "q": "Why use two conditions?",
        "short": "Producers wait for space and consumers wait for data.",
        "senior": "I choose notFull and notEmpty to direct a signal to the role that can use it. Both depend on the same deque, so they must be associated with its lock rather than separate unrelated locks.",
        "followups": [
          {
            "q": "Which condition becomes true after a take?",
            "a": "notFull. After a take there is at least one free slot, so the consumer signals notFull to wake a waiting producer."
          },
          {
            "q": "Who signals notEmpty?",
            "a": "The producer after an insert."
          }
        ],
        "red": "Give each role an independent lock around the same collection."
      },
      {
        "level": "mid",
        "q": "Why wait in a loop?",
        "short": "Awakening does not guarantee the predicate remains true.",
        "senior": "I recheck once the thread reacquires the guard because another consumer can take the item first. The same loop also handles spurious wake-ups without changing buffer state.",
        "followups": [
          {
            "q": "Does a fair lock eliminate spurious wake-ups?",
            "a": "No. Spurious wake-ups can happen with any lock, fair or not, so you must always re-check the condition in a while loop after waking up."
          },
          {
            "q": "What happens when the condition is still false?",
            "a": "Await again or take the defined close/cancel path."
          }
        ],
        "red": "Replace while with if for performance."
      },
      {
        "level": "mid",
        "q": "What does Condition.await release?",
        "short": "Its associated lock while waiting.",
        "senior": "I await only while owning that lock and rely on reacquisition before inspecting the shared state. Other locks a thread owns remain held and can still block participants needed for progress.",
        "followups": [
          {
            "q": "Can await be called outside the lock?",
            "a": "The guard’s ownership is required."
          },
          {
            "q": "Does a signal transfer the lock immediately?",
            "a": "The receiver must reacquire before continuing."
          }
        ],
        "red": "Assume await releases every lock held by the thread."
      },
      {
        "level": "senior",
        "q": "When is notifyAll preferable?",
        "short": "A shared wait set or a transition enabling several different waiters.",
        "senior": "I broadcast when waiters have different predicates that one notification might fail to reach. Explicit separate conditions can use narrower signals and reduce unnecessary wakeups when state changes enable only one peer.",
        "followups": [
          {
            "q": "What must every awakened peer do?",
            "a": "Recheck its own guard predicate."
          },
          {
            "q": "Can all awakened threads take the same item?",
            "a": "Only the first successful guarded take can remove it."
          }
        ],
        "red": "Pick notify at random with unrelated waiters and no predicate loop."
      },
      {
        "level": "senior",
        "q": "What happens if put is interrupted while waiting?",
        "short": "It exits according to the cancellation contract without inserting.",
        "senior": "I propagate interruption to the owner and release the lock if already acquired. A failed acquisition owns no lock, so structuring cleanup after acquire prevents a spurious unlock.",
        "followups": [
          {
            "q": "What if a put already succeeded before interruption?",
            "a": "The item is already admitted. Report its real outcome."
          },
          {
            "q": "How does the caller know which case occurred?",
            "a": "Use a documented outcome and test the failure boundary."
          }
        ],
        "red": "Insert anyway after a cancelled wait."
      },
      {
        "level": "senior",
        "q": "How would you support close?",
        "short": "Guard a closed flag, wake both wait sets and define drain behavior.",
        "senior": "I include closure in the wait predicates instead of relying on more arrivals. On close I wake blocked producers and consumers so they can apply their distinct closed outcomes under the guard.",
        "followups": [
          {
            "q": "What if items remain for a draining close?",
            "a": "Consumers can remove them before reporting termination."
          },
          {
            "q": "Should a closed producer wait forever for space?",
            "a": "Return the defined closed outcome."
          }
        ],
        "red": "Set an unguarded closed flag and never signal."
      },
      {
        "level": "scenario",
        "q": "C1 wakes, then C2 races ahead. What does C1 do?",
        "short": "It reacquires the lock and waits again if empty.",
        "senior": "I test with two consumers and one item so only one successful pop is possible. The waking signal is advisory and does not reserve that element for a specific waiter.",
        "followups": [
          {
            "q": "What prevents a double remove?",
            "a": "One guard plus an empty check after acquire."
          },
          {
            "q": "Can this behavior harm fairness?",
            "a": "Repeated barging can increase one consumer’s wait. Measure if relevant."
          }
        ],
        "red": "Give notification exclusive ownership of the deque item."
      },
      {
        "level": "scenario",
        "q": "A buffer has free space but producers remain parked. Where do you look?",
        "short": "Verify signalling, predicate changes and the lock used.",
        "senior": "I inspect whether take signalled notFull after removing an item and whether producers wait on that condition. I also check pool capacity, since a queued producer that cannot run did not miss a signal.",
        "followups": [
          {
            "q": "What is a useful reproducer?",
            "a": "Fill capacity one, block a put, remove once and assert it proceeds."
          },
          {
            "q": "Can changing capacity require extra wakeups?",
            "a": "Yes if it enables several producers at once."
          }
        ],
        "red": "Poll periodically instead of repairing the protocol."
      },
      {
        "level": "scenario",
        "q": "Why not ship the interview buffer as a drop-in production queue?",
        "short": "It implements only a small subset of lifecycle and performance needs.",
        "senior": "I prefer a maintained queue for standard FIFO and keep any custom predicates narrow. A controlled example proves the exercised ordering and termination paths, while broad cancellation, contention and shutdown require additional testing.",
        "followups": [
          {
            "q": "What might the library already provide?",
            "a": "Timed variants, tested interruptibility and a documented memory contract."
          },
          {
            "q": "What must you still design with a library queue?",
            "a": "Admission, work ownership and application shutdown."
          }
        ],
        "red": "Infer production readiness from one small output."
      }
    ],
    "why": "The bounded buffer is a compact test of condition variables, lost wakeups, capacity invariants and interruption.",
    "visual": "Picture two wait sets guarded by one lock. Taking an item opens a slot and signals a producer. Putting an item makes data available and signals a consumer.",
    "steps": [
      "Producer locks and checks not full",
      "Consumer locks and checks not empty",
      "Wait releases the lock and return reacquires it",
      "Change the deque and signal the relevant wait set",
      "Recheck the predicate before acting"
    ],
    "mistakes": [
      "Using if around a condition wait",
      "Changing buffer state and signalling under different guards",
      "Releasing a lock after an interrupted acquisition that never succeeded"
    ],
    "failures": [
      "A woken consumer observes the last item already taken",
      "Signalling the wrong wait set leaves available work unserved"
    ],
    "tradeoffs": [
      {
        "choice": "Library ArrayBlockingQueue",
        "use": "Standard bounded FIFO handoff fits the use case",
        "avoid": "A problem explicitly requires custom predicates",
        "alternative": "Use one guarded deque and matching Condition queues with targeted tests"
      }
    ],
    "revision": [
      "Hold the lock for size and state checks",
      "Await temporarily releases its associated lock",
      "A signal is permission to recheck",
      "Notify the wait set whose predicate changed",
      "Test capacity one and interruption"
    ],
    "prompt": "Implement capacity one with ReentrantLock, notEmpty and notFull. Trace empty wait, full wait and a competing consumer that takes the opportunity before a signalled peer."
  },
  "con-philosophers": {
    "sections": [
      {
        "id": "con-philosophers-failure",
        "title": "Follow a full circular wait",
        "paragraphs": [
          "With N diners around a table, each needs the forks on both sides. If all five take the left fork first and wait for the right, each requested fork is owned by its neighbor. Draw an arrow from each waiter to the owner of its requested fork. Everyone in the cycle is waiting for a resource that cannot be released until eating completes. Increasing thread count leaves that cycle intact.",
          "The same pattern can happen when booking and refund jobs lock two seat records in client-supplied order. Each single lock prevents simultaneous writes to its own resource while the composition can still deadlock. Opposite acquisition orders create a cycle. Timeouts prevent an individual wait from lasting forever only if failed acquisition releases owned resources and leaves shared state valid."
        ]
      },
      {
        "id": "con-philosophers-ordering",
        "title": "Break the cycle with a common ranking",
        "paragraphs": [
          "Number forks 0 through 4 and require every diner to acquire the smaller ID first. Philosopher 4 needs forks 4 and 0 and must take 0 first. In any chain, a holder waits only for a higher-ranked lock than one it holds. A directed circular wait then implies a strictly increasing chain ending at its starting rank, which is impossible. Apply the order to every helper and exceptional path.",
          "The Java 21 example aligns five workers before acquiring locks, then collects one outcome per diner and verifies all five complete. It uses an interruptible acquisition with nested finally blocks, so failing to take the second lock releases the first. One completed round validates the example and does not prove scheduling fairness, absence of starvation over time, or correctness across separate processes."
        ]
      },
      {
        "id": "con-philosophers-alternatives",
        "title": "Compare deadlock prevention with progress guarantees",
        "paragraphs": [
          "A coordinator could grant both forks atomically, or an admission semaphore could allow only N−1 diners to try for forks at once in the usual circular topology. The latter prevents the all-hold-one cycle, but callers must still hold a permit until their forks are released. Acquire-both with an explicit waiting queue gives the coordinator a place to implement a documented fairness policy.",
          "This is standalone Java material. Repeated meals test more than one liveness trace. Record per-diner completions and oldest wait while varying workload. Timeout and jitter can reduce repeated simultaneous yields without guaranteeing starvation freedom. Give meal operations finite bounds and use a fair admission protocol if that is a requirement.",
          "A resource-rank proof depends on every acquire edge. In a review, include logging callbacks, metrics hooks and error handlers if any can acquire a fork indirectly. A monitoring path that takes the lower-ranked lock while holding the higher-ranked one can re-create the cycle outside the original meal routine."
        ]
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What is the resource in dining philosophers?",
        "short": "Each fork is an exclusive resource shared by adjacent diners.",
        "senior": "I model each fork with one independent lock and require a diner to hold both before eating. That local rule leaves a global deadlock possible if acquisition order follows the circle.",
        "followups": [
          {
            "q": "Can nonadjacent diners eat simultaneously?",
            "a": "Yes when their fork pairs do not overlap."
          },
          {
            "q": "Do five threads require five distinct locks?",
            "a": "Use one guard per exclusive fork in the classic model."
          }
        ],
        "red": "Give every diner its own private copy of the same fork."
      },
      {
        "level": "basic",
        "q": "How does the standard deadlock occur?",
        "short": "Everyone holds one fork and asks for the fork held by a neighbor.",
        "senior": "I trace all diners obtaining the left fork before any can get the right. No thread can release under its normal completion path, which closes the wait-for cycle.",
        "followups": [
          {
            "q": "Would more executor workers repair it?",
            "a": "They do not release already owned resources."
          },
          {
            "q": "What can a thread dump show?",
            "a": "Each waiting thread and current owner."
          }
        ],
        "red": "Diagnose the cycle as a lack of CPU."
      },
      {
        "level": "mid",
        "q": "Why does lower-ID-first help?",
        "short": "An increasing acquisition chain cannot loop.",
        "senior": "I define one total order and enforce it across both normal calls and helpers. A reverse-order caller reintroduces an edge that can close the cycle despite well-behaved peers.",
        "followups": [
          {
            "q": "How does the wraparound diner acquire?",
            "a": "Fork 0 before fork 4."
          },
          {
            "q": "Should IDs change while held?",
            "a": "Ordering must remain stable."
          }
        ],
        "red": "Pick a different ordering per call."
      },
      {
        "level": "mid",
        "q": "How can N minus one permits help?",
        "short": "At least one diner stays outside the classic hold-one cycle.",
        "senior": "I acquire admission before the first fork and keep the permit until both are released. This prevents all participants from forming the full circle under the standard topology, while fairness and release paths still need a contract.",
        "followups": [
          {
            "q": "Where should the permit be released?",
            "a": "After releasing owned forks."
          },
          {
            "q": "Does the rule generalize to arbitrary resource graphs automatically?",
            "a": "No. Prove it for the actual topology."
          }
        ],
        "red": "Let diners obtain a fork before entering the admission gate."
      },
      {
        "level": "senior",
        "q": "Does deadlock freedom imply fairness?",
        "short": "An acyclic acquisition rule still allows a diner to wait repeatedly.",
        "senior": "I prove deadlock freedom with ordering and assess starvation separately using wait age and per-diner outcomes. A fair guard or waiter policy can improve scheduling behavior, but the work itself must also be finite.",
        "followups": [
          {
            "q": "What does a finite one-round run prove?",
            "a": "All diners completed that exercised round."
          },
          {
            "q": "What measurement reveals unequal progress?",
            "a": "Per-diner wait and completion distributions."
          }
        ],
        "red": "Prove starvation freedom from one successful run."
      },
      {
        "level": "senior",
        "q": "What if taking the second fork is interrupted?",
        "short": "Release the first and report or propagate interruption.",
        "senior": "I place each finally after its corresponding successful acquire. The interrupted diner must leave both the locks and any admission permit in a valid state so peers can continue.",
        "followups": [
          {
            "q": "What if the first acquire fails?",
            "a": "No fork is owned and none should be released."
          },
          {
            "q": "Can timeout happen after mutation?",
            "a": "Stage mutation only after both acquisitions or define rollback."
          }
        ],
        "red": "Always release both forks even if the second was never acquired."
      },
      {
        "level": "senior",
        "q": "How does a centralized waiter change the design?",
        "short": "One owner decides when both resources can be granted.",
        "senior": "I make acquisition of the pair an atomic admission decision, removing the hold-one protocol. A central waiter can improve fairness but adds contention and explicit cancellation of queued requests.",
        "followups": [
          {
            "q": "Will independent pairs be unnecessarily serialized?",
            "a": "Keep assignment atomic but allow disjoint active grants."
          },
          {
            "q": "What should the waiter record?",
            "a": "Requested pair, queue position and deadline."
          }
        ],
        "red": "Hold the coordinator lock for the whole meal."
      },
      {
        "level": "scenario",
        "q": "Five diners retry tryLock simultaneously. They never eat. Why?",
        "short": "Symmetric retries can livelock.",
        "senior": "I inspect completed meals versus retry events and break the symmetry with ordered acquisition or an arbitrator. Jitter can lower repeated collisions but should be bounded and is not proof of fairness.",
        "followups": [
          {
            "q": "What would distinguish this from deadlock?",
            "a": "Fork ownership keeps changing."
          },
          {
            "q": "What should each failed attempt do first?",
            "a": "Release any held fork and preserve state."
          }
        ],
        "red": "Retry faster on every failure."
      },
      {
        "level": "scenario",
        "q": "One diner eats much less than others with an ordered protocol. What changes?",
        "short": "Audit admission fairness and long ownership independently.",
        "senior": "I inspect whether newcomers repeatedly win either required fork and measure hold durations. A waiter can coordinate bounded turns across pairs when individual lock fairness is too weak to meet the product requirement.",
        "followups": [
          {
            "q": "Does fair acquisition of one fork guarantee both quickly?",
            "a": "No. The second dependency and scheduler also matter."
          },
          {
            "q": "What test should run?",
            "a": "A sustained workload with per-diner deadlines and counts."
          }
        ],
        "red": "Remove ordering to make the unlucky diner faster."
      },
      {
        "level": "scenario",
        "q": "A test checks all five reach the start barrier. Did it verify the solution?",
        "short": "Arrival alone does not verify meals or termination.",
        "senior": "I join or collect every diner’s final outcome and bound the run. A correct start gate only aligns the trial, so the test needs separate assertions on acquisition, completion and cleanup.",
        "followups": [
          {
            "q": "What if a diner errors before reporting?",
            "a": "The associated Future should expose failure."
          },
          {
            "q": "What can be deterministic?",
            "a": "Total successful meals, not global meal order."
          }
        ],
        "red": "Assert the start count and skip result checks."
      }
    ],
    "why": "Dining philosophers makes ownership cycles visible and forces you to distinguish deadlock freedom from fairness.",
    "visual": "Draw a circle of forks with each philosopher owning one. Add a request arrow to the next fork, then redraw every acquisition arrow from smaller to larger fork ID.",
    "steps": [
      "Each diner needs two adjacent forks",
      "Uniform left-first acquisition can create a cycle",
      "Acquire the lower-numbered fork first on every path",
      "Release in reverse order",
      "Check meals per diner to assess fairness"
    ],
    "mistakes": [
      "Using left-first order for everyone in a cycle",
      "Assuming random retry provides a fairness proof",
      "Leaking the first fork on interruption during the second acquire"
    ],
    "failures": [
      "All diners hold one fork and none progresses",
      "One diner finishes repeatedly while a neighbor continues waiting"
    ],
    "tradeoffs": [
      {
        "choice": "Global fork order",
        "use": "Resources have stable IDs and calls can follow one order",
        "avoid": "Stronger fairness or admission policies are required",
        "alternative": "Use an explicit arbitrator or ordered queue with bounded meal durations"
      }
    ],
    "revision": [
      "Model each fork as one exclusive resource",
      "Lock ordering removes circular wait",
      "Release partial acquisitions",
      "A waiter or N minus one gate can break the full cycle",
      "Test fairness separately from deadlock freedom"
    ],
    "prompt": "Trace five diners where everyone gets one fork. Repair it using increasing fork order, then explain what remains unproved about repeated meals."
  },
  "con-oddeven": {
    "sections": [
      {
        "id": "con-oddeven-turn",
        "title": "Encode turn as a guarded predicate",
        "paragraphs": [
          "Use one shared next counter initialized to one and one monitor protecting the counter and result. The odd worker proceeds when next is odd and still in range. Its peer proceeds on an even value. A worker waiting for the other parity uses Object.wait in a while loop while holding the same monitor. wait releases the monitor and reacquires it before return, so each candidate must re-check the value.",
          "Start the even worker first with next=1. It waits for an even turn. The odd worker appends 1, increments next to 2 and calls notifyAll before releasing the monitor. Even reacquires, checks 2, then appends it. Output order follows the guarded state transition, while the start order can be arbitrary. The supplied Java example appends to a list under the guard and prints it only after both workers join."
        ]
      },
      {
        "id": "con-oddeven-terminal",
        "title": "Put completion and cancellation in both predicates",
        "paragraphs": [
          "After the final append, increment next past the limit and wake any waiter. Both wait predicates must terminate when next exceeds N. For N=1, the even worker may still be waiting while odd prints the only number. The final notification gives it a chance to recheck and exit. Signals have no future memory, so an arriving caller also checks the predicate before waiting.",
          "If one worker is interrupted while waiting, set a shared cancellation flag while holding the guard and wake the surviving peer. Restore interruption when reporting it without propagating the exception. Without a shared cancellation outcome, the other worker can wait indefinitely for turns it will never receive. For production handling, distinguish normal completion, partial output and cancellation."
        ]
      },
      {
        "id": "con-oddeven-evidence",
        "title": "Check progress and make slow output explicit",
        "paragraphs": [
          "This is standalone Java practice. Test N=0, N=1, N=2 and a larger odd limit by asserting the complete sequence and joining both workers. Use a diagnostic timeout in a test runner to detect hangs. Never use sleep for synchronization or assume console interleaving proves reliable memory ordering. A list collected under the guard makes output deterministic in one JVM and avoids letting console I/O dominate the lesson.",
          "For real slow output, one sink can emit the accumulated ordered sequence outside the monitor. Alternatively, send committed sequence entries to a bounded serialized writer and handle backlog explicitly. The model neither controls a remote sink nor provides exactly-once output against an I/O failure. Define which state commits the turn and which effect confirms external delivery.",
          "Test cancellation independently by having one worker announce that it reached the wait branch before interrupting it. Both workers should finish, and the resulting output must be a consecutive prefix. A test that interrupts an arbitrary worker after a timer fires may accidentally exercise only normal completion."
        ]
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "Which state decides the next worker?",
        "short": "One shared next counter and its parity.",
        "senior": "I guard the counter and output together so advancing a turn corresponds to one append. Two separate counters can independently believe they own the same turn without a shared ordering rule.",
        "followups": [
          {
            "q": "Which parity begins at one?",
            "a": "Odd. The counter starts at one, so the odd-printing thread goes first and then hands the turn to the even thread."
          },
          {
            "q": "What if even starts first?",
            "a": "It waits until the predicate permits an even value."
          }
        ],
        "red": "Sleep the even worker and assume odd ran."
      },
      {
        "level": "basic",
        "q": "Why append under the guard in this model?",
        "short": "Output ordering and turn advancement belong to one transition.",
        "senior": "I record the item before exposing the next turn, which makes the output reflect the accepted order. For slow I/O I would serialize emission separately rather than hold the coordination lock across it.",
        "followups": [
          {
            "q": "Does a final synchronized print prove which worker produced it?",
            "a": "The guarded transition or captured worker metadata shows that."
          },
          {
            "q": "How do you observe results safely after execution?",
            "a": "Join both workers before reading the list."
          }
        ],
        "red": "Increment the turn and let workers print later in arbitrary order."
      },
      {
        "level": "mid",
        "q": "Why use while before wait?",
        "short": "A notification may arrive without the required parity or terminal state.",
        "senior": "I re-evaluate after monitor reacquisition because a wakeup can be spurious or reflect another event. Checking again also catches cancellation and final completion without an extra append.",
        "followups": [
          {
            "q": "Does notifyAll reserve the next value?",
            "a": "No. It makes waiters eligible to recheck."
          },
          {
            "q": "What happens when the limit has been reached?",
            "a": "Exit the loop. Each thread checks the limit after waking up, stops printing and still notifies the other thread so it can exit too."
          }
        ],
        "red": "Use if and append immediately after every wakeup."
      },
      {
        "level": "mid",
        "q": "How does N=1 finish both threads?",
        "short": "Odd emits one, advances past the limit and wakes its peer.",
        "senior": "I include completion in both wait predicates and alert the peer when advancing past the limit. Otherwise the even worker can wait for an even turn that will never exist.",
        "followups": [
          {
            "q": "What should N=0 do?",
            "a": "Both exit without output."
          },
          {
            "q": "Does a worker arriving late need a previous notification?",
            "a": "No. It reads terminal state before waiting."
          }
        ],
        "red": "Return immediately after the last append without notifying."
      },
      {
        "level": "senior",
        "q": "What is the cancellation policy?",
        "short": "Publish shared cancellation and wake the surviving worker.",
        "senior": "I cancel under the same monitor and preserve the interrupt signal for the interrupted task’s owner. Without the shared flag, the peer may keep waiting for a parity whose worker exited.",
        "followups": [
          {
            "q": "How should partial output be treated?",
            "a": "Return or record a distinct cancelled outcome."
          },
          {
            "q": "Is interrupt alone persistent across threads?",
            "a": "It affects the target thread only."
          }
        ],
        "red": "Catch the exception and silently leave the peer parked."
      },
      {
        "level": "senior",
        "q": "Does volatile next suffice?",
        "short": "Visibility alone does not order a compound append-and-advance operation.",
        "senior": "I use a lock and condition wait for an ordinary blocking solution. An atomic turn design is possible with a separate protocol for ordered emission and cancellation, but volatile polling alone can burn CPU and leave those obligations open.",
        "followups": [
          {
            "q": "Could an atomic integer choose a winner?",
            "a": "It can commit a scalar transition with proper CAS."
          },
          {
            "q": "What key failure still needs handling?",
            "a": "Wake or release a peer on cancellation and completion."
          }
        ],
        "red": "Add volatile and expect correct ordered output automatically."
      },
      {
        "level": "senior",
        "q": "Can a semaphore solve it?",
        "short": "Two permits initialized for odd and even can model handoff.",
        "senior": "I allow the initial owner one permit and release the peer only after a successful turn. Completion and interruption still need a stop protocol so a surviving waiter does not block forever.",
        "followups": [
          {
            "q": "How should the initial permit counts look?",
            "a": "Odd one, even zero for a one-started sequence."
          },
          {
            "q": "When should a peer check termination?",
            "a": "After waking and before attempting another append."
          }
        ],
        "red": "Release arbitrary extra permits on every loop."
      },
      {
        "level": "scenario",
        "q": "A test prints correctly but fails to exit. What do you check?",
        "short": "Check terminal notifications and both joins.",
        "senior": "I inspect whether a worker finished the last value while the other was still waiting on parity. Final output can be correct while one thread is stranded, so I assert bounded termination too.",
        "followups": [
          {
            "q": "Which small test commonly exposes it?",
            "a": "N=1. With a limit of one the even thread never gets a number to print, so it shows quickly whether it can still notice the end and exit."
          },
          {
            "q": "What state should the waiting predicate include?",
            "a": "Turn, cancellation and whether next is in range."
          }
        ],
        "red": "Declare success from console output alone."
      },
      {
        "level": "scenario",
        "q": "The even worker starts first and nothing prints. Is that expected?",
        "short": "It should wait until the odd worker advances the first turn.",
        "senior": "I trace whether both workers are able to run and whether wait frees the shared monitor. If the odd worker is queued on a single-thread pool occupied by even, the execution arrangement prevents progress.",
        "followups": [
          {
            "q": "What does Thread.sleep do with the held monitor?",
            "a": "It keeps ownership while sleeping."
          },
          {
            "q": "What design can avoid pool starvation here?",
            "a": "Give both parties a real path to execute."
          }
        ],
        "red": "Sleep while holding the monitor until the other thread prints."
      },
      {
        "level": "scenario",
        "q": "How would you handle two slow output destinations?",
        "short": "Commit the ordered sequence before coordinating real delivery.",
        "senior": "I use a serialized writer or explicit sequencing outside the short guard. External sinks can fail or time out after receiving a value, so a separate delivery and retry policy is needed to preserve the desired observable behavior.",
        "followups": [
          {
            "q": "Can two independent sinks observe completion in the same order automatically?",
            "a": "Only under a protocol that constrains both."
          },
          {
            "q": "What is the local example evidence?",
            "a": "Ordered in-memory state and clean termination."
          }
        ],
        "red": "Hold the same monitor across unbounded remote calls."
      }
    ],
    "why": "Alternating odd and even values tests condition predicates, visibility, completion and cancellation in a small program.",
    "visual": "Picture one turn counter and two workers. Only the worker whose parity matches can append the next value, then it wakes the peer to recheck.",
    "steps": [
      "Both workers read the guarded next counter",
      "Only the matching parity may append and advance",
      "Signal while holding the guard",
      "Peer reacquires and rechecks its condition",
      "At the limit or on cancellation wake both and join"
    ],
    "mistakes": [
      "Using independent counters with sleep to guess order",
      "Waiting on a condition with if",
      "Exiting at the final value without waking the other worker"
    ],
    "failures": [
      "The even worker waits forever when the limit is one",
      "A woken worker prints in the wrong order when the predicate changed before acquire"
    ],
    "tradeoffs": [
      {
        "choice": "One guarded counter",
        "use": "Strict alternation is the application invariant",
        "avoid": "Output has costly I/O that should not occupy the shared lock",
        "alternative": "Commit to a serialized result buffer and let one writer emit it outside the guard"
      }
    ],
    "revision": [
      "Keep one shared next value",
      "Use a while predicate",
      "Advance and signal under the same guard",
      "Handle terminal and cancelled states",
      "Test the entire sequence and both worker lifetimes"
    ],
    "prompt": "Implement two workers that append 1 through N in order and stop even if one is interrupted. Trace N=0, N=1 and N=2 before reviewing N=5."
  }
};
