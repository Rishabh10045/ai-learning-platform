# HLD topic pages · 29 November 2026 IST

The fork branch is [gpt/topics-hld](https://github.com/developer-fandom-rush/ai-learning-platform/tree/gpt/topics-hld). It starts from upstream main `155a9aa693f0143adc9b7705a8c919b0b57afa2a`, which includes the OOP, SOLID and UML pages. The HLD update is published for review in the existing upstream pull request. [PR #36](https://github.com/Rishabh10045/ai-learning-platform/pull/36)

The branch covers all 27 HLD parents and all 24 child sections. It includes 270 interview questions in the requested level distribution, 11 worked 45-minute cases and five Java 21 models. Code and output in the browser are checked against the source files and JDK stdout. The case pages are standalone design exercises. Existing day assignments describe the portion practised in the 56-day plan.

## Follow-up to review on `4232d79`

- Topic pages with no directly assigned day now show the parent topic’s Day links. My notes uses the first inherited session, just as it does for the first directly assigned day. The eight routes checked are CDN, HTTP freshness and validators, Cache stampede, Vertical scaling, L4 versus L7, SQL versus NoSQL, DLQ and Two-phase commit.
- All 11 design cases now render a component diagram and their original request sequence. The component boxes and labelled relations use the existing class-style renderer.
- Twelve cache, database and Kafka subtopic sections now include a traced example in the section opened by the deep link. Each local Java model has its own explanation of the behavior asserted and the integration tests needed beyond the model.
- The oEmbed fixture records five unique video IDs. Seven topic cards render those videos, including the two additional placements introduced by this pass. The Caching card distinguishes Day 22’s single cache-aside lab from the cluster case. The Rate Limiting card distinguishes Day 42’s local sliding-window exercise from the fleet-wide design.

## Fix pass reviewed on 2026-11-29 12:33 IST

Implementation under test `35a78eadc50975be33d415d7f77ed629ce745789`. [Commit](https://github.com/developer-fandom-rush/ai-learning-platform/commit/35a78eadc50975be33d415d7f77ed629ce745789)

- All 270 senior answers were authored as separate candidate responses. Each has two answered follow-ups about the same question. The checks rejected copying the short answer at the start of a senior answer and reusing any of the page's 10 titles as a follow-up. The original titles, levels, short answers and red flags match the base snapshot.
- All 16 concept pages gained worked reasoning. All six steps of the 11 case studies gained a teaching paragraph each. The six-step timing, existing section IDs and diagrams were preserved.
- A topic whose page is pending keeps every scheduled day link and gives a direct link to the first session in the fallback description. In the Index, page presence controls the rendered **Coming** label and saved progress controls studied or revised status independently of whether the topic has a dedicated session.
- Redis opens the full caching packet at its Redis section with the Day 22 link. Load balancing links Day 24. At this revision the authored L4 versus L7 section still displayed **Not in the 56-day plan**. The follow-up adds the inherited Day 24 link and notes box.
- Local CI passed all 17 suites. At 1366, 390 and 320 px, browser checks covered 51 HLD routes, Index and search, five YouTube cards in Videos before Sources, the scheduled fallback and three existing LLD routes. The checks also verified external link attributes, no iframe, no sideways scroll, no failed requests and no console errors. JDK 21 ran all five HLD models with exact displayed source and stdout.

The table records teaching paragraph counts by character for the first fix pass. Case bodies ranged from 3,358 to 4,078 characters.

| Concept | Before | After |
| --- | ---: | ---: |
| `hld-requirements` | 1,760 | 2,524 |
| `hld-scaling` | 1,328 | 2,786 |
| `hld-load-balancing` | 1,188 | 2,956 |
| `hld-caching` | 2,688 | 4,533 |
| `hld-databases` | 2,307 | 3,228 |
| `hld-cap` | 1,180 | 2,881 |
| `hld-pacelc` | 971 | 2,641 |
| `hld-consistency` | 1,054 | 2,711 |
| `hld-queues` | 1,269 | 2,718 |
| `hld-rate-limiting` | 1,373 | 2,698 |
| `hld-idempotency` | 1,324 | 2,553 |
| `hld-saga` | 1,647 | 2,923 |
| `hld-microservices` | 1,497 | 2,891 |
| `hld-gateway` | 1,051 | 2,672 |
| `hld-discovery` | 1,059 | 2,754 |
| `hld-observability` | 1,478 | 2,720 |

## Page inventory

| Parent ID | Page | Java 21 file | Media entries | Udemy |
| --- | --- | --- | ---: | --- |
| `hld-requirements` | Yes | None | 2 | Yes |
| `hld-scaling` | Yes | None | 1 | Yes |
| `hld-load-balancing` | Yes | None | 1 | Yes |
| `hld-caching` | Yes | `HldCacheAside.java` | 2 | Yes |
| `hld-databases` | Yes | `HldHashRing.java` | 3 | Yes |
| `hld-cap` | Yes | None | 1 | Yes |
| `hld-pacelc` | Yes | None | 1 | Yes |
| `hld-consistency` | Yes | None | 1 | Yes |
| `hld-queues` | Yes | None | 2 | Yes |
| `hld-rate-limiting` | Yes | `HldTokenBucket.java` | 2 | Yes |
| `hld-idempotency` | Yes | `HldIdempotency.java` | 1 | Yes |
| `hld-saga` | Yes | `HldOutbox.java` | 1 | Yes |
| `hld-microservices` | Yes | None | 1 | Yes |
| `hld-gateway` | Yes | None | 1 | Yes |
| `hld-discovery` | Yes | None | 1 | Yes |
| `hld-observability` | Yes | None | 1 | Yes |
| `hld-url-shortener` | Yes | None | 1 | Yes |
| `hld-bookmyshow` | Yes | None | 1 | Yes |
| `hld-whatsapp` | Yes | None | 1 | Yes |
| `hld-news-feed` | Yes | None | 1 | Yes |
| `hld-payment` | Yes | None | 1 | Yes |
| `hld-notification` | Yes | None | 1 | Yes |
| `hld-distributed-cache` | Yes | None | 2 | Yes |
| `hld-autocomplete` | Yes | None | 1 | Yes |
| `hld-file-storage` | Yes | None | 1 | Yes |
| `hld-rate-limiter-case` | Yes | None | 2 | Yes |
| `hld-ride-sharing` | Yes | None | 1 | Yes |

## Media verification

Direct GETs returned HTTP 200 for the three Udemy URLs, and the course page's structured data confirmed its title, instructor and paid status. The publicly listed syllabus matched the focus shown on linked pages. These are course links. Lecture-level access and playback were outside the page verification. Every page has a relevant paid Udemy course link.

| Published URL | Verification |
| --- | --- |
| [Animated System Design: Ace Your System Design Interview](https://www.udemy.com/course/animated-system-design-ace-your-system-design-interview/) | HTTP 200, course JSON-LD title, instructor Cracklab, paid flag and topic outline verified. |
| [System Design for Junior Developers: High-Level Design](https://www.udemy.com/course/system-design-for-junior-developers-high-level-design/) | HTTP 200, course JSON-LD title, instructor Van Nguyen, paid flag and topic outline verified. |
| [System Design: From Fundamentals to Interview Case Studies](https://www.udemy.com/course/system-design-mastery/) | HTTP 200, course JSON-LD title, instructor Hayk Simonyan, paid flag and topic outline verified. |
| [What is a Kafka Consumer and How does it work?](https://developer.confluent.io/learn/streamables/what-is-a-kafka-consumer-and-how-does-it-work/) | HTTP 200 on the original Confluent video page. The publisher identifies Dan Weston and provides the transcript and its subject. |

The reviewer verified the titles and authors through YouTube oEmbed. The five title and author pairs were reproduced using `https://www.youtube-nocookie.com/oembed` after `www.youtube.com/oembed` returned HTTP 403 in this environment. The fixture records the exact identifier, title and author from those responses. [oEmbed fixture](../checks/hld-video-oembed.json)

| Page(s) | YouTube video | Author |
| --- | --- | --- |
| Requirements | [5 Tips for System Design Interviews](https://www.youtube.com/watch?v=CtmBGH8MkX4) | Gaurav Sen |
| Databases | [What is CONSISTENT HASHING and Where is it used?](https://www.youtube.com/watch?v=zaRkONvyGr8) | Gaurav Sen |
| Databases | [#15 - Database Query Optimizers Part 1 (CMU Intro to Database Systems)](https://www.youtube.com/watch?v=b53huOGcsZ8) | CMU Database Group |
| Caching and Distributed Cache | [What are Distributed CACHES and how do they manage DATA CONSISTENCY?](https://www.youtube.com/watch?v=U3RkDLtS7uY) | Gaurav Sen |
| Rate Limiting and Rate Limiter case | [Rate Limiter System Design: Token Bucket, Leaky Bucket, Scaling](https://www.youtube.com/watch?v=YXkOdWBwqaA) | ByteByteGo |

## Files

- `topic-pages-hld.js` and `topic-pages-hld-cases.js` contain the authored concept and case material. `topic-pages-hld-format.js` builds the existing topic-page shape, and `topic-pages-hld-media.js` and `topic-pages-hld-code.js` contain the verified references and exact code packets.
- `app.js` merges HLD with the existing LLD pages. `topic-index-v2.js` updates the HLD summaries and decouples page availability from schedule status. `ui/study-desk.js` renders the page-aware status, topic links and Videos section.
- Five new `notes/java-examples/Hld*.java` files are listed in the page inventory. The HLD checks and extended Index checks run through `ci/run-all.sh`.

## Verification

Run from the repo root with JDK 21, Chromium and the CI dependencies. The local check used the following command.

```sh
NODE_PATH=/tmp/study-desk-audit-26/ci/node_modules CHROME=/usr/bin/chromium JAVA=/usr/lib/jvm/java-21-openjdk-amd64/bin/java bash ci/run-all.sh /tmp/study-hld-fix-ci
```

All 17 suites passed on the fix-pass implementation above. Results include 117 day Java programs, the five exact HLD examples, three existing LLD examples, 251 app browser checks, 65 Day 1–2 checks, 56 sessions at two widths and the two-browser account flow. The Index comparison confirmed that all 51 HLD summaries changed and every non-HLD subject, ID, scheduled day, depth and schedule flag remained stable. The baseline probe returned HTTP 200 after redirects for the 40 documentation URLs retained in this pass.

The browser check covers all 51 HLD routes at each of 1366, 390 and 320 px, including child-section focus, Index chip and search, the standalone URL Shortener status, Day 22 for Caching and the existing LLD OOP, SOLID and UML pages. It checks diagram visibility, horizontal overflow, failed module requests and console errors. The backend serves all five HLD modules through its existing allowlist. The raw `/../package.json` check expects HTTP 404.

### Follow-up verification

The same command with output directory `/tmp/study-hld-followup-ci` passed all 17 suites on JDK 21. At each of 1366, 390 and 320 px, Chromium passed 51 HLD routes, eight inherited Day link and My notes checks, 11 component diagrams with their original sequences, seven YouTube placements and three existing LLD routes. The run also passed 117 day Java examples, five HLD Java models with exact stdout, 251 general browser checks, 65 Day 1–2 checks and 56 sessions at two widths.

A comparison with `4232d79` confirmed byte-for-byte preservation of the authored question data, original sequence data, section identifiers, Java packets, other video cards and gateway page data.

## Remaining verification

The Java examples are deterministic single-process models. Distributed failures and the 11 case workloads are teaching traces and illustrative estimates. Deployment and external media playback remain outside the evidence for this pass.
