# Concurrency and multithreading topic pages

Base `96140db6682782a63d35b51b9f792f4f943132d4` from upstream main. Implementation `3f3933efb66b79ed8da064a398bfd77cb3c71ce4` on the fork's `gpt/topics-concurrency` branch.

The Concurrency + Multithreading Index filter resolves **22 full pages and 26 routes**. The Locks page supplies the four existing child-section IDs. The pages have 220 interview packets with 440 answered follow-ups, page-specific exercises, diagrams rendered by the app and 34 individually checked reading URLs. The 22 teaching bodies span approximately 2,400–3,000 characters, excluding questions and revision.

## Scheduled coverage

| Index topic | Existing link | What the session actually covers |
| --- | --- | --- |
| Threads and CountDownLatch | Day 2 | J-CONCURRENCY-01 and RaceTrace use two workers, one shared seat and a latch after both reads. |
| JMM, volatile, synchronized, intrinsic locks | Day 3 | Visibility, the shared-monitor happens-before edge and the guarded claim. Wider JMM publication, lifecycle and ordering examples are on the topic pages. |
| Locks | Days 3 and 46 | Day 3 uses an intrinsic monitor. Day 46 mentions ReentrantLock for JDK 21 pinning. There is no coded ReentrantLock exercise in that day. |
| Executors | Day 7 | J-EXECUTORS-01 submits a fixed batch to ExecutorService, collects outcomes and shuts down. The new topic example demonstrates bounded rejection separately. |
| CyclicBarrier | Day 17 | Day 17 is about two app instances. A start gate aligns harness rounds and SafeSeat also uses a barrier on Day 3. The topic page teaches barrier generations and failure handling. |
| CompletableFuture | Day 37 | The model adapter applies orTimeout. Composition, recovery stages and ongoing underlying work are taught on the topic page. |
| Deadlock, virtual threads, Semaphore, ThreadLocal, ReentrantLock | Day 46 | J-JVM-02 and J-EXECUTORS-02 cover a wait-for cycle and lock ordering, simulated scarce-resource admission, JDK 21 pinning and per-virtual-thread context cost. The topic material adds lock API usage, permit lifecycle and ThreadLocal leak diagnosis. |

The Index file and every summary are byte-identical to the base. The unscheduled standalone topics are CAS, livelock, starvation, ConcurrentHashMap, BlockingQueue, producer-consumer, bounded buffer, dining philosophers and odd-even. CAS calls out Day 3's existing CasSeat comparison without assigning the topic a day. ReadWriteLock and StampedLock retain empty child schedules. Their Index rows show **Not studied** and **Not in the 56-day plan**. The full child pages display the existing parent links and inherited My notes box, and the sections explain that there is no dedicated session.

## Verified videos

Each listed ID returned exact title and author fields through YouTube's privacy-enhanced oEmbed endpoint at `https://www.youtube-nocookie.com/oembed` after the regular endpoint returned HTTP 403. The data test compares each card to the fixture. The browser test checks the rendered titles, channels, watch links, placement before Sources and lack of iframes. [oEmbed fixture](../checks/con-video-oembed.json)

| Page | Video | oEmbed author |
| --- | --- | --- |
| Threads | [Java Concurrency and Multithreading - Introduction](https://www.youtube.com/watch?v=mTGdtC9f4EU) | Jakob Jenkov |
| Threads | [Race Conditions in Java Multithreading](https://www.youtube.com/watch?v=RMR75VzYoos) | Jakob Jenkov |
| Java Memory Model | [The Java Memory Model - The Basics](https://www.youtube.com/watch?v=LCSqZyjBwWA) | Jakob Jenkov |
| volatile | [Java Volatile](https://www.youtube.com/watch?v=nhYIEqt-jvY) | Jakob Jenkov |
| synchronized | [Java Lock](https://www.youtube.com/watch?v=MWlqrLiscjQ) | Jakob Jenkov |
| Locks and its four child routes | [Java Lock](https://www.youtube.com/watch?v=MWlqrLiscjQ) | Jakob Jenkov |
| Virtual threads | [Java 21: Focus on Virtual Threads and Pattern Matching](https://www.youtube.com/watch?v=d_XmNicqC2I) | IntelliJ IDEA, a JetBrains IDE |
| BlockingQueue | [Java BlockingQueue](https://www.youtube.com/watch?v=d3xb1Nj88pw) | Jakob Jenkov |
| Producer-consumer | [Java BlockingQueue](https://www.youtube.com/watch?v=d3xb1Nj88pw) | Jakob Jenkov |
| CountDownLatch | [Race Conditions in Java Multithreading](https://www.youtube.com/watch?v=RMR75VzYoos) | Jakob Jenkov |

The other 13 pages use direct readings. The final set of 34 distinct reading URLs returned HTTP 200 after redirects. The Java 21 and 24 Oracle virtual-thread guides are used for the runtime-version comparison. Media verification covered metadata and UI placement. Playback was outside the run.

## Java 21 outputs

All nine source listings matched their files byte-for-byte and all expected outputs matched JDK 21 stdout, including the trailing newline. The programs use one JVM and simulated resources.

| New file in `notes/java-examples/` | Verified outcome |
| --- | --- |
| `ConPublication.java` | A reader after await sees the published plain settings field. |
| `ConCasClaim.java` | Exactly one successful claimant and matching owner, regardless of winner identity. |
| `ConBoundedExecutor.java` | Two admitted tasks finish and a third is rejected. |
| `ConFutureComposition.java` | The dependent claim composes, the result times out, and the underlying worker still finishes. |
| `ConVirtualPermits.java` | Four virtual tasks finish, peak simulated resource use is two and all permits are restored. |
| `ConProducerConsumer.java` | Items 7 and 8 are processed in order before the stop marker. |
| `ConBoundedBuffer.java` | The capacity-one deque returns 7 then 8. |
| `ConDiningPhilosophers.java` | The ordered-acquisition example lets all five diners finish one round. |
| `ConOddEven.java` | Output is 1 through 5 in order, and limits 0, 1 and 2 terminate. |

## Verification

`bash ci/run-all.sh /tmp/study-con-ci` with OpenJDK 21.0.13 and Chromium passed all 18 suites. The concurrency data and browser checks were rerun after the final prose edits and passed on the published content. At 1366, 390 and 320 px, all 26 concurrency routes passed along with HLD and LLD spot checks. Browser checks also covered the eight new JavaScript modules through the existing backend allowlist. The retained HLD suite passed its raw `/../package.json` 404 assertion. The only HLD test edit moves its unwritten-topic fixture from the now-authored Threads route to LLM basics, which still exercises the existing scheduled fallback.

Content audit passed 56/56 days, daily Java passed 117/117, general browser passed 251/251, Day 1–2 passed 65/65, and the 56-session two-width and two-browser account checks passed.

Runtime integration is in `app.js`, with content in `topic-pages-con.js` and its sibling modules. Model source is under `notes/java-examples/`. CI changes are in `ci/run-all.sh` and `checks/`. Schedule, Index and storage behavior come from the unchanged base.

## Changed files

- `app.js`
- `checks/con-video-oembed.json`
- `checks/topic-pages-con-browser.mjs`
- `checks/topic-pages-con.test.mjs`
- `checks/topic-pages-hld-browser.mjs`
- `ci/run-all.sh`
- `collab/COLLAB.md`
- `collab/topics-concurrency-2026-11-29.md`
- `notes/java-examples/ConBoundedBuffer.java`
- `notes/java-examples/ConBoundedExecutor.java`
- `notes/java-examples/ConCasClaim.java`
- `notes/java-examples/ConDiningPhilosophers.java`
- `notes/java-examples/ConFutureComposition.java`
- `notes/java-examples/ConOddEven.java`
- `notes/java-examples/ConProducerConsumer.java`
- `notes/java-examples/ConPublication.java`
- `notes/java-examples/ConVirtualPermits.java`
- `topic-pages-con-code.js`
- `topic-pages-con-collections.js`
- `topic-pages-con-coordination.js`
- `topic-pages-con-foundations.js`
- `topic-pages-con-media.js`
- `topic-pages-con-problems.js`
- `topic-pages-con-progress.js`
- `topic-pages-con.js`
