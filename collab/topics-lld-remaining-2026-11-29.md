# LLD remaining pages, 29 Nov 2026

Branch `grok/topics-lld-2`, from upstream `155a9aa`. Not merged. HLD, concurrency, LLM and Java+Spring were not started.

## Status pill

"Coming" now means the full topic page is not written. A row whose page exists (its own page, or the parent page that contains the section) shows Not studied, Studied or Revised from saved day progress. A row with a page and no day shows Not studied. `coming === (days.length === 0)` is unchanged. The empty-day label is "Not in the 56-day plan". The "next pull request" sentence is gone.

## Pages

Kept: `lld-oop`, `lld-solid`, `lld-uml` in `topic-pages-lld.js`, and `OopSeat.java`, `SolidBooking.java`, `UmlBookingWalk.java`.

New pattern module `topic-pages-lld-patterns.js`: `lld-creational`, `lld-structural`, `lld-behavioral`.

New machine module `topic-pages-lld-machines.js`: `lld-parking`, `lld-elevator`, `lld-vending`, `lld-lru`, `lld-splitwise`, `lld-bookmyshow`, `lld-rate-limiter`, `lld-chess`, `lld-snake`, `lld-library`, `lld-logger`, `lld-notification`.

## Java (JDK 21, output matched)

| Page | File |
| --- | --- |
| Creational | `notes/java-examples/LldCreational.java` |
| Structural | `notes/java-examples/LldStructural.java` |
| Behavioral | `notes/java-examples/LldBehavioral.java` |
| Parking | `notes/java-examples/LldParkingLot.java` |
| Elevator | `notes/java-examples/LldElevator.java` |
| Vending | `notes/java-examples/LldVending.java` |
| LRU | `notes/java-examples/LldLruPage.java` (does not edit Day 29 `LruCache.java`) |
| Splitwise | `notes/java-examples/LldSplitwise.java` (does not edit `ExpenseSplit.java`) |
| BookMyShow | `notes/java-examples/LldBookMyShow.java` |
| Rate limiter | `notes/java-examples/LldRateLimiter.java` |
| Chess | `notes/java-examples/LldChess.java` |
| Snake | `notes/java-examples/LldSnake.java` |
| Library | `notes/java-examples/LldLibrary.java` |
| Logger | `notes/java-examples/LldLogger.java` |
| Notification | `notes/java-examples/LldNotification.java` |

## Videos

YouTube titles were checked with `https://www.youtube.com/oembed` while writing. The titles and authors are in `checks/lld-video-oembed.json`. CI does not call oembed.

Udemy: `https://www.udemy.com/course/design-patterns-java/` (Dmitri Nesteruk, Design Patterns in Java) was opened and is a real course landing page. It is linked from SOLID and the three pattern pages, labelled as a paid course. No `/learn/lecture/` link. No Udemy link on UML or on any machine-coding page, because no machine-coding course URL was verified. `https://www.udemy.com/course/lld-low-level-system-design/` is a 404.

UML has no video. No verified UML lecture was attached.

Not linked on purpose: ByteByteGo "Rate Limiter System Design" (the day 24/49 gateway video). Day 6 Streams are not linked from Iterator.

## Not done

HLD, concurrency, LLM in Java, and Java + Spring Boot topic pages. No new Index ids.

## Fix pass, same branch

`LldSnake.java` is Snake and Ladder on a board of 10. It is not the arcade game. `LldBehavioral.java` uses `SeatState`, `EmptyState`, `HeldState` and `BookedState`. `Report.render()` is final.

Each machine page has sections clarify, entities, classes, walk, hard, concurrency and extensions. Diagrams include relations. BookMyShow charges and releases the hold when payment is declined. The rook checks the path. Parking has a ticket and an hourly fee. The elevator has two cars. Day 29 `LruCache.java` and `ExpenseSplit.java` were not edited.

`ci/run-all.sh` now runs `checks/topic-index-v2.test.mjs` and `checks/topic-pages-lld.test.mjs`. Both use `JAVA` if set, otherwise `java`, same as the Java suite.

An unwritten topic that has days keeps the Day N link and adds "Day N notes are on the session page".

Snake video `L7hvkK188Ek` was checked again with YouTube oEmbed on 29 Nov 2026. The title is still "Snakes and Ladders LLD in Java | UML, Extensible Design & Code Explained" by Shubh Patel. No new video URL was added. No Udemy URL was invented.

HLD, concurrency, LLM and Java + Spring Boot pages were not started.
