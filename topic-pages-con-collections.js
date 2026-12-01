export const collectionsPages = {
  "con-chm": {
    "sections": [
      {
        "id": "con-chm-contract",
        "title": "Choose an atomic map operation",
        "paragraphs": [
          "ConcurrentHashMap supports thread-safe individual reads and updates. A get followed by a put still has a gap. Use putIfAbsent to insert one initial mapping or compute/merge for a short per-key change. Retrievals generally do not lock the whole map, and a non-null retrieval for a key bears a happens-before relation with the insertion or update that produced it. Null keys and values are not allowed. Mutable objects stored as values still need their own synchronization.",
          "Let T1 and T2 both see that seat A1 is absent. If both use put afterward, the later write wins and both applications could report success. With putIfAbsent, T1 observes the null previous mapping and wins. T2 gets the installed value and reports conflict. This is useful for an in-process decision. An update to seat B2 or a payment provider is outside that atomic map operation."
        ]
      },
      {
        "id": "con-chm-bins",
        "title": "Understand the performance model without depending on it",
        "paragraphs": [
          "A JDK 21 implementation hashes keys into bins. Empty-bin insertion can take an atomic fast path. Contended updates may synchronize on a bin, and heavily colliding bins can use tree structures when implementation conditions are met. Resizing and treeification details are implementation-specific. Interview answers should rely on Java API contracts for correctness and use profiling to diagnose contention.",
          "T1 starts a long computeIfAbsent to load an expensive service response. T2 updating the same key must wait on the computation, and colliding updates can also be delayed. Keep mapping functions short and independent of other modifications to the map. A common alternative computes outside the map and uses a conditional publication, or stores a controlled future with clear error and expiry policy."
        ]
      },
      {
        "id": "con-chm-aggregate",
        "title": "Decide when a snapshot is required",
        "paragraphs": [
          "The iterator is weakly consistent. It can reflect some changes while iteration continues, and it does not promise a fixed snapshot at the moment the iteration started. During updates, results such as size can be useful estimates for monitoring without making them a reliable predicate for admitting the next request. A separate capacity gate can atomically own admission.",
          "ConcurrentHashMap is mentioned in later notes. Bins, trees and compute methods are standalone material here. For a dashboard, tolerating concurrent changes is fine. For moving ownership from A1 to B2 as one logical action, enforce a shared transaction or lock. Two correct per-key operations can still leave an observer seeing both mapped or neither mapped during the move.",
          "For many independent per-key counters, consider computeIfAbsent with a LongAdder and keep the update operation narrowly scoped. Treat a concurrently computed sum as a metric rather than authorization to issue the next limited ticket. A unique winner still needs a conditional operation that owns that rule."
        ]
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What does ConcurrentHashMap make safe?",
        "short": "Its documented individual operations and specified compound methods.",
        "senior": "I treat the map as the synchronization boundary for each mapping. A second map entry or a mutable field inside a value needs a separate invariant and cannot inherit that guarantee.",
        "followups": [
          {
            "q": "Are null keys supported?",
            "a": "No. Null values are rejected as well."
          },
          {
            "q": "Can get run concurrently with writes?",
            "a": "Yes, under the documented visibility rules."
          }
        ],
        "red": "Treat the entire application as thread-safe because the data structure is concurrent."
      },
      {
        "level": "basic",
        "q": "How does putIfAbsent help?",
        "short": "One caller inserts if the key has no current mapping.",
        "senior": "I use its return value as the admission result for one key. Separate get and put cannot serve as a claim, since both threads may observe absence before either writes.",
        "followups": [
          {
            "q": "What indicates successful insertion?",
            "a": "A null previous result."
          },
          {
            "q": "Can another worker remove it later?",
            "a": "Yes, if the application protocol allows removal."
          }
        ],
        "red": "Report success based on the earlier get."
      },
      {
        "level": "mid",
        "q": "What does computeIfAbsent run atomically?",
        "short": "Finding or conditionally establishing a mapping for one key.",
        "senior": "I keep the mapping function short and avoid map updates from it. Long I/O can serialize same-key work and sometimes stall colliding updates, so I separate dependency ownership from map computation.",
        "followups": [
          {
            "q": "Does a null computed result store a mapping?",
            "a": "No. If the mapping function returns null, computeIfAbsent stores nothing and returns null, so the key stays absent."
          },
          {
            "q": "What if the function throws?",
            "a": "The computed mapping is not established by that call."
          }
        ],
        "red": "Call several services inside every mapping function."
      },
      {
        "level": "mid",
        "q": "Is its iterator a consistent snapshot?",
        "short": "It is weakly consistent.",
        "senior": "I use iteration for informational views that tolerate concurrent changes. When I need one fixed view across entries, I establish a separate snapshot boundary because the iterator can observe states from different times.",
        "followups": [
          {
            "q": "Does it throw ConcurrentModificationException for concurrent updates?",
            "a": "Its iterators are designed to tolerate those updates."
          },
          {
            "q": "Is size a safe capacity reservation?",
            "a": "No, admission needs its own atomic operation."
          }
        ],
        "red": "Choose the next action using a concurrent size snapshot alone."
      },
      {
        "level": "senior",
        "q": "Why mention bins and tree nodes?",
        "short": "They help explain observed contention and hash-collision costs.",
        "senior": "I separate the documented API from JDK implementation choices. A good hash distribution can lower shared-bin contention, while a tree structure does not make one hot key concurrently writable.",
        "followups": [
          {
            "q": "Can application correctness rely on treeification details?",
            "a": "No. They are implementation details."
          },
          {
            "q": "What helps identify skew?",
            "a": "Key frequency and contention profiles."
          }
        ],
        "red": "Assume all updates are fully lock-free."
      },
      {
        "level": "senior",
        "q": "How do you update a value object safely?",
        "short": "Replace an immutable value atomically or protect its mutable state.",
        "senior": "I prefer computing a new immutable value under the mapping operation. Mutating an exposed List can still race with readers outside the map’s update protocol even if its reference never changes.",
        "followups": [
          {
            "q": "How can a reader hold a stable view?",
            "a": "Use one immutable value reference."
          },
          {
            "q": "Does final on the List field fix its mutation safety?",
            "a": "No. The List itself is still mutable."
          }
        ],
        "red": "Store ArrayList and let arbitrary threads add without a guard."
      },
      {
        "level": "senior",
        "q": "How do you transfer between two keys?",
        "short": "Use a separate cross-key invariant with one commit boundary.",
        "senior": "I put the transfer behind a shared lock, ordered key guards or a datastore transaction as appropriate. Per-key compute cannot make the debit and credit visible together, so intermediate states otherwise escape.",
        "followups": [
          {
            "q": "When do ordered key guards help?",
            "a": "When unrelated keys should still proceed concurrently."
          },
          {
            "q": "What must every reader know?",
            "a": "Which boundary guarantees a coherent two-key view."
          }
        ],
        "red": "Nest compute calls and assume transactions across keys."
      },
      {
        "level": "scenario",
        "q": "Two requests still confirm the same key. What do you inspect?",
        "short": "Look for a check-then-act gap or uncoordinated removal.",
        "senior": "I verify whether the success path uses the return of an atomic mapping operation. I also check unsafe recreation and multiple JVMs, since a local map can only mediate participants sharing it.",
        "followups": [
          {
            "q": "What test reveals conflicting replies?",
            "a": "Force overlapping claims and assert one success with the same stored owner."
          },
          {
            "q": "Can separate maps enforce one global booking?",
            "a": "Use the authoritative shared store for that guarantee."
          }
        ],
        "red": "Add synchronized only around logging."
      },
      {
        "level": "scenario",
        "q": "A hot-key cache loader blocks unrelated work. What changes?",
        "short": "Keep long I/O outside the mapping lock or track it explicitly.",
        "senior": "I use a short per-key insertion of an owned pending result and execute loading within a bounded policy. Failed or abandoned loads need expiry or removal by identity so live requests do not wait on a stale future.",
        "followups": [
          {
            "q": "How can removal race with replacement?",
            "a": "Remove only the mapping you own."
          },
          {
            "q": "What limits concurrent distinct loads?",
            "a": "An independent executor or dependency admission gate."
          }
        ],
        "red": "Start unbounded independent fetches for all misses."
      },
      {
        "level": "scenario",
        "q": "A summary uses map.size to ensure at most 100 jobs. What is wrong?",
        "short": "It observes size without reserving capacity.",
        "senior": "I reserve capacity with a semaphore or a guarded admission structure before storing the job. If insertion fails I release the reservation, since reading a concurrent count cannot protect a later insert.",
        "followups": [
          {
            "q": "How do two callers both exceed the cap?",
            "a": "Both observe 99 before either adds."
          },
          {
            "q": "Which result should report overload?",
            "a": "The failed atomic reservation."
          }
        ],
        "red": "Catch excess jobs after accepting and confirming them."
      }
    ],
    "why": "A concurrent map gives useful per-key operations while leaving compound application invariants and mutable values to your design.",
    "visual": "Draw buckets with unrelated keys proceeding independently. Circle one key’s compute call as its update boundary, then sketch two-key transfer outside the circle.",
    "steps": [
      "Key hashes to a bin",
      "Per-key operation validates the existing mapping",
      "Mapping is updated atomically",
      "Independent scans can see a changing collection"
    ],
    "mistakes": [
      "Assuming containsKey plus put is atomic",
      "Running blocking provider I/O inside computeIfAbsent",
      "Mutating a plain value object concurrently just because the map is concurrent"
    ],
    "failures": [
      "One hot key or colliding bin serializes updates",
      "A bulk size check admits too much work when the map changes concurrently"
    ],
    "tradeoffs": [
      {
        "choice": "ConcurrentHashMap",
        "use": "Independent keys need safe concurrent lookup and update",
        "avoid": "Correctness requires atomic changes across keys or a globally consistent snapshot",
        "alternative": "Use a higher-level guard or immutable snapshots"
      }
    ],
    "revision": [
      "Prefer per-key atomic operations for per-key invariants",
      "Null keys and values are rejected",
      "Iteration is weakly consistent",
      "Value objects have independent thread safety",
      "Profile skew before relying on implementation internals"
    ],
    "prompt": "Model one booking attempt per key, then add a second key that must be updated together. Explain which part the map owns and which part needs another guard."
  },
  "con-bq": {
    "sections": [
      {
        "id": "con-bq-operations",
        "title": "Choose the method by the caller’s deadline",
        "paragraphs": [
          "BlockingQueue defines useful families of operations. put and take wait interruptibly for space or data. offer returns false if it cannot insert immediately, and the timed overload waits up to a limit. poll returns null when no element is available and also has a timeout variant. add can throw if capacity is unavailable. Choose a method whose outcome your caller can report and test.",
          "With a capacity-one queue containing request 7, offer(8) returns false. A worker calling take removes 7 and enables a future admission. A producer blocked in put(8) can then proceed. An unbounded queue might make the immediate failure disappear while admitting work long after request deadlines. Observe backlog age and choose capacity from the workload rather than simply allocating more memory."
        ]
      },
      {
        "id": "con-bq-handoff",
        "title": "Publish the element and track the result separately",
        "paragraphs": [
          "For BlockingQueue, actions before insertion happen-before actions after access or removal of that element in another thread. Construct an immutable job with the necessary inputs, then hand it off. The consumer’s processing result still needs its own Future, response or acknowledgement. A message merely leaving the queue is an execution milestone, not a proof of success.",
          "If the producer publishes mutable job 7 and changes its destination after put, the consumer may have acted on the original input. Put does not order future mutations. Construct before insertion and transfer ownership, or use a shared state protocol when mutation is expected. The in-process example linked here shows an ordered handoff and shutdown marker, not durable delivery across failures."
        ]
      },
      {
        "id": "con-bq-shutdown",
        "title": "Keep both sides of the queue live",
        "paragraphs": [
          "BlockingQueue has no universal close operation. Use explicit cancellation or a typed termination marker after every producer has stopped adding work. Supply enough markers for consumers in a multi-consumer design, or use another coordinated stop protocol. Interrupt blocked workers during cancellation and bound shutdown waits. FIFO ordering refers to the queue, so multiple consumers can complete out of order.",
          "This is standalone material. For sustained overload, apply a bounded wait or rejection near the producer and keep reliable consumer capacity. In a fixed pool, all workers executing blocked producers can prevent a queued consumer from ever running. Separate roles or make their ownership explicit. Test full, empty, failure and termination paths instead of using a single happy batch.",
          "Compare ArrayBlockingQueue with LinkedBlockingQueue created with an explicit capacity. The array allocates fixed slots, while the linked queue has per-element node costs and different contention characteristics. A SynchronousQueue instead hands off directly without storing a backlog. Benchmark the actual payload and producer-to-consumer mix."
        ]
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "How does put differ from offer?",
        "short": "put can wait for space, while plain offer returns an immediate outcome.",
        "senior": "I match submission to the caller’s deadline and handle full capacity explicitly. Blocking producers without a limit can move the backlog into open requests rather than removing overload.",
        "followups": [
          {
            "q": "What does timed offer return on expiry?",
            "a": "False. A timed offer returns false if no space became free before the timeout, instead of throwing an exception."
          },
          {
            "q": "Which operation throws on a full bounded queue?",
            "a": "add can throw IllegalStateException."
          }
        ],
        "red": "Use put and assume it always returns immediately."
      },
      {
        "level": "basic",
        "q": "What does take do on an empty queue?",
        "short": "It waits for an element or interruption.",
        "senior": "I use take in an interruptible consumer loop with owned shutdown. An empty queue means no current work, so I need another signal to distinguish idle from permanently finished.",
        "followups": [
          {
            "q": "Which operation can return null?",
            "a": "poll when there is no element."
          },
          {
            "q": "Can null be a sentinel element?",
            "a": "BlockingQueue does not permit null elements."
          }
        ],
        "red": "Treat every empty observation as queue shutdown."
      },
      {
        "level": "mid",
        "q": "What memory guarantee accompanies insertion?",
        "short": "Pre-insertion actions happen-before later access or removal of the element.",
        "senior": "I build a complete immutable job before enqueueing it and transfer ownership to the consumer. A later producer mutation would need its own ordering and can race with processing.",
        "followups": [
          {
            "q": "Does removal publish completion back to the producer?",
            "a": "Require a separate result or acknowledgement."
          },
          {
            "q": "Can the queue preserve a mutable job’s future state?",
            "a": "No. Define an additional synchronization protocol."
          }
        ],
        "red": "Modify a published request from both sides without a guard."
      },
      {
        "level": "mid",
        "q": "Does FIFO promise completion order?",
        "short": "It orders removals, while concurrent handlers can finish in a different order.",
        "senior": "I distinguish dispatch from completion in the contract. If results must appear ordered, use one relevant consumer or sequence results, because slow work can finish after work removed later.",
        "followups": [
          {
            "q": "What if ordering is per account?",
            "a": "Partition by account or order effects per key."
          },
          {
            "q": "How do you test completion inversion?",
            "a": "Block the first handler and let the next one finish."
          }
        ],
        "red": "Assert completion order with many independent consumers and no sequencing."
      },
      {
        "level": "senior",
        "q": "How do you size a bounded queue?",
        "short": "Use consumer throughput, queue-age targets and memory cost under load.",
        "senior": "I choose a queue that absorbs useful bursts without keeping work past its deadlines. A giant queue hides rejection while adding latency, so I observe both admission failures and oldest waiting age.",
        "followups": [
          {
            "q": "What input matters beyond item count?",
            "a": "Payload size and service-time distribution."
          },
          {
            "q": "When might zero buffering fit?",
            "a": "Direct handoff when queued work would be obsolete."
          }
        ],
        "red": "Size it only from available heap."
      },
      {
        "level": "senior",
        "q": "How do you shut down the consumers?",
        "short": "Stop producers and drain or cancel with an explicit protocol.",
        "senior": "I choose whether accepted work must finish before signalling end. A single poison pill placed too early or consumed by only one worker can strand work or leave other workers blocked.",
        "followups": [
          {
            "q": "How do you stop waiting immediately?",
            "a": "Interrupt owned consumers under the cancellation policy."
          },
          {
            "q": "How do you distinguish a marker from valid work?",
            "a": "Use a typed message."
          }
        ],
        "red": "Send a null and let every worker somehow observe it."
      },
      {
        "level": "senior",
        "q": "What if a caller ignores false from offer?",
        "short": "Work was rejected and its outcome becomes ambiguous to the caller.",
        "senior": "I return a defined overload result or retry only within the owned deadline. Reporting success after a failed admission loses the task without giving the user a recoverable state.",
        "followups": [
          {
            "q": "Can the same request key be used on retry?",
            "a": "Yes under the operation’s idempotency contract."
          },
          {
            "q": "Should every rejection retry immediately?",
            "a": "Bound retries and avoid amplifying saturation."
          }
        ],
        "red": "Swallow the result of offer."
      },
      {
        "level": "scenario",
        "q": "Producers block and no consumer runs. Where do you look?",
        "short": "Compare pool capacity with queued consumers and blocked producer slots.",
        "senior": "I map which work can release queue capacity. If all workers are blocked on put and the consumers are queued on their pool, separate their ownership or schedule a guaranteed consumer path.",
        "followups": [
          {
            "q": "Does an unbounded queue remove the bottleneck?",
            "a": "It postpones it and can exhaust memory."
          },
          {
            "q": "What smoke test is useful?",
            "a": "Fill a tiny queue and require an independent consumer to free a slot."
          }
        ],
        "red": "Increase queue size while keeping the execution cycle."
      },
      {
        "level": "scenario",
        "q": "There are 500 queued items and CPU is low. What's happening?",
        "short": "Consumers may be waiting on I/O, resources or locks.",
        "senior": "I correlate oldest queue age with active consumer stacks and downstream limits. Adding consumers without capacity can create more concurrent blocked work, so I fix the bottleneck or shed obsolete items.",
        "followups": [
          {
            "q": "Which timeout becomes important?",
            "a": "The item’s end-to-end deadline."
          },
          {
            "q": "What does normal queue size conceal?",
            "a": "An old item that was never processed."
          }
        ],
        "red": "Use CPU utilization alone to accept more work."
      },
      {
        "level": "scenario",
        "q": "A worker takes an item and then crashes. Was it delivered?",
        "short": "It was removed from local memory with no automatic replay guarantee.",
        "senior": "I record execution outcome separately or choose durable handoff for work that must survive the process. An in-memory blocking queue cannot reconstruct removed work after a crash.",
        "followups": [
          {
            "q": "Can an idempotent handler help replay?",
            "a": "Yes, given another source that can actually replay."
          },
          {
            "q": "Where do you define acknowledgement?",
            "a": "At the durable workflow boundary required by the product."
          }
        ],
        "red": "Assume take means the business effect happened."
      }
    ],
    "why": "BlockingQueue questions test capacity, publication and lifecycle. A queue transfers work between threads only as safely as the policy surrounding it.",
    "visual": "Draw a bounded row of slots with two wait sets. Producers wait when all slots are owned and consumers wait when the last slot is empty.",
    "steps": [
      "Producer constructs an immutable message",
      "put or offer reserves a queue slot",
      "Consumer takes the message",
      "Consumer handles the payload and reports its result"
    ],
    "mistakes": [
      "Using an unbounded queue as an overload strategy",
      "Treating rejection or a timed-out offer as success",
      "Inserting null as a shutdown signal"
    ],
    "failures": [
      "Growing queue age outlives client deadlines",
      "Producers and consumers share a pool whose workers all block on the wrong side of the queue"
    ],
    "tradeoffs": [
      {
        "choice": "ArrayBlockingQueue",
        "use": "FIFO handoff needs fixed capacity and predictable allocation",
        "avoid": "The producer needs richer priority or ownership constraints",
        "alternative": "Choose the queue policy separately and keep admission bounded"
      }
    ],
    "revision": [
      "put and take can block",
      "offer and poll have nonblocking or timed forms",
      "Queue handoff publishes prior writes",
      "Null is not a valid queued element",
      "Shutdown needs an explicit protocol"
    ],
    "prompt": "Trace a capacity-one queue with two producers and a consumer. Show put, timed offer and take. Explain what happens when the consumer stops."
  },
  "con-pc": {
    "sections": [
      {
        "id": "con-pc-ownership",
        "title": "Separate arrival, work and result",
        "paragraphs": [
          "The producer owns validating input and deciding whether to admit it. The buffer owns the handoff and its capacity. The consumer owns processing an accepted item and reporting its outcome. This division absorbs short bursts, while sustained arrival above processing rate necessarily creates wait, rejection or backlog. Queue age should therefore influence the admission choice.",
          "In one JVM a producer places item 7 in a capacity-one buffer and has to wait to put 8 if it arrives before the consumer removes 7. The consumer takes 7 and frees a slot as processing starts. The next producer can proceed even though 7 may still fail. Track in-flight capacity separately if the consumer fans work out further, and do not treat dequeue as completion."
        ]
      },
      {
        "id": "con-pc-lifecycle",
        "title": "Coordinate drain and cancel policies",
        "paragraphs": [
          "Choose a stop policy before launching workers. For drain, stop future producers, wait for accepted puts to finish, then place shutdown signals after queued work. A single consumer can stop on a typed marker. With multiple consumers one marker per worker is a common FIFO strategy, but it assumes the worker set is known and can reach the marker. A shutdown coordinator needs time bounds and visible errors.",
          "The included Java example puts 7 and 8 before its marker and verifies the one consumer processes both. The queue capacity is one and the producer can make progress only as the consumer frees space. The model is in-process, with one producer and one consumer. It does not prove general multi-consumer termination, durability or exactly-once outcomes."
        ]
      },
      {
        "id": "con-pc-test",
        "title": "Design the failure contract around the actual resource",
        "paragraphs": [
          "If an item is removed then processing fails, decide whether to report failure, retry safely or persist a retry request. Bounded retries protect the rest of the batch from one permanent failure. An interrupted worker should restore its flag or propagate, with resource release and result ownership handled by the orchestrator. A downstream operation may already have a durable effect, so retries must respect its identity.",
          "This is standalone material. Test both a normal drain and a blocked full queue when the consumer fails. With an executor containing only blocked producers, the consumer may never start. Give consumers independent execution capacity and the coordinator a way to cancel blocked puts. Even a sound in-memory queue can lose all accepted work on process loss. Use a durable mechanism when that loss is unacceptable.",
          "When testing shutdown, inject failure immediately after take and before the consumer reports a result. Assert that the coordinator marks the item failed or unresolved and unblocks the producer. If work must be retried across process restarts, persist an operation identity and record its outcome outside the local queue."
        ]
      }
    ],
    "questions": [
      {
        "level": "basic",
        "q": "What is the producer-consumer pattern?",
        "short": "One side generates work and another takes and handles it.",
        "senior": "I use a bounded handoff with explicit ownership for submission and completion. Decoupling speeds only absorbs bursts and cannot sustain arrivals above processing capacity.",
        "followups": [
          {
            "q": "What separates accepted from completed?",
            "a": "A distinct outcome after processing."
          },
          {
            "q": "Where should overload appear?",
            "a": "At bounded admission or a documented recovery path."
          }
        ],
        "red": "Assume a queue increases compute or downstream capacity."
      },
      {
        "level": "basic",
        "q": "Why use a typed stop marker?",
        "short": "It cannot be mistaken for a valid item.",
        "senior": "I insert it only after all real producers have stopped for a FIFO drain. If it appears early, consumers can terminate while accepted jobs remain behind it.",
        "followups": [
          {
            "q": "Can a marker be null?",
            "a": "BlockingQueue disallows null elements."
          },
          {
            "q": "What if there are several consumers?",
            "a": "Coordinate enough signals or explicitly stop the full set."
          }
        ],
        "red": "Place a stop marker before remaining producers finish."
      },
      {
        "level": "mid",
        "q": "How does backpressure reach producers?",
        "short": "Full capacity blocks, rejects or slows admission according to policy.",
        "senior": "I use a timed wait or explicit rejection within the request budget. A blocking put with no oversight can keep producers and their upstream resources occupied forever.",
        "followups": [
          {
            "q": "What signals too much wait?",
            "a": "Oldest queue age and acquisition timeout."
          },
          {
            "q": "Can backpressure be silent?",
            "a": "Give callers a defined outcome or flow-control signal."
          }
        ],
        "red": "Let every producer retry forever."
      },
      {
        "level": "mid",
        "q": "What does dequeue mean?",
        "short": "The consumer took ownership of the queued item.",
        "senior": "I distinguish taking it from successfully applying its effect. A handler may fail after reading the item, so a durable workflow needs an acknowledgement or another replayable source.",
        "followups": [
          {
            "q": "Can a local queue survive JVM exit?",
            "a": "No. Its in-memory entries vanish."
          },
          {
            "q": "How can a retry identify the same work?",
            "a": "Store an immutable operation ID."
          }
        ],
        "red": "Say every removed item was processed exactly once."
      },
      {
        "level": "senior",
        "q": "How do you implement a safe drain?",
        "short": "Stop producers, finish accepted handoffs, signal consumers and wait to a deadline.",
        "senior": "I put shutdown under one coordinator and record unfinished outcomes if the deadline expires. A signal issued before the last put can leave a valid item with no consumer.",
        "followups": [
          {
            "q": "What can interrupt a blocked put?",
            "a": "Cancel the owned producer appropriately."
          },
          {
            "q": "How would you test the final item?",
            "a": "Assert it completes before the stop marker in a FIFO case."
          }
        ],
        "red": "Stop consumers first and assume queued work is retained."
      },
      {
        "level": "senior",
        "q": "How do you handle permanent processing failure?",
        "short": "Surface the failure or quarantine it under an explicit policy.",
        "senior": "I classify retryable errors, bound retries and preserve the operation identity. Permanent retries otherwise occupy capacity and may repeat side effects after ambiguous failures.",
        "followups": [
          {
            "q": "What can continue after a failed item?",
            "a": "Independent work if contract and ordering allow it."
          },
          {
            "q": "What artifact helps diagnose bad items?",
            "a": "A safe error record tied to the item ID."
          }
        ],
        "red": "Retry every exception indefinitely."
      },
      {
        "level": "senior",
        "q": "When is one consumer insufficient or preferable?",
        "short": "It gives simple ordering but can limit throughput.",
        "senior": "I start with one consumer when effect order is essential. If increasing workers is necessary, I partition by independent keys or sequence outcomes because global processing order will otherwise change.",
        "followups": [
          {
            "q": "What else must scale as workers grow?",
            "a": "The downstream concurrency budget."
          },
          {
            "q": "Does a FIFO queue preserve order across completion?",
            "a": "Only with an appropriate processing policy."
          }
        ],
        "red": "Add workers and assume end-to-end global order."
      },
      {
        "level": "scenario",
        "q": "Two producers and two consumers must stop. What changes?",
        "short": "Signal only after both producers are done and account for both consumers.",
        "senior": "I wait for every producer’s outcome, then provide a documented drain signal for each live consumer. If a worker has failed, the coordinator must choose recovery or cancellation instead of relying on a marker that may stay unread.",
        "followups": [
          {
            "q": "What prevents duplicate final signalling?",
            "a": "Give the coordinator sole stop ownership."
          },
          {
            "q": "Should empty queue prove production stopped?",
            "a": "No. Check producer completion."
          }
        ],
        "red": "Each producer publishes its own final marker while peers keep inserting."
      },
      {
        "level": "scenario",
        "q": "A worker exits with a full queue and producers hang. What do you do?",
        "short": "Detect the worker failure and cancel or transfer work.",
        "senior": "I observe consumer futures and propagate a stop decision to blocked producers within a deadline. If accepted items matter, I account for them explicitly instead of dropping the queue when one worker dies.",
        "followups": [
          {
            "q": "How can the test force the full queue?",
            "a": "Use capacity one and gate the consumer before its next take."
          },
          {
            "q": "What is the expected cancellation behavior?",
            "a": "Blocked producers terminate and outstanding work has a recorded outcome."
          }
        ],
        "red": "Start more producers to recover throughput."
      },
      {
        "level": "scenario",
        "q": "A delayed task completed after a timeout. What should a retry do?",
        "short": "Resolve the earlier operation by its stable identity.",
        "senior": "I distinguish timeout waiting for a result from failure of the operation itself. Before retrying a side effect, I inspect authoritative state or rely on a documented idempotent execution contract.",
        "followups": [
          {
            "q": "Does interrupt prove an external effect did not happen?",
            "a": "No. Confirm the committed outcome."
          },
          {
            "q": "What can be discarded safely?",
            "a": "Obsolete work known not to have started or committed."
          }
        ],
        "red": "Treat every response timeout as permission to run a fresh duplicate."
      }
    ],
    "why": "Producer-consumer separates arrival from execution. Interviewers expect clear ownership of bounded handoff, worker failure and termination.",
    "visual": "Draw producers, a bounded buffer and consumers as separate owners. Connect a completed or failed outcome back to the owner of each submitted item.",
    "steps": [
      "Producer accepts and builds a request",
      "Queue admits within its capacity",
      "A consumer owns an accepted item",
      "Consumer records outcome",
      "Coordinator stops producers and drains or cancels consumers"
    ],
    "mistakes": [
      "Letting consumers infer end-of-stream from momentary emptiness",
      "Ignoring the gap between dequeue and successful handling",
      "Putting producers and consumers behind an execution policy that can strand one side"
    ],
    "failures": [
      "A permanent failure restarts the same in-memory work forever",
      "A shutdown marker arrives before final producers and strands accepted jobs"
    ],
    "tradeoffs": [
      {
        "choice": "Bounded in-memory handoff",
        "use": "One JVM owns short-lived, recoverable work",
        "avoid": "Delivery must survive process loss or needs access from another process",
        "alternative": "Persist acceptance and use an explicit durable replay and acknowledgement contract"
      }
    ],
    "revision": [
      "Define producer and consumer responsibilities",
      "Bound buffering and track age",
      "Record per-item outcomes",
      "Coordinate producer stop before drain",
      "Test worker failure and interrupted waits"
    ],
    "prompt": "Make a producer emit items 7 and 8 followed by a typed marker into a capacity-one queue. Extend the shutdown plan to two producers and two consumers."
  }
};
