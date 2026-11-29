# HLD topic pages · 29 November 2026 IST

The fork branch is [gpt/topics-hld](https://github.com/developer-fandom-rush/ai-learning-platform/tree/gpt/topics-hld). It starts from upstream main `155a9aa693f0143adc9b7705a8c919b0b57afa2a`, which includes the OOP, SOLID and UML pages. The owner can review an upstream comparison from the fork branch. Deployment follows the owner's merge and Pages build. [Compare with upstream main](https://github.com/Rishabh10045/ai-learning-platform/compare/main...developer-fandom-rush:ai-learning-platform:gpt/topics-hld)

The branch covers all 27 HLD parents and all 24 child sections. It includes 270 interview questions in the requested level distribution, 11 worked 45-minute cases and five Java 21 models. Code and output in the browser are checked against the source files and JDK stdout. The case pages are standalone design exercises. Existing day assignments describe the portion practised in the 56-day plan.

## Page inventory

| Parent ID | Page | Java 21 file | Media entries | Udemy |
| --- | --- | --- | ---: | --- |
| `hld-requirements` | Yes | None | 1 | Yes |
| `hld-scaling` | Yes | None | 1 | Yes |
| `hld-load-balancing` | Yes | None | 1 | Yes |
| `hld-caching` | Yes | `HldCacheAside.java` | 1 | Yes |
| `hld-databases` | Yes | `HldHashRing.java` | 1 | Yes |
| `hld-cap` | Yes | None | 1 | Yes |
| `hld-pacelc` | Yes | None | 1 | Yes |
| `hld-consistency` | Yes | None | 1 | Yes |
| `hld-queues` | Yes | None | 2 | Yes |
| `hld-rate-limiting` | Yes | `HldTokenBucket.java` | 1 | Yes |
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
| `hld-distributed-cache` | Yes | None | 1 | Yes |
| `hld-autocomplete` | Yes | None | 1 | Yes |
| `hld-file-storage` | Yes | None | 1 | Yes |
| `hld-rate-limiter-case` | Yes | None | 1 | Yes |
| `hld-ride-sharing` | Yes | None | 1 | Yes |

## Media verification

Direct GETs returned HTTP 200 for the three Udemy URLs, and the course page's structured data confirmed its title, instructor and paid status. The publicly listed syllabus matched the focus shown on linked pages. These are course links. Lecture-level access and playback were outside the page verification. Every page has a relevant paid Udemy course link.

| Published URL | Verification |
| --- | --- |
| [Animated System Design: Ace Your System Design Interview](https://www.udemy.com/course/animated-system-design-ace-your-system-design-interview/) | HTTP 200, course JSON-LD title, instructor Cracklab, paid flag and topic outline verified. |
| [System Design for Junior Developers: High-Level Design](https://www.udemy.com/course/system-design-for-junior-developers-high-level-design/) | HTTP 200, course JSON-LD title, instructor Van Nguyen, paid flag and topic outline verified. |
| [System Design: From Fundamentals to Interview Case Studies](https://www.udemy.com/course/system-design-mastery/) | HTTP 200, course JSON-LD title, instructor Hayk Simonyan, paid flag and topic outline verified. |
| [What is a Kafka Consumer and How does it work?](https://developer.confluent.io/learn/streamables/what-is-a-kafka-consumer-and-how-does-it-work/) | HTTP 200 on the original Confluent video page. The publisher identifies Dan Weston and provides the transcript and its subject. |

The following YouTube candidates are excluded. In each case the GET of `https://www.youtube.com/oembed?url=WATCH_URL&format=json` failed at the HTTP proxy with CONNECT 403. A second attempt through the web fetch service returned `Online fetch throttled` for all five. No candidate returned title and author metadata that met the inclusion rule.

| Excluded watch URL | oEmbed result |
| --- | --- |
| [CtmBGH8MkX4](https://www.youtube.com/watch?v=CtmBGH8MkX4) | CONNECT 403 and online fetch throttled |
| [zaRkONvyGr8](https://www.youtube.com/watch?v=zaRkONvyGr8) | CONNECT 403 and online fetch throttled |
| [b53huOGcsZ8](https://www.youtube.com/watch?v=b53huOGcsZ8) | CONNECT 403 and online fetch throttled |
| [U3RkDLtS7uY](https://www.youtube.com/watch?v=U3RkDLtS7uY) | CONNECT 403 and online fetch throttled |
| [YXkOdWBwqaA](https://www.youtube.com/watch?v=YXkOdWBwqaA) | CONNECT 403 and online fetch throttled |

## Files

- `topic-pages-hld.js` and `topic-pages-hld-cases.js` contain the authored concept and case material. `topic-pages-hld-format.js` builds the existing topic-page shape, and `topic-pages-hld-media.js` and `topic-pages-hld-code.js` contain the verified references and exact code packets.
- `app.js` merges HLD with the existing LLD pages. `topic-index-v2.js` updates the HLD summaries and decouples page availability from schedule status. `ui/study-desk.js` renders the page-aware status, topic links and Videos section.
- Five new `notes/java-examples/Hld*.java` files are listed in the page inventory. The HLD checks and extended Index checks run through `ci/run-all.sh`.

## Verification

Run from the repo root with JDK 21, Chromium and the CI dependencies. The local check used the following command.

```sh
NODE_PATH=/tmp/study-desk-audit-26/ci/node_modules CHROME=/usr/bin/chromium JAVA=/usr/lib/jvm/java-21-openjdk-amd64/bin/java bash ci/run-all.sh /tmp/study-hld-ci-final
```

All 17 suites passed on implementation commit `a1104f639f113ce20623a6b6cc8cbca0e02f02c9`. Results include 117 day Java programs, the five exact HLD examples, three existing LLD examples, 251 app browser checks, 65 Day 1–2 checks, 56 sessions at two widths and the two-browser account flow. The Index comparison confirmed that all 51 HLD summaries changed and every non-HLD subject, ID, scheduled day, depth and schedule flag remained stable. All 40 unique documentation URLs returned HTTP 200 after redirects.

The browser check covers all 51 HLD routes at each of 1366, 390 and 320 px, including child-section focus, Index chip and search, the standalone URL Shortener status, Day 22 for Caching and the existing LLD OOP, SOLID and UML pages. It checks diagram visibility, horizontal overflow, failed module requests and console errors. The backend serves all five HLD modules through its existing allowlist. The raw `/../package.json` check expects HTTP 404.

## Scope to carry forward

This branch provides the complete requested HLD page set and its local Java and browser verification. Live deployment depends on the upstream owner’s PR. The reported YouTube links need successful oEmbed verification before inclusion. The 45-minute cases describe interview architectures and use explicitly illustrative assumptions.
